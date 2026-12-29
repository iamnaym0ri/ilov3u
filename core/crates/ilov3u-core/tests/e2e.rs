//! End to end: the engine against the real server (`scripts/core-test-server.mjs`: the API on an
//! in-memory PGlite with no space in it), through a small dev-only HTTP/1.1 client. Two accounts:
//! A with two devices (the second one linked), B with one. Each scenario runs on its own fresh
//! server.
//!
//! Each phone signs in with the development sign-in (`POST /auth/dev/sign-in`, 404 in production).
//! Pairing goes through `/invites` and linking through `/devices/link`, as the app does; the
//! harness only carries the invite link and the QR code between the phones. Needs Node and the
//! repo's node_modules; without them each test prints a skip and passes.

use std::io::{BufRead, BufReader, Read, Write};
use std::net::TcpStream;
use std::path::{Path, PathBuf};
use std::process::{Child, ChildStdin, Command, Stdio};
use std::time::{Duration, Instant};

use ilov3u_core::{b64, uuid_v4, Engine, ScanOutcome};
use serde_json::{json, Value};

// ---------- The server ----------

struct Server {
    child: Child,
    _stdin: ChildStdin,
    port: u16,
}

impl Drop for Server {
    fn drop(&mut self) {
        let _ = self.child.kill();
        let _ = self.child.wait();
    }
}

fn repo_root() -> PathBuf {
    Path::new(env!("CARGO_MANIFEST_DIR")).join("../../..").canonicalize().unwrap()
}

fn node() -> Option<PathBuf> {
    if let Ok(path) = std::env::var("ILOV3U_NODE") {
        return Some(PathBuf::from(path));
    }
    std::env::var_os("PATH").and_then(|paths| std::env::split_paths(&paths).map(|d| d.join("node")).find(|p| p.is_file()))
}

fn start_server() -> Option<Server> {
    let root = repo_root();
    let (Some(node), true) = (node(), root.join("node_modules/@electric-sql/pglite").is_dir()) else {
        eprintln!("SKIPPED: the end-to-end tests need Node and the repo's node_modules (npm ci)");
        return None;
    };
    let mut child = Command::new(node)
        .arg("scripts/core-test-server.mjs")
        .current_dir(&root)
        .env_remove("DATABASE_URL")
        // Content pushes go to a stand-in for Apple's gateway; GET /__test/pushes lists them.
        .env("ILOV3U_FAKE_APNS", "1")
        // What it says on the live channel is kept too: GET /__test/live (events()).
        .env("ILOV3U_FAKE_LIVE", "1")
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::inherit())
        .spawn()
        .expect("start the test server");
    let stdin = child.stdin.take().unwrap();
    let mut line = String::new();
    BufReader::new(child.stdout.take().unwrap()).read_line(&mut line).expect("the server's first line");
    let info: Value = serde_json::from_str(&line).expect("the server's JSON line");
    Some(Server { child, _stdin: stdin, port: info["port"].as_u64().unwrap() as u16 })
}

/// A dev-only HTTP/1.1 client: one request per connection, plain text to localhost.
fn http(port: u16, method: &str, path: &str, body: Option<&str>, token: &str, device: Option<&str>) -> (u16, Vec<u8>) {
    http_at(port, method, &format!("/api{path}"), body, token, device)
}

/// The content pushes the server sent so far (the stand-in gateway's record).
fn pushes(server: &Server) -> Vec<Value> {
    let (status, body) = http_at(server.port, "GET", "/__test/pushes", None, "", None);
    assert_eq!(status, 200);
    serde_json::from_slice::<Value>(&body).unwrap()["pushes"].as_array().cloned().unwrap_or_default()
}

fn http_at(port: u16, method: &str, path: &str, body: Option<&str>, token: &str, device: Option<&str>) -> (u16, Vec<u8>) {
    let mut stream = TcpStream::connect(("127.0.0.1", port)).expect("connect");
    stream.set_read_timeout(Some(Duration::from_secs(30))).unwrap();
    let body = body.unwrap_or("");
    let mut head = format!("{method} {path} HTTP/1.1\r\nHost: 127.0.0.1\r\nx-ilov3u: 1\r\nConnection: close\r\nContent-Length: {}\r\n", body.len());
    if !token.is_empty() {
        head.push_str(&format!("Authorization: Bearer {token}\r\n"));
    }
    if !body.is_empty() {
        head.push_str("Content-Type: application/json\r\n");
    }
    if let Some(d) = device {
        head.push_str(&format!("x-ilov3u-device: {d}\r\n"));
    }
    head.push_str("\r\n");
    stream.write_all(head.as_bytes()).unwrap();
    stream.write_all(body.as_bytes()).unwrap();
    let mut raw = Vec::new();
    stream.read_to_end(&mut raw).unwrap();
    let split = raw.windows(4).position(|w| w == b"\r\n\r\n").expect("a response head");
    let head = String::from_utf8_lossy(&raw[..split]).to_ascii_lowercase();
    let status: u16 = head.split_whitespace().nth(1).unwrap().parse().unwrap();
    let mut rest = raw[split + 4..].to_vec();
    if head.contains("transfer-encoding: chunked") {
        let mut out = Vec::new();
        loop {
            let line_end = rest.windows(2).position(|w| w == b"\r\n").unwrap();
            let size = usize::from_str_radix(std::str::from_utf8(&rest[..line_end]).unwrap().trim(), 16).unwrap();
            if size == 0 {
                break;
            }
            out.extend_from_slice(&rest[line_end + 2..line_end + 2 + size]);
            rest = rest[line_end + 2 + size + 2..].to_vec();
        }
        rest = out;
    }
    (status, rest)
}

// ---------- Phones ----------

struct Phone {
    name: &'static str,
    engine: Engine,
    port: u16,
    token: String,
    // The session's refresh token (#359 2b: a sign-in after it ran out sends it back).
    refresh: String,
    account: String,
    device: String,
    store_key: [u8; 32],
    _dir: TempDir,
}

struct TempDir(PathBuf);

impl Drop for TempDir {
    fn drop(&mut self) {
        let _ = std::fs::remove_dir_all(&self.0);
    }
}

fn temp_dir(name: &str) -> TempDir {
    let dir = Path::new(env!("CARGO_TARGET_TMPDIR")).join(format!("e2e-{name}-{}", uuid_v4().unwrap()));
    std::fs::create_dir_all(&dir).unwrap();
    TempDir(dir)
}

impl Phone {
    /// A fresh install, signed in (the development sign-in): as a new account, or as another
    /// device of `account`. Its own store under its own store key; its device id is the session's.
    fn new(server: &Server, name: &'static str, account: Option<&str>) -> Phone {
        let dir = temp_dir(name);
        let store_key: [u8; 32] = std::array::from_fn(|i| (i as u8).wrapping_mul(31) ^ name.as_bytes()[0]);
        let engine = Engine::open(&dir.0, &store_key).unwrap();
        let mut body = json!({ "device": { "platform": "ios", "label": name } });
        if let Some(account) = account {
            body["userId"] = json!(account);
        }
        let (status, answer) = http(server.port, "POST", "/auth/dev/sign-in", Some(&body.to_string()), "", None);
        let answer: Value = serde_json::from_slice(&answer).unwrap();
        assert!(status == 200 || status == 201, "{name}: sign-in answered {status}: {answer}");
        let s = |key: &str| answer[key].as_str().unwrap().to_owned();
        Phone { name, engine, port: server.port, token: s("accessToken"), refresh: s("refreshToken"), account: s("userId"), device: s("deviceId"), store_key, _dir: dir }
    }

    /// The same person signing in again on this phone (its store and keys as they are), as the app
    /// does: the new session's token and device are the ones its requests carry from now on.
    /// `previous`: the refresh token of the session that ran out, sent back with the sign-in.
    fn sign_in_again(&mut self, server: &Server, previous: Option<&str>) -> Value {
        let mut device = json!({ "platform": "ios", "label": self.name });
        if let Some(previous) = previous {
            device["previous"] = json!(previous);
        }
        let body = json!({ "userId": self.account, "device": device });
        let (status, answer) = http(server.port, "POST", "/auth/dev/sign-in", Some(&body.to_string()), "", None);
        let answer: Value = serde_json::from_slice(&answer).unwrap();
        assert_eq!(status, 200, "{}: sign-in again answered {status}: {answer}", self.name);
        let s = |key: &str| answer[key].as_str().unwrap().to_owned();
        (self.token, self.refresh, self.device) = (s("accessToken"), s("refreshToken"), s("deviceId"));
        answer
    }

    /// Signs up: a new account key, this device certified and registered.
    fn sign_up(server: &Server, name: &'static str) -> Phone {
        let mut phone = Phone::new(server, name, None);
        let secrets = Engine::create_account_key().unwrap();
        phone.engine.unlock(&phone.account, secrets).unwrap();
        phone.engine.certify_device(&phone.device).unwrap();
        phone.drive();
        phone
    }

    /// Runs the outbox until it's empty: each request in order, its answer handed back.
    fn drive(&mut self) -> Vec<(String, String, u16)> {
        let mut log = Vec::new();
        let started = Instant::now();
        loop {
            let requests = self.engine.next_requests().unwrap();
            if requests.is_empty() {
                return log;
            }
            assert!(started.elapsed() < Duration::from_secs(60), "{}: the outbox never empties: {log:?}", self.name);
            for r in requests {
                let (status, body) = http(self.port, &r.method, &r.path, r.body.as_deref(), &self.token, Some(&self.device));
                log.push((r.method.clone(), r.path.clone(), status));
                self.engine.handle_response(r.id, status, &body).unwrap();
            }
        }
    }

    /// Another process on this phone's store (the notification extension, a widget): its own
    /// engine, the same store and store key, and no account keys.
    fn extension(&self) -> Engine {
        Engine::open(&self._dir.0, &self.store_key).unwrap()
    }

    /// What the notification extension does with a push: `handle_push`, and while it says a fetch
    /// could open the item, the push's own requests (the inbox, then the item) and `handle_push`
    /// again. Returns the last result and the requests made.
    fn on_push(&self, nse: &mut Engine, payload: &Value) -> (ilov3u_core::PushResult, Vec<String>) {
        let bytes = payload.to_string().into_bytes();
        let mut made = Vec::new();
        let mut result = nse.handle_push(&bytes).unwrap();
        for _ in 0..2 {
            if !result.needs_fetch {
                break;
            }
            for r in nse.push_requests(result.item_id.as_deref()).unwrap() {
                let (status, body) = http(self.port, &r.method, &r.path, r.body.as_deref(), &self.token, Some(&self.device));
                made.push(format!("{} {}", r.method, r.path));
                nse.handle_response(r.id, status, &body).unwrap();
            }
            result = nse.handle_push(&bytes).unwrap();
        }
        (result, made)
    }

    fn sync(&mut self) -> Vec<(String, String, u16)> {
        self.engine.sync().unwrap();
        self.drive()
    }

    fn send(&mut self, kind: &str, body: Value) -> String {
        let id = self.engine.send(kind, &body.to_string(), None, None, false).unwrap();
        self.drive();
        id
    }

    fn text(&self, id: &str) -> Option<String> {
        let item = self.engine.open_item(id).unwrap()?;
        let body: Value = serde_json::from_str(item.body.as_deref()?).ok()?;
        body["text"].as_str().map(str::to_owned)
    }

    fn state(&self, id: &str) -> Option<String> {
        self.engine.open_item(id).unwrap().map(|i| i.state)
    }

    fn epoch(&self) -> Option<u64> {
        self.engine.status().unwrap().epoch
    }

    fn warnings(&self) -> Vec<String> {
        self.engine.status().unwrap().warnings
    }

    /// A raw request as this device (to check what the server holds, and the app's own calls).
    fn get(&self, path: &str) -> (u16, Value) {
        self.call("GET", path, None)
    }

    fn call(&self, method: &str, path: &str, body: Option<Value>) -> (u16, Value) {
        let body = body.map(|b| b.to_string());
        let (status, answer) = http(self.port, method, path, body.as_deref(), &self.token, Some(&self.device));
        (status, serde_json::from_slice(&answer).unwrap_or(Value::Null))
    }

    /// The fresh sign-in starting over asks for (the test server's `dev` stand-in for Apple or a
    /// passkey): this device may start over once, within 5 minutes.
    fn fresh_sign_in(&self) {
        let (status, answer) = self.call("POST", "/account/start-over", Some(json!({ "dev": true })));
        assert_eq!(status, 200, "{answer}");
    }
}

fn bytes(value: &Value) -> Vec<u8> {
    b64::decode(value.as_str().expect("a base64 field")).expect("base64")
}

/// Pairing as the apps do it: A's invite goes up (`POST /invites`) and its link to B; B finds the
/// invite by the link's id, opens the card, checks the offer and accepts with its reply; A picks
/// the reply up from `GET /space` and founds the group.
fn pair(a1: &mut Phone, b1: &mut Phone) {
    pair_with(a1, b1, |_| {});
}

/// [`pair`], with `made(invite id)` run once the invite is on the server and before it's accepted.
fn pair_with(a1: &mut Phone, b1: &mut Phone, made: impl FnOnce(&str)) {
    let card = json!({ "name": "A" }).to_string();
    let invite = a1.engine.invite(card.as_bytes()).unwrap();
    let upload = json!({ "id": invite.invite_id, "card": b64::encode(&invite.card), "offer": b64::encode(&invite.offer) });
    assert_eq!(a1.call("POST", "/invites", Some(upload)).0, 201);
    made(&invite.invite_id);
    // Only the link travels between them; its fragment never reaches the server.
    let id = Engine::invite_id_of(&invite.link).unwrap();
    assert_eq!(id, invite.invite_id);
    let (status, found) = b1.get(&format!("/invites/{id}"));
    assert_eq!(status, 200, "{found}");
    assert_eq!(Engine::open_invite_card(&invite.link, &bytes(&found["card"])).unwrap(), card.as_bytes());
    let reply = b1.engine.accept_invite(&invite.link, &bytes(&found["offer"])).unwrap();
    let (status, accepted) = b1.call("POST", &format!("/invites/{id}/accept"), Some(json!({ "reply": b64::encode(&reply) })));
    assert_eq!(status, 200, "{accepted}");
    // Single use: a second accept finds nothing.
    assert_eq!(b1.call("POST", &format!("/invites/{id}/accept"), Some(json!({ "reply": b64::encode(&reply) }))).0, 404);
    let (_, space) = a1.get("/space");
    a1.engine.finish_pairing(&bytes(&space["pairing"]["reply"])).unwrap();
}

/// Linking another device of the same account: the QR code goes from the old device to the new
/// one; the reply and the sealed keys go through `/devices/link/:id`.
fn link(old: &mut Phone, new: &mut Phone) {
    let qr = old.engine.link_offer().unwrap();
    let id = Engine::link_offer_id(&qr).unwrap();
    assert_eq!(old.call("POST", "/devices/link", Some(json!({ "id": id }))).0, 200);
    assert_eq!(Engine::link_offer_id(&qr).unwrap(), id, "both ends derive the same id");
    let reply = new.engine.link_accept(&qr).unwrap();
    assert_eq!(new.call("PUT", &format!("/devices/link/{id}/reply"), Some(json!({ "reply": b64::encode(&reply) }))).0, 200);
    let (_, channel) = old.get(&format!("/devices/link/{id}"));
    let sealed = old.engine.link_send_keys(&bytes(&channel["reply"])).unwrap();
    assert_eq!(old.call("PUT", &format!("/devices/link/{id}/keys"), Some(json!({ "sealedKeys": b64::encode(&sealed) }))).0, 200);
    let (_, channel) = new.get(&format!("/devices/link/{id}"));
    let device = new.device.clone();
    new.engine.link_finish(&bytes(&channel["sealedKeys"]), &device).unwrap();
    assert_eq!(old.call("DELETE", &format!("/devices/link/{id}"), None).0, 200);
}

/// A space: A's a1 and a2 (linked), B's b1, paired and joined.
struct Space {
    server: Server,
    a1: Phone,
    a2: Phone,
    b1: Phone,
}

fn pair_and_link() -> Option<Space> {
    let server = start_server()?;
    let mut a1 = Phone::sign_up(&server, "a1");
    let mut b1 = Phone::sign_up(&server, "b1");

    // Pairing: the invite through the server, and a1 founds the group with b1.
    pair(&mut a1, &mut b1);
    let log = a1.drive();
    assert!(log.iter().any(|(m, p, s)| m == "POST" && p == "/mls/commits" && *s == 200), "{log:?}");
    b1.sync();
    assert_eq!((a1.epoch(), b1.epoch()), (Some(1), Some(1)), "b1 warnings: {:?}", b1.warnings());
    assert!(b1.engine.status().unwrap().joined);

    // Linking a2 to A: the QR code, then the reply and the sealed keys through the server.
    let account = a1.account.clone();
    let mut a2 = Phone::new(&server, "a2", Some(&account));
    link(&mut a1, &mut a2);
    a2.drive();
    assert!(a2.engine.account_secrets().is_some());
    a1.engine.add_device(&a2.device.clone()).unwrap();
    a1.drive();
    a2.sync();
    b1.sync();
    assert_eq!((a1.epoch(), a2.epoch(), b1.epoch()), (Some(2), Some(2), Some(2)), "a2 warnings: {:?}", a2.warnings());
    let devices = b1.engine.devices().unwrap();
    assert_eq!(devices.len(), 3);
    assert_eq!(devices.iter().filter(|d| d.mine).count(), 1);
    // The safety code is the same on both sides, and a scan checks both ways.
    assert_eq!(a1.engine.safety_code().unwrap(), b1.engine.safety_code().unwrap());
    assert_eq!(a2.engine.safety_code().unwrap(), b1.engine.safety_code().unwrap());
    let qr = b1.engine.safety_qr().unwrap();
    assert_eq!(a1.engine.verify_scan(&qr).unwrap(), ScanOutcome::Match);
    a1.drive();
    b1.sync();
    assert!(b1.engine.status().unwrap().verified_by_partner);
    Some(Space { server, a1, a2, b1 })
}

// ---------- Scenarios ----------

/// #359 2b: the same person signing in again after their session ran out (60 days away) carries on
/// as the same device. Before, the server made a second device for the sign-in while the store
/// stayed certified as the first: the new one has no certificate, so content pushes skipped it (and
/// the phone's notification token had moved to it), and its inbox wasn't the first one's.
#[test]
fn signing_in_again_after_the_session_ran_out_carries_on_as_the_same_device() {
    let Some(server) = start_server() else { return };
    let mut bun = Phone::sign_up(&server, "bun");
    let mut mochi = Phone::sign_up(&server, "mochi");
    pair(&mut bun, &mut mochi);
    bun.drive();
    mochi.sync();
    assert_eq!((bun.epoch(), mochi.epoch()), (Some(1), Some(1)), "mochi: {:?}", mochi.warnings());
    let hello = mochi.send("chat", json!({ "type": "text", "text": "hello bun" }));
    bun.sync();
    assert_eq!(bun.text(&hello).as_deref(), Some("hello bun"));
    // bun's phone and its notification token (a token moves with the phone: routes/devices.js).
    let apns = "ab".repeat(32);
    let first = bun.device.clone();
    let put_push = |phone: &Phone| phone.call("PUT", &format!("/devices/{}/push", phone.device), Some(json!({ "token": apns })));
    assert_eq!(put_push(&bun).0, 200);

    // 60 days away: the refresh is refused as run out, and the phone keeps its store.
    let ran_out = json!({ "userId": bun.account }).to_string();
    assert_eq!(http_at(server.port, "POST", "/__test/session-runs-out", Some(&ran_out), "", None).0, 200);
    let (status, answer) = http(server.port, "POST", "/auth/refresh", Some(&json!({ "refreshToken": bun.refresh }).to_string()), "", None);
    let answer: Value = serde_json::from_slice(&answer).unwrap();
    assert_eq!((status, answer["expired"].as_bool()), (401, Some(true)), "{answer}");

    // bun signs in again, the phone sending back the session that ran out; then, as the app does
    // after any sign-in, its notification token goes to the session's device.
    let previous = bun.refresh.clone();
    bun.sign_in_again(&server, Some(&previous));
    assert_eq!(put_push(&bun).0, 200);

    // mochi writes meanwhile: the push reaches bun's phone, and the message is bun's to open.
    let before = pushes(&server).len();
    let back = mochi.send("chat", json!({ "type": "text", "text": "are you back?" }));
    let to_bun: Vec<Value> = pushes(&server).into_iter().skip(before).filter(|p| p["token"] == apns.as_str()).collect();
    assert_eq!(to_bun.len(), 1, "one push to bun's phone: {to_bun:?}");
    assert_eq!(to_bun[0]["payload"]["ilov3u"]["item"], back.as_str());
    bun.sync();
    assert_eq!(bun.text(&back).as_deref(), Some("are you back?"), "bun: {:?}", bun.warnings());
    // bun's answer opens at mochi's.
    let answer = bun.send("chat", json!({ "type": "text", "text": "yes, I'm back" }));
    mochi.sync();
    assert_eq!(mochi.text(&answer).as_deref(), Some("yes, I'm back"), "mochi: {:?}", mochi.warnings());

    // The same device: no second one on bun's account.
    assert_eq!(bun.device, first);
    let (_, devices) = bun.get("/devices");
    let live: Vec<&Value> = devices["devices"].as_array().unwrap().iter().collect();
    assert_eq!(live.len(), 1, "{devices}");
    assert_eq!(live[0]["id"], first.as_str());
    assert_eq!((live[0]["certified"].as_bool(), live[0]["push"].as_bool()), (Some(true), Some(true)));
    // The refresh token of the session that ran out is used up: it can't open another.
    let (status, _) = http(server.port, "POST", "/auth/refresh", Some(&json!({ "refreshToken": previous }).to_string()), "", None);
    assert_eq!(status, 401);
}

#[test]
fn pair_then_send_edit_delete_and_view_once() {
    let Some(Space { server: _server, mut a1, mut a2, mut b1 }) = pair_and_link() else { return };

    // Send: a small item rides inline in the key message; every other device opens it.
    let id = a1.send("note", json!({ "text": "hello" }));
    b1.sync();
    a2.sync();
    assert_eq!(b1.text(&id).as_deref(), Some("hello"));
    assert_eq!(a2.text(&id).as_deref(), Some("hello"));
    assert!(!b1.engine.open_item(&id).unwrap().unwrap().mine);
    assert!(a2.engine.open_item(&id).unwrap().unwrap().mine);
    // A bigger one goes by the server (no inline copy).
    let long = "x".repeat(5000);
    let big = a1.send("letter", json!({ "text": long }));
    let log = b1.sync();
    // Phase 5b: fetched in a batch (POST /items/fetch), unless the item changes opened it first.
    assert!(log.iter().any(|(m, p, s)| m == "POST" && (p == "/items/fetch" || p == "/mls/sync") && *s == 200), "{log:?}");
    assert!(!log.iter().any(|(m, p, _)| m == "GET" && p == &format!("/items/{big}")), "never one by one: {log:?}");
    assert_eq!(b1.text(&big).map(|t| t.len()), Some(5000));

    // A report carries the key and the content as sealed: they open the server's copy.
    let reported = b1.engine.report_items(&[big.clone()]).unwrap();
    assert_eq!(reported.len(), 1);
    let (status, stored) = b1.get(&format!("/items/{big}"));
    assert_eq!(status, 200);
    let space_id = b1.engine.status().unwrap().space_id.unwrap();
    let r = &reported[0];
    let ctx = ilov3u_crypto::item::ItemContext {
        space_id,
        item_id: big.clone(),
        version: r.version,
        author_account: r.author_account.clone(),
        author_device: r.author_device.clone(),
    };
    let key: [u8; 32] = r.key.as_slice().try_into().unwrap();
    let opened = ilov3u_crypto::item::open_item(&key, &ctx, &bytes(&stored["ciphertext"]), &bytes(&stored["commitment"])).unwrap();
    assert_eq!(opened, r.plaintext);
    assert!(b1.engine.report_items(&["00000000-0000-4000-8000-000000000000".into()]).is_err());

    // Edit: a new version with a new key.
    a1.engine.edit(&id, &json!({ "text": "hello again" }).to_string(), None).unwrap();
    a1.drive();
    b1.sync();
    a2.sync();
    assert_eq!(b1.text(&id).as_deref(), Some("hello again"));
    assert_eq!(b1.engine.open_item(&id).unwrap().unwrap().version, 2);
    assert_eq!(a2.text(&id).as_deref(), Some("hello again"));
    // Only the author edits or deletes.
    assert!(b1.engine.edit(&id, "{}", None).is_err());
    assert!(b1.engine.delete(&id).is_err());

    // Delete: gone for both, a tombstone on the server.
    a2.engine.delete(&id).unwrap();
    a2.drive();
    b1.sync();
    a1.sync();
    assert_eq!(b1.state(&id).as_deref(), Some("deleted"));
    assert_eq!(a1.state(&id).as_deref(), Some("deleted"));
    assert_eq!(b1.text(&id), None);
    assert_eq!(b1.get(&format!("/items/{id}")).0, 410);

    // View-once: the recipient views it, and the server drops the ciphertext.
    let once = b1.engine.send("chat", &json!({ "type": "image", "text": "just once" }).to_string(), None, None, true).unwrap();
    b1.drive();
    a1.sync();
    a2.sync();
    assert_eq!(a1.text(&once).as_deref(), Some("just once"));
    assert!(a1.engine.open_item(&once).unwrap().unwrap().view_once);
    a1.engine.mark_viewed(&once).unwrap();
    a1.drive();
    assert_eq!(a1.state(&once).as_deref(), Some("viewed"));
    assert_eq!(a1.text(&once), None);
    assert_eq!(b1.get(&format!("/items/{once}")).0, 410);
    // The sender can't mark its own as viewed; view-once is never backed up.
    assert!(b1.engine.mark_viewed(&once).is_err());
    let (_, backups) = a1.get("/items/backups");
    assert!(!backups["backups"].as_array().unwrap().iter().any(|b| b["itemId"] == once));

    // Every device's key backup holds the items it learned.
    let (_, backups) = b1.get("/items/backups");
    assert!(backups["backups"].as_array().unwrap().iter().any(|b| b["itemId"] == big));
    for phone in [&a1, &a2, &b1] {
        assert!(phone.warnings().is_empty(), "{}: {:?}", phone.name, phone.warnings());
    }
    // The widgets' snapshot: the partner's latest letter (phase 5a: `fromPartner` is the latest signal).
    let snapshot: Value = serde_json::from_str(&b1.engine.widget_snapshot().unwrap()).unwrap();
    assert_eq!(snapshot["latestNote"]["id"], big);
}

#[test]
fn visible_at_holds_an_item_back_from_the_partner() {
    let Some(Space { server: _server, mut a1, mut a2, mut b1 }) = pair_and_link() else { return };
    // B's quiet hours would move a release that lands in them to their end: off, for an exact time.
    assert_eq!(b1.call("PATCH", "/account", Some(json!({ "quietHours": null }))).0, 200);
    let at = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).unwrap().as_secs() as i64 + 3;
    let id = a1.engine.send("letter", &json!({ "text": "open me later" }).to_string(), None, Some(at), false).unwrap();
    a1.drive();
    // The partner has the key but not the box, and doesn't ask for it before its time.
    let log = b1.sync();
    assert!(!log.iter().any(|(_, p, _)| p == &format!("/items/{id}")), "{log:?}");
    assert_eq!(b1.state(&id).as_deref(), Some("held"));
    // The server holds it back from the partner's devices.
    let (status, held) = b1.get(&format!("/items/{id}"));
    assert_eq!((status, held["error"].as_str()), (403, Some("held")));
    let (_, changes) = b1.get("/items/changes?since=0");
    let stub = changes["items"].as_array().unwrap().iter().find(|i| i["id"] == id.as_str()).cloned().unwrap();
    assert_eq!((stub["held"].as_bool(), stub.get("ciphertext")), (Some(true), None));
    assert_eq!(b1.text(&id), None);
    assert_eq!(b1.engine.open_item(&id).unwrap().unwrap().visible_at, Some(at));
    // The author's other device opens it at once.
    a2.sync();
    assert_eq!(a2.text(&id).as_deref(), Some("open me later"));
    // Until the time comes, a sync doesn't even ask.
    let log = b1.sync();
    assert!(!log.iter().any(|(_, p, _)| p == &format!("/items/{id}")), "{log:?}");
    while std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).unwrap().as_secs() as i64 <= at {
        std::thread::sleep(Duration::from_millis(250));
    }
    b1.sync();
    assert_eq!(b1.text(&id).as_deref(), Some("open me later"));
}

#[test]
fn removing_a_device() {
    let Some(Space { server: _server, mut a1, mut a2, mut b1 }) = pair_and_link() else { return };
    a1.engine.remove_device(&a2.device.clone()).unwrap();
    let log = a1.drive();
    assert!(log.iter().any(|(m, p, s)| m == "POST" && p == "/mls/commits" && *s == 200), "{log:?}");
    b1.sync();
    assert_eq!((a1.epoch(), b1.epoch()), (Some(3), Some(3)));
    assert_eq!(b1.engine.devices().unwrap().len(), 2);
    // The server signed a2 out with the commit: whatever it asks is turned away (the app then
    // finds its refresh token refused and wipes it).
    assert_eq!(a2.get("/mls/inbox").0, 401);
    a2.sync();
    // The rest carry on, and a2 hears nothing more.
    let id = b1.send("note", json!({ "text": "after the removal" }));
    a1.sync();
    assert_eq!(a1.text(&id).as_deref(), Some("after the removal"));
    assert_eq!(a2.text(&id), None);
    // B can't remove A's device.
    let a1_device = a1.device.clone();
    b1.engine.remove_device(&a1_device).unwrap();
    b1.drive();
    assert!(b1.warnings().iter().any(|w| w.contains("couldn't be made")), "{:?}", b1.warnings());
    assert_eq!(b1.engine.devices().unwrap().len(), 2);
}

#[test]
fn a_recovery_join_reads_history_from_the_backups() {
    let Some(Space { server, mut a1, a2, mut b1 }) = pair_and_link() else { return };
    // A sets up recovery: the vault, sealed with a recovery code.
    let code = Engine::new_recovery_code().unwrap();
    a1.engine.seal_vault(&code).unwrap();
    a1.drive();
    // History: from both of them, one item edited, one deleted, one view-once.
    let kept = a1.send("note", json!({ "text": "kept" }));
    let edited = b1.send("note", json!({ "text": "first" }));
    b1.engine.edit(&edited, &json!({ "text": "second" }).to_string(), None).unwrap();
    b1.drive();
    let deleted = a1.send("note", json!({ "text": "deleted" }));
    let once = b1.engine.send("chat", &json!({ "type": "image", "text": "once" }).to_string(), None, None, true).unwrap();
    b1.drive();
    a1.sync();
    a1.engine.delete(&deleted).unwrap();
    a1.drive();
    assert_eq!(a1.text(&edited).as_deref(), Some("second"));

    // Both of A's phones are lost. A new one: the code opens the vault, the device joins by
    // external commit, and reads the history from A's key backup.
    let a1_device = a1.device.clone();
    let a2_device = a2.device.clone();
    let account = a1.account.clone();
    drop(a1);
    drop(a2);
    let mut a3 = Phone::new(&server, "a3", Some(&account));
    let account = a3.account.clone();
    let device = a3.device.clone();
    a3.engine.join_with_recovery(&account, &code, &device).unwrap();
    let log = a3.drive();
    assert!(log.iter().any(|(m, p, s)| m == "POST" && p == "/mls/commits" && *s == 200), "{log:?}");
    assert!(a3.engine.account_secrets().is_some());
    assert!(a3.engine.status().unwrap().joined, "{:?}", a3.warnings());
    assert!(a3.engine.status().unwrap().verified, "the vault carries 'verified'");
    assert_eq!(a3.text(&kept).as_deref(), Some("kept"));
    assert_eq!(a3.text(&edited).as_deref(), Some("second"));
    assert_eq!(a3.engine.open_item(&edited).unwrap().unwrap().version, 2);
    assert!(a3.engine.open_item(&deleted).unwrap().is_none(), "deleted items aren't in the backup");
    assert!(a3.engine.open_item(&once).unwrap().is_none(), "view-once items never are");
    // The safety code didn't change.
    b1.sync();
    assert_eq!(a3.engine.safety_code().unwrap(), b1.engine.safety_code().unwrap());
    // The new phone removes the lost ones; the two carry on.
    a3.engine.remove_device(&a1_device).unwrap();
    a3.drive();
    a3.engine.remove_device(&a2_device).unwrap();
    a3.drive();
    b1.sync();
    assert_eq!(b1.engine.devices().unwrap().len(), 2);
    let id = b1.send("note", json!({ "text": "welcome back" }));
    a3.sync();
    assert_eq!(a3.text(&id).as_deref(), Some("welcome back"));
    assert!(b1.warnings().is_empty(), "{:?}", b1.warnings());
}

#[test]
fn a_commit_race_is_settled_by_the_409() {
    let Some(Space { server: _server, mut a1, mut a2, mut b1 }) = pair_and_link() else { return };
    // a1 and b1 both commit an update in epoch 2.
    a1.engine.update_keys().unwrap();
    b1.engine.update_keys().unwrap();
    let from_a = a1.engine.next_requests().unwrap();
    let from_b = b1.engine.next_requests().unwrap();
    let commit = |reqs: &[ilov3u_core::HttpRequest]| reqs.iter().find(|r| r.path == "/mls/commits").cloned().unwrap();
    let (ca, cb) = (commit(&from_a), commit(&from_b));
    // a1's arrives first and wins; b1's gets the 409.
    let (sa, body_a) = http(a1.port, &ca.method, &ca.path, ca.body.as_deref(), &a1.token, Some(&a1.device));
    let (sb, body_b) = http(b1.port, &cb.method, &cb.path, cb.body.as_deref(), &b1.token, Some(&b1.device));
    assert_eq!((sa, sb), (200, 409));
    a1.engine.handle_response(ca.id, sa, &body_a).unwrap();
    b1.engine.handle_response(cb.id, sb, &body_b).unwrap();
    // b1 processes the winner, then tries again in epoch 3, and wins that one.
    let log = b1.drive();
    let commits: Vec<u16> = log.iter().filter(|(_, p, _)| p == "/mls/commits").map(|(_, _, s)| *s).collect();
    assert_eq!(commits, [200], "{log:?}");
    a1.drive();
    a1.sync();
    a2.sync();
    assert_eq!((a1.epoch(), a2.epoch(), b1.epoch()), (Some(4), Some(4), Some(4)));
    // And they still talk, both ways.
    let to_b = a1.send("note", json!({ "text": "after the race" }));
    b1.sync();
    assert_eq!(b1.text(&to_b).as_deref(), Some("after the race"));
    let to_a = b1.send("note", json!({ "text": "same epoch" }));
    a1.sync();
    a2.sync();
    assert_eq!(a1.text(&to_a).as_deref(), Some("same epoch"));
    assert_eq!(a2.text(&to_a).as_deref(), Some("same epoch"));
    for phone in [&a1, &a2, &b1] {
        assert!(phone.warnings().is_empty(), "{}: {:?}", phone.name, phone.warnings());
    }
}

#[test]
fn leaving_closes_the_space_for_both_and_a_reopen_starts_a_new_group() {
    let Some(Space { server: _server, mut a1, mut a2, mut b1 }) = pair_and_link() else { return };
    let before = b1.send("note", json!({ "text": "before" }));
    a1.sync();
    a2.sync();
    assert_eq!(a2.text(&before).as_deref(), Some("before"));

    // A leaves: the final message, then the server closes the space for both.
    a1.engine.close(false).unwrap();
    let log = a1.drive();
    assert!(log.iter().any(|(m, p, s)| m == "POST" && p == "/space/leave" && *s == 200), "{log:?}");
    assert!(a1.engine.status().unwrap().closed);
    let (_, space) = b1.get("/space");
    assert_eq!(space["space"]["status"], "closing");
    // B's phone and A's other phone read the final message and close too, keeping what they opened.
    b1.sync();
    a2.sync();
    for phone in [&a1, &a2, &b1] {
        let status = phone.engine.status().unwrap();
        assert!(status.closed && !status.joined && status.epoch.is_none(), "{}: {status:?}", phone.name);
    }
    assert_eq!(b1.text(&before).as_deref(), Some("before"), "what was opened stays, read-only");
    assert_eq!(a2.text(&before).as_deref(), Some("before"));
    assert!(b1.engine.send("note", &json!({ "text": "after" }).to_string(), None, None, false).is_err(), "nothing new");

    // A asks to reopen within the 7 days; B accepts, and B's phone founds the new group.
    assert_eq!(a1.call("POST", "/space/reopen", None).0, 200);
    assert_eq!(b1.call("POST", "/space/reopen/accept", None).0, 200);
    b1.engine.reopen().unwrap();
    let log = b1.drive();
    assert!(log.iter().any(|(m, p, s)| m == "POST" && p == "/mls/commits" && *s == 200), "{log:?}");
    a1.sync();
    a2.sync();
    assert_eq!((a1.epoch(), a2.epoch(), b1.epoch()), (Some(1), Some(1), Some(1)), "a1 warnings: {:?}", a1.warnings());
    let again = a1.send("note", json!({ "text": "again" }));
    b1.sync();
    a2.sync();
    assert_eq!(b1.text(&again).as_deref(), Some("again"));
    assert_eq!(a2.text(&again).as_deref(), Some("again"));
    assert_eq!(b1.text(&before).as_deref(), Some("before"));
}

/// The pushes sent to one device since `from`.
fn pushes_to(server: &Server, device: &str, from: usize) -> Vec<Value> {
    pushes(server).into_iter().skip(from).filter(|p| p["deviceId"] == device).collect()
}

#[test]
fn content_pushes_carry_no_words_and_open_in_the_notification_extension() {
    let Some(Space { server, mut a1, a2, mut b1 }) = pair_and_link() else { return };
    let mut nse = b1.extension();
    nse.set_partner_name("Sam").unwrap();
    let words = "meet me by the lighthouse at nine";

    // A chat message: one push, to the partner's device only, with the key message and the small
    // sealed item in it. The extension opens it without the network.
    let before = pushes(&server).len();
    let id = a1.send("chat", json!({ "type": "text", "text": words }));
    let all: Vec<Value> = pushes(&server).into_iter().skip(before).collect();
    assert_eq!(all.len(), 1, "{all:?}");
    assert_eq!(all[0]["deviceId"], b1.device.as_str(), "not a1's own other device, not a2");
    assert!(all.iter().all(|p| p["deviceId"] != a2.device.as_str()));
    let payload = &all[0]["payload"];
    let text = payload.to_string();
    for word in ["lighthouse", "meet me", "chat", "Sam"] {
        assert!(!text.contains(word), "the push carries no words: {word}");
    }
    assert_eq!(payload["aps"]["alert"]["body"], "something new ♡");
    assert_eq!(payload["aps"]["mutable-content"], 1);
    assert_eq!(payload["ilov3u"]["item"], id.as_str());
    assert!(!payload["ilov3u"]["messages"].as_array().unwrap().is_empty());
    assert!(text.len() <= 4096);
    let started = Instant::now();
    let (r, made) = b1.on_push(&mut nse, payload);
    assert!(made.is_empty(), "no fetch: {made:?}");
    assert!(r.opened && !r.needs_fetch, "{r:?}");
    assert_eq!(r.presentation.title.as_deref(), Some("Sam"));
    assert_eq!(r.presentation.body, words);
    assert_eq!(r.presentation.category.as_deref(), Some("CHAT"));
    assert_eq!(r.presentation.thread.as_deref(), Some("chat"));
    eprintln!("handle_push opened a chat message in {:?}", started.elapsed());
    // Saved: the app finds it open without opening it again, and the widget sees it.
    assert_eq!(b1.text(&id).as_deref(), Some(words));
    assert_eq!(nse.notified().unwrap().last().unwrap().item_id, id);
    let snapshot: Value = serde_json::from_str(&nse.widget_snapshot().unwrap()).unwrap();
    assert_eq!(snapshot["unread"], 1, "the badge counts it");
    // The same push again (iOS can deliver twice): nothing processed twice, still open.
    let (again, _) = b1.on_push(&mut nse, payload);
    assert_eq!((again.processed, again.opened), (0, true));

    // The open app's island (request 498) reads the same words; a person's own item has none.
    let w = b1.engine.words(&id).unwrap().expect("words for the partner's message");
    assert_eq!((w.presentation.title.as_deref(), w.presentation.body.as_str(), w.locked), (Some("Sam"), words, false));
    assert!(a1.engine.words(&id).unwrap().is_none());

    // A signal: its own words, sound and buttons.
    let before = pushes(&server).len();
    let hug = a1.send("signal", json!({ "signal": "hug" }));
    let push = pushes_to(&server, &b1.device, before).pop().expect("a push for the signal");
    let (r, _) = b1.on_push(&mut nse, &push["payload"]);
    assert_eq!(r.item_id.as_deref(), Some(hug.as_str()));
    assert_eq!(r.presentation.title.as_deref(), Some("Sam sent you a big hug 🤗"));
    assert_eq!(r.presentation.sound.as_deref(), Some("SignalsWidget-hug.caf"));
    assert_eq!(r.presentation.category.as_deref(), Some("TAP_HUG"));
    let snapshot: Value = serde_json::from_str(&nse.widget_snapshot().unwrap()).unwrap();
    assert_eq!(snapshot["fromPartner"]["signal"], "hug");

    // A reply to one of b1's own messages: its subtitle quotes the start of it (NOTIFICATIONS.md
    // section 2.1), read from b1's own store; a photo's words and category are its own.
    let mine = b1.send("chat", json!({ "type": "text", "text": "see you at the station at six, ok?" }));
    let before = pushes(&server).len();
    a1.send("chat", json!({ "type": "text", "text": "yes", "replyTo": mine }));
    let push = pushes_to(&server, &b1.device, before).pop().expect("a push for the reply");
    let (r, _) = b1.on_push(&mut nse, &push["payload"]);
    assert_eq!(r.presentation.body, "yes");
    assert_eq!(r.subtitle.as_deref(), Some("replying to \"see you at the station at six,…\""));
    let before = pushes(&server).len();
    a1.send("chat", json!({ "type": "text", "text": "and a new thought" }));
    let push = pushes_to(&server, &b1.device, before).pop().unwrap();
    assert_eq!(b1.on_push(&mut nse, &push["payload"]).0.subtitle, None, "not a reply");

    // A long note: too big to ride inline, so the push has the key but not the item: one fetch.
    let before = pushes(&server).len();
    let long = "a long note. ".repeat(400);
    let note = a1.send("note", json!({ "title": "for later", "text": long }));
    let push = pushes_to(&server, &b1.device, before).pop().expect("a push for the note");
    assert!(push["payload"]["ilov3u"].get("sealed").is_none());
    let (r, made) = b1.on_push(&mut nse, &push["payload"]);
    // lists/100 A1: small items are 544 bytes now, so the waiting messages outgrow the 4 KB push
    // sooner and an earlier push read the inbox; its acknowledgement rides along with this fetch.
    let (acks, fetches): (Vec<_>, Vec<_>) = made.iter().partition(|m| *m == "POST /mls/inbox/ack");
    assert_eq!(fetches, vec![&format!("GET /items/{note}")], "{made:?}");
    assert!(acks.len() <= 1, "{made:?}");
    assert!(r.opened, "{r:?}");
    assert_eq!(r.presentation.picture.as_deref(), Some("envelope"));
    assert_eq!(r.presentation.title.as_deref(), Some("for later"));

    // A push that carried only the ids (the messages didn't fit): one inbox fetch opens it.
    let before = pushes(&server).len();
    let small = a1.send("chat", json!({ "type": "text", "text": "and the ids alone" }));
    let mut push = pushes_to(&server, &b1.device, before).pop().unwrap()["payload"].clone();
    push["ilov3u"].as_object_mut().unwrap().remove("messages");
    push["ilov3u"].as_object_mut().unwrap().remove("sealed");
    let (r, made) = b1.on_push(&mut nse, &push);
    assert_eq!(made.first().map(String::as_str), Some("GET /mls/inbox"), "{made:?}");
    assert_eq!(made.iter().filter(|m| m.starts_with("GET /mls/inbox")).count(), 1, "one inbox fetch: {made:?}");
    assert!(r.opened, "{r:?}");
    assert_eq!(r.item_id.as_deref(), Some(small.as_str()));

    // Locked notifications: still processed and opened, shown as the fallback, widgets neutral.
    nse.set_locked_notifications(true).unwrap();
    let before = pushes(&server).len();
    let hidden = a1.send("chat", json!({ "type": "text", "text": "not on the lock screen" }));
    let push = pushes_to(&server, &b1.device, before).pop().unwrap();
    let (r, _) = b1.on_push(&mut nse, &push["payload"]);
    assert!(r.opened && r.locked);
    assert_eq!((r.presentation.title.as_deref(), r.presentation.body.as_str(), r.text.as_deref()), (None, "something new ♡", None));
    assert_eq!(b1.text(&hidden).as_deref(), Some("not on the lock screen"), "the app still reads it");
    let w = nse.words(&hidden).unwrap().expect("neutral words");
    assert_eq!((w.presentation.title.as_deref(), w.presentation.body.as_str(), w.locked), (None, "something new ♡", true));
    let snapshot: Value = serde_json::from_str(&nse.widget_snapshot().unwrap()).unwrap();
    assert_eq!((snapshot["locked"].as_bool(), snapshot["fromPartner"].get("text")), (Some(true), None));
    nse.set_locked_notifications(false).unwrap();

    // An item from another space (one left long ago) changes nothing.
    let mut stray = push["payload"].clone();
    stray["ilov3u"]["space"] = json!("00000000-0000-4000-8000-000000000000");
    let (r, _) = b1.on_push(&mut nse, &stray);
    assert_eq!((r.opened, r.processed, r.presentation.body.as_str()), (false, 0, "something new ♡"));
}

#[test]
fn a_held_item_is_pushed_when_its_time_comes() {
    let Some(Space { server, mut a1, a2: _a2, b1 }) = pair_and_link() else { return };
    let mut nse = b1.extension();
    // B's quiet hours off (by default 22:00 to 08:00 would move the release to their end).
    assert_eq!(b1.call("PATCH", "/account", Some(json!({ "quietHours": null }))).0, 200);
    let before = pushes(&server).len();
    let at = (std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).unwrap().as_secs() + 3) as i64;
    let id = a1.engine.send("note", &json!({ "text": "later ♡" }).to_string(), None, Some(at), false).unwrap();
    a1.drive();
    assert!(pushes_to(&server, &b1.device, before).is_empty(), "nothing while it's held");
    let started = Instant::now();
    let push = loop {
        if let Some(p) = pushes_to(&server, &b1.device, before).pop() {
            break p;
        }
        assert!(started.elapsed() < Duration::from_secs(15), "pushed when its time came");
        std::thread::sleep(Duration::from_millis(200));
    };
    assert!(push["at"].as_u64().unwrap() / 1000 >= at as u64, "not before its time");
    assert_eq!(push["payload"]["ilov3u"]["item"], id.as_str());
    let (r, made) = b1.on_push(&mut nse, &push["payload"]);
    assert!(r.opened, "{r:?} {made:?}");
    assert_eq!(r.presentation.body, "later ♡");
    // 2l: the writer's devices hear it went ("delivered", wordless on the server), and the writer's
    // own extension words it from the note it holds; no fetch, nothing sealed in the push.
    let started = Instant::now();
    let told = loop {
        if let Some(p) = pushes_to(&server, &a1.device, before).into_iter().find(|p| p["payload"]["ilov3u"]["delivered"] == true) {
            break p;
        }
        assert!(started.elapsed() < Duration::from_secs(10), "the writer hears it went");
        std::thread::sleep(Duration::from_millis(200));
    };
    assert_eq!(told["payload"]["ilov3u"]["item"], id.as_str());
    assert_eq!(told["payload"]["aps"]["alert"]["body"], "something new ♡");
    assert!(told["payload"]["ilov3u"].get("sealed").is_none());
    let mut a_nse = a1.extension();
    a_nse.set_partner_name("Robin").unwrap();
    let (mine, made) = a1.on_push(&mut a_nse, &told["payload"]);
    assert!(mine.opened && made.is_empty(), "{mine:?} {made:?}");
    assert_eq!(mine.presentation.category.as_deref(), Some("DELIVERED"));
    assert!(mine.presentation.body.contains("Robin") || mine.presentation.title.as_deref().unwrap_or("").contains("Robin"), "{mine:?}");
    // A delivery of an item this phone didn't write reads as the neutral words.
    let mut b_again = b1.extension();
    let (theirs, _) = b1.on_push(&mut b_again, &json!({ "ilov3u": { "v": 1, "item": id, "delivered": true } }));
    assert_eq!(theirs.presentation.body, "something new ♡");
}

/// ENCRYPTION.md §4, decision 3: B loses their phone and their recovery key and starts over. Both
/// phones show the safety-code change; nothing is offered until the two check each other again;
/// then A's device restores B's place in the space and hands the item keys over MLS, and B's new
/// phone backs them up under its new backup key.
#[test]
fn a_partner_assisted_restore_after_starting_over() {
    let Some(Space { server, mut a1, mut a2, mut b1 }) = pair_and_link() else { return };
    let from_a = a1.send("note", json!({ "text": "from a, before" }));
    let from_b = b1.send("note", json!({ "text": "from b, before" }));
    let once = b1.engine.send("chat", &json!({ "type": "image", "text": "just once" }).to_string(), None, None, true).unwrap();
    b1.drive();
    a1.sync();
    a2.sync();
    assert_eq!(a1.text(&from_b).as_deref(), Some("from b, before"));
    let old_code = a1.engine.safety_code().unwrap();

    // B starts over on a new phone: a new account key; b1 is signed out with the old one.
    let b_account = b1.account.clone();
    let mut b2 = Phone::new(&server, "b2", Some(&b_account));
    // Without a fresh sign-in the server refuses (QC 10); with one, it goes through.
    let (refused, _) = b2.call("PUT", "/mls/account-key", Some(json!({ "accountKey": b64::encode(&[7u8; 32]), "startOver": true })));
    assert_eq!(refused, 401);
    b2.fresh_sign_in();
    b2.engine.start_over(&b_account, Engine::create_account_key().unwrap(), &b2.device.clone()).unwrap();
    let log = b2.drive();
    assert!(log.iter().all(|(_, _, s)| *s < 300), "{log:?}");
    let s = b2.engine.status().unwrap();
    assert!(s.restoring && s.safety_changed && !s.joined && !s.verified, "{s:?}");
    assert_eq!(b1.get("/mls/inbox").0, 401, "the old phone is signed out");
    assert_eq!(b2.get("/items/backups").1["backups"].as_array().map(Vec::len), Some(0), "the old key backups are gone");
    assert_eq!(b2.get("/mls/vault").0, 404, "and the old vault");

    // A's phones notice the changed key: the safety-code change and its banner.
    a1.sync();
    a2.sync();
    for a in [&a1, &a2] {
        let s = a.engine.status().unwrap();
        assert!(s.safety_changed && !s.verified && !s.can_help_restore, "{}: {s:?}", a.name);
        assert!(s.notices.iter().any(|n| n.contains("safety code changed")), "{:?}", s.notices);
    }
    let new_code = a1.engine.safety_code().unwrap();
    assert_ne!(new_code, old_code);
    assert_eq!(new_code, b2.engine.safety_code().unwrap(), "the same new code on both phones");

    // Nothing is offered without the check.
    let refused = a1.engine.help_restore();
    assert!(matches!(refused, Err(ilov3u_core::CoreError::NotAllowed(m)) if m.contains("safety code")), "{refused:?}");
    a1.drive();
    assert_eq!(b2.engine.status().unwrap().joined, false);

    // A checks B's new code; the restore goes through.
    assert_eq!(a1.engine.verify_scan(&b2.engine.safety_qr().unwrap()).unwrap(), ScanOutcome::Match);
    let s = a1.engine.status().unwrap();
    assert!(s.verified && s.can_help_restore && !s.safety_changed, "{s:?}");
    a1.engine.help_restore().unwrap();
    let log = a1.drive();
    assert!(log.iter().any(|(m, p, s)| m == "POST" && p == "/mls/commits" && *s == 200), "{log:?}");
    assert!(!a1.engine.status().unwrap().can_help_restore);

    // B's new phone holds the Welcome until B checks A's code too.
    b2.sync();
    let s = b2.engine.status().unwrap();
    assert!(!s.joined && s.restoring && s.safety_changed, "{s:?}");
    assert!(s.notices.iter().any(|n| n.contains("check their safety code")), "{:?}", s.notices);
    assert!(b2.engine.items().unwrap().is_empty());
    assert_eq!(b2.engine.verify_scan(&a1.engine.safety_qr().unwrap()).unwrap(), ScanOutcome::Match);
    b2.drive();
    b2.sync();
    let s = b2.engine.status().unwrap();
    assert!(s.joined && !s.restoring && !s.safety_changed && s.verified && s.verified_by_partner, "{s:?} {:?}", b2.warnings());
    assert!(b2.warnings().is_empty(), "{:?}", b2.warnings());

    // B's history is back (not the view-once photo), and backed up under the new backup key.
    assert_eq!(b2.text(&from_a).as_deref(), Some("from a, before"));
    assert_eq!(b2.text(&from_b).as_deref(), Some("from b, before"));
    assert!(b2.engine.open_item(&from_b).unwrap().unwrap().mine);
    assert!(b2.engine.open_item(&once).unwrap().is_none());
    let backups = b2.get("/items/backups").1;
    let mut ids: Vec<&str> = backups["backups"].as_array().unwrap().iter().map(|b| b["itemId"].as_str().unwrap()).collect();
    ids.sort();
    let mut want = vec![from_a.as_str(), from_b.as_str()];
    want.sort();
    assert_eq!(ids, want);

    // A hears B's check; A's other phone follows the restore its own device made.
    a1.sync();
    a2.sync();
    for a in [&a1, &a2] {
        let s = a.engine.status().unwrap();
        assert!(s.verified && !s.safety_changed && !s.can_help_restore, "{}: {s:?}", a.name);
    }
    assert!(a1.engine.status().unwrap().verified_by_partner);
    assert_eq!(a2.engine.safety_code().unwrap(), new_code);
    let devices: Vec<String> = a2.engine.devices().unwrap().into_iter().filter(|d| !d.mine).map(|d| d.device_id).collect();
    assert_eq!(devices, [b2.device.clone()]);

    // And everyone talks again; the old phone reads nothing new.
    let after = b2.send("note", json!({ "text": "back again" }));
    a1.sync();
    a2.sync();
    assert_eq!((a1.text(&after).as_deref(), a2.text(&after).as_deref()), (Some("back again"), Some("back again")));
    let reply = a2.send("note", json!({ "text": "welcome back" }));
    b2.sync();
    assert_eq!(b2.text(&reply).as_deref(), Some("welcome back"));
    assert!(b1.engine.open_item(&after).unwrap().is_none());
    for p in [&a1, &a2, &b2] {
        assert!(p.warnings().is_empty(), "{}: {:?}", p.name, p.warnings());
    }
}

/// QC F2: a `Keys` message never chooses an item's author. Outside a restore nobody's are taken;
/// during one only the committer's are, only for the space's two people, and an item whose
/// server-recorded author isn't the one the list names is refused, never opened as "mine". The
/// partner here runs a modified client (the `test-hooks` feature).
#[test]
fn a_forged_keys_message_never_chooses_an_items_author() {
    let Some(Space { server, mut a1, mut a2, mut b1 }) = pair_and_link() else { return };
    let b_account = b1.account.clone();
    let a_account = a1.account.clone();
    let forged_keys = |id: &str, aa: &str, ad: &str| {
        json!({ "t": "keys", "items": [{ "id": id, "v": 9, "k": b64::encode(&[7u8; 32]), "aa": aa, "ad": ad }] }).to_string()
    };

    // 1. No restore going on: A's forged list naming B as the author of A's item is refused.
    let x = a1.send("note", json!({ "text": "from a" }));
    b1.sync();
    a1.engine.test_send_app_message(&forged_keys(&x, &b_account, &b1.device.clone())).unwrap();
    a1.drive();
    b1.sync();
    assert!(b1.warnings().iter().any(|w| w.contains("didn't restore this device")), "{:?}", b1.warnings());
    let seen = b1.engine.open_item(&x).unwrap().unwrap();
    assert!(!seen.mine && seen.version == 1, "{seen:?}");
    assert_eq!(b1.text(&x).as_deref(), Some("from a"));

    // 2. B starts over; before helping, A plants an item sealed as if B wrote it (the server
    //    records A as its uploader), and one naming an account outside the space.
    let before = a1.send("note", json!({ "text": "a real one" }));
    let mut b2 = Phone::new(&server, "b2", Some(&b_account));
    b2.fresh_sign_in();
    b2.engine.start_over(&b_account, Engine::create_account_key().unwrap(), &b2.device.clone()).unwrap();
    b2.drive();
    a1.sync();
    let planted = a1.engine.test_send_as("note", &json!({ "text": "I never wrote this" }).to_string(), &b_account, &b1.device.clone()).unwrap();
    let outsider = a1.engine.test_send_as("note", &json!({ "text": "nobody's" }).to_string(), "00000000-0000-4000-8000-000000000000", "dev-x").unwrap();
    a1.drive();
    assert_eq!(a1.engine.verify_scan(&b2.engine.safety_qr().unwrap()).unwrap(), ScanOutcome::Match);
    a1.engine.help_restore().unwrap();
    a1.drive();
    b2.sync();
    assert_eq!(b2.engine.verify_scan(&a1.engine.safety_qr().unwrap()).unwrap(), ScanOutcome::Match);
    b2.drive();
    b2.sync();
    b2.sync();
    assert!(b2.engine.status().unwrap().joined);
    // The real history opens; the planted item doesn't, as B's or at all.
    assert_eq!(b2.text(&before).as_deref(), Some("a real one"));
    assert!(!b2.engine.open_item(&before).unwrap().unwrap().mine);
    let warnings = b2.warnings();
    assert_eq!(b2.text(&planted), None, "{warnings:?}");
    assert!(b2.engine.items().unwrap().iter().all(|i| !(i.id == planted && i.mine && i.body.is_some())), "never opened as B's");
    assert!(warnings.iter().any(|w| w.contains(&planted) && w.contains("doesn't match the server's record")), "{warnings:?}");
    assert!(warnings.iter().any(|w| w.contains("author outside the space")), "{warnings:?}");
    assert!(b2.engine.open_item(&outsider).unwrap().is_none());

    // 3. The restore is over (the committer said Verified): its device's later lists are refused,
    //    and A's other phone, which didn't commit the restore, never had a say.
    let later = a1.send("note", json!({ "text": "after the restore" }));
    b2.sync();
    a2.sync();
    for (phone, who) in [(&mut a1, "a1"), (&mut a2, "a2")] {
        phone.engine.test_send_app_message(&forged_keys(&later, &b_account, "dev-y")).unwrap();
        phone.drive();
        let _ = who;
    }
    b2.sync();
    let refusals = b2.warnings().iter().filter(|w| w.contains("didn't restore this device")).count();
    assert_eq!(refusals, 2, "{:?}", b2.warnings());
    let opened = b2.engine.open_item(&later).unwrap().unwrap();
    assert!(!opened.mine && opened.version == 1 && b2.text(&later).as_deref() == Some("after the restore"));
    let _ = a_account;
}

/// Restores B with A's help, after A has sealed a vault with `code` (once `verified_first`, else
/// after B's key changed and before A checked it). Returns A's recovered phone and B's new one.
fn recover_after_a_restore(verified_first: bool) -> Option<(Server, Phone, Phone)> {
    let Space { server, mut a1, a2, b1 } = pair_and_link()?;
    let code = Engine::new_recovery_code().unwrap();
    let b_account = b1.account.clone();
    if verified_first {
        assert!(a1.engine.status().unwrap().verified);
        a1.engine.seal_vault(&code).unwrap();
        a1.drive();
    }
    let mut b2 = Phone::new(&server, "b2", Some(&b_account));
    b2.fresh_sign_in();
    b2.engine.start_over(&b_account, Engine::create_account_key().unwrap(), &b2.device.clone()).unwrap();
    b2.drive();
    a1.sync();
    if !verified_first {
        assert!(!a1.engine.status().unwrap().verified);
        a1.engine.seal_vault(&code).unwrap();
        a1.drive();
    }
    assert_eq!(a1.engine.verify_scan(&b2.engine.safety_qr().unwrap()).unwrap(), ScanOutcome::Match);
    a1.engine.help_restore().unwrap();
    a1.drive();
    b2.sync();
    assert_eq!(b2.engine.verify_scan(&a1.engine.safety_qr().unwrap()).unwrap(), ScanOutcome::Match);
    b2.drive();
    b2.sync();
    assert!(b2.engine.status().unwrap().joined);
    // Both of A's phones are lost; the recovery code brings A back on a third.
    let account = a1.account.clone();
    drop(a1);
    drop(a2);
    drop(b1);
    let mut a3 = Phone::new(&server, "a3", Some(&account));
    let device = a3.device.clone();
    a3.engine.join_with_recovery(&account, &code, &device).unwrap();
    a3.drive();
    assert!(a3.engine.status().unwrap().joined, "{:?}", a3.warnings());
    Some((server, a3, b2))
}

/// QC F6: the vault pinned a partner key this person had checked, and the recovery join finds
/// another (B started over and was restored since). Nothing is sent until the new code is checked.
#[test]
fn a_recovery_join_holds_sends_when_a_checked_partner_key_changed() {
    let Some((_server, mut a3, mut b2)) = recover_after_a_restore(true) else { return };
    let s = a3.engine.status().unwrap();
    assert!(s.sends_held && s.safety_changed && !s.verified, "{s:?}");
    assert!(s.warnings.iter().any(|w| w.contains("isn't the one you checked")), "{:?}", s.warnings);
    let refused = a3.engine.send("note", &json!({ "text": "too soon" }).to_string(), None, None, false);
    assert!(matches!(&refused, Err(ilov3u_core::CoreError::NotAllowed(m)) if m.contains("safety code")), "{refused:?}");
    // Reading still works: B's message arrives (once B's phone has seen A's join).
    b2.sync();
    let from_b = b2.send("note", json!({ "text": "are you there?" }));
    a3.sync();
    assert_eq!(a3.text(&from_b).as_deref(), Some("are you there?"));
    // Checked together again: sends go.
    assert_eq!(a3.engine.verify_scan(&b2.engine.safety_qr().unwrap()).unwrap(), ScanOutcome::Match);
    let s = a3.engine.status().unwrap();
    assert!(!s.sends_held && s.verified, "{s:?}");
    let back = a3.send("note", json!({ "text": "here now" }));
    b2.sync();
    assert_eq!(b2.text(&back).as_deref(), Some("here now"));
}

/// The same change, but the vault's pin had never been checked: the banner, and sends go on.
#[test]
fn a_recovery_join_with_an_unchecked_pin_shows_the_banner_only() {
    let Some((_server, mut a3, mut b2)) = recover_after_a_restore(false) else { return };
    let s = a3.engine.status().unwrap();
    assert!(!s.sends_held && s.safety_changed && !s.verified, "{s:?}");
    assert!(s.notices.iter().any(|n| n.contains("changed since you saved your recovery key")), "{:?}", s.notices);
    let sent = a3.send("note", json!({ "text": "still sends" }));
    b2.sync();
    assert_eq!(b2.text(&sent).as_deref(), Some("still sends"));
}

/// ENCRYPTION.md §6, one path end to end: a signal from a widget button, sealed and sent by the
/// core in the widget's own process (no account keys, the device's narrow extension key, only its
/// own item's requests), to the partner's notification extension and widget.
#[test]
fn a_widget_signal_goes_through_the_core_in_the_widget_process() {
    let Some(Space { server, mut a1, a2: _a2, b1 }) = pair_and_link() else { return };
    let (status, made) = a1.call("POST", &format!("/devices/{}/extension-key", a1.device), None);
    assert_eq!(status, 201, "{made}");
    let key = made["key"].as_str().expect("an extension key").to_owned();
    assert!(key.starts_with("ilu_"));
    // Something else waits in the outbox (the app's next sync): the widget leaves it alone.
    a1.engine.sync().unwrap();
    let waiting = a1.engine.status().unwrap().pending_requests;
    assert!(waiting > 0);

    let mut widget = a1.extension();
    let before = pushes(&server).len();
    let started = Instant::now();
    let id = widget.send("signal", &json!({ "signal": "hug" }).to_string(), None, None, false).unwrap();
    let mut sent = Vec::new();
    for _ in 0..4 {
        let requests = widget.send_requests(&id).unwrap();
        if requests.is_empty() {
            break;
        }
        for r in requests {
            let (status, body) = http(server.port, &r.method, &r.path, r.body.as_deref(), &key, Some(&a1.device));
            sent.push(format!("{} {} {status}", r.method, r.path));
            widget.handle_response(r.id, status, &body).unwrap();
        }
    }
    eprintln!("the widget's signal went in {:?}: {sent:?}", started.elapsed());
    assert_eq!(sent, ["POST /mls/send 200"]);
    // The extension key still opens nothing else of the app's.
    assert_eq!(http(server.port, "POST", "/mls/commits", Some("{}"), &key, Some(&a1.device)).0, 401);
    assert_eq!(http(server.port, "GET", "/items/backups", None, &key, Some(&a1.device)).0, 401);

    // The partner's notification extension words it; their widget shows it.
    let push = pushes_to(&server, &b1.device, before).pop().expect("a push for the widget's signal");
    assert_eq!(push["payload"]["aps"]["alert"]["body"], "something new ♡");
    let mut nse = b1.extension();
    nse.set_partner_name("Sam").unwrap();
    let (r, fetched) = b1.on_push(&mut nse, &push["payload"]);
    assert!(fetched.is_empty() && r.opened, "{r:?} {fetched:?}");
    assert_eq!(r.presentation.title.as_deref(), Some("Sam sent you a big hug 🤗"));
    let b_widget = b1.extension();
    let snapshot: Value = serde_json::from_str(&b_widget.widget_snapshot().unwrap()).unwrap();
    assert_eq!((snapshot["fromPartner"]["signal"].as_str(), snapshot["partnerName"].as_str()), (Some("hug"), Some("Sam")));
    // The sender's own widget shows it as theirs; the app backs its key up later (the widget has
    // no backup key), and runs what it left.
    let mine: Value = serde_json::from_str(&widget.widget_snapshot().unwrap()).unwrap();
    assert_eq!(mine["fromMe"]["signal"], "hug");
    a1.engine.sync().unwrap();
    let log = a1.drive();
    assert!(log.iter().any(|(m, p, s)| m == "POST" && p == "/mls/sync" && *s == 200), "{log:?}");
    let (_, backups) = a1.get("/items/backups");
    assert!(backups["backups"].as_array().unwrap().iter().any(|b| b["itemId"] == json!(id)), "the widget's signal backed up: {backups}");
    assert!(a1.warnings().is_empty(), "{:?}", a1.warnings());
}

// ---------- Phase 4a: notes, letters and the jar as items ----------

fn now_secs() -> i64 {
    std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).unwrap().as_secs() as i64
}

fn wait_past(at: i64) {
    while now_secs() <= at {
        std::thread::sleep(Duration::from_millis(250));
    }
}

/// The content push for `item` to `device` (after push number `from`), waiting up to 15 s for it.
fn push_for(server: &Server, device: &str, from: usize, item: &str) -> Value {
    let started = Instant::now();
    loop {
        if let Some(p) = pushes_to(server, device, from).into_iter().find(|p| p["payload"]["ilov3u"]["item"] == item) {
            return p;
        }
        assert!(started.elapsed() < Duration::from_secs(15), "no push for {item}");
        std::thread::sleep(Duration::from_millis(200));
    }
}

/// The live children of `parent` on this phone: (kind, author is me, body).
fn children(phone: &Phone, parent: &str) -> Vec<(String, bool, Value)> {
    phone
        .engine
        .items()
        .unwrap()
        .into_iter()
        .filter(|i| i.state == "open" && matches!(i.kind.as_deref(), Some("reaction") | Some("opened")))
        .filter_map(|i| {
            let body: Value = serde_json::from_str(i.body.as_deref()?).ok()?;
            (body["parent"] == parent).then(|| (i.kind.clone().unwrap(), i.mine, body))
        })
        .collect()
}

fn jar(phone: &Phone) -> Value {
    serde_json::from_str(&phone.engine.jar_summary("2026-12-09").unwrap()).unwrap()
}

/// Phase 4a: a little note, a letter and a jar note, each through the core: scheduled with
/// `visible_at`, pushed at its time, opened; a reaction and an opened mark from the partner (small
/// items of their own, no pushes); an edit; and a delete that takes the children with it, on both
/// phones and the server.
#[test]
fn notes_letters_and_jar_notes_go_through_the_core_with_their_children() {
    let Some(Space { server, mut a1, mut a2, mut b1 }) = pair_and_link() else { return };
    assert_eq!(b1.call("PATCH", "/account", Some(json!({ "quietHours": null }))).0, 200);
    let b_account = b1.account.clone();
    let before = pushes(&server).len();
    let at = now_secs() + 4;
    let kinds = [
        ("note", json!({ "title": "for later", "text": "a little note ♡" })),
        ("letter", json!({ "title": "open when you miss me", "text": "dear you,\n\nhello", "kind": "open_when", "openWhen": "you miss me" })),
        ("jar", json!({ "jar": b_account, "text": "for the heavy days", "feelings": ["sad"] })),
    ];
    let mut ids = Vec::new();
    for (kind, body) in &kinds {
        let id = a1.engine.send(kind, &body.to_string(), None, Some(at), false).unwrap();
        let log = a1.drive();
        // A jar note tells the server it's a jar note (for its reminder); nothing else does.
        let told = log.iter().any(|(m, p, s)| m == "PUT" && p == &format!("/jars/notes/{id}") && *s == 200);
        assert_eq!(told, *kind == "jar", "{kind}: {log:?}");
        ids.push(id);
    }
    // A dated letter that skips the wait: its time moved to now by an edit.
    let dated = a1.engine.send("letter", &json!({ "title": "for your birthday", "text": "not yet", "kind": "birthday" }).to_string(), None, Some(now_secs() + 86_400), false).unwrap();
    a1.drive();

    // Held: B has the keys, not the words; nothing to react to or open yet; the jar is empty.
    b1.sync();
    for id in ids.iter().chain([&dated]) {
        assert_eq!(b1.state(id).as_deref(), Some("held"), "{id}");
        assert!(b1.engine.react(id, Some("heart")).is_err());
        assert!(b1.engine.mark_opened(id).is_err());
    }
    assert_eq!(jar(&b1)["total"], 0);
    a1.engine.edit(&dated, &json!({ "title": "for your birthday", "text": "happy birthday ♡", "kind": "birthday" }).to_string(), Some(0)).unwrap();
    a1.drive();
    push_for(&server, &b1.device, before, &dated);
    b1.sync();
    assert_eq!(b1.text(&dated).as_deref(), Some("happy birthday ♡"));

    // At their time each is pushed (a content push, no words) and opens.
    wait_past(at);
    for id in &ids[..2] {
        let push = push_for(&server, &b1.device, before, id);
        assert!(push["at"].as_u64().unwrap() / 1000 >= at as u64);
        assert_eq!(push["payload"]["aps"]["alert"]["body"], "something new ♡");
    }
    // The jar note joins its jar in silence (request 519), and the icon's badge doesn't count it.
    assert!(!pushes_to(&server, &b1.device, before).iter().any(|p| p["payload"]["ilov3u"]["item"] == ids[2].as_str()), "a jar note pushes nothing");
    b1.sync();
    assert_eq!(b1.engine.badge("2026-12-09").unwrap(), 3, "the note and the two letters");
    assert_eq!(b1.text(&ids[0]).as_deref(), Some("a little note ♡"));
    assert_eq!(b1.text(&ids[1]).as_deref(), Some("dear you,\n\nhello"));
    assert_eq!(b1.text(&ids[2]).as_deref(), Some("for the heavy days"));
    // The jar note waits in B's jar, not on the widget.
    assert_eq!((jar(&b1)["total"].as_u64(), jar(&b1)["fresh"].as_u64()), (Some(1), Some(1)));
    let widget: Value = serde_json::from_str(&b1.engine.widget_snapshot().unwrap()).unwrap();
    assert_ne!(widget["fromPartner"]["id"], ids[2].as_str());

    // B reacts to each and opens each (the jar note by drawing it); A sees them; none is pushed.
    let pushed_before = pushes(&server).len();
    let mut reactions = Vec::new();
    for id in &ids {
        reactions.push(b1.engine.react(id, Some("heart")).unwrap().expect("a reaction id"));
    }
    b1.engine.mark_opened(&ids[0]).unwrap().expect("an opened mark");
    b1.engine.mark_opened(&ids[1]).unwrap().expect("an opened mark");
    assert!(b1.engine.mark_opened(&ids[1]).unwrap().is_none(), "once");
    let pulled: Value = serde_json::from_str(&b1.engine.jar_pull("pull-1", "2026-12-09", Some("sad"), 2, None).unwrap().unwrap()).unwrap();
    assert_eq!((pulled["noteId"].as_str(), pulled["fresh"].as_bool()), (Some(ids[2].as_str()), Some(true)));
    assert!(pulled["openedId"].is_string(), "a first draw sends its opened mark");
    let log = b1.drive();
    assert!(log.iter().any(|(m, p, s)| m == "POST" && p == &format!("/jars/pulls/{}", ids[2]) && *s == 200), "{log:?}");
    assert!(b1.engine.mark_opened(&ids[2]).unwrap().is_none(), "the draw opened it");
    // B changes one reaction: the same reaction item, a new version.
    assert_eq!(b1.engine.react(&ids[0], Some("🥹")).unwrap().as_deref(), Some(reactions[0].as_str()));
    b1.drive();
    a1.sync();
    a2.sync();
    for (n, id) in ids.iter().enumerate() {
        for a in [&a1, &a2] {
            let mut kids = children(a, id);
            kids.sort_by(|x, y| x.0.cmp(&y.0));
            let want = if n == 0 { "🥹" } else { "heart" };
            assert_eq!(kids.len(), 2, "{}: {kids:?}", a.name);
            assert_eq!((kids[0].0.as_str(), kids[0].1), ("opened", false));
            assert_eq!((kids[1].0.as_str(), kids[1].1, kids[1].2["reaction"].as_str()), ("reaction", false, Some(want)));
        }
    }
    assert_eq!(a1.engine.open_item(&reactions[0]).unwrap().unwrap().version, 2);
    std::thread::sleep(Duration::from_millis(1500));
    let child_pushes: Vec<Value> = pushes(&server)[pushed_before..].iter().filter(|p| !ids.iter().any(|id| p["payload"]["ilov3u"]["item"] == id.as_str())).cloned().collect();
    // Reactions and opened marks never push, but a letter's opened mark (2l): its writer hears it.
    let letter_opened = children(&b1, &ids[1]).into_iter().find(|k| k.0 == "opened").expect("the letter's opened mark");
    assert_eq!(letter_opened.2["of"], "letter");
    let opened_id = b1
        .engine
        .items()
        .unwrap()
        .into_iter()
        .find(|i| i.kind.as_deref() == Some("opened") && i.body.as_deref().and_then(|b| serde_json::from_str::<Value>(b).ok()).is_some_and(|b| b["parent"] == ids[1].as_str()))
        .map(|i| i.id)
        .expect("the opened item");
    assert_eq!(child_pushes.len(), 2, "one push per device of A's, for the letter's opened mark only: {child_pushes:?}");
    for push in &child_pushes {
        assert_eq!(push["payload"]["ilov3u"]["item"], opened_id.as_str());
        assert_eq!(push["payload"]["aps"]["alert"]["body"], "something new ♡", "wordless on the server");
    }
    // On A's phone the extension words it: the letter was opened.
    let mut nse = a1.extension();
    let (opened_push, _) = a1.on_push(&mut nse, &child_pushes[0]["payload"]);
    assert!(opened_push.opened);
    assert_eq!(opened_push.kind.as_deref(), Some("opened"));
    assert_eq!(opened_push.presentation.thread.as_deref(), Some("letters"));
    assert!(opened_push.presentation.title.as_deref().is_some_and(|t| t.contains("opened") || t.contains("read")), "{:?}", opened_push.presentation);
    // A's widget: B's reactions aren't news.
    let widget: Value = serde_json::from_str(&a1.engine.widget_snapshot().unwrap()).unwrap();
    assert!(widget["fromPartner"].is_null(), "{widget}");

    // A edits the letter; B reads the new words, and B's reaction stays on it.
    a1.engine.edit(&ids[1], &json!({ "title": "open when you miss me", "text": "dear you,\n\nhello again", "kind": "open_when" }).to_string(), None).unwrap();
    a1.drive();
    b1.sync();
    assert_eq!(b1.text(&ids[1]).as_deref(), Some("dear you,\n\nhello again"));
    assert_eq!(children(&b1, &ids[1]).len(), 2);
    // Only the author deletes; the partner's reaction can't delete the parent.
    assert!(b1.engine.delete(&ids[0]).is_err());

    // A deletes all three: gone everywhere, with every reaction and opened mark.
    let child_ids: Vec<String> = b1.engine.items().unwrap().into_iter().filter(|i| i.state == "open" && matches!(i.kind.as_deref(), Some("reaction") | Some("opened"))).map(|i| i.id).collect();
    assert_eq!(child_ids.len(), 6, "{child_ids:?}");
    for id in &ids {
        a1.engine.delete(id).unwrap();
        a1.drive();
    }
    for id in ids.iter().chain(&child_ids) {
        assert_eq!(a1.state(id).as_deref(), Some("deleted"), "a1 {id}");
    }
    b1.sync();
    a2.sync();
    for phone in [&a2, &b1] {
        for id in ids.iter().chain(&child_ids) {
            assert_eq!(phone.state(id).as_deref(), Some("deleted"), "{} {id}", phone.name);
        }
    }
    // B's device took B's children off the server as soon as it heard.
    for id in ids.iter().chain(&child_ids) {
        assert_eq!(b1.get(&format!("/items/{id}")).0, 410, "{id}");
    }
    assert_eq!(jar(&b1)["total"], 0, "the jar forgets a deleted note");
    assert_eq!(b1.engine.jar_history(None, false).map(|h| serde_json::from_str::<Value>(&h).unwrap()["items"].as_array().unwrap().len()).unwrap(), 0);
    for phone in [&a1, &a2, &b1] {
        assert!(phone.warnings().is_empty(), "{}: {:?}", phone.name, phone.warnings());
    }
}

/// The jar both ways: each fills the other's, and each draws from their own (notes never drawn
/// first, oldest first; a draw is idempotent by its request id; a first draw tells the writer and
/// the server). Neither sees their own notes in their own jar.
#[test]
fn the_jar_is_filled_by_one_and_drawn_by_the_other_both_ways() {
    let Some(Space { server, mut a1, mut a2, mut b1 }) = pair_and_link() else { return };
    let (a_account, b_account) = (a1.account.clone(), b1.account.clone());
    let day = "2026-12-09";
    // A fills B's jar (released now: no wait), B fills A's.
    let to_b: Vec<String> = ["first", "second"].iter().map(|t| a1.send("jar", json!({ "jar": b_account, "text": t, "feelings": [] }))).collect();
    let to_a = b1.send("jar", json!({ "jar": a_account, "text": "for a", "feelings": ["happy"] }));
    a1.sync();
    a2.sync();
    b1.sync();
    assert_eq!((jar(&a1)["total"].as_u64(), jar(&b1)["total"].as_u64()), (Some(1), Some(2)), "each jar holds the other's notes only");

    // B draws: the oldest new note, then the other; the same request id gives the same pull.
    let peek: Value = serde_json::from_str(&b1.engine.jar_peek(None, 2).unwrap().unwrap()).unwrap();
    assert_eq!(peek["noteId"], to_b[0].as_str());
    let pull = |phone: &mut Phone, request: &str| -> Value { serde_json::from_str(&phone.engine.jar_pull(request, day, None, 2, None).unwrap().unwrap()).unwrap() };
    let one = pull(&mut b1, "b-1");
    assert_eq!((one["noteId"].as_str(), one["fresh"].as_bool()), (Some(to_b[0].as_str()), Some(true)));
    assert_eq!(pull(&mut b1, "b-1")["ordinal"], one["ordinal"], "a retried draw is the same draw");
    let two = pull(&mut b1, "b-2");
    assert_eq!(two["noteId"], to_b[1].as_str());
    let three = pull(&mut b1, "b-3");
    assert_eq!((three["fresh"].as_bool(), three["revisited"].as_bool()), (Some(false), Some(true)));
    assert_ne!(three["noteId"], two["noteId"], "never the same note twice in a row");
    let log = b1.drive();
    for id in &to_b {
        assert_eq!(log.iter().filter(|(m, p, s)| m == "POST" && p == &format!("/jars/pulls/{id}") && *s == 200).count(), 1, "{log:?}");
    }
    let summary = jar(&b1);
    assert_eq!((summary["fresh"].as_u64(), summary["pulled"].as_u64(), summary["daily"]["id"].as_str()), (Some(0), Some(3), Some("b-1")));
    let kept: Value = serde_json::from_str(&b1.engine.jar_keep("b-2", true).unwrap().unwrap()).unwrap();
    assert_eq!(kept["saved"], true);
    let history: Value = serde_json::from_str(&b1.engine.jar_history(None, true).unwrap()).unwrap();
    assert_eq!(history["items"].as_array().unwrap().len(), 1);
    // The server keeps the first draw only (for the evening reminder).
    let (status, first) = b1.call("POST", &format!("/jars/pulls/{}", to_b[0]), None);
    assert_eq!(status, 200);
    assert!(first["pulledAt"].is_string());
    // A sees each note was read; A can't draw from B's jar, nor record a draw.
    a1.sync();
    for id in &to_b {
        assert_eq!(children(&a1, id).iter().filter(|c| c.0 == "opened").count(), 1);
    }
    assert_eq!(a1.call("POST", &format!("/jars/pulls/{}", to_b[0]), None).0, 403);

    // A draws from A's jar on a2; a1 knows it's no longer new (the opened mark).
    let drawn = pull(&mut a2, "a-1");
    assert_eq!((drawn["noteId"].as_str(), drawn["fresh"].as_bool()), (Some(to_a.as_str()), Some(true)));
    a2.drive();
    a1.sync();
    b1.sync();
    assert_eq!(jar(&a1)["fresh"], 0);
    assert_eq!(children(&b1, &to_a).iter().filter(|c| c.0 == "opened").count(), 1);
    // An empty jar says so.
    let mut c1 = Phone::sign_up(&server, "c1");
    assert!(c1.engine.jar_pull("c-1", day, None, 2, None).unwrap().is_none());
    assert!(c1.engine.jar_peek(None, 2).unwrap().is_none());
    c1.drive();
    for phone in [&a1, &a2, &b1] {
        assert!(phone.warnings().is_empty(), "{}: {:?}", phone.name, phone.warnings());
    }
}

/// An extension's own requests for one item (a notification card's draw or mark), with the
/// device's extension key, as CoreHost.sendQueued does on the phone.
fn run_for_item(port: u16, key: &str, device: &str, card: &mut Engine, id: &str) -> Vec<String> {
    let mut sent = Vec::new();
    for _ in 0..4 {
        let requests = card.send_requests(id).unwrap();
        if requests.is_empty() {
            break;
        }
        for r in requests {
            let (status, body) = http(port, &r.method, &r.path, r.body.as_deref(), key, Some(device));
            sent.push(format!("{} {} {status}", r.method, r.path));
            card.handle_response(r.id, status, &body).unwrap();
        }
    }
    sent
}

/// The notification cards (ios/App/NotificationContent), in the extension's own process with the
/// device's extension key: "Pull one" draws from the jar and "Open letter" marks a letter opened,
/// and only their own requests go (the opened marks, the server's record of the first draw). The
/// writer hears both; the Notes widget's snapshot shows the letter each way, without words when
/// notifications are locked.
#[test]
fn a_card_in_a_notification_draws_and_opens_through_the_core() {
    let Some(Space { server, mut a1, a2: _a2, mut b1 }) = pair_and_link() else { return };
    let b_account = b1.account.clone();
    let note = a1.send("jar", json!({ "jar": b_account, "text": "for a grey morning", "feelings": [] }));
    let letter = a1.send("letter", json!({ "title": "hello", "text": "dear you", "kind": "note" }));
    b1.sync();
    let (status, made) = b1.call("POST", &format!("/devices/{}/extension-key", b1.device), None);
    assert_eq!(status, 201, "{made}");
    let key = made["key"].as_str().expect("an extension key").to_owned();
    let device = b1.device.clone();
    let mut card = b1.extension();

    // "Pull one": the draw, then its opened mark and the server's record of it.
    let pulled: Value = serde_json::from_str(&card.jar_pull("card-1", "2026-12-09", None, 2, None).unwrap().unwrap()).unwrap();
    assert_eq!((pulled["noteId"].as_str(), pulled["fresh"].as_bool()), (Some(note.as_str()), Some(true)));
    let opened = pulled["openedId"].as_str().expect("a first draw's opened mark").to_owned();
    let mut sent = run_for_item(server.port, &key, &device, &mut card, &opened);
    sent.extend(run_for_item(server.port, &key, &device, &mut card, &note));
    assert_eq!(sent, ["POST /mls/send 200".to_owned(), format!("POST /jars/pulls/{note} 200")]);
    // "Open letter": its mark, once.
    let mark = card.mark_opened(&letter).unwrap().expect("an opened mark");
    assert_eq!(run_for_item(server.port, &key, &device, &mut card, &mark), ["POST /mls/send 200"]);
    assert!(card.mark_opened(&letter).unwrap().is_none());

    // The writer hears both; the server has the draw.
    a1.sync();
    for id in [&note, &letter] {
        assert_eq!(children(&a1, id).iter().filter(|c| c.0 == "opened").count(), 1, "{id}");
    }
    let (status, first) = b1.call("POST", &format!("/jars/pulls/{note}"), None);
    assert_eq!(status, 200);
    assert!(first["pulledAt"].is_string());
    // The Notes widget: the letter each way, opened (a jar note is never on it).
    let theirs: Value = serde_json::from_str(&a1.engine.widget_snapshot().unwrap()).unwrap();
    assert_eq!((theirs["sentNote"]["id"].as_str(), theirs["sentNote"]["opened"].as_bool()), (Some(letter.as_str()), Some(true)));
    assert!(theirs["latestNote"].is_null(), "{theirs}");
    let mine: Value = serde_json::from_str(&card.widget_snapshot().unwrap()).unwrap();
    let latest = &mine["latestNote"];
    assert_eq!((latest["id"].as_str(), latest["kind"].as_str(), latest["title"].as_str(), latest["text"].as_str()), (Some(letter.as_str()), Some("letter"), Some("hello"), Some("dear you")));
    assert_eq!((latest["opened"].as_bool(), latest["truncated"].as_bool()), (Some(true), Some(false)));
    assert!(mine["sentNote"].is_null());
    // B reacts: A's widget shows it on the sent letter.
    b1.engine.react(&letter, Some("heart")).unwrap();
    b1.drive();
    a1.sync();
    let theirs: Value = serde_json::from_str(&a1.engine.widget_snapshot().unwrap()).unwrap();
    assert_eq!(theirs["sentNote"]["reaction"], "heart");
    // Locked notifications: the widget gets no words, only that something is there.
    card.set_locked_notifications(true).unwrap();
    let locked: Value = serde_json::from_str(&card.widget_snapshot().unwrap()).unwrap();
    assert_eq!(locked["latestNote"], json!({ "id": letter, "at": latest["at"], "opened": true }));
    assert!(locked["partnerName"].is_null());
    card.set_locked_notifications(false).unwrap();

    // The app's next sync runs what the card left, and nothing goes twice.
    b1.engine.sync().unwrap();
    let log = b1.drive();
    assert!(!log.iter().any(|(m, p, _)| m == "POST" && p.starts_with("/jars/pulls/")), "{log:?}");
    assert!(!log.iter().any(|(_, p, _)| p == "/mls/send" || p == "/mls/messages"), "{log:?}");
    for phone in [&a1, &b1] {
        assert!(phone.warnings().is_empty(), "{}: {:?}", phone.name, phone.warnings());
    }
}

/// A recovery restore brings back the notes, letters and jar notes, and the children: A's own
/// reactions and opened marks are A's again (A edits one), and a parent deleted later takes them.
#[test]
fn a_recovery_restore_brings_items_and_their_children_back() {
    let Some(Space { server, mut a1, a2, mut b1 }) = pair_and_link() else { return };
    let code = Engine::new_recovery_code().unwrap();
    a1.engine.seal_vault(&code).unwrap();
    a1.drive();
    let a_account = a1.account.clone();
    let letter = b1.send("letter", json!({ "title": "a letter", "text": "dear a" }));
    let note = b1.send("note", json!({ "text": "a note" }));
    let jar_note = b1.send("jar", json!({ "jar": a_account, "text": "for a's jar", "feelings": [] }));
    let mine = a1.send("note", json!({ "text": "from a" }));
    a1.sync();
    let reaction = a1.engine.react(&letter, Some("heart")).unwrap().unwrap();
    a1.engine.mark_opened(&letter).unwrap().unwrap();
    a1.engine.jar_pull("a-1", "2026-12-09", None, 2, None).unwrap().unwrap();
    a1.drive();
    let b_reaction = {
        b1.sync();
        let id = b1.engine.react(&mine, Some("💜")).unwrap().unwrap();
        b1.drive();
        id
    };
    a1.sync();

    // Both of A's phones are lost; the recovery code brings A back on a3.
    drop(a1);
    drop(a2);
    let mut a3 = Phone::new(&server, "a3", Some(&a_account));
    let (account, device) = (a3.account.clone(), a3.device.clone());
    a3.engine.join_with_recovery(&account, &code, &device).unwrap();
    a3.drive();
    a3.sync();
    assert!(a3.engine.status().unwrap().joined, "{:?}", a3.warnings());
    assert_eq!(a3.text(&letter).as_deref(), Some("dear a"));
    assert_eq!(a3.text(&note).as_deref(), Some("a note"));
    assert_eq!(a3.text(&jar_note).as_deref(), Some("for a's jar"));
    let mut kids = children(&a3, &letter);
    kids.sort_by(|x, y| x.0.cmp(&y.0));
    assert_eq!(kids.iter().map(|k| (k.0.as_str(), k.1)).collect::<Vec<_>>(), [("opened", true), ("reaction", true)]);
    assert_eq!(children(&a3, &mine).iter().map(|k| k.2["reaction"].as_str()).collect::<Vec<_>>(), [Some("💜")]);
    // The jar remembers the note was drawn (its opened mark came back).
    assert_eq!((jar(&a3)["total"].as_u64(), jar(&a3)["fresh"].as_u64()), (Some(1), Some(0)));
    // A changes the restored reaction: still A's, the same item.
    assert_eq!(a3.engine.react(&letter, Some("🥹")).unwrap().as_deref(), Some(reaction.as_str()));
    a3.drive();
    b1.sync();
    assert_eq!(children(&b1, &letter).iter().find(|k| k.0 == "reaction").map(|k| k.2["reaction"].clone()), Some(json!("🥹")));

    // B deletes the letter: a3 drops A's children, here and on the server.
    b1.engine.delete(&letter).unwrap();
    b1.drive();
    a3.sync();
    assert_eq!(a3.state(&reaction).as_deref(), Some("deleted"));
    assert_eq!(b1.get(&format!("/items/{reaction}")).0, 410);
    assert!(children(&a3, &letter).is_empty());
    // And A deleting their own note takes B's reaction with it.
    a3.engine.delete(&mine).unwrap();
    a3.drive();
    b1.sync();
    assert_eq!(b1.state(&b_reaction).as_deref(), Some("deleted"));
    assert_eq!(a3.get(&format!("/items/{b_reaction}")).0, 410);
    for phone in [&a3, &b1] {
        assert!(phone.warnings().is_empty(), "{}: {:?}", phone.name, phone.warnings());
    }
}

/// A start over the server refuses (no fresh sign-in, or one more than 5 minutes old): the core
/// says so (`start_over_reauth`) and holds everything that depends on it; after a fresh sign-in
/// the next sync goes through.
#[test]
fn a_late_start_over_waits_for_a_fresh_sign_in() {
    let Some(Space { server, a1: _a1, a2: _a2, b1 }) = pair_and_link() else { return };
    let b_account = b1.account.clone();
    let mut b2 = Phone::new(&server, "b2", Some(&b_account));
    let device = b2.device.clone();
    b2.engine.start_over(&b_account, Engine::create_account_key().unwrap(), &device).unwrap();
    let log = b2.drive();
    assert_eq!(log, [("PUT".to_owned(), "/mls/account-key".to_owned(), 401)], "only the new key went, and was refused");
    let s = b2.engine.status().unwrap();
    assert!(s.start_over_reauth && s.pending_requests > 1, "{s:?}");
    // Syncing again without the sign-in changes nothing.
    let log = b2.sync();
    assert!(log.iter().all(|(m, p, s)| m == "PUT" && p == "/mls/account-key" && *s == 401), "{log:?}");
    assert!(b2.engine.status().unwrap().start_over_reauth);
    // The app asks for a fresh sign-in, then tries again.
    b2.fresh_sign_in();
    let log = b2.sync();
    assert!(!log.is_empty() && log.iter().all(|(_, _, s)| *s < 300), "{log:?}");
    let s = b2.engine.status().unwrap();
    assert!(!s.start_over_reauth && s.restoring && s.safety_changed, "{s:?}");
    assert_eq!(b1.get("/mls/inbox").0, 401, "the old phone is signed out");
}

/// Before its day, a dated letter shows the partner a sealed envelope and its date (owner, 9 Dec:
/// a teaser sealed in its key message, `{ kind: letter, opensAt }`), while a scheduled note and a
/// jar note show nothing at all. The server learns nothing new: the teaser is inside the MLS
/// message, and the item it stores is the same ciphertext as before.
#[test]
fn a_dated_letter_shows_its_envelope_and_date_and_a_scheduled_note_nothing() {
    let Some(Space { server, mut a1, a2: _a2, mut b1 }) = pair_and_link() else { return };
    let b_account = b1.account.clone();
    let day = now_secs() + 3 * 86_400;
    let letter = a1.engine.send("letter", &json!({ "title": "for your birthday", "text": "not yet ♡", "kind": "birthday" }).to_string(), None, Some(day), false).unwrap();
    let note = a1.engine.send("note", &json!({ "title": "a surprise", "text": "hidden", "kind": "surprise" }).to_string(), None, Some(day), false).unwrap();
    let jar_note = a1.engine.send("jar", &json!({ "jar": b_account, "text": "later", "feelings": [] }).to_string(), None, Some(day), false).unwrap();
    let open_now = a1.engine.send("letter", &json!({ "title": "today", "text": "hello", "kind": "note" }).to_string(), None, None, false).unwrap();
    a1.drive();
    b1.sync();

    // The letter: held, its kind unknown, but the teaser says "a letter" and "opens on this day".
    let held = b1.engine.open_item(&letter).unwrap().unwrap();
    assert_eq!((held.state.as_str(), held.kind.as_deref(), held.body.as_deref()), ("held", None, None));
    let teaser: Value = serde_json::from_str(held.teaser.as_deref().expect("a teaser")).unwrap();
    assert_eq!(teaser, json!({ "kind": "letter", "opensAt": day }));
    // The scheduled note and the jar note: held with nothing to show.
    for id in [&note, &jar_note] {
        let item = b1.engine.open_item(id).unwrap().unwrap();
        assert_eq!((item.state.as_str(), item.kind.as_deref(), item.teaser.as_deref()), ("held", None, None), "{id}");
    }
    // A letter with no date opens at once and carries no teaser.
    let opened = b1.engine.open_item(&open_now).unwrap().unwrap();
    assert_eq!((opened.state.as_str(), opened.teaser.as_deref()), ("open", None));
    // The server's copy of the letter has nothing new: the same fields as any held item.
    let (status, stored) = a1.get(&format!("/items/{letter}"));
    assert_eq!(status, 200);
    assert!(!stored.to_string().contains("opensAt") && !stored.to_string().contains("teaser"), "{stored}");
    let (status, as_b) = b1.get(&format!("/items/{letter}"));
    assert_eq!(status, 403, "held from the partner until its day: {as_b}");

    // "Skip the wait": the date comes off, the letter opens, the teaser goes with the old version.
    a1.engine.edit(&letter, &json!({ "title": "for your birthday", "text": "happy birthday ♡", "kind": "birthday" }).to_string(), Some(0)).unwrap();
    a1.drive();
    b1.sync();
    let now_open = b1.engine.open_item(&letter).unwrap().unwrap();
    assert_eq!((now_open.state.as_str(), now_open.teaser.as_deref()), ("open", None));
    assert_eq!(b1.text(&letter).as_deref(), Some("happy birthday ♡"));
    drop(server);
}

/// The Con widget's two space values (phase 4b): "together since" and "next meeting" are sealed
/// items either person sets; the newest wins on both phones, an edit keeps one item per person,
/// a clear empties it, and locked notifications keep them off the widget.
#[test]
fn together_since_and_the_next_meeting_reach_both_widgets() {
    let Some(Space { server, mut a1, a2: _a2, mut b1 }) = pair_and_link() else { return };
    let widget = |phone: &Phone| -> Value { serde_json::from_str(&phone.engine.widget_snapshot().unwrap()).unwrap() };
    let t0 = now_secs();
    let since = a1.send("together", json!({ "since": "2024-02-14", "setAt": t0 }));
    let meet = a1.send("meeting", json!({ "at": "2027-01-10T18:00:00Z", "zone": "UTC", "place": "the station", "setAt": t0 }));
    b1.sync();
    for phone in [&a1, &b1] {
        let w = widget(phone);
        assert_eq!(w["together"]["since"], "2024-02-14", "{}", phone.name);
        assert_eq!((w["meeting"]["at"].as_str(), w["meeting"]["place"].as_str()), (Some("2027-01-10T18:00:00Z"), Some("the station")), "{}", phone.name);
        // Space values are never "the latest message".
        assert_ne!(w["fromPartner"]["id"], meet.as_str());
        assert_ne!(w["fromMe"]["id"], since.as_str());
    }
    // B sets a newer meeting: it wins on both phones.
    let b_meet = b1.send("meeting", json!({ "at": "2027-01-03T09:30:00Z", "zone": "UTC", "setAt": t0 + 5 }));
    a1.sync();
    for phone in [&a1, &b1] {
        assert_eq!(widget(phone)["meeting"]["at"], "2027-01-03T09:30:00Z", "{}", phone.name);
    }
    // A changes theirs (an edit: still one item of A's), newer again.
    a1.engine.edit(&meet, &json!({ "at": "2027-01-05T12:00:00Z", "zone": "UTC", "setAt": t0 + 10 }).to_string(), None).unwrap();
    a1.drive();
    b1.sync();
    assert_eq!(widget(&b1)["meeting"]["at"], "2027-01-05T12:00:00Z");
    let meetings = b1.engine.items().unwrap().into_iter().filter(|i| i.kind.as_deref() == Some("meeting") && i.state == "open").count();
    assert_eq!(meetings, 2, "one per person");
    // B clears it: no meeting on either widget.
    b1.engine.edit(&b_meet, &json!({ "cleared": true, "setAt": t0 + 20 }).to_string(), None).unwrap();
    b1.drive();
    a1.sync();
    assert!(widget(&a1)["meeting"].is_null() && widget(&b1)["meeting"].is_null());
    // Locked notifications: the widget shows neither.
    b1.engine.set_locked_notifications(true).unwrap();
    let w = widget(&b1);
    assert!(w["together"].is_null() && w["locked"] == true, "{w}");
    // The first meeting pushed B (a content push, no words); "together since" never pushes.
    let all = pushes(&server);
    assert!(all.iter().any(|p| p["payload"]["ilov3u"]["item"] == meet.as_str()), "the meeting pushed");
    assert!(!all.iter().any(|p| p["payload"]["ilov3u"]["item"] == since.as_str()), "together since is quiet");
}

/// Raw bytes over the dev-only client (a signed link's PUT and GET carry no session): the status
/// and the body. `target` is a path with its query.
fn http_bytes(port: u16, method: &str, target: &str, body: &[u8]) -> (u16, Vec<u8>) {
    let mut stream = TcpStream::connect(("127.0.0.1", port)).expect("connect");
    stream.set_read_timeout(Some(Duration::from_secs(30))).unwrap();
    let head = format!("{method} {target} HTTP/1.1\r\nHost: 127.0.0.1\r\nConnection: close\r\nContent-Type: application/octet-stream\r\nContent-Length: {}\r\n\r\n", body.len());
    stream.write_all(head.as_bytes()).unwrap();
    stream.write_all(body).unwrap();
    let mut raw = Vec::new();
    stream.read_to_end(&mut raw).unwrap();
    let split = raw.windows(4).position(|w| w == b"\r\n\r\n").expect("a response head");
    let head = String::from_utf8_lossy(&raw[..split]).to_ascii_lowercase();
    let status: u16 = head.split_whitespace().nth(1).unwrap().parse().unwrap();
    let mut rest = raw[split + 4..].to_vec();
    if head.contains("transfer-encoding: chunked") {
        let mut out = Vec::new();
        loop {
            let line_end = rest.windows(2).position(|w| w == b"\r\n").unwrap();
            let size = usize::from_str_radix(std::str::from_utf8(&rest[..line_end]).unwrap().trim(), 16).unwrap();
            if size == 0 {
                break;
            }
            out.extend_from_slice(&rest[line_end + 2..line_end + 2 + size]);
            rest = rest[line_end + 2 + size + 2..].to_vec();
        }
        rest = out;
    }
    (status, rest)
}

/// A signed link's path and query (the local adapter's links point back at the test server).
fn target_of(url: &str) -> String {
    let after_scheme = url.split_once("://").map(|(_, r)| r).unwrap_or(url);
    after_scheme.find('/').map(|i| after_scheme[i..].to_owned()).unwrap_or_else(|| "/".into())
}

#[test]
fn a_photo_is_sealed_on_the_phone_opened_on_the_partners_and_goes_with_its_item() {
    let Some(Space { server, mut a1, a2: _a2, mut b1 }) = pair_and_link() else { return };
    let dir = std::env::temp_dir().join(format!("ilov3u-e2e-media-{}", uuid_v4().unwrap()));
    std::fs::create_dir_all(&dir).unwrap();
    // A photo and its thumbnail, each sealed with its own key (ENCRYPTION.md section 3).
    let photo: Vec<u8> = (0..300_000u32).map(|i| (i.wrapping_mul(2_654_435_761) >> 13) as u8).collect();
    let thumb: Vec<u8> = (0..9_000u32).map(|i| (i % 251) as u8).collect();
    let mut files = Vec::new();
    for (name, bytes, role) in [("photo", &photo, "full"), ("thumb", &thumb, "thumb")] {
        let plain = dir.join(name);
        let sealed = dir.join(format!("{name}.sealed"));
        std::fs::write(&plain, bytes).unwrap();
        let reference = Engine::seal_file(&plain, &sealed).unwrap();
        let blob = std::fs::read(&sealed).unwrap();
        assert_eq!(blob.len() as u64, reference.sealed_size);
        assert!(!blob.windows(64).any(|w| w == &bytes[1000..1064]), "no plaintext in what's uploaded");
        // The upload: a row and a signed link, then the sealed bytes, with no session.
        let (status, up) = a1.call("POST", "/media", Some(json!({ "size": blob.len() })));
        assert_eq!(status, 200, "{up}");
        let (status, _) = http_bytes(server.port, "PUT", &target_of(up["upload"]["url"].as_str().unwrap()), &blob);
        assert_eq!(status, 200);
        files.push(json!({ "object": up["id"], "ref": reference, "role": role, "mime": "image/jpeg", "width": 1200, "height": 900 }));
    }
    let objects: Vec<String> = files.iter().map(|f| f["object"].as_str().unwrap().to_owned()).collect();
    let media = json!({ "files": files });
    let id = a1.engine.send("media", &json!({ "caption": "us" }).to_string(), Some(&media.to_string()), None, false).unwrap();
    a1.drive();
    b1.sync();

    // B opens the item: its media names the objects and carries their keys (inside MLS only).
    let item = b1.engine.open_item(&id).unwrap().expect("B has the item");
    assert_eq!(item.state, "open");
    let got: Value = serde_json::from_str(item.media.as_deref().unwrap()).unwrap();
    for (i, (bytes, object)) in [(&photo, &objects[0]), (&thumb, &objects[1])].into_iter().enumerate() {
        let file = &got["files"][i];
        assert_eq!(file["object"].as_str(), Some(object.as_str()));
        let reference: ilov3u_core::MediaRef = serde_json::from_value(file["ref"].clone()).unwrap();
        let (status, link) = b1.call("GET", &format!("/media/{object}"), None);
        assert_eq!(status, 200, "{link}");
        let (status, blob) = http_bytes(server.port, "GET", &target_of(link["url"].as_str().unwrap()), &[]);
        assert_eq!(status, 200);
        let sealed = dir.join(format!("b-{i}.sealed"));
        let out = dir.join(format!("b-{i}"));
        std::fs::write(&sealed, &blob).unwrap();
        Engine::open_file(&reference, &sealed, &out).unwrap();
        assert_eq!(&std::fs::read(&out).unwrap(), bytes, "byte for byte");
    }
    // The object ids alone are no use without a session of the space.
    let (status, _) = http(server.port, "GET", &format!("/media/{}", objects[0]), None, "", None);
    assert_eq!(status, 401);

    // A deletes the item: both stored files go with it.
    a1.engine.delete(&id).unwrap();
    a1.drive();
    for object in &objects {
        let (status, _) = b1.call("GET", &format!("/media/{object}"), None);
        assert_eq!(status, 404, "the file went with its item");
    }
    std::fs::remove_dir_all(&dir).unwrap();
}

// ---------- Chat on the core (phase 5a) ----------

/// Seals `bytes` on the phone and uploads it; the entry for an item's `files`, with `extra` (role,
/// part, mime, sizes).
fn upload_file(server: &Server, phone: &Phone, dir: &Path, name: &str, bytes: &[u8], extra: Value) -> Value {
    let plain = dir.join(name);
    let sealed = dir.join(format!("{name}.sealed"));
    std::fs::write(&plain, bytes).unwrap();
    let reference = Engine::seal_file(&plain, &sealed).unwrap();
    let blob = std::fs::read(&sealed).unwrap();
    let (status, up) = phone.call("POST", "/media", Some(json!({ "size": blob.len() })));
    assert_eq!(status, 200, "{up}");
    let (status, _) = http_bytes(server.port, "PUT", &target_of(up["upload"]["url"].as_str().unwrap()), &blob);
    assert_eq!(status, 200);
    let mut entry = json!({ "object": up["id"], "ref": reference });
    for (key, value) in extra.as_object().unwrap() {
        entry[key] = value.clone();
    }
    entry
}

/// A file of an item as `phone` opens it: its five-minute link, the sealed bytes, opened with the
/// reference the item carries. None when the server no longer has it.
fn open_file(server: &Server, phone: &Phone, dir: &Path, file: &Value) -> Option<Vec<u8>> {
    let object = file["object"].as_str().unwrap();
    let (status, link) = phone.call("GET", &format!("/media/{object}"), None);
    if status != 200 {
        return None;
    }
    let (status, blob) = http_bytes(server.port, "GET", &target_of(link["url"].as_str().unwrap()), &[]);
    assert_eq!(status, 200);
    let sealed = dir.join(format!("{}-{object}.sealed", phone.name));
    let out = dir.join(format!("{}-{object}", phone.name));
    std::fs::write(&sealed, &blob).unwrap();
    let reference: ilov3u_core::MediaRef = serde_json::from_value(file["ref"].clone()).unwrap();
    Engine::open_file(&reference, &sealed, &out).unwrap();
    Some(std::fs::read(&out).unwrap())
}

fn body_of(phone: &Phone, id: &str) -> Value {
    let item = phone.engine.open_item(id).unwrap().expect("the item is here");
    item.body.as_deref().map(|b| serde_json::from_str(b).unwrap()).unwrap_or(Value::Null)
}

fn files_of(phone: &Phone, id: &str) -> Vec<Value> {
    let item = phone.engine.open_item(id).unwrap().expect("the item is here");
    let media: Value = item.media.as_deref().map(|m| serde_json::from_str(m).unwrap()).unwrap_or(Value::Null);
    media["files"].as_array().cloned().unwrap_or_default()
}

/// The chat as its screen reads it (phase 5a): messages and signals, the last `limit` before `before`.
fn chat_page(phone: &Phone, limit: u32, before: Option<u64>) -> Vec<ilov3u_core::OpenedItem> {
    let filter = ilov3u_core::ItemFilter { kinds: vec!["chat".into(), "signal".into()], limit: Some(limit), before, ..Default::default() };
    phone.engine.items_where(&filter).unwrap()
}

fn noise(len: u32, seed: u32) -> Vec<u8> {
    (0..len).map(|i| (i.wrapping_mul(2_654_435_761).wrapping_add(seed) >> 13) as u8).collect()
}

/// Phase 5a: the chat between two accounts, through the core. Words both ways; a reply; a photo and
/// a voice note, each message carrying its own sealed files (claimed by the message itself); a
/// spoiler; a reaction and a memory (children); an edit; deletes that take the children and the
/// files with them on both phones and the server; and "hide for me" for the partner's message.
#[test]
fn chat_goes_both_ways_with_files_replies_spoilers_reactions_edits_and_deletes() {
    let Some(Space { server, mut a1, mut a2, mut b1 }) = pair_and_link() else { return };
    let dir = temp_dir("chat");
    let before = pushes(&server).len();

    // Words, and a reply the other way.
    let hello = a1.send("chat", json!({ "type": "text", "text": "good morning ♡", "clientId": "c-hello" }));
    b1.sync();
    assert_eq!(b1.text(&hello).as_deref(), Some("good morning ♡"));
    let reply = b1.send("chat", json!({ "type": "text", "text": "morning!! did you sleep", "replyTo": hello }));
    a1.sync();
    a2.sync();
    assert_eq!(body_of(&a2, &reply)["replyTo"], json!(hello), "A's other phone has it too");

    // A photo: the message names its own two files (full and thumbnail), part 0 of its album.
    let photo_bytes = noise(220_000, 1);
    let thumb_bytes = noise(8_000, 2);
    let files = vec![
        upload_file(&server, &a1, &dir.0, "photo", &photo_bytes, json!({ "role": "full", "part": 0, "mime": "image/jpeg", "width": 1200, "height": 900 })),
        upload_file(&server, &a1, &dir.0, "thumb", &thumb_bytes, json!({ "role": "thumb", "part": 0, "mime": "image/jpeg", "width": 360, "height": 270 })),
    ];
    let body = json!({ "type": "image", "text": "us at the lake", "album": [{ "type": "image", "part": 0, "width": 1200, "height": 900 }] });
    let photo = a1.engine.send("chat", &body.to_string(), Some(&json!({ "files": files }).to_string()), None, false).unwrap();
    a1.drive();
    b1.sync();
    let got = files_of(&b1, &photo);
    assert_eq!(got.len(), 2);
    assert_eq!(open_file(&server, &b1, &dir.0, &got[0]).as_deref(), Some(photo_bytes.as_slice()), "byte for byte");
    assert_eq!(open_file(&server, &b1, &dir.0, &got[1]).as_deref(), Some(thumb_bytes.as_slice()));
    // A message's files are its own: another item can't claim them.
    a1.engine.send("chat", &json!({ "type": "image", "album": [{ "type": "image", "part": 0 }] }).to_string(), Some(&json!({ "files": [files[0].clone()] }).to_string()), None, false).unwrap();
    let log = a1.drive();
    assert!(log.iter().any(|(m, p, s)| m == "POST" && p == "/mls/send" && *s == 409), "{log:?}");

    // A voice note from B.
    let voice_bytes = noise(48_000, 3);
    let voice_file = upload_file(&server, &b1, &dir.0, "voice", &voice_bytes, json!({ "role": "full", "part": 0, "mime": "audio/mp4", "duration": 3.2 }));
    let voice = b1.engine.send("chat", &json!({ "type": "voice", "voice": { "part": 0, "duration": 3.2, "peaks": [0.1, 0.6, 0.3] } }).to_string(), Some(&json!({ "files": [voice_file] }).to_string()), None, false).unwrap();
    b1.drive();
    a1.sync();
    assert_eq!(body_of(&a1, &voice)["voice"]["duration"], json!(3.2));
    assert_eq!(open_file(&server, &a1, &dir.0, &files_of(&a1, &voice)[0]).as_deref(), Some(voice_bytes.as_slice()));

    // A spoiler.
    let spoiler = a1.send("chat", json!({ "type": "text", "text": "the ending: they stay", "spoiler": true }));
    b1.sync();
    assert_eq!(body_of(&b1, &spoiler)["spoiler"], json!(true));

    // A reaction from B on A's photo, and a memory from A of B's reply: children.
    let heart = b1.engine.react(&photo, Some("heart")).unwrap().unwrap();
    b1.drive();
    let memory = a1.engine.remember(&reply, true).unwrap().unwrap();
    a1.drive();
    a1.sync();
    b1.sync();
    assert_eq!(children(&a1, &photo).len(), 1);
    assert_eq!(body_of(&b1, &memory)["parent"], json!(reply));

    // An edit: a new version, on both of A's phones and on B's.
    a1.engine.edit(&hello, &json!({ "type": "text", "text": "good morning ♡♡", "clientId": "c-hello" }).to_string(), None).unwrap();
    a1.drive();
    b1.sync();
    a2.sync();
    assert_eq!(b1.text(&hello).as_deref(), Some("good morning ♡♡"));
    assert_eq!(b1.engine.open_item(&hello).unwrap().unwrap().version, 2);
    assert_eq!(a2.text(&hello).as_deref(), Some("good morning ♡♡"));

    // A deletes the photo: B's reaction goes with it on both phones and the server, and its files go.
    a1.engine.delete(&photo).unwrap();
    a1.drive();
    b1.sync();
    b1.drive();
    a1.sync();
    for phone in [&a1, &b1] {
        assert_eq!(phone.state(&photo).as_deref(), Some("deleted"));
        assert_eq!(phone.state(&heart).as_deref(), Some("deleted"), "{}: the reaction went with it", phone.name);
    }
    assert_eq!(b1.get(&format!("/items/{heart}")).0, 410, "B's phone deleted its reaction on the server");
    for file in &got {
        assert!(open_file(&server, &b1, &dir.0, file).is_none(), "the files went with the message");
    }
    // lists/100 A2: both phones hand the photo's files to the app, which removes its opened copies
    // and the message's notification; the reaction is listed with it. Taking them empties the list.
    let objects: Vec<String> = got.iter().map(|f| f["object"].as_str().unwrap().to_owned()).collect();
    assert_eq!(objects.len(), 2, "the photo and its thumbnail");
    for phone in [&mut a1, &mut b1] {
        let gone = phone.engine.take_gone().unwrap();
        let listed = gone.iter().find(|g| g.id == photo).unwrap_or_else(|| panic!("{}: {gone:?}", phone.name));
        assert_eq!(listed.objects, objects, "{}", phone.name);
        assert!(gone.iter().any(|g| g.id == heart && g.objects.is_empty()), "{}: {gone:?}", phone.name);
        assert!(phone.engine.take_gone().unwrap().is_empty(), "{}", phone.name);
    }
    // B deletes the reply A kept: A's memory of it goes too.
    b1.engine.delete(&reply).unwrap();
    b1.drive();
    a1.sync();
    a1.drive();
    assert_eq!(a1.state(&memory).as_deref(), Some("deleted"));
    assert_eq!(a1.get(&format!("/items/{memory}")).0, 410);

    // Hide for me: B hides A's spoiler; it stays A's, and A's later edit doesn't bring it back.
    assert!(b1.engine.hide(&voice).is_err(), "your own messages are deleted, not hidden");
    b1.engine.hide(&spoiler).unwrap();
    assert_eq!(b1.state(&spoiler).as_deref(), Some("hidden"));
    a1.engine.edit(&spoiler, &json!({ "type": "text", "text": "the ending (edited)", "spoiler": true }).to_string(), None).unwrap();
    a1.drive();
    b1.sync();
    assert_eq!(b1.state(&spoiler).as_deref(), Some("hidden"));
    assert!(b1.text(&spoiler).is_none());
    assert_eq!(a1.text(&spoiler).as_deref(), Some("the ending (edited)"));

    // B's screen: what's left, in order.
    let page: Vec<String> = chat_page(&b1, 50, None).into_iter().filter(|i| i.state == "open").map(|i| i.id).collect();
    assert_eq!(page, [hello.clone(), voice.clone()]);
    // No push and no stored row carried any of the words.
    let sent = pushes(&server)[before..].to_vec();
    assert!(!sent.is_empty());
    let all = serde_json::to_string(&sent).unwrap();
    for words in ["good morning", "did you sleep", "lake", "the ending", "heart"] {
        assert!(!all.contains(words), "a push carried {words:?}");
    }
    assert!(b1.warnings().is_empty(), "{:?}", b1.warnings());
}

/// Phase 5a: a photo sent to be seen once. Opened: the key, the words and the file go on every
/// phone and the server. Unopened: it goes after 14 days (a fake clock). Either way it never comes
/// back on a restored phone.
#[test]
fn view_once_goes_when_opened_expires_unopened_at_14_days_and_never_comes_back() {
    let Some(Space { server, mut a1, mut a2, mut b1 }) = pair_and_link() else { return };
    let dir = temp_dir("once");
    let code = Engine::new_recovery_code().unwrap();
    b1.engine.seal_vault(&code).unwrap();
    b1.drive();
    let once_photo = |a1: &mut Phone, name: &str, seed: u32| {
        let file = upload_file(&server, a1, &dir.0, name, &noise(30_000, seed), json!({ "role": "full", "part": 0, "mime": "image/jpeg" }));
        let id = a1.engine.send("chat", &json!({ "type": "image", "album": [{ "type": "image", "part": 0 }] }).to_string(), Some(&json!({ "files": [file.clone()] }).to_string()), None, true).unwrap();
        a1.drive();
        (id, file)
    };
    assert!(a1.engine.send("chat", &json!({ "type": "text", "text": "x" }).to_string(), None, None, true).is_err(), "only photos and videos");

    // Opened.
    let (opened, opened_file) = once_photo(&mut a1, "once-1", 11);
    a2.sync();
    assert!(a2.engine.open_item(&opened).unwrap().is_none(), "the sender's other phones never keep it");
    b1.sync();
    assert!(b1.engine.open_item(&opened).unwrap().unwrap().view_once);
    assert!(open_file(&server, &b1, &dir.0, &opened_file).is_some());
    b1.engine.mark_viewed(&opened).unwrap();
    b1.drive();
    let gone = b1.engine.open_item(&opened).unwrap().unwrap();
    assert_eq!((gone.state.as_str(), gone.body, gone.media), ("viewed", None, None), "key, words and file references gone");
    a1.sync();
    assert_eq!(a1.state(&opened).as_deref(), Some("viewed"));
    assert_eq!(a1.get(&format!("/items/{opened}")).0, 410);
    assert!(open_file(&server, &a1, &dir.0, &opened_file).is_none(), "the blob went");

    // Unopened: still there at 13 days, gone at 15.
    let (unopened, unopened_file) = once_photo(&mut a1, "once-2", 12);
    b1.sync();
    let (status, body) = http_at(server.port, "POST", "/__test/expire-once", Some(r#"{"days":13}"#), "", None);
    assert_eq!((status, serde_json::from_slice::<Value>(&body).unwrap()["expired"].clone()), (200, json!(0)));
    b1.sync();
    assert_eq!(b1.state(&unopened).as_deref(), Some("open"));
    let (_, body) = http_at(server.port, "POST", "/__test/expire-once", Some(r#"{"days":15}"#), "", None);
    assert_eq!(serde_json::from_slice::<Value>(&body).unwrap()["expired"], json!(1));
    b1.sync();
    a1.sync();
    assert_eq!(b1.state(&unopened).as_deref(), Some("viewed"));
    assert_eq!(a1.state(&unopened).as_deref(), Some("viewed"));
    assert!(open_file(&server, &a1, &dir.0, &unopened_file).is_none());

    // A third, unopened, and an ordinary message: B restores on a new phone with the recovery code.
    let (third, _) = once_photo(&mut a1, "once-3", 13);
    let plain = a1.send("chat", json!({ "type": "text", "text": "this one stays" }));
    b1.sync();
    let account = b1.account.clone();
    let mut b2 = Phone::new(&server, "b2", Some(&account));
    let device = b2.device.clone();
    b2.engine.join_with_recovery(&account, &code, &device).unwrap();
    b2.drive();
    b2.sync();
    assert_eq!(b2.text(&plain).as_deref(), Some("this one stays"));
    for id in [&opened, &unopened, &third] {
        assert!(b2.engine.open_item(id).unwrap().is_none_or(|i| i.state != "open"), "a view-once photo never comes back on restore");
    }
}

/// Phase 5a: signals named by the two of them. The words travel inside the item, the partner's
/// notification reads them from there, and the Signals widget's catalogue follows the space.
#[test]
fn a_named_signal_goes_both_ways_and_the_widget_catalogue_follows() {
    let Some(Space { server, mut a1, mut a2, mut b1 }) = pair_and_link() else { return };
    let catalogue = |phone: &Phone| -> Vec<Value> {
        let snapshot: Value = serde_json::from_str(&phone.engine.widget_snapshot().unwrap()).unwrap();
        snapshot["signals"].as_array().cloned().unwrap_or_default()
    };
    assert!(catalogue(&b1).is_empty(), "the seven defaults are the widget's own");
    assert!(a1.engine.send("signal_kind", &json!({ "name": "", "emoji": "🧋" }).to_string(), None, None, false).is_err());
    assert!(a1.engine.send("signal_kind", &json!({ "name": "boba", "emoji": "🧋", "sound": "trumpet" }).to_string(), None, None, false).is_err(), "only the bundled sounds");
    let before = pushes(&server).len();
    let boba = a1.send("signal_kind", json!({ "name": "boba run", "emoji": "🧋", "sound": "water" }));
    b1.sync();
    a2.sync();
    let seen = catalogue(&b1);
    assert_eq!(seen.len(), 1);
    assert_eq!((seen[0]["id"].as_str(), seen[0]["name"].as_str(), seen[0]["sound"].as_str(), seen[0]["mine"].as_bool()), (Some(boba.as_str()), Some("boba run"), Some("water"), Some(false)));
    assert_eq!(catalogue(&a2)[0]["mine"], json!(true));
    assert!(pushes_to(&server, &b1.device, before).is_empty(), "naming one pushes nothing");

    // B sends it: A's notification extension words it from inside the item.
    let sent = b1.send("signal", json!({ "signal": boba, "name": "boba run", "emoji": "🧋", "sound": "water" }));
    let push = push_for(&server, &a1.device, before, &sent);
    assert!(!push.to_string().contains("boba"), "no words in the push");
    let mut nse = a1.extension();
    let (result, _) = a1.on_push(&mut nse, &push["payload"]);
    assert!(result.opened);
    assert_eq!(result.presentation.title.as_deref(), Some("your partner sent you boba run 🧋"));
    assert_eq!(result.presentation.sound.as_deref(), Some("SignalsWidget-water.caf"));
    let snapshot: Value = serde_json::from_str(&a1.engine.widget_snapshot().unwrap()).unwrap();
    assert_eq!(snapshot["fromPartner"]["name"], json!("boba run"));

    // B names one too; A's catalogue has both, and A sends B's back.
    let lantern = b1.send("signal_kind", json!({ "name": "lantern walk", "emoji": "🏮", "sound": "night", "colour": "#ff7d4a" }));
    a1.sync();
    assert_eq!(catalogue(&a1).len(), 2);
    assert_eq!((&catalogue(&a1)[0]["colour"], &catalogue(&a1)[1]["colour"]), (&Value::Null, &json!("#ff7d4a")), "its own colour, when it has one");
    let back = a1.send("signal", json!({ "signal": lantern, "name": "lantern walk", "emoji": "🏮", "sound": "night" }));
    b1.sync();
    assert_eq!(body_of(&b1, &back)["name"], json!("lantern walk"));
    let snapshot: Value = serde_json::from_str(&b1.engine.widget_snapshot().unwrap()).unwrap();
    assert_eq!(snapshot["fromPartner"]["emoji"], json!("🏮"));

    // B makes theirs anew: both catalogues follow, and nothing is pushed. A colour that isn't one is none.
    let quiet = pushes(&server).len();
    b1.engine.edit(&lantern, &json!({ "name": "lanterns", "emoji": "🏮", "sound": "night", "colour": "red" }).to_string(), None).unwrap();
    b1.drive();
    a1.sync();
    assert_eq!((catalogue(&a1)[1]["name"].as_str(), &catalogue(&a1)[1]["colour"]), (Some("lanterns"), &Value::Null));
    assert!(pushes_to(&server, &a1.device, quiet).is_empty(), "changing one pushes nothing");

    // A deletes theirs: it leaves both catalogues; the signal already sent keeps its words.
    a1.engine.delete(&boba).unwrap();
    a1.drive();
    b1.sync();
    assert_eq!(catalogue(&b1).len(), 1);
    assert_eq!(body_of(&a1, &sent)["name"], json!("boba run"));
}

/// Phase 5b (5a's follow-up): a week offline. A sends 2,000 messages too big to ride inside their
/// key messages while B's phone is away; B's one sync catches up in pages of 100 items per fetch
/// and 100 key backups per request: a few dozen requests in all, never one per item, well inside
/// the server's 300 a minute per device.
///
/// Ten minutes in a debug build, four in release (phase 5d, 5c Unresolved 8): `npm run core:test`
/// runs it in `--release`, and a debug `cargo test` leaves it out (ignored).
#[test]
#[cfg_attr(debug_assertions, ignore = "run in --release by npm run core:test")]
fn a_week_offline_catches_up_in_batches_of_a_hundred() {
    let Some(Space { server, mut a1, a2: _a2, mut b1 }) = pair_and_link() else { return };
    let reset = || assert_eq!(http_at(server.port, "POST", "/__test/reset-limits", None, "", None).0, 200);
    let filler = "x".repeat(3500);
    let mut sent = Vec::new();
    let started_sending = Instant::now();
    for n in 0..2000 {
        sent.push(a1.engine.send("chat", &json!({ "type": "text", "text": format!("{n} {filler}") }).to_string(), None, None, false).unwrap());
        if n % 50 == 49 {
            a1.drive();
            reset();
        }
    }
    a1.drive();
    reset();
    eprintln!("2,000 sent in {:.1} s", started_sending.elapsed().as_secs_f64());
    // B comes back: one sync, every request it makes counted (and none may be turned away).
    b1.engine.sync().unwrap();
    let started = Instant::now();
    let mut made: Vec<(String, String, u16, usize)> = Vec::new();
    loop {
        let requests = b1.engine.next_requests().unwrap();
        if requests.is_empty() {
            break;
        }
        assert!(started.elapsed() < Duration::from_secs(600), "the catch-up never ends: {} requests", made.len());
        for r in requests {
            let (status, body) = http(b1.port, &r.method, &r.path, r.body.as_deref(), &b1.token, Some(&b1.device));
            let asked: Value = r.body.as_deref().map(|b| serde_json::from_str(b).unwrap()).unwrap_or(Value::Null);
            let n = asked["ids"].as_array().or(asked["records"].as_array()).map_or(0, Vec::len);
            made.push((r.method.clone(), r.path.clone(), status, n));
            b1.engine.handle_response(r.id, status, &body).unwrap();
        }
    }
    let count = |m: &str, p: &str| made.iter().filter(|(mm, pp, _, _)| mm == m && pp.starts_with(p)).count();
    let summary: Vec<String> = made.iter().map(|(m, p, s, n)| format!("{m} {} {s} ({n})", p.split('?').next().unwrap())).collect();
    eprintln!("catch-up: {} requests in {:.1} s: {summary:?}", made.len(), started.elapsed().as_secs_f64());
    assert!(made.iter().all(|(_, _, s, _)| *s != 429), "turned away: {summary:?}");
    assert!(made.len() < 100, "{} requests: {summary:?}", made.len());
    assert!(made.iter().all(|(_, _, _, n)| *n <= 100), "a batch over 100: {summary:?}");
    assert!(!made.iter().any(|(m, p, _, _)| m == "GET" && p.starts_with("/items/") && !p.starts_with("/items/changes") && !p.starts_with("/items/backups")), "one by one: {summary:?}");
    assert!(!made.iter().any(|(m, p, _, _)| m == "PUT" && p.starts_with("/items/backups/")), "one backup at a time: {summary:?}");
    assert!(count("PUT", "/items/backups") >= 20, "{summary:?}");
    assert!(count("GET", "/mls/inbox") <= 12, "{summary:?}");
    // Everything opened, and B's key backup holds every one of them.
    let chat = b1.engine.items_where(&ilov3u_core::ItemFilter { kinds: vec!["chat".into()], ..Default::default() }).unwrap();
    assert_eq!(chat.len(), 2000);
    assert!(chat.iter().all(|i| i.state == "open"), "all open");
    assert_eq!(b1.text(&sent[1999]).map(|t| t.starts_with("1999 ")), Some(true));
    let (_, backups) = b1.get("/items/backups");
    assert_eq!(backups["backups"].as_array().unwrap().len(), 2000, "every key backed up");
    assert!(b1.warnings().is_empty(), "{:?}", b1.warnings());
    // A batch the server answers in part: an unknown id is refused, not dropped silently.
    let (status, answer) = b1.call("POST", "/items/fetch", Some(json!({ "ids": [sent[0].clone(), "00000000-0000-4000-8000-000000000000"] })));
    assert_eq!(status, 200);
    assert_eq!(answer["items"].as_array().unwrap().len(), 1);
    assert_eq!(answer["refused"][0]["error"], "not_found");
    let too_many: Vec<String> = sent[..101].to_vec();
    assert_eq!(b1.call("POST", "/items/fetch", Some(json!({ "ids": too_many }))).0, 400, "at most 100 at once");
}

/// Phase 5a (MIGRATION-MAP §6): 500 messages sent at the same seconds page back from the newest to
/// the first, 50 at a time, without a gap or a repeat, on the sender's phone and the partner's; the
/// read receipt clears the badge and goes only forward.
#[test]
fn five_hundred_messages_at_the_same_seconds_page_without_a_gap_and_read_receipts_clear_the_badge() {
    let Some(Space { server, mut a1, a2: _a2, mut b1 }) = pair_and_link() else { return };
    // Each message costs its phones about three requests (the item, its key message, the key's
    // backup) against the server's 300 a minute per device: 50 at a time, the limits reset between.
    let reset = || assert_eq!(http_at(server.port, "POST", "/__test/reset-limits", None, "", None).0, 200);
    let mut sent = Vec::new();
    for n in 0..500 {
        sent.push(a1.engine.send("chat", &json!({ "type": "text", "text": format!("message {n}") }).to_string(), None, None, false).unwrap());
        if n % 50 == 49 {
            a1.drive();
            reset();
            b1.sync();
            reset();
        }
    }
    for phone in [&a1, &b1] {
        let mut paged: Vec<String> = Vec::new();
        let mut before = None;
        loop {
            let page = chat_page(phone, 50, before);
            if page.is_empty() {
                break;
            }
            assert!(page.len() <= 50);
            before = Some(page[0].place);
            paged.splice(0..0, page.into_iter().map(|i| i.id));
        }
        assert_eq!(paged, sent, "{}: every message once, in order", phone.name);
        let seconds: std::collections::HashSet<i64> = chat_page(phone, 500, None).iter().map(|i| i.created_at).collect();
        assert!(seconds.len() < 250, "{}: the times are no use as a cursor ({} distinct)", phone.name, seconds.len());
    }
    // The badge: 500 unread, shown as 99; a read receipt half way, then to the end.
    assert_eq!(b1.engine.unread().unwrap(), 99);
    let receipt = b1.engine.mark_read(&sent[449]).unwrap().unwrap();
    b1.drive();
    assert_eq!(b1.engine.unread().unwrap(), 50);
    assert_eq!(b1.engine.mark_read(&sent[499]).unwrap(), Some(receipt.clone()), "the same receipt, edited forward");
    b1.drive();
    assert_eq!(b1.engine.unread().unwrap(), 0);
    assert_eq!(b1.engine.mark_read(&sent[10]).unwrap(), None, "never back");
    assert_eq!(b1.engine.badge("2026-12-09").unwrap(), 0);
    // A sees how far B read: B's receipt, through the last message.
    a1.sync();
    let receipts = a1.engine.items_where(&ilov3u_core::ItemFilter { kinds: vec!["read".into()], ..Default::default() }).unwrap();
    assert_eq!(receipts.len(), 1);
    assert!(!receipts[0].mine);
    assert_eq!(body_of(&a1, &receipt)["through"], json!(sent[499]));
    // B answering counts as reading: A's new message, then B's reply, leaves B nothing unread.
    a1.send("chat", json!({ "type": "text", "text": "you there?" }));
    b1.sync();
    assert_eq!(b1.engine.unread().unwrap(), 1);
    b1.send("chat", json!({ "type": "text", "text": "here ♡" }));
    assert_eq!(b1.engine.unread().unwrap(), 0);
    // Request 597: a drawing for the lock screen never shows in the chat. It doesn't count, and sending one answers nothing.
    let drawing = |on: Option<&str>| {
        let mut drawing = json!({ "v": 1, "strokes": [[0, 1, 10, 10, 0]] });
        if let Some(on) = on {
            drawing["on"] = json!(on);
        }
        json!({ "type": "image", "drawing": drawing })
    };
    a1.send("chat", drawing(Some("lock")));
    b1.sync();
    assert_eq!((b1.engine.unread().unwrap(), b1.engine.badge("2026-12-28").unwrap()), (0, 0), "a card alone");
    a1.send("chat", json!({ "type": "text", "text": "did you see it?" }));
    a1.send("chat", drawing(None));
    a1.send("chat", drawing(Some("home")));
    b1.sync();
    b1.send("chat", drawing(Some("lock")));
    assert_eq!((b1.engine.unread().unwrap(), b1.engine.badge("2026-12-28").unwrap()), (2, 2), "the words and the love note, past both cards");
    // The profile's look (`scene`, `wear`) comes over as it was sent.
    let look = json!({ "text": "us two", "font": "flourish", "colour": "#c43c6a", "effect": "foil", "scene": "snow", "wear": { "me": { "ring": "bow", "nameLook": null }, "you": null }, "setAt": 1_798_300_000 });
    let title = a1.send("us_title", look.clone());
    b1.sync();
    assert_eq!(body_of(&b1, &title), look);
}

// ---------- The shrine (phase 5b) ----------

/// The shrine's parts as a phone holds them: kind -> the open items' bodies, newest `setAt` first.
fn shrine_of(phone: &Phone) -> std::collections::BTreeMap<String, Vec<(String, bool, Value)>> {
    let kinds = ["shrine_hero", "shrine_look", "shrine_bio", "pin", "song", "shrine_notice", "comment", "reaction"];
    let filter = ilov3u_core::ItemFilter { kinds: kinds.iter().map(|k| (*k).to_owned()).collect(), ..Default::default() };
    let mut out: std::collections::BTreeMap<String, Vec<(String, bool, Value)>> = Default::default();
    for i in phone.engine.items_where(&filter).unwrap().into_iter().filter(|i| i.state == "open") {
        let body: Value = serde_json::from_str(i.body.as_deref().unwrap_or("null")).unwrap();
        out.entry(i.kind.clone().unwrap()).or_default().push((i.id, i.mine, body));
    }
    for list in out.values_mut() {
        list.sort_by_key(|(_, _, b)| std::cmp::Reverse(b["setAt"].as_i64().unwrap_or(0)));
    }
    out
}

/// Phase 5b: the shrine is sealed items. Each part one partner sets, the other sees (A sets the
/// hero, look, bio, a song and pins; B a pin and a comment); the parts ask for no push, a notice
/// does, with no words, and takes the partner's reaction; B swaps the hero by setting theirs; 13
/// pins all arrive (the free 12 are counted on the phone, never refused); and a recovery restore
/// brings the whole shrine back.
#[test]
fn the_shrine_is_decorated_for_each_other_and_a_restore_brings_it_back() {
    let Some(Space { server, mut a1, a2, mut b1 }) = pair_and_link() else { return };
    let dir = std::env::temp_dir().join(format!("ilov3u-e2e-shrine-{}", uuid_v4().unwrap()));
    std::fs::create_dir_all(&dir).unwrap();
    let code = Engine::new_recovery_code().unwrap();
    a1.engine.seal_vault(&code).unwrap();
    a1.drive();
    let photo = |phone: &mut Phone, name: &str, seed: u32| -> String {
        let file = upload_file(&server, phone, &dir, name, &noise(40_000, seed), json!({ "role": "full", "mime": "image/jpeg", "width": 800, "height": 1000 }));
        let id = phone.engine.send("media", "{}", Some(&json!({ "files": [file] }).to_string()), None, false).unwrap();
        phone.drive();
        format!("media:{id}")
    };
    let before = pushes(&server).len();
    let hero_photo = photo(&mut a1, "hero-a", 1);
    let hero = a1.send("shrine_hero", json!({ "photo": hero_photo, "frame": "lace", "setAt": 1000 }));
    let look = a1.send("shrine_look", json!({ "background": "dots", "font": "default", "colour": "plum", "animation": "none", "setAt": 1001 }));
    let bio = a1.send("shrine_bio", json!({ "lines": ["two little moons", "since the spring"], "setAt": 1002 }));
    let song = a1.send("song", json!({ "url": "https://music.apple.com/us/album/a/1?i=2", "setAt": 1003 }));
    let note_pin = a1.send("pin", json!({ "type": "note", "text": "see you friday", "colour": "mint", "setAt": 1004 }));
    let parts = [&hero, &look, &bio, &song, &note_pin];
    // The parts ask for no push of their own.
    std::thread::sleep(Duration::from_millis(500));
    let quiet: Vec<Value> = pushes_to(&server, &b1.device, before).into_iter().filter(|p| parts.iter().any(|id| p["payload"]["ilov3u"]["item"] == json!(id))).collect();
    assert!(quiet.is_empty(), "no push for a part: {quiet:?}");
    // The notice does, with no words in it; B's phone words it through the core.
    let notice = a1.send("shrine_notice", json!({ "part": "hero", "action": "swapped", "ref": hero, "setAt": 1005 }));
    let push = push_for(&server, &b1.device, before, &notice);
    let text = push.to_string();
    for word in ["moons", "friday", "lace", "hero"] {
        assert!(!text.contains(word), "the push carries no words: {word}");
    }
    let mut nse = b1.extension();
    let (shown, _) = b1.on_push(&mut nse, &push["payload"]);
    assert!(shown.opened);
    assert_eq!(shown.presentation.body, "there's a new hero photo");
    drop(nse);

    // B sees every part, as A set it.
    b1.sync();
    let seen = shrine_of(&b1);
    assert_eq!(seen["shrine_hero"][0].2["photo"], json!(hero_photo));
    assert_eq!(seen["shrine_look"][0].2["background"], "dots");
    assert_eq!(seen["shrine_bio"][0].2["lines"][0], "two little moons");
    assert_eq!(seen["song"][0].2["url"], "https://music.apple.com/us/album/a/1?i=2");
    assert_eq!(seen["pin"][0].2["text"], "see you friday");
    assert!(seen["pin"].iter().all(|(_, mine, _)| !mine));
    // The hero's photo opens on B's phone.
    let hero_media = hero_photo.trim_start_matches("media:");
    let file = files_of(&b1, hero_media).remove(0);
    assert_eq!(open_file(&server, &b1, &dir, &file).as_deref(), Some(&noise(40_000, 1)[..]));
    // B reacts to the notice; A sees it.
    let reaction = b1.engine.react(&notice, Some("🥹")).unwrap().unwrap();
    b1.drive();
    a1.sync();
    assert_eq!(children(&a1, &notice).iter().map(|k| (k.0.as_str(), k.2["reaction"].clone())).collect::<Vec<_>>(), [("reaction", json!("🥹"))]);

    // B swaps the hero: B's own photo, newer; both phones show B's.
    let b_photo = photo(&mut b1, "hero-b", 2);
    let swap = b1.send("shrine_hero", json!({ "photo": b_photo, "frame": "polaroid", "setAt": 2000 }));
    let b_notice = b1.send("shrine_notice", json!({ "part": "hero", "action": "swapped", "ref": swap, "setAt": 2001 }));
    a1.sync();
    for phone in [&a1, &b1] {
        let shrine = shrine_of(phone);
        assert_eq!(shrine["shrine_hero"][0].0, swap, "{}: the newest hero shows", phone.name);
        assert_eq!(shrine["shrine_hero"][0].2["frame"], "polaroid");
        assert_eq!(shrine["shrine_hero"].len(), 2, "A's stays, under B's");
    }
    // A can't edit B's hero (only its author); A's answer is a reaction on B's notice.
    assert!(a1.engine.edit(&swap, &json!({ "photo": hero_photo, "setAt": 3000 }).to_string(), None).is_err(), "only its author edits a part");
    a1.engine.react(&b_notice, Some("heart")).unwrap().unwrap();
    a1.drive();

    // Pins past the free 12: all 13 arrive (counted on the phone, never refused); a comment on one.
    let reset = || assert_eq!(http_at(server.port, "POST", "/__test/reset-limits", None, "", None).0, 200);
    reset();
    let mut pins = vec![note_pin.clone()];
    for n in 1..12 {
        pins.push(a1.send("pin", json!({ "type": "note", "text": format!("pin {n}"), "setAt": 4000 + n })));
    }
    pins.push(b1.send("pin", json!({ "type": "note", "text": "the thirteenth", "setAt": 5000 })));
    let comment = a1.send("comment", json!({ "parent": pins[12], "text": "love this one" }));
    reset();
    a1.sync();
    b1.sync();
    for phone in [&a1, &b1] {
        let shrine = shrine_of(phone);
        assert_eq!(shrine["pin"].len(), 13, "{}: all 13 pins", phone.name);
        assert_eq!(shrine["comment"][0].2["text"], "love this one");
    }
    // B takes their pin down: the comment goes with it, on both phones.
    b1.engine.delete(&pins[12]).unwrap();
    b1.drive();
    a1.sync();
    assert_eq!(a1.state(&comment).as_deref(), Some("deleted"));
    assert!(!shrine_of(&b1).contains_key("comment"));

    // Each picks their own chat look (a `look` item each, no push); each phone sees both.
    let quiet_from = pushes(&server).len();
    let a_look = a1.send("look", json!({ "theme": "cream", "bubble": "cloud", "font": "handwritten", "sound": "chime", "wallpaper": hero_photo, "setAt": 6000 }));
    let b_look = b1.send("look", json!({ "theme": "midnight-garden", "bubble": "pill", "font": "pixel", "sound": "bell", "setAt": 6001 }));
    a1.sync();
    b1.sync();
    for (phone, theirs_id, theirs_theme) in [(&a1, &b_look, "midnight-garden"), (&b1, &a_look, "cream")] {
        let filter = ilov3u_core::ItemFilter { kinds: vec!["look".to_owned()], ..Default::default() };
        let looks: Vec<(String, bool, Value)> = phone.engine.items_where(&filter).unwrap().into_iter().map(|i| (i.id, i.mine, serde_json::from_str(i.body.as_deref().unwrap()).unwrap())).collect();
        assert_eq!(looks.len(), 2, "{}: both looks", phone.name);
        let theirs = looks.iter().find(|(_, mine, _)| !mine).unwrap();
        assert_eq!(&theirs.0, theirs_id);
        assert_eq!(theirs.2["theme"], theirs_theme);
    }
    std::thread::sleep(Duration::from_millis(500));
    let look_pushes: Vec<Value> = pushes(&server).into_iter().skip(quiet_from).filter(|p| [&a_look, &b_look].iter().any(|id| p["payload"]["ilov3u"]["item"] == json!(id))).collect();
    assert!(look_pushes.is_empty(), "no push for a look: {look_pushes:?}");

    // Nothing plain about the shrine, the looks or the song reaches the server: not one table row,
    // push or log line carries their words, kinds or link. (Long words only: a short one could turn
    // up by chance inside a ciphertext's base64.)
    let (status, dump) = http_at(server.port, "GET", "/__test/dump", None, "", None);
    assert_eq!(status, 200);
    let dump: Value = serde_json::from_slice(&dump).unwrap();
    assert!(dump["tables"]["sealed_items"].as_array().is_some_and(|rows| rows.len() > 20), "the dump holds the items");
    assert!(dump["logged"].as_array().is_some(), "the dump holds the log");
    let everything = format!("{dump}{}", Value::Array(pushes(&server)));
    for word in [
        "two little moons", "since the spring", "see you friday", "the thirteenth", "love this one", "music.apple.com",
        "shrine_hero", "shrine_look", "shrine_bio", "shrine_notice", "\"pin\"", "\"song\"", "\"look\"", "\"comment\"",
        "polaroid", "midnight-garden", "handwritten", "\"swapped\"", "🥹",
    ] {
        assert!(!everything.contains(word), "nothing plain reaches the server: {word}");
    }

    // A's phones are lost; the recovery code brings the shrine back on a3.
    let a_account = a1.account.clone();
    a1.sync();
    drop(a1);
    drop(a2);
    let mut a3 = Phone::new(&server, "a3", Some(&a_account));
    let (account, device) = (a3.account.clone(), a3.device.clone());
    a3.engine.join_with_recovery(&account, &code, &device).unwrap();
    a3.drive();
    a3.sync();
    assert!(a3.engine.status().unwrap().joined, "{:?}", a3.warnings());
    let back = shrine_of(&a3);
    assert_eq!(back["shrine_hero"][0].0, swap, "B's hero, still on top");
    assert!(back["shrine_hero"].iter().any(|(id, mine, _)| id == &hero && *mine), "A's own hero, A's again");
    assert_eq!(back["shrine_look"][0].0, look);
    assert_eq!(back["shrine_bio"][0].2["lines"][1], "since the spring");
    assert_eq!(back["song"][0].0, song);
    assert_eq!(back["pin"].len(), 12);
    assert_eq!(back["shrine_notice"].len(), 2);
    assert!(back["reaction"].iter().any(|(id, mine, _)| id == &reaction && !mine));
    let file = files_of(&a3, hero_media).remove(0);
    assert_eq!(open_file(&server, &a3, &dir, &file).as_deref(), Some(&noise(40_000, 1)[..]), "A's photo opens again");
    for phone in [&a3, &b1] {
        assert!(phone.warnings().is_empty(), "{}: {:?}", phone.name, phone.warnings());
    }
    let _ = std::fs::remove_dir_all(&dir);
}

fn dump(server: &Server) -> Value {
    let (status, dump) = http_at(server.port, "GET", "/__test/dump", None, "", None);
    assert_eq!(status, 200);
    serde_json::from_slice(&dump).unwrap()
}

fn distance_of(phone: &Phone) -> Value {
    serde_json::from_str(&phone.engine.distance().unwrap()).unwrap()
}

/// `kind` items on this phone: (id, mine, body), open ones only.
fn bodies(phone: &Phone, kind: &str) -> Vec<(String, bool, Value)> {
    let filter = ilov3u_core::ItemFilter { kinds: vec![kind.to_owned()], ..Default::default() };
    phone.engine.items_where(&filter).unwrap().into_iter().filter(|i| i.state == "open").map(|i| (i.id, i.mine, serde_json::from_str(i.body.as_deref().unwrap()).unwrap())).collect()
}

/// Shares a location and runs the outbox; then every phone in `others` learns it.
fn share(phone: &mut Phone, lat: f64, lon: f64) {
    phone.engine.share_location(&json!({ "lat": lat, "lon": lon }).to_string()).unwrap();
    phone.drive();
}

fn refresh(phone: &mut Phone) {
    phone.sync();
    phone.engine.refresh_locations().unwrap();
    phone.drive();
}

#[test]
fn days_moods_and_distance_go_between_both_phones_and_nothing_plain_reaches_the_server() {
    let Some(Space { server, mut a1, mut a2, mut b1 }) = pair_and_link() else { return };
    let code = Engine::new_recovery_code().unwrap();
    a1.engine.seal_vault(&code).unwrap();
    a1.drive();
    let t0 = now_secs();
    let a_account = a1.account.clone();

    // A mood in each person's own day, across two zones a day apart: A in Kiritimati (UTC+14) is on
    // the 10th while B in Pago Pago (UTC-11) is still on the 9th.
    let a_mood = a1.send("mood", json!({ "day": "2026-12-10", "zone": "Pacific/Kiritimati", "mood": "rose", "energy": 3, "feeling": "excited", "note": "a gentle morning walk", "setAt": t0 }));
    let b_mood = b1.send("mood", json!({ "day": "2026-12-09", "zone": "Pacific/Pago_Pago", "mood": "night", "energy": 1, "feeling": null, "setAt": t0 }));
    // A changes their mind the same day: an edit, still one item.
    a1.engine.edit(&a_mood, &json!({ "day": "2026-12-10", "zone": "Pacific/Kiritimati", "mood": "iris", "energy": 4, "feeling": "excited", "note": "a gentle morning walk", "setAt": t0 + 60 }).to_string(), None).unwrap();
    a1.drive();
    // A bad check-in never leaves the phone.
    assert!(a1.engine.send("mood", &json!({ "day": "the tenth", "mood": "rose", "energy": 3 }).to_string(), None, None, false).is_err());
    assert!(a1.engine.send("mood", &json!({ "day": "2026-12-10", "mood": "rose", "energy": 9 }).to_string(), None, None, false).is_err());
    a1.sync();
    b1.sync();
    a2.sync();
    for phone in [&a1, &a2, &b1] {
        let moods = bodies(phone, "mood");
        assert_eq!(moods.len(), 2, "{}: one each", phone.name);
        let a = moods.iter().find(|m| m.0 == a_mood).unwrap();
        let b = moods.iter().find(|m| m.0 == b_mood).unwrap();
        assert_eq!((a.2["day"].as_str(), a.2["mood"].as_str(), a.2["energy"].as_u64()), (Some("2026-12-10"), Some("iris"), Some(4)), "{}", phone.name);
        assert_eq!((b.2["day"].as_str(), b.2["zone"].as_str()), (Some("2026-12-09"), Some("Pacific/Pago_Pago")), "{}", phone.name);
        assert_eq!(a.1, phone.name.starts_with('a'), "{}: A's mood is A's", phone.name);
    }

    // "together since" and the countdown's meeting, on both phones.
    a1.send("together", json!({ "since": "2024-02-14", "setAt": t0 }));
    b1.send("meeting", json!({ "at": "2027-01-10T18:00:00Z", "zone": "Europe/London", "since": "2026-12-01", "start": "2026-12-01", "setAt": t0 }));
    a1.sync();
    b1.sync();
    for phone in [&a1, &b1] {
        assert_eq!(bodies(phone, "together")[0].2["since"], "2024-02-14", "{}", phone.name);
        assert_eq!(bodies(phone, "meeting")[0].2["at"], "2027-01-10T18:00:00Z", "{}", phone.name);
        let stats: Value = serde_json::from_str(&phone.engine.stats("2026-12-09", 0).unwrap()).unwrap();
        assert_eq!(stats["daysTogether"], 1030, "{}: 2024-02-14 to 2026-12-09, the first day being day 1", phone.name);
    }

    // Distance: hidden until both turn it on. A turns it on: nothing to share yet, nothing shown.
    let backups_before = a1.get("/items/backups").1["backups"].as_array().map_or(0, Vec::len);
    let a_on = a1.send("distance", json!({ "on": true, "setAt": t0 }));
    b1.sync();
    assert!(a1.engine.share_location(&json!({ "lat": 51.5072, "lon": -0.1276 }).to_string()).is_err(), "not until B turns it on too");
    assert!(b1.engine.share_location(&json!({ "lat": 48.8566, "lon": 2.3522 }).to_string()).is_err(), "B's is off");
    for phone in [&a1, &b1] {
        assert!(distance_of(phone)["km"].is_null(), "{}: hidden", phone.name);
        assert!(distance_of(phone)["sky"].is_null(), "{}: nor the sky (request 503)", phone.name);
    }
    assert_eq!(distance_of(&b1)["theirs"], true);
    assert_eq!(distance_of(&b1)["mine"], false);

    // B turns it on; both share (London and Paris, about 344 km apart); each sees the distance.
    b1.send("distance", json!({ "on": true, "setAt": t0 + 1 }));
    a1.sync();
    share(&mut b1, 48.8566, 2.3522);
    share(&mut a1, 51.5072, -0.1276);
    refresh(&mut a1);
    refresh(&mut b1);
    for phone in [&a1, &b1] {
        let d = distance_of(phone);
        assert_eq!((d["mine"].as_bool(), d["theirs"].as_bool()), (Some(true), Some(true)), "{}: {d}", phone.name);
        let km = d["km"].as_f64().unwrap_or_else(|| panic!("{}: {d}", phone.name));
        assert!((km - 344.0).abs() < 5.0, "{}: {km}", phone.name);
    }
    // Request 519: the very same number on both, so they never round to different ones.
    assert_eq!(distance_of(&a1)["km"], distance_of(&b1)["km"]);
    // A place that arrives is news for what shows the distance; the same places again aren't.
    share(&mut a1, 51.5072, -0.1276);
    b1.engine.take_changed().unwrap();
    b1.sync();
    b1.drive();
    let news = b1.engine.take_changed().unwrap();
    assert!(news.items.iter().any(|c| c.kind.as_deref() == Some("distance")), "{news:?}");
    refresh(&mut b1);
    assert_eq!(b1.engine.take_changed().unwrap().items.iter().filter(|c| c.kind.as_deref() == Some("distance")).count(), 0);
    // The weather rides in this person's own `distance` item (request 548): sealed like any item, there on the
    // partner's phone, news for the page, and never a push.
    assert!(!ilov3u_core::items::asks_for_push(Some("distance"), &json!({ "on": true, "weather": { "sky": "rain" } })));
    let weather = json!({ "sky": "rain", "wind": 1, "temp": 4, "at": t0 });
    a1.engine.edit(&a_on, &json!({ "on": true, "setAt": t0, "weather": weather }).to_string(), None).unwrap();
    a1.drive();
    b1.sync();
    b1.drive();
    let theirs = bodies(&b1, "distance").into_iter().find(|d| d.0 == a_on).unwrap();
    assert_eq!(theirs.2, json!({ "on": true, "setAt": t0, "weather": weather }));
    assert!(distance_of(&b1)["km"].is_number(), "still both on");
    b1.engine.take_changed().unwrap();
    // The sky's colours: whole degrees, each phone's own side first.
    assert_eq!(distance_of(&a1)["sky"], json!({ "mine": { "lat": 52, "lon": 0 }, "theirs": { "lat": 49, "lon": 2 } }));
    assert_eq!(distance_of(&b1)["sky"]["mine"], json!({ "lat": 49, "lon": 2 }));

    // Only the latest per device: A moves (to Brussels), and a2 shares from Lyon; the server keeps
    // one row per device, and B goes by A's newest.
    share(&mut a1, 50.8503, 4.3517);
    a2.sync();
    wait_past(now_secs());
    share(&mut a2, 45.764, 4.8357);
    refresh(&mut b1);
    let rows = dump(&server)["tables"]["locations"].as_array().cloned().unwrap_or_default();
    assert_eq!(rows.len(), 3, "one row each for a1, a2 and b1: {rows:?}");
    let km = distance_of(&b1)["km"].as_f64().unwrap();
    assert!((km - 392.0).abs() < 6.0, "Paris to Lyon, the newest of A's: {km}");
    // Never backed up: no key backup for a location, and the vault's list didn't grow.
    let backups_after = a1.get("/items/backups").1["backups"].as_array().map_or(0, Vec::len);
    assert_eq!(backups_after, backups_before + 2, "only the two distance switches were backed up, never a location");
    let all_items = dump(&server)["tables"]["sealed_items"].as_array().cloned().unwrap_or_default();
    assert!(all_items.iter().all(|row| !row["id"].as_str().unwrap_or("").starts_with("loc-")), "a location is no item row");

    // Nothing plain about a mood, a day, a status or a location reaches the server.
    let everything = format!("{}{}", dump(&server), Value::Array(pushes(&server)));
    for word in [
        "a gentle morning walk", "Pacific/Kiritimati", "Pacific/Pago_Pago", "Europe/London", "2024-02-14", "2027-01-10",
        "\"mood\"", "\"distance\"", "\"location\"", "\"together\"", "\"meeting\"", "\"excited\"", "\"iris\"",
        "\"lat\"", "\"lon\"",
    ] {
        assert!(!everything.contains(word), "nothing plain reaches the server: {word}");
    }
    // A location asks for no push.
    assert!(!pushes(&server).iter().any(|p| p.to_string().contains("loc-")), "no push for a location");

    // 24 hours later (a fake clock on the phones and on the server's rows) they're gone.
    assert_eq!(http_at(server.port, "POST", "/__test/age-locations", Some(&json!({ "hours": 25 }).to_string()), "", None).0, 200);
    Engine::test_shift_clock(25 * 3600);
    refresh(&mut b1);
    refresh(&mut a1);
    for phone in [&a1, &b1] {
        let d = distance_of(phone);
        assert!(d["km"].is_null() && d["mineAt"].is_null() && d["theirsAt"].is_null(), "{}: gone after 24 hours: {d}", phone.name);
    }
    assert!(dump(&server)["tables"]["locations"].as_array().is_none_or(Vec::is_empty), "the server's rows went too");
    Engine::test_shift_clock(-25 * 3600);

    // Both share again; then B turns it off: B's rows go from the server and B's location from
    // every phone of A's, and neither shows a distance.
    share(&mut a1, 51.5072, -0.1276);
    share(&mut b1, 48.8566, 2.3522);
    refresh(&mut a1);
    refresh(&mut a2);
    assert!(distance_of(&a1)["km"].is_number() && distance_of(&a2)["km"].is_number());
    let b_switch = bodies(&b1, "distance").into_iter().find(|d| d.1).unwrap().0;
    b1.engine.edit(&b_switch, &json!({ "on": false, "setAt": t0 + 100 }).to_string(), None).unwrap();
    b1.engine.forget_locations().unwrap();
    let log = b1.drive();
    assert!(log.iter().any(|(m, p, s)| m == "DELETE" && p == "/items/locations" && *s == 200), "{log:?}");
    let rows = dump(&server)["tables"]["locations"].as_array().cloned().unwrap_or_default();
    assert!(rows.iter().all(|r| r["user_id"] != json!(b1.account)), "B's rows are gone: {rows:?}");
    assert!(!rows.is_empty(), "A's own stay");
    assert!(b1.engine.share_location(&json!({ "lat": 48.8566, "lon": 2.3522 }).to_string()).is_err(), "off is off");
    for phone in [&mut a1, &mut a2] {
        refresh(phone);
        let d = distance_of(phone);
        assert_eq!(d["theirs"], false, "{}", phone.name);
        assert!(d["km"].is_null() && d["theirsAt"].is_null(), "{}: B's location is gone here too: {d}", phone.name);
    }
    let d = distance_of(&b1);
    assert!(d["km"].is_null() && d["mineAt"].is_null() && d["theirsAt"].is_null() && d["sky"].is_null(), "and on B's: {d}");
    for phone in [&a1, &a2, &b1] {
        assert!(phone.warnings().is_empty(), "{}: {:?}", phone.name, phone.warnings());
    }

    // A's phones are lost; the recovery code brings back the moods and the switches, never a
    // location (A's own was still on the server).
    a1.sync();
    drop(a1);
    drop(a2);
    let mut a3 = Phone::new(&server, "a3", Some(&a_account));
    let (account, device) = (a3.account.clone(), a3.device.clone());
    a3.engine.join_with_recovery(&account, &code, &device).unwrap();
    a3.drive();
    a3.sync();
    a3.engine.refresh_locations().unwrap();
    a3.drive();
    assert!(a3.engine.status().unwrap().joined, "{:?}", a3.warnings());
    assert_eq!(bodies(&a3, "mood").len(), 2, "the moods come back");
    assert!(bodies(&a3, "distance").iter().any(|d| d.0 == a_on), "A's switch comes back");
    let restored = distance_of(&a3);
    assert_eq!((restored["mine"].as_bool(), restored["theirs"].as_bool()), (Some(true), Some(false)));
    assert!(restored["km"].is_null() && restored["mineAt"].is_null(), "no location came back with it: {restored}");
    assert!(a3.warnings().is_empty(), "{:?}", a3.warnings());
}

// ---------- The phase 5 QC fixes (phase 5d) ----------

/// The items the page gets from the core plugin (CorePlugin.swift `item`): bodies parsed.
fn page_items(phone: &Phone, kind: &str) -> Value {
    let filter = ilov3u_core::ItemFilter { kinds: vec![kind.to_owned()], ..Default::default() };
    let items = phone.engine.items_where(&filter).unwrap();
    Value::Array(
        items
            .into_iter()
            .map(|i| {
                let body: Value = i.body.as_deref().and_then(|b| serde_json::from_str(b).ok()).unwrap_or(Value::Null);
                json!({ "id": i.id, "kind": i.kind, "body": body, "mine": i.mine, "state": i.state, "updatedAt": i.updated_at })
            })
            .collect(),
    )
}

/// A GIF as the sending phone sends it in private mode (src/lib/chat.js `sendChat`, phase 5d; behind
/// GIF_PRIVATE_MODE since phase 6c): the file KLIPY gave that phone, sealed and uploaded as the
/// message's own part 0; the body names its size and words.
/// Returns the item and the plain bytes.
fn send_gif(server: &Server, from: &mut Phone, dir: &Path, seed: u32) -> (String, Vec<u8>) {
    let bytes = noise(90_000, seed);
    let file = upload_file(server, from, dir, &format!("gif-{}", from.name), &bytes, json!({ "role": "full", "part": 0, "mime": "video/mp4", "width": 480, "height": 270 }));
    let body = json!({ "type": "gif", "gif": { "part": 0, "mime": "video/mp4", "width": 480, "height": 270, "alt": "a cat waving" } });
    let id = from.engine.send("chat", &body.to_string(), Some(&json!({ "files": [file] }).to_string()), None, false).unwrap();
    let log = from.drive();
    assert!(log.iter().any(|(m, p, s)| m == "POST" && p == "/mls/send" && *s == 200), "{log:?}");
    (id, bytes)
}

/// Phase 5d (QC phase 5, F4): a GIF goes as the sender's own sealed file, as a photo does (the 4b
/// path; private mode since phase 6c). The partner's phone opens it from the server, byte for byte;
/// the item names no address, so the partner's phone has nothing to fetch from the GIF service.
/// Both ways.
#[test]
fn a_gif_arrives_as_sealed_media_both_ways_and_names_no_address() {
    let Some(Space { server, mut a1, a2: _a2, mut b1 }) = pair_and_link() else { return };
    let dir = temp_dir("gif");
    for forwards in [true, false] {
        let (from, to) = if forwards { (&mut a1, &mut b1) } else { (&mut b1, &mut a1) };
        let (id, bytes) = send_gif(&server, from, &dir.0, if forwards { 11 } else { 12 });
        let log = to.sync();
        let body = body_of(to, &id);
        assert_eq!(body["type"], "gif");
        assert_eq!(body["gif"], json!({ "part": 0, "mime": "video/mp4", "width": 480, "height": 270, "alt": "a cat waving" }), "{}", to.name);
        let files = files_of(to, &id);
        assert_eq!(files.len(), 1, "{}: its one file", to.name);
        assert_eq!((files[0]["role"].as_str(), files[0]["part"].as_u64()), (Some("full"), Some(0)));
        assert_eq!(open_file(&server, to, &dir.0, &files[0]).as_deref(), Some(bytes.as_slice()), "{}: byte for byte", to.name);
        // Nothing in the message points anywhere: no address in the body or the file entry (the
        // entry's sealed reference aside), and every request the receiving phone made was ours.
        let mut entry = files[0].clone();
        entry.as_object_mut().unwrap().remove("ref");
        let words = format!("{body}{entry}").to_lowercase();
        for word in ["giphy", "klipy", "http", "url", "mp4\":", "still"] {
            assert!(!words.contains(word), "{}: {word} in {words}", to.name);
        }
        assert!(log.iter().all(|(_, p, _)| p.starts_with('/')), "{log:?}");
    }
    // And nothing about it reaches the server plain.
    let everything = format!("{}{}", dump(&server), Value::Array(pushes(&server)));
    for word in ["a cat waving", "giphy.com", "\"gif\"", "video/mp4"] {
        assert!(!everything.contains(word), "nothing plain reaches the server: {word}");
    }
    for phone in [&a1, &b1] {
        assert!(phone.warnings().is_empty(), "{}: {:?}", phone.name, phone.warnings());
    }
}

/// Phase 5d (QC phase 5, F2): a birthday is a field of its person's sealed `profile` item. The
/// partner's phone (and this person's other phone) read it there; the Me tab's words come from
/// those items (shared/birthday.js, run here on what B's phone holds); the server holds none.
#[test]
fn the_birthday_rides_in_the_sealed_profile_item_and_the_greeting_comes_from_it() {
    let Some(Space { server, mut a1, mut a2, mut b1 }) = pair_and_link() else { return };
    let card = a1.send("profile", json!({ "name": "Avery", "birthday": "11-23" }));
    b1.send("profile", json!({ "name": "Rowan" }));
    a2.sync();
    b1.sync();
    for phone in [&a2, &b1] {
        let a = bodies(phone, "profile").into_iter().find(|p| p.0 == card).unwrap_or_else(|| panic!("{}: A's card", phone.name));
        assert_eq!(a.2["birthday"], "11-23", "{}", phone.name);
        assert_eq!(a.1, phone.name.starts_with('a'), "{}: A's card is A's", phone.name);
    }
    // A changes it: the same item, edited; B reads the newest.
    a1.engine.edit(&card, &json!({ "name": "Avery", "birthday": "02-29" }).to_string(), None).unwrap();
    a1.drive();
    b1.sync();
    a1.sync();
    let theirs: Vec<_> = bodies(&b1, "profile").into_iter().filter(|p| !p.1).collect();
    assert_eq!(theirs.len(), 1);
    assert_eq!(theirs[0].2["birthday"], "02-29");

    // The words on each phone, from the profile items the core gives the page (no server).
    if let Some(node) = node() {
        let module = repo_root().join("shared/birthday.js");
        let script = format!(
            "import {{ birthdaysFromItems, birthdayWords }} from {:?};\
             const [items, day] = [JSON.parse(process.argv[1]), process.argv[2]];\
             console.log(JSON.stringify(birthdayWords(day, birthdaysFromItems(items))));",
            module.to_str().unwrap()
        );
        let words = |phone: &Phone, day: &str| -> Value {
            let out = std::process::Command::new(&node).args(["--input-type=module", "-e", &script, &page_items(phone, "profile").to_string(), day]).output().unwrap();
            assert!(out.status.success(), "{}", String::from_utf8_lossy(&out.stderr));
            serde_json::from_slice(&out.stdout).unwrap()
        };
        // 2027 has no 29 February: A's birthday falls on the 28th.
        let on_a = words(&a1, "2027-02-28");
        assert_eq!(on_a["greeting"], "happy birthday, lovely ♡", "{on_a}");
        assert_eq!(on_a["line"], "it’s your birthday today ♡");
        let on_b = words(&b1, "2027-02-28");
        assert!(on_b["greeting"].is_null(), "B's own card has no birthday: {on_b}");
        assert_eq!(on_b["line"], "it’s their birthday today ♡");
        assert_eq!(words(&b1, "2027-02-25")["line"], "3 days till their birthday ♡");
        assert!(words(&b1, "2027-06-01")["line"].is_null());
    }

    // No birthday, plain or as a setting, reaches the server.
    let everything = format!("{}{}", dump(&server), Value::Array(pushes(&server)));
    for word in ["\"11-23\"", "\"02-29\"", "\"birthday\"", "birthdays", "public_profile", "Avery", "Rowan"] {
        assert!(!everything.contains(word), "nothing plain reaches the server: {word}");
    }
}

/// Phase 5d (a phase 5 QC nit): turning distance off on one phone drops this person's locations on
/// their other phones too, as soon as the `distance` item that says off arrives there. Turning it
/// back on brings none of the old ones back.
#[test]
fn distance_off_on_one_phone_drops_that_persons_locations_on_their_other_phones() {
    let Some(Space { server: _server, mut a1, mut a2, mut b1 }) = pair_and_link() else { return };
    let t0 = now_secs();
    let a_switch = a1.send("distance", json!({ "on": true, "setAt": t0 }));
    b1.send("distance", json!({ "on": true, "setAt": t0 }));
    a1.sync();
    a2.sync();
    b1.sync();
    share(&mut b1, 48.8566, 2.3522);
    share(&mut a1, 51.5072, -0.1276);
    refresh(&mut a2);
    let before = distance_of(&a2);
    assert!(before["mineAt"].is_number() && before["km"].is_number(), "a2 has a1's location and B's: {before}");

    // A turns it off on a1.
    a1.engine.edit(&a_switch, &json!({ "on": false, "setAt": t0 + 10 }).to_string(), None).unwrap();
    a1.engine.forget_locations().unwrap();
    a1.drive();
    // a2 learns of it (and reads nothing: the drop is when the switch arrives, not when it's shown).
    a2.sync();
    b1.sync();
    let on_b = distance_of(&b1);
    assert!(on_b["theirs"] == false && on_b["km"].is_null() && on_b["theirsAt"].is_null(), "{on_b}");

    // And on again: a2 shows no location of A's until A shares a new one.
    a1.engine.edit(&a_switch, &json!({ "on": true, "setAt": t0 + 20 }).to_string(), None).unwrap();
    a1.drive();
    a2.sync();
    let again = distance_of(&a2);
    assert_eq!(again["mine"], true, "{again}");
    assert!(again["mineAt"].is_null() && again["km"].is_null(), "the old location stayed dropped on a2: {again}");
    let on_a1 = distance_of(&a1);
    assert!(on_a1["mineAt"].is_null() && on_a1["km"].is_null(), "and on a1: {on_a1}");
    // A new share shows again everywhere.
    share(&mut a1, 50.8503, 4.3517);
    refresh(&mut a2);
    refresh(&mut b1);
    for phone in [&a2, &b1] {
        assert!(distance_of(phone)["km"].is_number(), "{}: {}", phone.name, distance_of(phone));
    }
    for phone in [&a1, &a2, &b1] {
        assert!(phone.warnings().is_empty(), "{}: {:?}", phone.name, phone.warnings());
    }
}

// ---------- Self-heal (phase 6a, ENCRYPTION.md §12.3) ----------

/// The notices and warnings a phone has posted since the last look (and clears them).
fn notes_of(phone: &mut Phone) -> (Vec<String>, Vec<String>) {
    let notes = phone.engine.take_notes().unwrap();
    (notes.notices, notes.warnings)
}

/// Nothing anywhere says a device joined or left, and nothing warned.
fn no_new_device_notice(phone: &mut Phone) {
    let (notices, warnings) = notes_of(phone);
    assert!(notices.iter().all(|n| !n.contains("joined") && !n.contains("removed")), "{}: {notices:?}", phone.name);
    assert!(warnings.is_empty(), "{}: {warnings:?}", phone.name);
}

fn test_route(server: &Server, path: &str, body: Value) -> Value {
    let (status, answer) = http_at(server.port, "POST", path, Some(&body.to_string()), "", None);
    assert_eq!(status, 200, "{path}");
    serde_json::from_slice(&answer).unwrap()
}

#[test]
fn a_device_that_misses_a_commit_rejoins_as_itself_and_reads_what_came_after() {
    let Some(server) = start_server() else { return };
    let mut a1 = Phone::sign_up(&server, "a1");
    let mut b1 = Phone::sign_up(&server, "b1");
    pair(&mut a1, &mut b1);
    a1.drive();
    b1.sync();
    assert_eq!((a1.epoch(), b1.epoch()), (Some(1), Some(1)), "b1 warnings: {:?}", b1.warnings());
    let before = b1.send("note", json!({ "text": "before" }));
    a1.sync();
    assert_eq!(a1.text(&before).as_deref(), Some("before"));
    let _ = (notes_of(&mut a1), notes_of(&mut b1));

    // A's phone moves the group on (its weekly key update), and that commit never reaches B's.
    a1.engine.update_keys().unwrap();
    a1.drive();
    assert_eq!(a1.epoch(), Some(2));
    assert_eq!(test_route(&server, "/__test/drop-inbox", json!({ "deviceId": b1.device, "kind": "commit" }))["dropped"], 1);
    // Sent in the epoch B's phone never reached: it can't read this key message.
    let missed = a1.send("note", json!({ "text": "while you were behind" }));

    // B syncs: the message is from a later epoch, and the inbox read to the end leaves it behind the
    // space's. It rejoins by external commit as the same device, and asks for what it missed.
    let log = b1.sync();
    assert!(log.iter().any(|(m, p, s)| m == "POST" && p == "/mls/commits" && *s == 200), "{log:?}");
    assert_eq!(b1.epoch(), Some(3), "b1 warnings: {:?}", b1.warnings());
    assert_eq!(b1.engine.heal_state().unwrap(), (1, false));
    assert_eq!(b1.state(&missed), None, "not readable yet");

    // A takes B's rejoin (no notice: the same device) and sends its own items' keys again.
    a1.sync();
    assert_eq!(a1.epoch(), Some(3), "a1 warnings: {:?}", a1.warnings());
    b1.sync();
    assert_eq!(b1.text(&missed).as_deref(), Some("while you were behind"), "the missed note opens after the rejoin");

    // New items both ways, on the new epoch.
    let after = a1.send("note", json!({ "text": "after" }));
    b1.sync();
    assert_eq!(b1.text(&after).as_deref(), Some("after"));
    let reply = b1.send("note", json!({ "text": "got it" }));
    a1.sync();
    assert_eq!(a1.text(&reply).as_deref(), Some("got it"));

    // Neither phone shows a new device (or a removed one), nor a warning; both still see two devices,
    // B's under the same id, and the server never signed it out.
    no_new_device_notice(&mut a1);
    no_new_device_notice(&mut b1);
    let devices = a1.engine.devices().unwrap();
    assert_eq!(devices.len(), 2, "{devices:?}");
    assert!(devices.iter().any(|d| d.device_id == b1.device), "{devices:?}");
    assert_eq!(b1.get("/mls/space").0, 200);
    assert_eq!(b1.engine.heal_state().unwrap(), (1, false));
}

#[test]
fn a_device_added_while_the_partner_is_forced_to_rejoin_still_shows_as_joined() {
    // QC6 F4: a server can force a rejoin (it withholds a commit) so the phone jumps the epochs in
    // between. A device added in them must still show on that phone.
    let Some(server) = start_server() else { return };
    let mut a1 = Phone::sign_up(&server, "a1");
    let mut b1 = Phone::sign_up(&server, "b1");
    pair(&mut a1, &mut b1);
    a1.drive();
    b1.sync();
    assert_eq!((a1.epoch(), b1.epoch()), (Some(1), Some(1)), "b1 warnings: {:?}", b1.warnings());
    let _ = (notes_of(&mut a1), notes_of(&mut b1));

    // A links a2, and the commit that adds it never reaches B's phone.
    let account = a1.account.clone();
    let mut a2 = Phone::new(&server, "a2", Some(&account));
    link(&mut a1, &mut a2);
    a2.drive();
    a1.engine.add_device(&a2.device.clone()).unwrap();
    a1.drive();
    a2.sync();
    assert_eq!((a1.epoch(), a2.epoch()), (Some(2), Some(2)));
    assert_eq!(test_route(&server, "/__test/drop-inbox", json!({ "deviceId": b1.device, "kind": "commit" }))["dropped"], 1);
    let missed = a1.send("note", json!({ "text": "sent in epoch 2" }));

    // B's phone falls behind and rejoins as itself, skipping epoch 2.
    let log = b1.sync();
    assert!(log.iter().any(|(m, p, s)| m == "POST" && p == "/mls/commits" && *s == 200), "{log:?}");
    assert_eq!(b1.epoch(), Some(3), "b1 warnings: {:?}", b1.warnings());
    assert_eq!(b1.engine.heal_state().unwrap(), (1, false));

    // Still, B is told a2 joined (and nothing was removed: b1 itself is the same device).
    let (notices, warnings) = notes_of(&mut b1);
    let joined: Vec<&String> = notices.iter().filter(|n| n.contains("a device joined")).collect();
    assert_eq!(joined.len(), 1, "{notices:?}");
    assert!(joined[0].contains(&a2.device), "{notices:?}");
    assert!(notices.iter().all(|n| !n.contains("removed")), "{notices:?}");
    assert!(warnings.is_empty(), "{warnings:?}");
    let devices = b1.engine.devices().unwrap();
    assert_eq!(devices.len(), 3, "{devices:?}");

    // The rejoin goes on as before: A takes it with no notice, and the missed note opens.
    a1.sync();
    a2.sync();
    assert_eq!((a1.epoch(), a2.epoch()), (Some(3), Some(3)));
    no_new_device_notice(&mut a1);
    b1.sync();
    assert_eq!(b1.text(&missed).as_deref(), Some("sent in epoch 2"));
    // A second sync doesn't note a2 again.
    let (notices, _) = notes_of(&mut b1);
    assert!(notices.iter().all(|n| !n.contains("joined")), "{notices:?}");
}

#[test]
fn a_device_away_past_the_inboxs_30_days_rejoins_and_gets_the_keys_again() {
    let Some(server) = start_server() else { return };
    let mut a1 = Phone::sign_up(&server, "a1");
    let mut b1 = Phone::sign_up(&server, "b1");
    pair(&mut a1, &mut b1);
    a1.drive();
    b1.sync();
    assert_eq!((a1.epoch(), b1.epoch()), (Some(1), Some(1)));
    let _ = (notes_of(&mut a1), notes_of(&mut b1));

    // While B's phone is away, A writes (no commit: the group's epoch stays where it was).
    let first = a1.send("note", json!({ "text": "day one" }));
    let second = a1.send("letter", json!({ "text": "a few weeks on" }));

    // 31 days pass on a fake clock: the server's inbox drops B's entries after 30 days (aged here),
    // and B's phone sees it was last in step more than 30 days ago.
    assert!(test_route(&server, "/__test/age-inbox", json!({ "deviceId": b1.device, "days": 31 }))["aged"].as_u64().unwrap() >= 2);
    Engine::test_shift_clock(31 * 86_400);
    let log = b1.sync();
    Engine::test_shift_clock(-31 * 86_400);
    assert!(log.iter().any(|(m, p, s)| m == "POST" && p == "/mls/commits" && *s == 200), "it rejoined: {log:?}");
    assert_eq!(b1.engine.heal_state().unwrap(), (1, false));
    assert_eq!(b1.epoch(), Some(2));
    assert_eq!(b1.state(&first), None, "the key messages were dropped with the inbox");

    // A takes the rejoin quietly and sends its keys again; B reads both.
    a1.sync();
    assert_eq!(a1.epoch(), Some(2), "a1 warnings: {:?}", a1.warnings());
    b1.sync();
    assert_eq!(b1.text(&first).as_deref(), Some("day one"));
    assert_eq!(b1.text(&second).as_deref(), Some("a few weeks on"));
    let next = a1.send("note", json!({ "text": "welcome back" }));
    b1.sync();
    assert_eq!(b1.text(&next).as_deref(), Some("welcome back"));
    no_new_device_notice(&mut a1);
    no_new_device_notice(&mut b1);
}

/// Phase 6c (ENCRYPTION.md §12.4; 6b Unresolved 5): a device unopened for 30 days (no new leaf
/// since its key package) is removed by any member's next commit, here the partner's weekly Update.
/// The server keeps it signed in and its device list says "away"; when it opens, it rejoins as
/// itself (self-heal), reads what came meanwhile, and nobody is told a device joined.
#[test]
fn a_device_away_for_30_days_is_removed_by_the_partners_next_commit_and_rejoins_as_itself() {
    let Some(Space { server, mut a1, mut a2, mut b1 }) = pair_and_link() else { return };
    let start = a1.epoch().unwrap();
    assert_eq!(b1.epoch(), Some(start));
    let _ = (notes_of(&mut a1), notes_of(&mut a2), notes_of(&mut b1));
    let a2_id = a2.device.clone();
    let away_at = |phone: &Phone| {
        let (_, list) = phone.get("/devices");
        list["devices"].as_array().unwrap().iter().find(|d| d["id"] == json!(a2_id)).map(|d| d["awayAt"].clone())
    };

    // a2 is left in a drawer. a1 and b1 carry on for 24 days, each committing its weekly Update.
    for _ in 0..3 {
        Engine::test_shift_clock(8 * 86_400);
        b1.sync();
        a1.sync();
        b1.sync();
    }
    assert_eq!(b1.engine.devices().unwrap().len(), 3, "nobody is away yet");
    assert_eq!(away_at(&a1), Some(Value::Null));

    // Day 32: b1's next commit (its weekly Update) takes a2 out, as away. The server's clock
    // agrees: a2's app was last seen 32 days ago (QC6 F10).
    Engine::test_shift_clock(8 * 86_400);
    assert_eq!(test_route(&server, "/__test/age-device", json!({ "deviceId": a2_id, "days": 32 }))["aged"], 1);
    let log = b1.sync();
    assert_eq!(commits_in(&log), 1, "{log:?} {:?}", b1.warnings());
    assert_eq!(b1.engine.devices().unwrap().len(), 2);
    let (notices, warnings) = notes_of(&mut b1);
    assert!(warnings.is_empty(), "{warnings:?}");
    assert!(notices.iter().any(|n| n.contains("removed after 30 days away") && n.contains(&a2_id)), "{notices:?}");
    // The server keeps a2 signed in and says it's away on its person's device list.
    assert!(away_at(&a1).unwrap().is_string());
    a1.sync();
    assert_eq!(a1.engine.devices().unwrap().len(), 2, "a1 warnings: {:?}", a1.warnings());
    let (notices, warnings) = notes_of(&mut a1);
    assert!(warnings.is_empty(), "{warnings:?}");
    assert!(notices.iter().any(|n| n.contains("removed after 30 days away") && n.contains(&a2_id)), "{notices:?}");
    let meanwhile = b1.send("note", json!({ "text": "while a2 was in a drawer" }));
    a1.sync();
    assert_eq!(a1.text(&meanwhile).as_deref(), Some("while a2 was in a drawer"));

    // a2 opens: it rejoins as itself and reads what came while it was out.
    let log = a2.sync();
    Engine::test_shift_clock(-32 * 86_400);
    assert!(log.iter().any(|(m, p, s)| m == "POST" && p == "/mls/commits" && *s == 200), "it rejoined: {log:?} {:?}", a2.warnings());
    assert_eq!(away_at(&a1), Some(Value::Null), "its accepted commit clears away");
    b1.sync();
    a1.sync();
    a2.sync();
    assert_eq!(a2.text(&meanwhile).as_deref(), Some("while a2 was in a drawer"));
    assert_eq!(a1.engine.devices().unwrap().len(), 3);
    assert_eq!(b1.engine.devices().unwrap().len(), 3);
    let next = b1.send("note", json!({ "text": "welcome back" }));
    a2.sync();
    assert_eq!(a2.text(&next).as_deref(), Some("welcome back"));
    // The same device came back: neither person is told a device joined.
    no_new_device_notice(&mut a1);
    no_new_device_notice(&mut b1);
}

// ---------- Reports with files (phase 6a, ACCOUNTS.md §6, ENCRYPTION.md §8) ----------

/// Runs a script of the repository with node; its stdout, and whether it exited 0.
fn run_node(args: &[&str], stdin: Option<&str>) -> (String, bool) {
    use std::process::Stdio;
    let mut child = std::process::Command::new(node().expect("node"))
        .args(args)
        .current_dir(repo_root())
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::inherit())
        .spawn()
        .unwrap();
    child.stdin.take().unwrap().write_all(stdin.unwrap_or("").as_bytes()).unwrap();
    let out = child.wait_with_output().unwrap();
    (String::from_utf8_lossy(&out.stdout).into_owned(), out.status.success())
}

/// What [`send_and_report_photo`] leaves: the item, its two files' bytes, the files as the item names
/// them, the report's answer and body.
struct ReportedPhoto {
    id: String,
    photo: Vec<u8>,
    thumb: Vec<u8>,
    files: Vec<Value>,
    filed: Value,
    body: Value,
}

/// A sends a photo (and its thumbnail), B's phone opens it and reports it as the phone does.
fn send_and_report_photo(server: &Server, a1: &mut Phone, b1: &mut Phone, dir: &Path) -> ReportedPhoto {
    // A sends a photo (and its thumbnail); B's phone opens it.
    let photo: Vec<u8> = (0..300_000u32).map(|i| (i.wrapping_mul(2_654_435_761) >> 11) as u8).collect();
    let thumb: Vec<u8> = (0..9_000u32).map(|i| (i % 241) as u8).collect();
    let files = vec![
        upload_file(server, a1, dir, "photo", &photo, json!({ "role": "full", "part": 0, "mime": "image/jpeg" })),
        upload_file(server, a1, dir, "thumb", &thumb, json!({ "role": "thumb", "part": 0, "mime": "image/jpeg" })),
    ];
    let media = json!({ "files": files });
    let id = a1.engine.send("media", &json!({ "caption": "look" }).to_string(), Some(&media.to_string()), None, false).unwrap();
    a1.drive();
    b1.sync();
    assert_eq!(b1.state(&id).as_deref(), Some("open"));

    // B reports it, as the phone does (Ilov3uKit ReportFiles.swift, then ReportSeal): each file of the
    // item opened, sealed again under a key of its own and uploaded to the report's store; the new keys
    // and the item's key and content go only inside the report sealed to the moderation key.
    let items: Vec<Value> = b1
        .engine
        .report_items(&[id.clone()])
        .unwrap()
        .into_iter()
        .map(|r| json!({ "id": r.id, "version": r.version, "key": b64::encode(&r.key), "authorAccount": r.author_account, "authorDevice": r.author_device, "plaintext": b64::encode(&r.plaintext) }))
        .collect();
    let mut entries = Vec::new();
    let mut uploads = Vec::new();
    for (n, file) in files_of(b1, &id).iter().enumerate() {
        let plain = open_file(server, b1, dir, file).expect("B opens the file");
        let plain_path = dir.join(format!("report-{n}"));
        let sealed_path = dir.join(format!("report-{n}.sealed"));
        std::fs::write(&plain_path, &plain).unwrap();
        let again = Engine::seal_file(&plain_path, &sealed_path).unwrap();
        let blob = std::fs::read(&sealed_path).unwrap();
        assert!(!blob.windows(64).any(|w| w == &plain[100..164]), "no plaintext in the report's upload");
        let (status, up) = b1.call("POST", "/reports/files", Some(json!({ "size": blob.len() })));
        assert_eq!(status, 201, "{up}");
        assert_eq!(http_bytes(server.port, "PUT", &target_of(up["upload"]["url"].as_str().unwrap()), &blob).0, 200);
        entries.push(json!({ "item": id, "part": file["part"], "role": file["role"], "mime": file["mime"], "object": up["id"], "key": again.key, "hash": again.hash, "size": again.size, "original": file["object"] }));
        uploads.push(up["id"].clone());
    }
    let (status, key) = b1.get("/reports/key");
    assert_eq!((status, key["available"].as_bool()), (200, Some(true)), "{key}");
    let space_id = b1.engine.status().unwrap().space_id;
    let report = json!({ "v": 1, "reason": "harassment", "note": "test", "reporterId": b1.account, "reportedId": a1.account, "spaceId": space_id, "items": items, "files": entries });
    let (sealed, ok) = run_node(&["scripts/test-support/seal-report.mjs", key["publicKey"].as_str().unwrap()], Some(&report.to_string()));
    assert!(ok);
    let body = json!({ "reportedId": a1.account, "reason": "harassment", "itemIds": [id], "files": uploads, "sealed": sealed });
    let (status, filed) = b1.call("POST", "/reports", Some(body.clone()));
    assert_eq!(status, 201, "{filed}");
    assert_eq!(filed["files"], 2);
    ReportedPhoto { id, photo, thumb, files, filed, body }
}

#[test]
fn a_reported_photo_is_sealed_again_for_the_moderator_and_the_tool_opens_it() {
    let Some(server) = start_server() else { return };
    let mut a1 = Phone::sign_up(&server, "a1");
    let mut b1 = Phone::sign_up(&server, "b1");
    pair(&mut a1, &mut b1);
    a1.drive();
    b1.sync();
    let dir = temp_dir("report");
    let ReportedPhoto { id, photo, thumb, files, filed, body } = send_and_report_photo(&server, &mut a1, &mut b1, &dir.0);
    // An upload belongs to one report: naming it again is refused, and so is someone else's.
    assert_eq!(b1.call("POST", "/reports", Some(body.clone())).0, 400);
    let mut theirs = body.clone();
    theirs["reportedId"] = json!(b1.account);
    assert_eq!(a1.call("POST", "/reports", Some(theirs)).0, 400);

    // The owner's moderation tool: fetch (its own fetchReport, over this server's database and store),
    // then read.mjs opens the report, checks the item against its sealed copy, opens both files and
    // checks each against the hash in the sender's item.
    let (_, key) = http_at(server.port, "GET", "/__test/moderation-key", None, "", None);
    let private_key = serde_json::from_slice::<Value>(&key).unwrap()["privateKeyFile"].as_str().unwrap().to_owned();
    let moderate = |name: &str| -> (PathBuf, String, bool) {
        let out = dir.0.join(name);
        std::fs::create_dir_all(&out).unwrap();
        let fetched = test_route(&server, "/__test/moderation", json!({ "reportId": filed["id"], "out": out }));
        assert_eq!(fetched["files"], 2, "{fetched}");
        let (printed, ok) = run_node(&["scripts/moderation/read.mjs", out.to_str().unwrap(), &private_key], None);
        (out, printed, ok)
    };
    let (out, printed, ok) = moderate("moderation");
    assert!(ok, "{printed}");
    assert!(printed.contains(&format!("item {id} v1: VERIFIED")), "{printed}");
    assert_eq!(printed.matches("MATCHES the sender's file").count(), 2, "{printed}");
    assert_eq!(std::fs::read(out.join("opened").join(format!("{id}-0-full.jpg"))).unwrap(), photo, "the photo, byte for byte");
    assert_eq!(std::fs::read(out.join("opened").join(format!("{id}-0-thumb.jpg"))).unwrap(), thumb);

    // A deletes the photo afterwards: its own files go, the report's copies stay and still open (the
    // item can't be checked any more, and the tool says so).
    a1.engine.delete(&id).unwrap();
    a1.drive();
    assert_eq!(b1.call("GET", &format!("/media/{}", files[0]["object"].as_str().unwrap()), None).0, 404);
    let (out, printed, ok) = moderate("moderation-after-delete");
    assert!(ok, "{printed}");
    assert!(printed.contains(&format!("item {id} v1: gone")), "{printed}");
    assert_eq!(printed.matches("unchecked (its item couldn't be checked)").count(), 2, "{printed}");
    assert_eq!(std::fs::read(out.join("opened").join(format!("{id}-0-full.jpg"))).unwrap(), photo);
}

// ---------- Phase 6b: the weekly leaf update, legal holds, App Review invites ----------

/// The throwaway server's ops key (GET /__test/ops-key) and a call with it, as hold.mjs and
/// review-invite.mjs make them.
fn ops_call(server: &Server, method: &str, path: &str, body: Value) -> (u16, Value) {
    let (_, key) = http_at(server.port, "GET", "/__test/ops-key", None, "", None);
    let key = serde_json::from_slice::<Value>(&key).unwrap()["opsKey"].as_str().unwrap().to_owned();
    let (status, answer) = http_at(server.port, method, &format!("/api{path}"), Some(&body.to_string()), &key, None);
    (status, serde_json::from_slice(&answer).unwrap_or(Value::Null))
}

fn commits_in(log: &[(String, String, u16)]) -> usize {
    log.iter().filter(|(m, p, s)| m == "POST" && p == "/mls/commits" && *s == 200).count()
}

#[test]
fn each_device_updates_its_own_leaf_every_week() {
    let Some(server) = start_server() else { return };
    let mut a1 = Phone::sign_up(&server, "a1");
    let mut b1 = Phone::sign_up(&server, "b1");
    pair(&mut a1, &mut b1);
    a1.drive();
    b1.sync();
    assert_eq!((a1.epoch(), b1.epoch()), (Some(1), Some(1)));
    let _ = (notes_of(&mut a1), notes_of(&mut b1));

    // Six days on (a fake clock): no update yet.
    Engine::test_shift_clock(6 * 86_400);
    assert_eq!(commits_in(&b1.sync()), 0);
    assert_eq!(commits_in(&a1.sync()), 0);
    Engine::test_shift_clock(-6 * 86_400);

    // Eight days on: B's phone (its leaf the key package's it joined with) commits an Update of its own
    // leaf once it has read its inbox to the end; A's (from the founding commit) does the same when it
    // next syncs, after taking B's.
    Engine::test_shift_clock(8 * 86_400);
    assert_eq!(commits_in(&b1.sync()), 1, "b1 warnings: {:?}", b1.warnings());
    assert_eq!(b1.epoch(), Some(2));
    assert_eq!(commits_in(&a1.sync()), 1, "a1 warnings: {:?}", a1.warnings());
    assert_eq!(a1.epoch(), Some(3));
    assert_eq!(commits_in(&b1.sync()), 0, "b1 takes A's update and is fresh for another week");
    assert_eq!(b1.epoch(), Some(3));
    // A day later still nothing: the week counts from each device's own last commit.
    Engine::test_shift_clock(86_400);
    assert_eq!(commits_in(&a1.sync()) + commits_in(&b1.sync()), 0);
    Engine::test_shift_clock(-9 * 86_400);

    // Nothing else changed: no device joined or left, and they still talk.
    let note = a1.send("note", json!({ "text": "a week on" }));
    b1.sync();
    assert_eq!(b1.text(&note).as_deref(), Some("a week on"));
    no_new_device_notice(&mut a1);
    no_new_device_notice(&mut b1);
}

#[test]
fn a_legal_hold_keeps_a_reported_photo_past_day_7_and_the_tool_still_verifies_it() {
    let Some(server) = start_server() else { return };
    let mut a1 = Phone::sign_up(&server, "a1");
    let mut b1 = Phone::sign_up(&server, "b1");
    pair(&mut a1, &mut b1);
    a1.drive();
    b1.sync();
    let dir = temp_dir("hold");
    let ReportedPhoto { id, photo, files, filed, .. } = send_and_report_photo(&server, &mut a1, &mut b1, &dir.0);

    // Moderation places a hold from the report (the ops key; hold.mjs --report <id> --reason ncmec): the
    // reported item and both its files are copied.
    assert_eq!(b1.call("POST", "/admin/holds", Some(json!({ "reportId": filed["id"], "reason": "ncmec" }))).0, 401, "not with a session");
    let (status, hold) = ops_call(&server, "POST", "/admin/holds", json!({ "reportId": filed["id"], "reason": "ncmec" }));
    assert_eq!(status, 201, "{hold}");
    assert_eq!(hold["copied"], json!({ "items": 1, "files": 2, "missing": [] }));

    // A deletes the photo, B leaves the space, and eight days pass (the daily job on a fake clock).
    a1.engine.delete(&id).unwrap();
    a1.drive();
    assert_eq!(b1.call("GET", &format!("/media/{}", files[0]["object"].as_str().unwrap()), None).0, 404);
    assert_eq!(b1.call("POST", "/space/leave", Some(json!({}))).0, 200);
    let daily = test_route(&server, "/__test/daily", json!({ "days": 8 }));
    assert_eq!(daily["spacesDeleted"], json!(0), "the held space isn't deleted, or counted: {daily}");
    let (_, dump) = http_at(server.port, "GET", "/__test/dump", None, "", None);
    let dump: Value = serde_json::from_slice(&dump).unwrap();
    let space_id = b1.engine.status().unwrap().space_id;
    assert!(dump["tables"]["spaces"].as_array().unwrap().iter().any(|s| s["id"] == json!(space_id) && s["status"] == "closing"), "the held space outlived its 7 days");
    let held = dump["tables"]["held_items"].as_array().unwrap();
    assert_eq!(held.iter().filter(|h| h["id"] == json!(id)).count(), 1);

    // The owner's tool still verifies the item, from the hold's copy, and both report files match it.
    let (_, key) = http_at(server.port, "GET", "/__test/moderation-key", None, "", None);
    let private_key = serde_json::from_slice::<Value>(&key).unwrap()["privateKeyFile"].as_str().unwrap().to_owned();
    let out = dir.0.join("moderation-held");
    std::fs::create_dir_all(&out).unwrap();
    let fetched = test_route(&server, "/__test/moderation", json!({ "reportId": filed["id"], "out": out }));
    assert_eq!((fetched["items"].as_u64(), fetched["files"].as_u64()), (Some(1), Some(2)), "{fetched}");
    let (printed, ok) = run_node(&["scripts/moderation/read.mjs", out.to_str().unwrap(), &private_key], None);
    assert!(ok, "{printed}");
    assert!(printed.contains(&format!("item {id} v1: VERIFIED (from the legal hold's copy)")), "{printed}");
    assert_eq!(printed.matches("MATCHES the sender's file").count(), 2, "{printed}");
    assert_eq!(std::fs::read(out.join("opened").join(format!("{id}-0-full.jpg"))).unwrap(), photo);

    // Lifted: the next daily job deletes the space; the copies stay their year.
    let (status, _) = ops_call(&server, "POST", &format!("/admin/holds/{}/release", hold["id"].as_str().unwrap()), json!({}));
    assert_eq!(status, 200);
    let daily = test_route(&server, "/__test/daily", json!({ "days": 9 }));
    assert_eq!(daily["spacesDeleted"], json!(1), "{daily}");
    let (_, dump) = http_at(server.port, "GET", "/__test/dump", None, "", None);
    let dump: Value = serde_json::from_slice(&dump).unwrap();
    assert!(!dump["tables"]["spaces"].as_array().unwrap().iter().any(|s| s["id"] == json!(space_id)), "deleted once lifted");
    assert_eq!(dump["tables"]["held_items"].as_array().unwrap().len(), 1, "the copy stays its year");
}

#[test]
fn an_app_review_invite_pairs_a_fresh_account() {
    let Some(server) = start_server() else { return };
    // The demo account's phone makes an ordinary invite; the owner's ops key keeps it open 14 days.
    let mut demo = Phone::sign_up(&server, "a1");
    let mut reviewer = Phone::sign_up(&server, "b1");
    pair_with(&mut demo, &mut reviewer, |id| {
        let (status, made) = ops_call(&server, "POST", "/admin/review-invites", json!({ "id": id }));
        assert_eq!(status, 201, "{made}");
        let (_, dump) = http_at(server.port, "GET", "/__test/dump", None, "", None);
        let dump: Value = serde_json::from_slice(&dump).unwrap();
        let row = dump["tables"]["invites"].as_array().unwrap().iter().find(|i| i["id"] == json!(id)).cloned().unwrap();
        assert_eq!(row["review"], json!(true), "14 days, single use (test-review-invite.mjs checks the dates)");
        assert!(made["expiresAt"].is_string());
    });
    demo.drive();
    reviewer.sync();
    assert_eq!((demo.epoch(), reviewer.epoch()), (Some(1), Some(1)));
    let note = demo.send("note", json!({ "text": "hello, reviewer" }));
    reviewer.sync();
    assert_eq!(reviewer.text(&note).as_deref(), Some("hello, reviewer"));
}

// ---------- Games (phase 7a) ----------

/// Two accounts paired, one phone each, both with quiet hours off (a turn's push goes at once).
fn paired_pair() -> Option<(Server, Phone, Phone)> {
    let server = start_server()?;
    let mut a1 = Phone::sign_up(&server, "a1");
    let mut b1 = Phone::sign_up(&server, "b1");
    pair(&mut a1, &mut b1);
    a1.drive();
    b1.sync();
    assert_eq!((a1.epoch(), b1.epoch()), (Some(1), Some(1)));
    for phone in [&a1, &b1] {
        assert_eq!(phone.call("PATCH", "/account", Some(json!({ "quietHours": null }))).0, 200);
    }
    Some((server, a1, b1))
}

/// This phone's seat in the space ("a" or "b"), as the games' answers speak.
fn seat_of(phone: &Phone) -> String {
    let (status, summary) = phone.get("/me/duo");
    assert_eq!(status, 200, "{summary}");
    summary["me"].as_str().unwrap().to_owned()
}

fn duo_move(phone: &Phone, id: &str, version: &Value, step: Value) -> (u16, Value) {
    phone.call("POST", &format!("/me/duo/matches/{id}/move"), Some(json!({ "version": version, "move": step })))
}

fn finished_count(phone: &Phone, game: &str) -> u64 {
    let (status, state) = phone.get("/me/games");
    assert_eq!(status, 200, "{state}");
    state["progress"]["me"][game]["finished"].as_u64().unwrap_or(0)
}

/// A game's typed part sealed on the phone (the clue, a name, a word): only its id goes in a move.
fn seal_part(phone: &mut Phone, game: &str, part: &str, extra: Value) -> String {
    let mut body = json!({ "game": game, "part": part });
    for (key, value) in extra.as_object().unwrap() {
        body[key] = value.clone();
    }
    phone.send("play", body)
}

#[test]
fn a_match_is_refereed_by_the_server_and_its_words_and_drawings_are_sealed() {
    let Some((server, mut a1, mut b1)) = paired_pair() else { return };
    let (seat_a, seat_b) = (seat_of(&a1), seat_of(&b1));
    assert_ne!(seat_a, seat_b);
    let game = "somewhere-between";
    assert_eq!(finished_count(&a1, game), 0);

    // Given up before anyone moved: nothing counted, no sticker.
    let (status, quit) = a1.call("POST", &format!("/me/duo/games/{game}/start"), Some(json!({})));
    assert_eq!(status, 201, "{quit}");
    let quit_id = quit["match"]["id"].as_str().unwrap().to_owned();
    assert_eq!(a1.call("POST", &format!("/me/duo/matches/{quit_id}/end"), Some(json!({}))).0, 200);
    assert_eq!(finished_count(&a1, game), 0);

    // A match from start to finish: six rounds, each a sealed clue and a guess on the dial.
    let (status, started) = a1.call("POST", &format!("/me/duo/games/{game}/start"), Some(json!({})));
    assert_eq!(status, 201, "{started}");
    let id = started["match"]["id"].as_str().unwrap().to_owned();
    // One live match per game: a second start (from either of them) answers with this one.
    let (status, again) = b1.call("POST", &format!("/me/duo/games/{game}/start"), Some(json!({})));
    assert_eq!(status, 200, "{again}");
    assert_eq!(again["existing"], true);
    assert_eq!(again["match"]["id"], id.as_str());

    let clues = ["a lighthouse at dusk", "grandma's teapot", "the last bus home", "warm socks", "a rainy saturday", "our song"];
    let mut sealed = Vec::new();
    let mut version = started["match"]["version"].clone();
    for (round, clue) in clues.iter().enumerate() {
        let (_, now) = a1.get(&format!("/me/duo/games/{game}"));
        let giver = now["match"]["view"]["giver"].as_str().unwrap().to_owned();
        let (giving, guessing) = if giver == seat_a { (&mut a1, &mut b1) } else { (&mut b1, &mut a1) };
        // The guesser can't move before the clue; a clue that isn't a sealed item is refused.
        let (status, early) = duo_move(guessing, &id, &version, json!({ "type": "guess", "value": 50 }));
        assert!(status == 400 || status == 409, "round {round}: {status} {early}");
        let (status, plain) = duo_move(giving, &id, &version, json!({ "type": "clue", "item": clue }));
        assert_eq!(status, 400, "a typed clue never goes as text: {plain}");
        let item = seal_part(giving, game, "clue", json!({ "text": clue }));
        // Someone else's sealed item can't be played as your own.
        if round == 0 {
            let theirs = seal_part(guessing, game, "clue", json!({ "text": "not yours" }));
            let (status, refused) = duo_move(giving, &id, &version, json!({ "type": "clue", "item": theirs }));
            assert_eq!(status, 409, "{refused}");
        }
        let (status, moved) = duo_move(giving, &id, &version, json!({ "type": "clue", "item": item }));
        assert_eq!(status, 200, "round {round}: {moved}");
        assert_eq!(moved["view"]["clue"], item.as_str(), "the board keeps the clue's id, not its words");
        version = moved["version"].clone();
        // The guesser's phone opens the clue from the sealed item.
        guessing.sync();
        assert_eq!(guessing.text(&item).as_deref(), Some(*clue));
        let (status, guessed) = duo_move(guessing, &id, &version, json!({ "type": "guess", "value": 40 + round * 3 }));
        assert_eq!(status, 200, "round {round}: {guessed}");
        version = guessed["version"].clone();
        sealed.push(item);
        if round + 1 == clues.len() {
            assert_eq!(guessed["status"], "done", "{guessed}");
            assert!(guessed["result"]["score"].is_number());
        }
    }
    // A move after the end is refused.
    assert_eq!(duo_move(&a1, &id, &version, json!({ "type": "guess", "value": 50 })).0, 409);
    // Counted once for each of them, with the game's sticker, only now it's finished.
    assert_eq!((finished_count(&a1, game), finished_count(&b1, game)), (1, 1));
    let (_, state) = a1.get("/me/games");
    assert!(state["collected"].as_array().unwrap().iter().any(|s| s["id"] == "st-pointe"), "{}", state["collected"]);
    // The results the stats screen counts: the outcome, never the board.
    let (status, results) = b1.get("/me/duo/results");
    assert_eq!(status, 200);
    assert_eq!(results["me"], seat_b.as_str());
    let outcomes = results["results"].as_array().unwrap();
    assert_eq!(outcomes.len(), 1, "the quit one (nobody moved) isn't there: {outcomes:?}");
    assert_eq!(outcomes[0]["game"], game);

    // A doodle: the drawing is a sealed item the move points to, opened on the other phone.
    let (status, doodle) = b1.call("POST", "/me/duo/games/doodle-post/start", Some(json!({})));
    assert_eq!(status, 201, "{doodle}");
    let doodle_id = doodle["match"]["id"].as_str().unwrap().to_owned();
    let drawer = doodle["match"]["view"]["drawer"].as_str().unwrap().to_owned();
    let (drawing_phone, other_phone) = if drawer == seat_a { (&mut a1, &mut b1) } else { (&mut b1, &mut a1) };
    let (status, picked) = duo_move(drawing_phone, &doodle_id, &doodle["match"]["version"], json!({ "type": "pick", "choice": 0 }));
    assert_eq!(status, 200, "{picked}");
    let strokes = json!([{ "kit": "pen-0-0", "points": [[12, 34], [56, 78], [91, 23]] }]);
    let (status, raw_ink) = duo_move(drawing_phone, &doodle_id, &picked["version"], json!({ "type": "draw", "strokes": strokes }));
    assert_eq!(status, 400, "plain strokes are refused: {raw_ink}");
    let drawing = seal_part(drawing_phone, "doodle-post", "drawing", json!({ "strokes": strokes }));
    let (status, drawn) = duo_move(drawing_phone, &doodle_id, &picked["version"], json!({ "type": "draw", "item": drawing, "ms": 4000 }));
    assert_eq!(status, 200, "{drawn}");
    other_phone.sync();
    let opened: Value = serde_json::from_str(other_phone.engine.open_item(&drawing).unwrap().unwrap().body.as_deref().unwrap()).unwrap();
    assert_eq!(opened["strokes"], strokes);
    let (_, theirs) = other_phone.get("/me/duo/games/doodle-post");
    assert_eq!(theirs["match"]["view"]["drawing"], drawing.as_str());

    // What the server holds: the matches keep item ids; no clue or stroke is anywhere in its tables.
    let everything = dump(&server);
    let tables = everything["tables"].to_string();
    for clue in clues {
        assert!(!tables.contains(clue), "the server never sees a clue: {clue}");
    }
    assert!(!tables.contains("[[12,34],[56,78],[91,23]]") && !tables.contains("pen-0-0"), "nor a stroke");
    let matches = everything["tables"]["duo_matches"].to_string();
    for item in sealed.iter().chain([&drawing]) {
        assert!(matches.contains(item.as_str()), "the board points to {item}");
    }
}

#[test]
fn an_illegal_move_is_refused_and_a_quiet_match_nudges_on_day_3_and_expires_on_day_7() {
    let Some((server, a1, b1)) = paired_pair() else { return };
    let game = "four-in-a-row";
    let (status, started) = a1.call("POST", &format!("/me/duo/games/{game}/start"), Some(json!({})));
    assert_eq!(status, 201, "{started}");
    let id = started["match"]["id"].as_str().unwrap().to_owned();
    let first = started["match"]["first"].as_str().unwrap().to_owned();
    let (mover, waiting) = if first == seat_of(&a1) { (&a1, &b1) } else { (&b1, &a1) };
    let version = started["match"]["version"].clone();

    // Illegal moves: out of turn, off the board, an old version. The board doesn't change.
    assert!(matches!(duo_move(waiting, &id, &version, json!({ "col": 0 })).0, 400 | 409));
    assert_eq!(duo_move(mover, &id, &version, json!({ "col": 9 })).0, 400);
    assert_eq!(duo_move(mover, &id, &json!(99), json!({ "col": 0 })).0, 409);
    let (status, moved) = duo_move(mover, &id, &version, json!({ "col": 3 }));
    assert_eq!(status, 200, "{moved}");
    // The second live match of the same game: the live one answers.
    let (status, second) = waiting.call("POST", &format!("/me/duo/games/{game}/start"), Some(json!({})));
    assert_eq!((status, second["match"]["id"].as_str()), (200, Some(id.as_str())));

    // Day 2: nothing. Day 3: "your move", once, to whoever's move it is, saying nothing else.
    let before = pushes(&server).len();
    let (_, day2) = http_at(server.port, "POST", "/__test/sweep-matches", Some(&json!({ "days": 2 }).to_string()), "", None);
    assert_eq!(serde_json::from_slice::<Value>(&day2).unwrap(), json!({ "expired": 0, "reminded": 0 }));
    let (_, day3) = http_at(server.port, "POST", "/__test/sweep-matches", Some(&json!({ "days": 3.1 }).to_string()), "", None);
    assert_eq!(serde_json::from_slice::<Value>(&day3).unwrap(), json!({ "expired": 0, "reminded": 1 }));
    let (_, again) = http_at(server.port, "POST", "/__test/sweep-matches", Some(&json!({ "days": 4 }).to_string()), "", None);
    assert_eq!(serde_json::from_slice::<Value>(&again).unwrap()["reminded"], 0, "once");
    let sent: Vec<Value> = pushes(&server).into_iter().skip(before).collect();
    assert_eq!(sent.len(), 1, "{sent:?}");
    assert_eq!(sent[0]["deviceId"], waiting.device.as_str());
    let alert = &sent[0]["payload"]["aps"]["alert"];
    assert_eq!(alert["body"], "your move", "{alert}");
    let text = sent[0]["payload"]["aps"].to_string();
    for word in ["four", "row", "col", "won"] {
        assert!(!text.contains(word), "the push says only “your move”: {word} in {text}");
    }

    // Day 7: the match expires, unrewarded and uncounted; a move on it is refused.
    let (_, day7) = http_at(server.port, "POST", "/__test/sweep-matches", Some(&json!({ "days": 7.1 }).to_string()), "", None);
    assert_eq!(serde_json::from_slice::<Value>(&day7).unwrap()["expired"], 1);
    let (_, now) = waiting.get(&format!("/me/duo/games/{game}"));
    assert_eq!(now["match"]["status"], "done", "{now}");
    assert_eq!(now["match"]["result"]["ended"], "expired");
    assert_eq!(duo_move(waiting, &id, &moved["version"], json!({ "col": 2 })).0, 409);
    assert_eq!((finished_count(&a1, game), finished_count(&b1, game)), (0, 0));
    let (_, state) = a1.get("/me/games");
    assert!(!state["collected"].as_array().unwrap().iter().any(|s| s["game"] == game), "{}", state["collected"]);
}

// ---------- Made for each other, the secret word and whisper grid (phase 7b) ----------

fn b64url(bytes: &[u8]) -> String {
    ilov3u_core::b64::encode(bytes).trim_end_matches('=').replace('+', "-").replace('/', "_")
}

fn from_b64url(text: &str) -> Vec<u8> {
    let mut padded = text.replace('-', "+").replace('_', "/");
    while padded.len() % 4 != 0 {
        padded.push('=');
    }
    ilov3u_core::b64::decode(&padded).expect("base64url")
}

/// A tag as the phones make one (src/lib/gameSeal.js `tagsOf`): HMAC-SHA-256 under the key, base64url.
fn tag(key: &[u8], text: &str) -> String {
    let mut block = [0u8; 64];
    block[..key.len()].copy_from_slice(key);
    let inner: Vec<u8> = block.iter().map(|b| b ^ 0x36).chain(text.bytes()).collect();
    let outer: Vec<u8> = block.iter().map(|b| b ^ 0x5c).chain(ilov3u_crypto::sha256(&inner)).collect();
    b64url(&ilov3u_crypto::sha256(&outer))
}

fn new_key() -> Vec<u8> {
    ilov3u_crypto::sha256(uuid_v4().unwrap().as_bytes()).to_vec()
}

fn collected(phone: &Phone, sticker: &str) -> bool {
    let (status, state) = phone.get("/me/games");
    assert_eq!(status, 200, "{state}");
    state["collected"].as_array().unwrap().iter().any(|s| s["id"] == sticker)
}

/// A made thing goes from `maker` to `receiver`: the start (the receiver hears "something new ♡" and
/// nothing else), then the receiver's phone syncs. Returns the match.
fn send_made(server: &Server, maker: &Phone, receiver: &mut Phone, game: &str, options: Value, words: &[&str]) -> Value {
    let from = pushes(server).len();
    let (status, started) = maker.call("POST", &format!("/me/duo/games/{game}/start"), Some(json!({ "options": options })));
    assert_eq!(status, 201, "{game}: {started}");
    let told: Vec<Value> = pushes_to(server, &receiver.device, from).into_iter().filter(|p| !p["payload"]["aps"]["alert"].is_null()).collect();
    assert_eq!(told.len(), 1, "{game}: one push to the receiver: {told:?}");
    assert_eq!(told[0]["payload"]["aps"]["alert"]["body"], "something new ♡", "{game}");
    // What shows (and what Apple carries in the alert): only that. The tap opens the game (`navigate`).
    let text = told[0]["payload"]["aps"].to_string();
    for word in words.iter().chain([&game]) {
        assert!(!text.contains(word), "{game}: the push says only “something new ♡”, not {word}: {text}");
    }
    // One live match per game: the maker can't send a second one until this one's opened.
    let (status, again) = maker.call("POST", &format!("/me/duo/games/{game}/start"), Some(json!({ "options": options })));
    assert_eq!((status, again["existing"].as_bool()), (200, Some(true)), "{game}: {again}");
    receiver.sync();
    started["match"].clone()
}

/// The receiver's last move finishes it; counted and rewarded only now, for both of them.
fn finish_made(maker: &Phone, receiver: &Phone, game: &str, sticker: &str, started: &Value, version: &Value, step: Value) -> Value {
    let id = started["id"].as_str().unwrap();
    for phone in [maker, receiver] {
        assert_eq!(finished_count(phone, game), 0, "{game}: nothing counted before it's finished");
        assert!(!collected(phone, sticker), "{game}: no {sticker} before it's finished");
    }
    // The maker can't open (or play) their own (and can't name the receiver's sealed items: 409).
    let (status, refused) = duo_move(maker, id, version, step.clone());
    assert!(status == 400 || status == 409, "{game}: it's the receiver's to open: {status} {refused}");
    let (status, moved) = duo_move(receiver, id, version, step);
    assert_eq!(status, 200, "{game}: {moved}");
    assert_eq!(moved["status"], "done", "{game}: {moved}");
    for phone in [maker, receiver] {
        assert_eq!(finished_count(phone, game), 1, "{game}");
        assert!(collected(phone, sticker), "{game}: {sticker} once it's finished");
    }
    moved
}

/// The fewest slides that put a 3×3 puzzle back (breadth first): the tiles tapped, in order.
fn solve_slides(start: &[u8]) -> Vec<u8> {
    use std::collections::{HashMap, VecDeque};
    let goal: Vec<u8> = (0..9).collect();
    let mut seen: HashMap<Vec<u8>, (Vec<u8>, u8)> = HashMap::new();
    let mut queue = VecDeque::from([start.to_vec()]);
    seen.insert(start.to_vec(), (Vec::new(), u8::MAX));
    while let Some(tiles) = queue.pop_front() {
        if tiles == goal {
            let mut slides = Vec::new();
            let mut at = tiles;
            while let Some((before, tapped)) = seen.get(&at).cloned() {
                if tapped == u8::MAX {
                    break;
                }
                slides.push(tapped);
                at = before;
            }
            slides.reverse();
            return slides;
        }
        let gap = tiles.iter().position(|&t| t == 8).unwrap();
        let (row, col) = (gap / 3, gap % 3);
        let next_to = [(row > 0).then(|| gap - 3), (row < 2).then(|| gap + 3), (col > 0).then(|| gap - 1), (col < 2).then(|| gap + 1)];
        for index in next_to.into_iter().flatten() {
            let mut moved = tiles.clone();
            moved.swap(index, gap);
            if !seen.contains_key(&moved) {
                seen.insert(moved.clone(), (tiles.clone(), index as u8));
                queue.push_back(moved);
            }
        }
    }
    panic!("a dealt puzzle is always solvable");
}

#[test]
fn made_for_each_other_goes_sealed_from_one_phone_to_the_other_and_rewards_only_when_finished() {
    let Some((server, mut a1, mut b1)) = paired_pair() else { return };
    let dir = std::env::temp_dir().join(format!("ilov3u-e2e-made-{}", uuid_v4().unwrap()));
    std::fs::create_dir_all(&dir).unwrap();
    // Everything typed, picked or photographed here; none of it may reach the server in plain.
    let mut plain: Vec<&str> = Vec::new();
    let mut items: Vec<String> = Vec::new();

    // The tags the phones make are exactly Node's HMAC (what the web app's crypto.subtle makes).
    let key = new_key();
    let (node_tag, ok) = run_node(&["-e", "process.stdout.write(require('node:crypto').createHmac('sha256', Buffer.from(process.argv[1], 'base64url')).update('q0:1').digest('base64url'))", &b64url(&key)], None);
    assert!(ok);
    assert_eq!(tag(&key, "q0:1"), node_tag);

    // A bouquet for you: made on A's phone, opened on B's.
    let note = "for the rainy days";
    plain.push(note);
    let bouquet = seal_part(&mut a1, "bouquet-gift", "bouquet", json!({ "stems": [{ "flower": "ranunculus", "at": [3, 4] }], "wrap": "kraft", "text": note }));
    let started = send_made(&server, &a1, &mut b1, "bouquet-gift", json!({ "item": bouquet }), &[note, "ranunculus"]);
    assert_eq!(started["view"]["item"], bouquet.as_str(), "the match points to the sealed item");
    assert_eq!(body_of(&b1, &bouquet)["text"], note);
    finish_made(&a1, &b1, "bouquet-gift", "st-bouquet", &started, &started["version"], json!({ "type": "open" }));
    items.push(bouquet);

    // A dressed-up doll, the other way.
    let name = "sunday best for the market";
    plain.push(name);
    let outfit = seal_part(&mut b1, "doll-gift", "outfit", json!({ "look": { "hair": "bob-2", "dress": "pinafore-1" }, "backdrop": "orchard", "text": name }));
    let started = send_made(&server, &b1, &mut a1, "doll-gift", json!({ "item": outfit }), &[name, "pinafore"]);
    assert_eq!(body_of(&a1, &outfit)["look"]["dress"], "pinafore-1");
    finish_made(&b1, &a1, "doll-gift", "st-wardrobe", &started, &started["version"], json!({ "type": "open" }));
    items.push(outfit);

    // A fortune, folded in a cookie.
    let fortune = "a slow picnic by the river is in your future";
    plain.push(fortune);
    let slip = seal_part(&mut a1, "fortune-send", "fortune", json!({ "text": fortune }));
    let started = send_made(&server, &a1, &mut b1, "fortune-send", json!({ "item": slip }), &[fortune]);
    assert_eq!(b1.text(&slip).as_deref(), Some(fortune));
    finish_made(&a1, &b1, "fortune-send", "st-fortune", &started, &started["version"], json!({ "type": "open" }));
    items.push(slip);

    // Colour club: B mixes and names a colour; A matches it by eye, the second try exactly.
    let colour = "the harbour at six";
    plain.push(colour);
    let named = seal_part(&mut b1, "colour-club", "colour", json!({ "text": colour }));
    let started = send_made(&server, &b1, &mut a1, "colour-club", json!({ "item": named, "drops": [0, 0, 3, 1, 0, 0] }), &[colour]);
    assert!(started["view"]["target"].as_str().unwrap().starts_with('#'));
    assert!(started["view"].get("revealed").is_none(), "the recipe stays the server's until the end: {}", started["view"]);
    let id = started["id"].as_str().unwrap();
    let (status, first) = duo_move(&a1, id, &started["version"], json!({ "type": "mix", "drops": [3, 0, 0, 0, 0, 3] }));
    assert_eq!((status, first["status"].as_str()), (200, Some("active")), "{first}");
    let done = finish_made(&b1, &a1, "colour-club", "st-swatch", &started, &first["version"], json!({ "type": "mix", "drops": [0, 0, 3, 1, 0, 0] }));
    assert_eq!(done["result"]["score"], 100, "{done}");
    assert_eq!(done["view"]["revealed"]["drops"], json!([0, 0, 3, 1, 0, 0]));
    assert_eq!(a1.text(&named).as_deref(), Some(colour));
    items.push(named);

    // Us, in pieces: a real photo, sealed as media, with its caption in a sealed play item; the
    // puzzle is cut on B's phone and the server checks only the slides.
    let photo: Vec<u8> = (0..120_000u32).map(|i| (i.wrapping_mul(2_246_822_519) >> 11) as u8).collect();
    let file = upload_file(&server, &a1, &dir, "lake", &photo, json!({ "role": "full", "mime": "image/webp", "width": 1200, "height": 1200 }));
    let media_item = a1.engine.send("media", &json!({}).to_string(), Some(&json!({ "files": [file] }).to_string()), None, false).unwrap();
    a1.drive();
    let caption = "us at the lake, wet socks";
    plain.push(caption);
    let pieces = seal_part(&mut a1, "us-in-pieces", "photo", json!({ "media": format!("media:{media_item}"), "text": caption, "n": 3 }));
    // A picture in a game's part is only ever a media reference, never an address.
    assert!(a1.engine.send("play", &json!({ "game": "us-in-pieces", "part": "photo", "media": "https://example.com/a.jpg" }).to_string(), None, None, false).is_err());
    let started = send_made(&server, &a1, &mut b1, "us-in-pieces", json!({ "item": pieces, "n": 3 }), &[caption, media_item.as_str()]);
    let opened = body_of(&b1, &pieces);
    assert_eq!(opened["text"], caption);
    let media_id = opened["media"].as_str().unwrap().strip_prefix("media:").unwrap().to_owned();
    let files = files_of(&b1, &media_id);
    assert_eq!(open_file(&server, &b1, &dir, &files[0]).as_deref(), Some(photo.as_slice()), "the photo, byte for byte, on B's phone");
    let tiles: Vec<u8> = started["view"]["tiles"].as_array().unwrap().iter().map(|t| t.as_u64().unwrap() as u8).collect();
    let slides = solve_slides(&tiles);
    let id = started["id"].as_str().unwrap();
    if slides.len() > 1 {
        let (status, half) = duo_move(&b1, id, &started["version"], json!({ "type": "solve", "slides": [slides[0]] }));
        assert_eq!(status, 400, "not back together yet: {half}");
    }
    let done = finish_made(&a1, &b1, "us-in-pieces", "st-polaroid", &started, &started["version"], json!({ "type": "solve", "slides": slides }));
    assert_eq!(done["result"]["moves"], slides.len());
    items.push(pieces);

    // Teacup shuffle: B hides the charm and sets the swaps; A sees them only once they ask to watch.
    let swaps = json!([[0, 1], [1, 2], [0, 2], [0, 1]]);
    let started = send_made(&server, &b1, &mut a1, "teacup-shuffle", json!({ "cup": 1, "swaps": swaps, "pace": "gentle" }), &[]);
    assert!(started["view"]["shuffle"].is_object(), "the maker sees their own shuffle");
    let (_, before) = a1.get("/me/duo/games/teacup-shuffle");
    assert!(before["match"]["view"].get("shuffle").is_none() && before["match"]["view"].get("revealed").is_none(), "A's phone gets the swaps only once they watch: {}", before["match"]["view"]);
    let id = started["id"].as_str().unwrap();
    assert_eq!(duo_move(&a1, id, &started["version"], json!({ "type": "pick", "cup": 0 })).0, 400, "watch first");
    let (status, watched) = duo_move(&a1, id, &started["version"], json!({ "type": "watch" }));
    assert_eq!(status, 200, "{watched}");
    assert_eq!(watched["view"]["shuffle"]["swaps"], swaps);
    let mut charm = watched["view"]["shuffle"]["cup"].as_u64().unwrap();
    for pair in watched["view"]["shuffle"]["swaps"].as_array().unwrap() {
        let (x, y) = (pair[0].as_u64().unwrap(), pair[1].as_u64().unwrap());
        charm = if charm == x { y } else if charm == y { x } else { charm };
    }
    let done = finish_made(&b1, &a1, "teacup-shuffle", "st-teacup", &started, &watched["version"], json!({ "type": "pick", "cup": charm }));
    assert_eq!(done["result"]["found"], true);

    // Quizzes: the questions, choices and both sets of answers are sealed; the server compares tags.
    let questions = json!([
        { "text": "what would I order first at the pier?", "choices": ["clam chowder", "a lemon tart", "candyfloss"] },
        { "text": "where shall we go when it's warm?", "choices": ["the old lighthouse", "the bluebell wood"] },
    ]);
    plain.extend(["what would I order first at the pier?", "clam chowder", "a lemon tart", "candyfloss", "where shall we go when it's warm?", "the old lighthouse", "the bluebell wood"]);
    let round_key = new_key();
    let quiz = seal_part(&mut a1, "quizzes", "quiz", json!({ "questions": questions, "key": b64url(&round_key) }));
    let mine = seal_part(&mut a1, "quizzes", "answers", json!({ "picks": [2, 0] }));
    let tags: Vec<String> = [2, 0].iter().enumerate().map(|(i, c)| tag(&round_key, &format!("q{i}:{c}"))).collect();
    let started = send_made(&server, &a1, &mut b1, "quizzes", json!({ "item": quiz, "answers": mine, "choices": [3, 2], "tags": tags }), &["chowder", "lighthouse"]);
    let opened = body_of(&b1, &quiz);
    assert_eq!(opened["questions"], questions);
    let key_on_b = from_b64url(opened["key"].as_str().unwrap());
    let id = started["id"].as_str().unwrap();
    let (status, plain_answers) = duo_move(&b1, id, &started["version"], json!({ "type": "answer", "answers": "candyfloss", "tags": tags }));
    assert_eq!(status, 400, "answers go sealed: {plain_answers}");
    let theirs = seal_part(&mut b1, "quizzes", "answers", json!({ "picks": [2, 1] }));
    let their_tags: Vec<String> = [2, 1].iter().enumerate().map(|(i, c)| tag(&key_on_b, &format!("q{i}:{c}"))).collect();
    let done = finish_made(&a1, &b1, "quizzes", "st-letter-seal", &started, &started["version"], json!({ "type": "answer", "answers": theirs, "tags": their_tags }));
    assert_eq!((done["result"]["score"].as_u64(), done["result"]["total"].as_u64()), (Some(1), Some(2)), "{done}");
    assert_eq!(done["view"]["matches"], json!([true, false]));
    assert_eq!(done["view"]["answered"], theirs.as_str());
    assert_eq!(done["view"]["revealed"]["answers"], mine.as_str());
    a1.sync();
    assert_eq!(body_of(&a1, &theirs)["picks"], json!([2, 1]), "A sees B's answers at the end");
    assert_eq!(body_of(&b1, &mine)["picks"], json!([2, 0]), "and B sees A's");
    items.extend([quiz, mine, theirs]);

    // What the server holds: item ids and numbers; no word, caption, question, answer or photo.
    let everything = dump(&server);
    let tables = everything["tables"].to_string();
    for word in &plain {
        assert!(!tables.contains(word), "the server never sees {word:?}");
    }
    let matches = everything["tables"]["duo_matches"].to_string();
    for item in &items {
        assert!(matches.contains(item.as_str()), "the board points to {item}");
    }
    std::fs::remove_dir_all(&dir).unwrap();
}

#[test]
fn the_secret_word_and_whisper_grid_are_played_to_the_end_without_a_letter_on_the_server() {
    let Some((server, mut a1, mut b1)) = paired_pair() else { return };

    // The secret word: B sets six letters for A (its key and note sealed, the server only tags).
    let (word, note) = ("quiver", "for the walk home");
    let (status, picker) = b1.get("/write/games/secret-word");
    assert_eq!(status, 200, "{picker}");
    let today = picker["today"].as_str().unwrap().to_owned();
    let key = new_key();
    let key_item = seal_part(&mut b1, "secret-word", "key", json!({ "key": b64url(&key), "text": note }));
    let letters: Vec<char> = word.chars().collect();
    let pos: Vec<String> = letters.iter().enumerate().map(|(i, c)| tag(&key, &format!("p{i}:{c}"))).collect();
    let mut seen = std::collections::HashMap::new();
    let mut has: Vec<String> = letters
        .iter()
        .map(|c| {
            let n = seen.entry(*c).or_insert(0);
            *n += 1;
            tag(&key, &format!("h:{c}:{n}"))
        })
        .collect();
    has.sort();
    let (status, set) = b1.call("POST", "/write/games/secret-word", Some(json!({ "day": today, "key": key_item, "pos": pos, "has": has })));
    assert!(status == 200 || status == 201, "{set}");

    a1.sync();
    let (status, puzzle) = a1.get("/me/games/secret-word");
    assert_eq!(status, 200, "{puzzle}");
    assert_eq!((puzzle["puzzle"]["length"].as_u64(), puzzle["maxTries"].as_u64()), (Some(6), Some(10)), "six letters, ten tries");
    let opened = body_of(&a1, puzzle["puzzle"]["key"].as_str().unwrap());
    assert_eq!(opened["text"], note);
    let key_on_a = from_b64url(opened["key"].as_str().unwrap());
    let guess = |phone: &Phone, guess: &str| {
        let letters: Vec<char> = guess.chars().collect();
        let mut seen = std::collections::HashMap::new();
        let mut order: Vec<char> = Vec::new();
        let mut has = Vec::new();
        let mut cls = Vec::new();
        for c in &letters {
            let n = seen.entry(*c).or_insert(0);
            *n += 1;
            has.push(tag(&key_on_a, &format!("h:{c}:{n}")));
            if !order.contains(c) {
                order.push(*c);
            }
            cls.push(order.iter().position(|o| o == c).unwrap());
        }
        let pos: Vec<String> = letters.iter().enumerate().map(|(i, c)| tag(&key_on_a, &format!("p{i}:{c}"))).collect();
        phone.call("POST", "/me/games/secret-word/guess", Some(json!({ "day": today, "pos": pos, "has": has, "cls": cls })))
    };
    let (status, short) = guess(&a1, "quail");
    assert_eq!(status, 400, "today's word has six letters: {short}");
    let (status, first) = guess(&a1, "quaver");
    assert_eq!(status, 200, "{first}");
    assert_eq!(first["row"], json!({ "blooms": 5, "seeds": 0, "bee": 0 }), "a plant, counted, and the bee on the first right place");
    assert_eq!(first["play"]["pinned"], json!([0]));
    assert!(first["rewards"].as_array().map_or(true, |r| r.is_empty()), "nothing before it's found");
    let (status, second) = guess(&a1, "quiver");
    assert_eq!(status, 200, "{second}");
    assert_eq!(second["row"]["blooms"], 6);
    assert_eq!(second["play"]["solved"], true);
    let rewards: Vec<&str> = second["rewards"].as_array().unwrap().iter().filter_map(|r| r["id"].as_str()).collect();
    assert!(rewards.len() >= 2, "the first find, and found in three tries or fewer: {rewards:?}");

    // Whisper grid: six whispers, each a sealed word for one pair; the planter plants that pair.
    let whispers = ["moonlit", "featherlight", "honeyed", "starward", "velveteen", "puddlejump"];
    let game = "whisper-grid";
    let (status, started) = a1.call("POST", &format!("/me/duo/games/{game}/start"), Some(json!({})));
    assert_eq!(status, 201, "{started}");
    let id = started["match"]["id"].as_str().unwrap().to_owned();
    let mut version = started["match"]["version"].clone();
    let seat_a = seat_of(&a1);
    let mut finished = Value::Null;
    for (turn, whisper) in whispers.iter().enumerate() {
        let (_, now) = a1.get(&format!("/me/duo/games/{game}"));
        let giver = now["match"]["view"]["giver"].as_str().unwrap().to_owned();
        let (giving, planting) = if giver == seat_a { (&mut a1, &mut b1) } else { (&mut b1, &mut a1) };
        let (_, mine) = giving.get(&format!("/me/duo/games/{game}"));
        let (_, theirs) = planting.get(&format!("/me/duo/games/{game}"));
        let key = mine["match"]["view"]["mine"].as_str().unwrap().to_owned();
        assert_eq!(key.len(), 24, "a 4×6 garden");
        assert!(theirs["match"]["view"]["keys"].is_null() && !theirs["match"]["view"].to_string().contains(&key), "the planter never sees the whisperer's key");
        // The whisperer's first pair still to bloom.
        let bloomed = mine["match"]["view"]["bloomed"].as_array().unwrap().clone();
        let pair = ('1'..='3')
            .find(|p| key.char_indices().any(|(at, mark)| mark == *p && bloomed[at].is_null()))
            .expect("a pair left to whisper for");
        let at: Vec<usize> = key.char_indices().filter(|(_, mark)| *mark == pair).map(|(at, _)| at).collect();
        let item = seal_part(giving, game, "word", json!({ "text": whisper }));
        let (status, whispered) = duo_move(giving, &id, &version, json!({ "type": "clue", "item": item }));
        assert_eq!(status, 200, "turn {turn}: {whispered}");
        assert_eq!(whispered["view"]["clue"]["item"], item.as_str(), "the board keeps the whisper's id");
        planting.sync();
        assert_eq!(planting.text(&item).as_deref(), Some(*whisper));
        let (status, planted) = duo_move(planting, &id, &whispered["version"], json!({ "type": "plant", "at": at }));
        assert_eq!(status, 200, "turn {turn}: {planted}");
        let last = planted["view"]["turns"].as_array().unwrap().last().unwrap().clone();
        assert_eq!(last["bloom"], true, "turn {turn}: {last}");
        version = planted["version"].clone();
        finished = planted;
    }
    assert_eq!(finished["status"], "done", "{finished}");
    assert_eq!(finished["result"]["won"], true);
    assert_eq!(finished["result"]["score"], 6, "twelve drops of dew, six whispers");
    assert_eq!(finished["view"]["dew"], 6);
    assert_eq!((finished_count(&a1, game), finished_count(&b1, game)), (1, 1));

    let tables = dump(&server)["tables"].to_string();
    for text in [word, "quaver", note].iter().chain(whispers.iter()) {
        assert!(!tables.contains(text), "the server never sees {text:?}");
    }
}

// ---------- Request 470: one request per message, and the live event itself ----------

/// What the server said on the live channel so far.
fn events(server: &Server) -> Vec<Value> {
    let (status, body) = http_at(server.port, "GET", "/__test/live", None, "", None);
    assert_eq!(status, 200);
    let all = serde_json::from_slice::<Value>(&body).unwrap()["published"].as_array().cloned().unwrap_or_default();
    all.into_iter().filter(|e| e["name"] == "sync").map(|e| e["data"].clone()).collect()
}

/// The events since the first `from`, once at least `n` came (they go out after the answer).
fn heard(server: &Server, from: usize, n: usize) -> Vec<Value> {
    for _ in 0..100 {
        let all = events(server);
        if all.len() >= from + n {
            return all[from..].to_vec();
        }
        std::thread::sleep(Duration::from_millis(20));
    }
    panic!("fewer than {n} events");
}

impl Phone {
    fn hear(&mut self, event: &Value) -> ilov3u_core::LiveResult {
        self.engine.handle_live(event.to_string().as_bytes()).unwrap()
    }

    /// Sends and nothing else: what the app does after a tap.
    fn drive_now(&mut self) -> Vec<(String, String, u16)> {
        let mut log = Vec::new();
        loop {
            let requests = self.engine.next_requests_now().unwrap();
            if requests.is_empty() {
                return log;
            }
            for r in requests {
                let (status, body) = http(self.port, &r.method, &r.path, r.body.as_deref(), &self.token, Some(&self.device));
                log.push((r.method.clone(), r.path.clone(), status));
                self.engine.handle_response(r.id, status, &body).unwrap();
            }
        }
    }

    fn say(&mut self, text: &str) -> String {
        self.engine.send("chat", &json!({ "type": "text", "text": text }).to_string(), None, None, false).unwrap()
    }

    /// The chat's words in the order this phone learned them.
    fn words(&self) -> Vec<String> {
        let filter = ilov3u_core::ItemFilter { kinds: vec!["chat".into()], ..Default::default() };
        let mut items = self.engine.items_where(&filter).unwrap();
        items.sort_by_key(|i| i.place);
        items.iter().filter_map(|i| serde_json::from_str::<Value>(i.body.as_deref()?).ok()?["text"].as_str().map(str::to_owned)).collect()
    }
}

/// Two phones, in step, with nothing waiting.
fn two_in_step() -> Option<(Server, Phone, Phone)> {
    let server = start_server()?;
    let (mut a, mut b) = (Phone::sign_up(&server, "A1"), Phone::sign_up(&server, "B1"));
    pair(&mut a, &mut b);
    a.sync();
    b.sync();
    a.sync();
    a.engine.take_changed().unwrap();
    b.engine.take_changed().unwrap();
    Some((server, a, b))
}

#[test]
fn a_message_is_one_request_and_its_event_is_the_message() {
    let Some((server, mut a, mut b)) = two_in_step() else { return };
    let from = events(&server).len();
    let mut requests = 0;
    for n in 0..20 {
        let (from_phone, to_phone) = if n % 3 == 2 { (&mut b, &mut a) } else { (&mut a, &mut b) };
        let id = from_phone.say(&format!("message {n}"));
        assert_eq!(from_phone.engine.sending().unwrap().len(), 1, "on its way");
        let log = from_phone.drive_now();
        assert_eq!(log, [("POST".to_owned(), "/mls/send".to_owned(), 200)]);
        assert!(from_phone.engine.sending().unwrap().is_empty(), "sent");
        requests += 1;
        let event = heard(&server, from + n, 1).remove(0);
        assert_eq!(to_phone.hear(&event), ilov3u_core::LiveResult { applied: true, waits: false, gap: false });
        assert!(to_phone.engine.next_requests_now().unwrap().is_empty(), "the event was all it needed");
        assert_eq!(to_phone.text(&id), Some(format!("message {n}")));
        // The sender's own echo, and the same event twice: nothing.
        assert_eq!(from_phone.hear(&event), Default::default());
        assert_eq!(to_phone.hear(&event), Default::default());
    }
    assert_eq!(requests, 20);
    assert_eq!(a.words(), (0..20).map(|n| format!("message {n}")).collect::<Vec<_>>());
    assert_eq!(a.words(), b.words());
    // A reaction, a receipt, an edit and a delete go the same way, one request each.
    let last = b.engine.items().unwrap().into_iter().filter(|i| i.mine).max_by_key(|i| i.place).unwrap().id;
    let mut at = from + 20;
    let steps: [Box<dyn Fn(&mut Phone)>; 2] = [Box::new(|p| drop(p.engine.react(&last, Some("heart")).unwrap())), Box::new(|p| drop(p.engine.mark_read(&last).unwrap()))];
    for step in steps {
        step(&mut a);
        assert_eq!(a.drive_now().len(), 1);
        assert!(b.hear(&heard(&server, at, 1)[0]).applied);
        at += 1;
    }
    assert_eq!(children(&b, &last).iter().filter(|c| c.0 == "reaction").count(), 1);
    b.engine.edit(&last, &json!({ "type": "text", "text": "edited" }).to_string(), None).unwrap();
    b.drive_now();
    assert!(a.hear(&heard(&server, at, 1)[0]).applied);
    assert_eq!(a.text(&last).as_deref(), Some("edited"));
    b.engine.delete(&last).unwrap();
    assert_eq!(b.drive_now(), [("POST".to_owned(), "/mls/send".to_owned(), 200)]);
    assert!(a.hear(&heard(&server, at + 1, 1)[0]).applied);
    assert_eq!(a.state(&last).as_deref(), Some("deleted"));
    // A's own reaction goes with it: one more request, and B hears it.
    assert_eq!(a.drive_now(), [("POST".to_owned(), "/mls/send".to_owned(), 200)]);
    assert!(b.hear(&heard(&server, at + 2, 1)[0]).applied);
    // Later, one catch-up takes the acks and key backups along, and brings nothing new.
    assert!(b.engine.chores_wait().unwrap());
    a.engine.take_changed().unwrap();
    b.engine.take_changed().unwrap();
    for phone in [&mut a, &mut b] {
        phone.engine.sync().unwrap();
        assert_eq!(phone.drive_now(), [("POST".to_owned(), "/mls/sync".to_owned(), 200)], "{}", phone.name);
        assert!(!phone.engine.chores_wait().unwrap());
        assert_eq!(phone.engine.take_changed().unwrap(), Default::default(), "{}: no change, no redraw", phone.name);
        assert_eq!(phone.get("/mls/inbox").1["messages"], json!([]));
        assert!(phone.warnings().is_empty(), "{:?}", phone.warnings());
    }
    let (mine, theirs) = (a.get("/items/backups").1, b.get("/items/backups").1);
    assert!(mine["backups"].as_array().unwrap().len() >= 19 && theirs["backups"].as_array().unwrap().len() >= 19, "every key is backed up for both");
}

#[test]
fn a_gap_in_the_numbers_is_seen_waited_for_and_caught_up() {
    let Some((server, mut a, mut b)) = two_in_step() else { return };
    let from = events(&server).len();
    for n in 0..5 {
        a.say(&format!("{n}"));
        a.drive_now();
    }
    let e = heard(&server, from, 5);
    // The second before the first: it waits, and goes in right after it.
    assert_eq!(b.hear(&e[1]), ilov3u_core::LiveResult { applied: false, waits: true, gap: false });
    assert!(b.engine.live_waits() && b.words().is_empty());
    assert_eq!(b.hear(&e[0]), ilov3u_core::LiveResult { applied: true, waits: false, gap: false });
    assert_eq!(b.words(), ["0", "1"]);
    // The third never comes: the fourth and fifth wait, and one catch-up brings all three.
    assert!(b.hear(&e[3]).waits && b.hear(&e[4]).waits && b.engine.live_waits());
    b.engine.sync().unwrap();
    assert_eq!(b.drive_now(), [("POST".to_owned(), "/mls/sync".to_owned(), 200)]);
    assert_eq!(b.words(), ["0", "1", "2", "3", "4"]);
    assert!(!b.engine.live_waits());
    // Late after all: nothing twice.
    for event in &e {
        assert_eq!(b.hear(event), Default::default());
    }
    assert_eq!(b.words().len(), 5);
    // Without the sealed part (the switch off, or too big): the numbers alone say "catch up", once.
    a.say("numbers only");
    a.drive_now();
    let mut bare = heard(&server, from + 5, 1).remove(0);
    for name in ["message", "item"] {
        bare.as_object_mut().unwrap().remove(name);
    }
    assert!(b.hear(&bare).gap);
    b.engine.sync().unwrap();
    b.drive_now();
    assert_eq!(b.words().last().map(String::as_str), Some("numbers only"));
    assert_eq!(b.hear(&bare), Default::default(), "already here");
    // An event that says nothing (a commit, a sweep, an older server) is a catch-up too.
    assert!(b.hear(&json!({})).gap);
    assert!(b.warnings().is_empty(), "{:?}", b.warnings());
}

#[test]
fn offline_and_back_keeps_the_order_and_sends_each_once() {
    let Some((server, mut a, mut b)) = two_in_step() else { return };
    let from = events(&server).len();
    let mut ids = Vec::new();
    for n in 0..4 {
        ids.push(a.say(&format!("{n}")));
        // No connection: the first waits, and holds the ones after it.
        for r in a.engine.next_requests_now().unwrap() {
            a.engine.handle_response(r.id, 0, b"").unwrap();
        }
    }
    let waiting = a.engine.sending().unwrap();
    assert_eq!(waiting.iter().map(|s| s.id.clone()).collect::<Vec<_>>(), ids);
    assert!(waiting[0].failed && waiting[1..].iter().all(|s| !s.failed));
    // Changed and deleted before they ever went: one goes as it reads now, one never goes.
    a.engine.edit(&ids[1], &json!({ "type": "text", "text": "1, better" }).to_string(), None).unwrap();
    a.engine.delete(&ids[2]).unwrap();
    // Meanwhile the group moved on (the partner's phone renewed its leaf): what was sealed offline
    // is sealed again for the group as it is now.
    b.engine.update_keys().unwrap();
    b.drive();
    let pushed = pushes(&server).len();
    a.engine.sync().unwrap();
    let log = a.drive_now();
    assert!(log.iter().all(|(_, _, s)| *s == 200), "{log:?}");
    assert!(a.engine.sending().unwrap().is_empty());
    for e in heard(&server, from, 4) {
        b.hear(&e);
    }
    b.sync();
    assert_eq!(b.words(), ["0", "1, better", "3"]);
    assert_eq!(a.words(), b.words());
    assert_eq!(pushes_to(&server, &b.device, pushed).len(), 3, "each new one asked for its push, once");
    for phone in [&a, &b] {
        assert!(phone.warnings().is_empty(), "{}: {:?}", phone.name, phone.warnings());
    }
}

#[test]
fn killed_while_sending_the_message_goes_once() {
    let Some((server, mut a, mut b)) = two_in_step() else { return };
    // Killed before the request left, then killed after the server had it but before the answer.
    for reached in [false, true] {
        let text = format!("reached: {reached}");
        a.say(&text);
        let r = a.engine.next_requests_now().unwrap().remove(0);
        if reached {
            assert_eq!(http(a.port, &r.method, &r.path, r.body.as_deref(), &a.token, Some(&a.device)).0, 200);
        }
        let secrets = a.engine.account_secrets().unwrap();
        a.engine = Engine::open(&a._dir.0, &a.store_key).unwrap();
        a.engine.unlock(&a.account, secrets).unwrap();
        assert!(a.engine.next_requests_now().unwrap().is_empty(), "still held for the process that died");
        a.engine.release_leases().unwrap();
        assert_eq!(a.drive_now(), [("POST".to_owned(), "/mls/send".to_owned(), 200)]);
        b.sync();
        assert_eq!(b.words().iter().filter(|w| **w == text).count(), 1, "{text}");
        assert!(a.engine.sending().unwrap().is_empty());
    }
    assert_eq!(b.words().len(), 2);
    let told: Vec<_> = pushes_to(&server, &b.device, 0);
    assert_eq!(told.len(), 2, "one push each");
}

#[test]
fn both_at_the_same_moment_end_the_same() {
    let Some((server, mut a, mut b)) = two_in_step() else { return };
    let from = events(&server).len();
    for n in 0..6 {
        a.say(&format!("a{n}"));
        b.say(&format!("b{n}"));
        std::thread::scope(|s| {
            s.spawn(|| a.drive_now());
            s.spawn(|| b.drive_now());
        });
    }
    let all = heard(&server, from, 12);
    for event in &all {
        for phone in [&mut a, &mut b] {
            if phone.hear(event).gap {
                phone.engine.sync().unwrap();
                phone.drive_now();
            }
        }
    }
    for phone in [&mut a, &mut b] {
        phone.sync();
        let mut words = phone.words();
        words.sort();
        let mut want: Vec<String> = (0..6).flat_map(|n| [format!("a{n}"), format!("b{n}")]).collect();
        want.sort();
        assert_eq!(words, want, "{}", phone.name);
        assert!(phone.warnings().is_empty(), "{:?}", phone.warnings());
    }
}

#[test]
fn a_refused_send_says_so_and_goes_when_asked_again() {
    let Some((server, mut a, mut b)) = two_in_step() else { return };
    let id = a.say("try me");
    let r = a.engine.next_requests_now().unwrap().remove(0);
    a.engine.handle_response(r.id, 400, b"{}").unwrap();
    assert_eq!(a.engine.sending().unwrap(), [ilov3u_core::Sending { id: id.clone(), failed: true }]);
    // The ones after it aren't held up by it.
    a.say("after");
    assert_eq!(a.drive_now().len(), 1);
    a.engine.send_again(&id).unwrap();
    assert!(!a.engine.sending().unwrap()[0].failed);
    a.drive_now();
    assert!(a.engine.sending().unwrap().is_empty());
    b.sync();
    assert_eq!(b.text(&id).as_deref(), Some("try me"));
    drop(server);
}

// ---------- Request 565: what a lost phone never opened comes back too ----------

/// A and B paired, with B's recovery code saved and B's phone in step.
fn with_code() -> Option<(Server, Phone, Phone, String)> {
    let server = start_server()?;
    let mut a1 = Phone::sign_up(&server, "a1");
    let mut b1 = Phone::sign_up(&server, "b1");
    pair(&mut a1, &mut b1);
    a1.drive();
    b1.sync();
    let code = Engine::new_recovery_code().unwrap();
    b1.engine.seal_vault(&code).unwrap();
    b1.drive();
    Some((server, a1, b1, code))
}

/// B's phone is lost and signed out; a new one comes back with the recovery code.
fn comes_back(server: &Server, a1: &mut Phone, b1: Phone, code: &str) -> Phone {
    let account = b1.account.clone();
    let mut b2 = Phone::new(server, "b2", Some(&account));
    let device = b2.device.clone();
    b2.engine.join_with_recovery(&account, code, &device).unwrap();
    b2.drive();
    assert!(b2.engine.status().unwrap().joined, "{:?}", b2.warnings());
    b2.engine.remove_device(&b1.device).unwrap();
    b2.drive();
    let _ = (notes_of(a1), notes_of(&mut b2));
    b2
}

fn messages_in(log: &[(String, String, u16)]) -> usize {
    log.iter().filter(|(m, p, _)| m == "POST" && p == "/mls/messages").count()
}

#[test]
fn a_recovered_phone_gets_what_the_lost_one_never_opened() {
    let Some((server, mut a1, mut b1, code)) = with_code() else { return };
    let edited = a1.send("note", json!({ "text": "first" }));
    let gone = a1.send("note", json!({ "text": "deleted later" }));
    b1.sync();
    assert_eq!(b1.text(&edited).as_deref(), Some("first"));
    // B's old phone never reads these: an edit, a new note, a dated letter, a view-once photo.
    a1.engine.edit(&edited, &json!({ "text": "second" }).to_string(), None).unwrap();
    a1.drive();
    let new = a1.send("note", json!({ "text": "new" }));
    a1.engine.delete(&gone).unwrap();
    a1.drive();
    let day = now_secs() + 3600;
    let letter = a1.engine.send("letter", &json!({ "title": "later", "text": "on the day" }).to_string(), None, Some(day), false).unwrap();
    a1.drive();
    let dir = temp_dir("missed");
    let file = upload_file(&server, &a1, &dir.0, "once", &noise(30_000, 21), json!({ "role": "full", "part": 0, "mime": "image/jpeg" }));
    let once = a1.engine.send("chat", &json!({ "type": "image", "album": [{ "type": "image", "part": 0 }] }).to_string(), Some(&json!({ "files": [file] }).to_string()), None, true).unwrap();
    a1.drive();
    let pushed = pushes(&server).len();

    let mut b2 = comes_back(&server, &mut a1, b1, &code);
    assert_eq!(b2.text(&edited), None, "the backup holds only the first version");
    a1.sync();
    b2.sync();
    assert_eq!(b2.text(&edited).as_deref(), Some("second"));
    assert_eq!(b2.engine.open_item(&edited).unwrap().unwrap().version, 2);
    assert_eq!(b2.text(&new).as_deref(), Some("new"));
    assert!(b2.state(&gone).is_none_or(|s| s == "deleted"));
    // The letter waits for its day with its key here; the server lets it go then.
    assert_eq!(b2.state(&letter).as_deref(), Some("held"));
    // A view-once photo nobody opened comes as it does after a rejoin: to be seen once.
    assert_eq!(b2.state(&once).as_deref(), Some("open"));
    b2.engine.mark_viewed(&once).unwrap();
    b2.drive();
    assert_eq!(b2.state(&once).as_deref(), Some("viewed"));
    assert_eq!(pushes(&server).len(), pushed, "no push for a key sent again");
    no_new_device_notice(&mut b2);
}

#[test]
fn a_dated_letter_the_lost_phone_never_got_opens_on_its_day() {
    let Some((server, mut a1, b1, code)) = with_code() else { return };
    let day = now_secs() + 20;
    let letter = a1.engine.send("letter", &json!({ "title": "later", "text": "on the day" }).to_string(), None, Some(day), false).unwrap();
    a1.drive();
    let mut b2 = comes_back(&server, &mut a1, b1, &code);
    a1.sync();
    b2.sync();
    if now_secs() < day {
        assert_eq!(b2.state(&letter).as_deref(), Some("held"));
    }
    wait_past(day);
    b2.sync();
    assert_eq!(b2.text(&letter).as_deref(), Some("on the day"));
}

#[test]
fn a_recovered_phone_asks_for_nothing_when_nothing_is_missing_and_only_once_when_nobody_answers() {
    // Nothing missing: A gets the join and the removal, and no message.
    let Some((server, mut a1, mut b1, code)) = with_code() else { return };
    let kept = a1.send("note", json!({ "text": "kept" }));
    b1.sync();
    let mut b2 = Phone::new(&server, "b2", Some(&b1.account.clone()));
    let (account, device) = (b2.account.clone(), b2.device.clone());
    b2.engine.join_with_recovery(&account, &code, &device).unwrap();
    let mut log = b2.drive();
    log.extend(b2.sync());
    assert_eq!(b2.text(&kept).as_deref(), Some("kept"));
    assert_eq!(messages_in(&log), 0, "{log:?}");

    // An author's phone that is gone: one question, and none at the syncs after it.
    let _lost = a1.send("note", json!({ "text": "its key goes nowhere" }));
    drop(a1);
    let mut b3 = Phone::new(&server, "b3", Some(&account));
    let device = b3.device.clone();
    assert!(test_route(&server, "/__test/drop-inbox", json!({ "deviceId": b2.device, "kind": "message" }))["dropped"].as_u64().unwrap() >= 1);
    b3.engine.join_with_recovery(&account, &code, &device).unwrap();
    assert_eq!(messages_in(&b3.drive()), 1);
    for _ in 0..3 {
        let log = b3.sync();
        assert_eq!(messages_in(&log), 0, "{log:?}");
        assert!(!log.iter().any(|(_, p, _)| p == "/items/backups"), "it looks once: {log:?}");
    }
}

#[test]
fn a_phone_that_came_back_with_the_old_core_heals_at_its_first_start_with_the_new_one() {
    let Some((server, mut a1, b1, code)) = with_code() else { return };
    let profile = a1.send("note", json!({ "text": "my name" }));
    let mut b2 = comes_back(&server, &mut a1, b1, &code);
    // The old core never asked: A never hears the question.
    assert!(test_route(&server, "/__test/drop-inbox", json!({ "deviceId": a1.device, "kind": "message" }))["dropped"].as_u64().unwrap() >= 1);
    a1.sync();
    let _ = notes_of(&mut a1); // B's new phone joined: that notice is right
    b2.sync();
    assert_eq!(b2.text(&profile), None, "still missing, as on the partner's iPad");
    // The new core's first start: the same look, once.
    b2.engine.test_never_looked().unwrap();
    assert_eq!(messages_in(&b2.sync()), 1);
    assert_eq!(messages_in(&b2.sync()), 0);
    a1.sync();
    b2.sync();
    assert_eq!(b2.text(&profile).as_deref(), Some("my name"));
    // A phone that has everything looks too, asks for nothing and says nothing changed.
    a1.engine.test_never_looked().unwrap();
    a1.engine.take_changed().unwrap();
    let log = a1.sync();
    assert_eq!(a1.engine.take_changed().unwrap(), Default::default(), "nothing is drawn again");
    assert!(log.iter().any(|(_, p, _)| p.starts_with("/items/changes")), "{log:?}");
    assert_eq!(messages_in(&log), 0, "{log:?}");
    no_new_device_notice(&mut a1);
}

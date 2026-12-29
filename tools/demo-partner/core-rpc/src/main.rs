//! mochi's core: ilov3u's engine (`ilov3u-core`, unchanged) behind JSON lines, one request per line
//! on stdin and one answer per line on stdout, in order. The brain (`../mochi.mjs`) does the HTTP,
//! the timing and the words; this process only seals, opens and keeps each demo account's store,
//! exactly as the app's own core does on a phone.
//!
//!   in:  {"id": 1, "op": "send", "acct": "s1", "kind": "chat", "body": {...}}
//!   out: {"id": 1, "ok": true, "result": "<item id>"}   or   {"id": 1, "ok": false, "error": "..."}
//!
//! Each account has its own store folder and store key, like an install. Its account secrets (the
//! Keychain's part on a phone) are kept in `account.json` in that folder, readable by this user only.

use std::collections::HashMap;
use std::io::{BufRead, Write};
use std::path::{Path, PathBuf};

use ilov3u_core::{b64, AccountSecrets, Engine, MediaRef, OpenedItem, Status};
use serde_json::{json, Value};
use zeroize::Zeroizing;

type Answer = Result<Value, String>;

struct Account {
    engine: Engine,
    dir: PathBuf,
}

fn s<'a>(req: &'a Value, key: &str) -> Result<&'a str, String> {
    req.get(key).and_then(Value::as_str).ok_or_else(|| format!("{key} is missing"))
}

fn bytes(req: &Value, key: &str) -> Result<Vec<u8>, String> {
    b64::decode(s(req, key)?).ok_or_else(|| format!("{key} isn't base64"))
}

fn err<E: std::fmt::Display>(e: E) -> String {
    e.to_string()
}

fn status_json(st: Status) -> Value {
    json!({
        "accountId": st.account_id, "deviceId": st.device_id, "spaceId": st.space_id, "joined": st.joined,
        "removed": st.removed, "closed": st.closed, "epoch": st.epoch, "unlocked": st.unlocked,
        "pendingRequests": st.pending_requests, "sendsHeld": st.sends_held, "safetyChanged": st.safety_changed,
        "warnings": st.warnings, "notices": st.notices,
    })
}

fn item_json(i: OpenedItem) -> Value {
    let body = i.body.as_deref().and_then(|b| serde_json::from_str::<Value>(b).ok());
    let media = i.media.as_deref().and_then(|m| serde_json::from_str::<Value>(m).ok());
    let teaser = i.teaser.as_deref().and_then(|t| serde_json::from_str::<Value>(t).ok());
    json!({
        "id": i.id, "version": i.version, "kind": i.kind, "body": body, "media": media, "mine": i.mine,
        "state": i.state, "visibleAt": i.visible_at, "viewOnce": i.view_once, "createdAt": i.created_at,
        "updatedAt": i.updated_at, "place": i.place, "teaser": teaser,
    })
}

fn key32(text: &str) -> Result<[u8; 32], String> {
    let raw = b64::decode(text).ok_or("storeKey isn't base64")?;
    raw.try_into().map_err(|_| "storeKey must be 32 bytes".to_string())
}

fn secrets_path(dir: &Path) -> PathBuf {
    dir.join("account.json")
}

fn save_secrets(dir: &Path, account: &str, secrets: &AccountSecrets) -> Result<(), String> {
    let text = json!({ "account": account, "seed": b64::encode(&secrets.account_seed[..]), "backup": b64::encode(&secrets.backup_key[..]) }).to_string();
    let path = secrets_path(dir);
    let tmp = dir.join("account.json.tmp");
    {
        use std::os::unix::fs::OpenOptionsExt;
        let mut f = std::fs::OpenOptions::new().write(true).create(true).truncate(true).mode(0o600).open(&tmp).map_err(err)?;
        f.write_all(text.as_bytes()).map_err(err)?;
        f.sync_all().map_err(err)?;
    }
    std::fs::rename(&tmp, &path).map_err(err)
}

fn load_secrets(dir: &Path) -> Result<Option<(String, AccountSecrets)>, String> {
    let Ok(text) = std::fs::read_to_string(secrets_path(dir)) else { return Ok(None) };
    let v: Value = serde_json::from_str(&text).map_err(err)?;
    let take = |k: &str| -> Result<Zeroizing<[u8; 32]>, String> {
        let raw = b64::decode(v[k].as_str().unwrap_or("")).ok_or("bad account.json")?;
        Ok(Zeroizing::new(raw.try_into().map_err(|_| "bad account.json".to_string())?))
    };
    Ok(Some((v["account"].as_str().unwrap_or("").to_owned(), AccountSecrets { account_seed: take("seed")?, backup_key: take("backup")? })))
}

fn run(accounts: &mut HashMap<String, Account>, req: &Value) -> Answer {
    let op = s(req, "op")?;
    // Operations with no account.
    match op {
        "sealFile" => {
            let r = Engine::seal_file(Path::new(s(req, "input")?), Path::new(s(req, "output")?)).map_err(err)?;
            return serde_json::to_value(r).map_err(err);
        }
        "openFile" => {
            let r: MediaRef = serde_json::from_value(req.get("ref").cloned().unwrap_or(Value::Null)).map_err(err)?;
            Engine::open_file(&r, Path::new(s(req, "input")?), Path::new(s(req, "output")?)).map_err(err)?;
            return Ok(Value::Null);
        }
        "inviteIdOf" => return Engine::invite_id_of(s(req, "link")?).map(Value::from).map_err(err),
        _ => {}
    }
    let acct = s(req, "acct")?.to_owned();
    if op == "open" {
        let dir = PathBuf::from(s(req, "dir")?);
        std::fs::create_dir_all(&dir).map_err(err)?;
        let mut engine = Engine::open(&dir, &key32(s(req, "storeKey")?)?).map_err(err)?;
        if let Some((account, secrets)) = load_secrets(&dir)? {
            engine.unlock(&account, secrets).map_err(err)?;
        }
        // As the app does when it starts: what a killed mochi had under way goes again now, not after a minute.
        engine.release_leases().map_err(err)?;
        let st = engine.status().map_err(err)?;
        accounts.insert(acct, Account { engine, dir });
        return Ok(status_json(st));
    }
    if op == "drop" {
        accounts.remove(&acct);
        return Ok(Value::Null);
    }
    let a = accounts.get_mut(&acct).ok_or_else(|| format!("no account {acct} open"))?;
    let e = &mut a.engine;
    let opt_str = |k: &str| req.get(k).and_then(Value::as_str).map(str::to_owned);
    let body_text = |k: &str| -> Result<String, String> { Ok(req.get(k).ok_or(format!("{k} is missing"))?.to_string()) };
    Ok(match op {
        "signup" => {
            let account = s(req, "account")?;
            let secrets = Engine::create_account_key().map_err(err)?;
            save_secrets(&a.dir, account, &secrets)?;
            e.unlock(account, secrets).map_err(err)?;
            e.certify_device(s(req, "device")?).map_err(err)?;
            Value::Null
        }
        "status" => status_json(e.status().map_err(err)?),
        "requests" => Value::Array(
            e.next_requests().map_err(err)?.into_iter().map(|r| json!({ "id": r.id, "method": r.method, "path": r.path, "body": r.body })).collect(),
        ),
        "respond" => {
            let id = req.get("rid").and_then(Value::as_u64).ok_or("rid is missing")?;
            let status = req.get("status").and_then(Value::as_u64).ok_or("status is missing")? as u16;
            e.handle_response(id, status, &bytes(req, "body")?).map_err(err)?;
            Value::Null
        }
        "sync" => {
            e.sync().map_err(err)?;
            Value::Null
        }
        "items" => Value::Array(e.items().map_err(err)?.into_iter().map(item_json).collect()),
        "item" => e.open_item(s(req, "item")?).map_err(err)?.map(item_json).unwrap_or(Value::Null),
        "send" => {
            let media = req.get("media").filter(|m| !m.is_null()).map(Value::to_string);
            let visible = req.get("visibleAt").and_then(Value::as_i64);
            let once = req.get("viewOnce").and_then(Value::as_bool).unwrap_or(false);
            Value::from(e.send(s(req, "kind")?, &body_text("body")?, media.as_deref(), visible, once).map_err(err)?)
        }
        "edit" => {
            e.edit(s(req, "item")?, &body_text("body")?, req.get("visibleAt").and_then(Value::as_i64)).map_err(err)?;
            Value::Null
        }
        "delete" => {
            e.delete(s(req, "item")?).map_err(err)?;
            Value::Null
        }
        "react" => json!(e.react(s(req, "parent")?, opt_str("reaction").as_deref()).map_err(err)?),
        "opened" => json!(e.mark_opened(s(req, "parent")?).map_err(err)?),
        "read" => json!(e.mark_read(s(req, "through")?).map_err(err)?),
        "viewed" => {
            e.mark_viewed(s(req, "item")?).map_err(err)?;
            Value::Null
        }
        "invite" => {
            let inv = e.invite(body_text("card")?.as_bytes()).map_err(err)?;
            json!({ "link": inv.link, "inviteId": inv.invite_id, "card": b64::encode(&inv.card), "offer": b64::encode(&inv.offer) })
        }
        // The smoke test's scripted reviewer only (smoke.mjs); mochi itself never accepts an invite.
        "acceptInvite" => Value::from(b64::encode(&e.accept_invite(s(req, "link")?, &bytes(req, "offer")?).map_err(err)?)),
        "finishPairing" => {
            e.finish_pairing(&bytes(req, "reply")?).map_err(err)?;
            Value::Null
        }
        "shareLocation" => {
            e.share_location(&body_text("body")?).map_err(err)?;
            Value::Null
        }
        "close" => {
            e.close(req.get("block").and_then(Value::as_bool).unwrap_or(false)).map_err(err)?;
            Value::Null
        }
        "gone" => serde_json::to_value(e.take_gone().map_err(err)?).map_err(err)?,
        "partnerName" => {
            e.set_partner_name(s(req, "name")?).map_err(err)?;
            Value::Null
        }
        _ => return Err(format!("no op {op}")),
    })
}

fn main() {
    let mut accounts: HashMap<String, Account> = HashMap::new();
    let stdin = std::io::stdin();
    let mut out = std::io::stdout().lock();
    for line in stdin.lock().lines() {
        let Ok(line) = line else { break };
        if line.trim().is_empty() {
            continue;
        }
        let answer = match serde_json::from_str::<Value>(&line) {
            Ok(req) => {
                let id = req.get("id").cloned().unwrap_or(Value::Null);
                match run(&mut accounts, &req) {
                    Ok(result) => json!({ "id": id, "ok": true, "result": result }),
                    Err(error) => json!({ "id": id, "ok": false, "error": error }),
                }
            }
            Err(e) => json!({ "id": null, "ok": false, "error": e.to_string() }),
        };
        if writeln!(out, "{answer}").and_then(|_| out.flush()).is_err() {
            break;
        }
    }
}

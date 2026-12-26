//! One request per message and one per catch-up (request 470; docs/design/ENCRYPTION.md section 2,
//! "The fast way"), and what the live event brings without any.
//!
//! - A send (or a delete) waits in the outbox as one entry, [`Purpose::Send`] or
//!   [`Purpose::Remove`]. Its MLS message is made just before it goes ([`ready`]), in the group's
//!   epoch then, so a message written offline is never sealed for an epoch long gone. Sends keep
//!   their order: one goes at a time, and one that's waiting for the network holds the ones after
//!   it. The server answers the same send twice with the same thing and relays it once.
//! - A catch-up is one entry, [`Purpose::Sync`]: what this device read (its acks) and its key
//!   backups go with it, and the inbox, the changes, the key package count and the account keys
//!   come back.
//! - The live event ([`Engine::handle_live`]) carries this device's inbox number and the one before
//!   it. Only an event that follows what this device has is taken; anything else is a gap, and a
//!   gap is a catch-up. The same event twice changes nothing.
//! - What changed is written down as it's stored ([`note_changed`]), so a screen reads again only
//!   when something it shows is different ([`Engine::take_changed`]).

use super::*;

/// The most inbox entries one catch-up tells the server this device has read.
const ACKS_MAX: usize = 1000;
/// Past this many changed items the list just says "a lot".
const CHANGED_MAX: usize = 300;
/// Live events held while one before them is still on its way.
const EARLY_MAX: usize = 50;

#[derive(Default, Serialize, serde::Deserialize)]
struct Acks {
    seqs: Vec<u64>,
}

/// Items whose words, state or children changed since the last look.
#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize, serde::Deserialize)]
pub struct Changed {
    /// More than the list holds: everything should be read again.
    pub all: bool,
    pub items: Vec<ChangedItem>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, serde::Deserialize)]
pub struct ChangedItem {
    pub id: String,
    /// Its kind, or None for one that hasn't opened yet.
    pub kind: Option<String>,
}

/// What a live event did.
#[derive(Debug, Clone, Copy, Default, PartialEq, Eq)]
pub struct LiveResult {
    /// It was taken: what it brought is in the store.
    pub applied: bool,
    /// One before it is still on its way: look again in a moment ([`Engine::live_waits`]).
    pub waits: bool,
    /// Something was missed, or the event doesn't say: catch up.
    pub gap: bool,
}

/// One of this person's items that hasn't reached the server.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Sending {
    pub id: String,
    /// It was tried and didn't go (no connection, or refused): it goes again by itself at the next
    /// catch-up, or when asked ([`Engine::send_again`]).
    pub failed: bool,
}

/// Sends the server refused (not for the network): their item ids.
#[derive(Default, Serialize, serde::Deserialize)]
struct Refused {
    ids: Vec<String>,
}

// ---------- What changed ----------

fn shown(r: &ItemRecord) -> (u32, ItemState, &Option<String>, &Option<String>, &Option<String>, Option<i64>, bool) {
    (r.version, r.state, &r.kind, &r.body, &r.media, r.visible_at, r.teaser.is_some())
}

/// Called as an item is stored: written down when a screen would show it differently.
pub(crate) fn note_changed(p: &Provider, before: Option<&ItemRecord>, after: &ItemRecord) -> Result<()> {
    if before.is_some_and(|b| shown(b) == shown(after)) {
        return Ok(());
    }
    let mut changed: Changed = load_or(p, "changed")?;
    if changed.all {
        return Ok(());
    }
    let kind = after.kind.clone().or_else(|| before.and_then(|b| b.kind.clone()));
    match changed.items.iter_mut().find(|c| c.id == after.id) {
        Some(c) if c.kind == kind => return Ok(()),
        Some(c) => c.kind = kind,
        None => changed.items.push(ChangedItem { id: after.id.clone(), kind }),
    }
    if changed.items.len() > CHANGED_MAX {
        changed = Changed { all: true, items: Vec::new() };
    }
    save(p, "changed", &changed)
}

/// Someone's place came or went (request 519). A location is no item, so without this the distance
/// waited for the screen's next look of its own; what reads the `distance` switches reads it too.
pub(crate) fn note_place_changed(p: &Provider) -> Result<()> {
    let mut changed: Changed = load_or(p, "changed")?;
    if changed.all || changed.items.iter().any(|c| c.id == items::LOCATION) {
        return Ok(());
    }
    changed.items.push(ChangedItem { id: items::LOCATION.into(), kind: Some(items::DISTANCE.into()) });
    save(p, "changed", &changed)
}

// ---------- Acks and key backups, which go later ----------

/// These inbox entries are read: the next catch-up tells the server.
pub(crate) fn ack_later(p: &Provider, seqs: &[u64]) -> Result<()> {
    if seqs.is_empty() {
        return Ok(());
    }
    let mut acks: Acks = load_or(p, "acks")?;
    for seq in seqs {
        if !acks.seqs.contains(seq) {
            acks.seqs.push(*seq);
        }
    }
    save(p, "acks", &acks)
}

/// Every waiting ack as a request of its own ([`Engine::next_requests`], which leaves nothing
/// behind); a catch-up that's queued takes them itself.
pub(crate) fn queue_acks(p: &Provider) -> Result<()> {
    if queued(p, |x| matches!(x, Purpose::Sync))? {
        return Ok(());
    }
    let acks: Acks = load_or(p, "acks")?;
    for seqs in acks.seqs.chunks(200) {
        queue(p, "POST", "/mls/inbox/ack".into(), Some(json!({ "seqs": seqs })), Purpose::Plain)?;
    }
    if acks.seqs.is_empty() {
        return Ok(());
    }
    forget(p, "acks")
}

// ---------- Sending ----------

/// An item version to send. One still waiting here (written and changed again before it went) is
/// replaced where it stands, so it goes once, as it reads now, and still asks for its push.
pub(crate) fn queue_send(p: &Provider, id: &str, version: u32, stored: Value, inline: bool, push: bool) -> Result<()> {
    let mut outbox: Outbox = load_or(p, "outbox")?;
    let waiting = outbox.entries.iter_mut().find(|e| e.lease_until == 0 && matches!(&e.purpose, Purpose::Send { id: f, .. } if f == id));
    let push = push || matches!(waiting.as_ref().map(|e| &e.purpose), Some(Purpose::Send { push: true, .. }));
    let body = Some(json!({ "id": id, "item": stored, "push": push, "inline": inline }).to_string());
    let purpose = Purpose::Send { id: id.into(), version, inline, push, epoch: None };
    match waiting {
        Some(e) => {
            e.body = body;
            e.purpose = purpose;
        }
        None => {
            outbox.next_id += 1;
            let next = outbox.next_id;
            outbox.entries.push(Entry { id: next, method: "POST".into(), path: "/mls/send".into(), body, purpose, lease_until: 0 });
        }
    }
    save(p, "outbox", &outbox)
}

/// A delete to send. What was still waiting to be sent of that item isn't any more.
pub(crate) fn queue_remove(p: &Provider, id: &str) -> Result<()> {
    let mut outbox: Outbox = load_or(p, "outbox")?;
    outbox.entries.retain(|e| !(e.lease_until == 0 && matches!(&e.purpose, Purpose::Send { id: f, .. } if f == id)));
    outbox.next_id += 1;
    let next = outbox.next_id;
    let body = Some(json!({ "remove": id }).to_string());
    outbox.entries.push(Entry { id: next, method: "POST".into(), path: "/mls/send".into(), body, purpose: Purpose::Remove { id: id.into(), epoch: None }, lease_until: 0 });
    save(p, "outbox", &outbox)
}

/// Whether an entry is one of the ordered ones: a send or a delete.
pub(crate) const fn is_send(purpose: &Purpose) -> bool {
    matches!(purpose, Purpose::Send { .. } | Purpose::Remove { .. })
}

/// Whether a request can go now.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub(crate) enum Ready {
    Go,
    /// The group is busy with a commit, or not here yet.
    Wait,
    /// Nothing left to send (a newer version waits behind it).
    Drop,
}

/// The message that carries a record's key ([`AppMessage::Key`]), with its ciphertext when small.
pub(crate) fn key_message(record: &ItemRecord, inline: Option<Bytes>) -> Option<AppMessage> {
    let (Some(key), Some(h)) = (&record.key, &record.ct_hash) else { return None };
    // A dated letter shows the partner its sealed envelope and date (owner, 9 Dec).
    let te = match (record.kind.as_deref(), record.visible_at) {
        (Some(items::LETTER), Some(at)) if at > now() => Some(Teaser { kind: items::LETTER.into(), opens_at: at }),
        _ => None,
    };
    Some(AppMessage::Key {
        id: record.id.clone(),
        v: record.version,
        k: key.clone(),
        h: h.clone(),
        va: record.visible_at,
        vo: record.view_once,
        te,
        cm: inline.as_ref().map(|_| Bytes(commitment(&key32(key).unwrap_or_default(), &record.id).to_vec())),
        ct: inline,
    })
}

/// Completes an outbox entry just before it goes. `i` is its place; a catch-up takes the waiting
/// key backups with it, so entries after it may move.
pub(crate) fn ready(p: &Provider, mem: &Mem, outbox: &mut Outbox, i: usize) -> Result<Ready> {
    let (made_in, message, record) = match &outbox.entries[i].purpose {
        Purpose::Sync => return fill_sync(p, outbox, i).map(|()| Ready::Go),
        Purpose::Send { id, version, inline, push, epoch } => {
            let Some(record) = item(p, id)?.filter(|r| r.version == *version && r.key.is_some()) else {
                // Changed since: the newer version behind it asks for the push instead.
                if *push {
                    let id = id.clone();
                    for e in outbox.entries.iter_mut().skip(i + 1) {
                        match &mut e.purpose {
                            Purpose::Send { id: f, push, .. } if *f == id => {
                                *push = true;
                                let mut body = e.body.as_deref().map(|b| json_body(b.as_bytes())).unwrap_or_default();
                                body["push"] = json!(true);
                                e.body = Some(body.to_string());
                            }
                            _ => {}
                        }
                    }
                }
                return Ok(Ready::Drop);
            };
            let ct = if *inline { outbox.entries[i].body.as_deref().map(|b| json_body(b.as_bytes())).and_then(|b| b64_field(b.get("item")?, "ciphertext").ok()).map(Bytes) } else { None };
            let Some(message) = key_message(&record, ct) else { return Ok(Ready::Drop) };
            (*epoch, message, Some(record))
        }
        Purpose::Remove { id, epoch } => (*epoch, AppMessage::Delete { id: id.clone() }, None),
        _ => return Ok(Ready::Go),
    };
    let Ok((_, device)) = device(p) else { return Ok(Ready::Wait) };
    let sm = space_meta(p)?;
    let Some(mut space) = load_space(p, &sm)? else { return Ok(Ready::Wait) };
    if sm.removed || space.has_pending_commit() || outbox.entries.iter().any(|e| matches!(e.purpose, Purpose::Commit { .. })) {
        return Ok(Ready::Wait);
    }
    // Tried before in this same epoch: the same bytes go again.
    if made_in == Some(space.epoch()) {
        return Ok(Ready::Go);
    }
    let epoch = space.epoch();
    let data = Zeroizing::new(serde_json::to_vec(&message)?);
    let sealed = space.send(p, &device, &data)?;
    let entry = &mut outbox.entries[i];
    let mut body = entry.body.as_deref().map(|b| json_body(b.as_bytes())).unwrap_or_default();
    body["message"] = json!(b64::encode(&sealed));
    // This person's own key record goes with it (an extension has no backup key: it goes later).
    if let (Some(r), Some(secrets)) = (&record, &mem.secrets) {
        if let (Some(key), false) = (&r.key, r.view_once) {
            body["backup"] = json!(b64::encode(&wrap_item_key(&secrets.backup_key, &random()?, &r.id, r.version, &key32(key)?)?));
        }
    }
    entry.body = Some(body.to_string());
    if let Purpose::Send { epoch: e, .. } | Purpose::Remove { epoch: e, .. } = &mut entry.purpose {
        *e = Some(epoch);
    }
    Ok(Ready::Go)
}

/// A catch-up as of now: where this device is, what it has read, and the key backups waiting.
fn fill_sync(p: &Provider, outbox: &mut Outbox, i: usize) -> Result<()> {
    let sm = space_meta(p)?;
    let acks: Acks = load_or(p, "acks")?;
    let earlier = outbox.entries[i].body.as_deref().map(|b| json_body(b.as_bytes()));
    let mut backups: Vec<Value> = earlier.and_then(|b| b.get("backups").and_then(Value::as_array).cloned()).unwrap_or_default();
    let own = outbox.entries[i].id;
    outbox.entries.retain(|e| {
        let Purpose::BackupMany { n } = e.purpose else { return true };
        if e.id == own || e.lease_until != 0 || backups.len() + n as usize > BACKUP_BATCH {
            return true;
        }
        let body = e.body.as_deref().map(|b| json_body(b.as_bytes())).unwrap_or_default();
        backups.extend(body.get("records").and_then(Value::as_array).cloned().unwrap_or_default());
        false
    });
    let body = json!({
        "since": sm.group_id.is_some().then_some(sm.items_cursor),
        "acks": acks.seqs.iter().take(ACKS_MAX).collect::<Vec<_>>(),
        "backups": backups,
    });
    if let Some(e) = outbox.entries.iter_mut().find(|e| e.id == own) {
        e.body = Some(body.to_string());
    }
    Ok(())
}

/// This device's own change is the newest: the cursor follows when it had everything before it.
fn follow(p: &Provider, seq: u64, after: u64) -> Result<bool> {
    let mut sm = space_meta(p)?;
    if seq <= sm.items_cursor {
        return Ok(true);
    }
    if after > sm.items_cursor {
        return Ok(false);
    }
    sm.items_cursor = seq;
    save(p, "space", &sm)?;
    Ok(true)
}

/// The answer to a send or a delete.
pub(crate) fn sent(p: &Provider, mem: &Mem, entry: &Entry, status: u16, value: &Value) -> Result<()> {
    let ok = (200..300).contains(&status);
    if ok {
        if let (Some(seq), Some(after)) = (value.get("seq").and_then(Value::as_u64), value.get("after").and_then(Value::as_u64)) {
            follow(p, seq, after)?;
        }
    }
    let Purpose::Send { id, version, .. } = &entry.purpose else {
        return if ok { Ok(()) } else { note(p, true, format!("a delete answered {status}")) };
    };
    let mut refused: Refused = load_or(p, "refused")?;
    let known = refused.ids.contains(id);
    if !ok {
        // Someone else's, deleted, or an older version than the server's: it won't go by itself.
        if !known && item(p, id)?.is_some_and(|r| r.state == ItemState::Open && r.version == *version) {
            refused.ids.push(id.clone());
            save(p, "refused", &refused)?;
        }
        return note(p, true, format!("an item wasn't stored ({status})"));
    }
    if known {
        refused.ids.retain(|x| x != id);
        save(p, "refused", &refused)?;
    }
    let carried = entry.body.as_deref().map(|b| json_body(b.as_bytes())).is_some_and(|b| b.get("backup").is_some());
    if !carried {
        backup(p, mem, id, *version)?;
    }
    // A new jar note joins its owner's jar on the server.
    if value.get("created") == Some(&Value::Bool(true)) && item(p, id)?.is_some_and(|r| r.kind.as_deref() == Some(items::JAR)) {
        queue(p, "PUT", format!("/jars/notes/{id}"), None, Purpose::Plain)?;
    }
    Ok(())
}

/// The answer to a catch-up.
pub(crate) fn synced(p: &Provider, mem: &mut Mem, entry: &Entry, status: u16, value: &Value) -> Result<()> {
    if !(200..300).contains(&status) {
        if status == 403 && value.get("error").and_then(Value::as_str) == Some("no_space") {
            return Ok(());
        }
        return note(p, true, format!("the catch-up answered {status}"));
    }
    // What it told the server is done with; what was read meanwhile waits for the next one.
    let told = entry.body.as_deref().map(|b| json_body(b.as_bytes())).unwrap_or_default();
    let told: HashSet<u64> = told.get("acks").and_then(Value::as_array).map(|a| a.iter().filter_map(Value::as_u64).collect()).unwrap_or_default();
    if !told.is_empty() {
        let mut acks: Acks = load_or(p, "acks")?;
        acks.seqs.retain(|s| !told.contains(s));
        save(p, "acks", &acks)?;
    }
    let mut sm = space_meta(p)?;
    if let Some(space) = value.get("space") {
        sm.space_id = str_field(space, "spaceId").or(sm.space_id);
        save(p, "space", &sm)?;
        learn_partner_key(p, &mut sm, space)?;
    }
    if let Some(inbox) = value.get("inbox") {
        read_inbox(p, mem, inbox, true)?;
    }
    if let Some(changes) = value.get("changes").filter(|c| c.is_object()) {
        read_changes(p, changes)?;
    }
    if let Some(count) = value.get("keyPackages").and_then(Value::as_u64) {
        top_up_key_packages(p, count)?;
    }
    take_early(p, mem)?;
    Ok(())
}

// ---------- The live event ----------

/// Takes one event that follows what this device has. False when the item changes have a gap.
fn take_live(p: &Provider, mem: &Mem, seq: u64, event: &Value) -> Result<bool> {
    let mut sm = space_meta(p)?;
    if let Ok(body) = b64_field(event, "message") {
        process_entry(p, mem, &mut sm, "message", &body)?;
    }
    sm = SpaceMeta { last_seq: seq, ..space_meta(p)? };
    save(p, "space", &sm)?;
    ack_later(p, &[seq])?;
    let me = identity(p)?;
    if let Some(view) = event.get("item").filter(|v| v.is_object()) {
        // The server's record of who wrote it is checked here, as in a catch-up (QC F2).
        apply_view(p, &sm, &me, view)?;
    }
    let change = pair(event.get("change"));
    let in_step = change.is_none_or(|(s, a)| follow(p, s, a).unwrap_or(false));
    Ok(in_step && !space_meta(p)?.heal_due)
}

fn pair(v: Option<&Value>) -> Option<(u64, u64)> {
    let v = v?.as_array()?;
    Some((v.first()?.as_u64()?, v.get(1)?.as_u64()?))
}

/// Events that came before the one they follow: taken as soon as they do. True when all was well.
fn take_early(p: &Provider, mem: &mut Mem) -> Result<bool> {
    let mut whole = true;
    while !mem.early.is_empty() {
        let last = space_meta(p)?.last_seq;
        mem.early.retain(|(seq, _, _)| *seq > last);
        let Some(at) = mem.early.iter().position(|(_, after, _)| *after <= last) else { break };
        let (seq, _, event) = mem.early.remove(at);
        whole &= take_live(p, mem, seq, &event)?;
    }
    Ok(whole)
}

impl Engine {
    /// A live event (`sync` on the space's channel; the server's lib/send.js `liveOf`). Nothing
    /// here waits on the network.
    pub fn handle_live(&mut self, payload: &[u8]) -> Result<LiveResult> {
        let Engine { provider, mem } = self;
        tx(provider, |p| {
            let event = json_body(payload);
            let gap = LiveResult { gap: true, ..LiveResult::default() };
            let Some(me) = load::<Identity>(p, "identity")? else { return Ok(LiveResult::default()) };
            let Some(own) = me.device_id else { return Ok(LiveResult::default()) };
            // This device's own doing: its answer said the rest.
            if event.get("from").and_then(Value::as_str) == Some(own.as_str()) {
                return Ok(LiveResult::default());
            }
            let Some((seq, after)) = pair(event.get("to").and_then(|to| to.get(&own))) else { return Ok(gap) };
            let sm = space_meta(p)?;
            if sm.removed || sm.group_id.is_none() || sm.heal_due || sm.healing || sm.restoring {
                return Ok(gap);
            }
            if seq <= sm.last_seq {
                // Already here (the same event twice, or a push brought it). Its change may be news.
                let known = match pair(event.get("change")) {
                    Some((s, a)) => {
                        if let Some(view) = event.get("item").filter(|v| v.is_object() && s > sm.items_cursor) {
                            apply_view(p, &sm, &identity(p)?, view)?;
                        }
                        s <= sm.items_cursor || (event.get("item").is_some() && follow(p, s, a)?)
                    }
                    None => true,
                };
                return Ok(LiveResult { applied: false, waits: false, gap: !known });
            }
            if event.get("message").and_then(Value::as_str).is_none() {
                return Ok(gap);
            }
            if after > sm.last_seq {
                if mem.early.len() >= EARLY_MAX {
                    mem.early.clear();
                    return Ok(gap);
                }
                if !mem.early.iter().any(|(s, _, _)| *s == seq) {
                    mem.early.push((seq, after, event));
                }
                return Ok(LiveResult { waits: true, ..LiveResult::default() });
            }
            let mut whole = take_live(p, mem, seq, &event)?;
            whole &= take_early(p, mem)?;
            pump(p)?;
            Ok(LiveResult { applied: true, waits: !mem.early.is_empty(), gap: !whole })
        })
    }

    /// Whether an event still waits for the one before it. Asked a moment after `waits`: true means
    /// that one isn't coming, and it's time to catch up.
    pub fn live_waits(&self) -> bool {
        !self.mem.early.is_empty()
    }

    /// The items that changed since the last call; the list starts over.
    pub fn take_changed(&mut self) -> Result<Changed> {
        tx(&self.provider, |p| {
            let changed: Changed = load_or(p, "changed")?;
            if changed != Changed::default() {
                forget(p, "changed")?;
            }
            Ok(changed)
        })
    }

    /// This person's items still on their way to the server, oldest first.
    pub fn sending(&self) -> Result<Vec<Sending>> {
        tx(&self.provider, |p| {
            let outbox: Outbox = load_or(p, "outbox")?;
            let mut out: Vec<Sending> = Vec::new();
            for e in &outbox.entries {
                let (Purpose::Send { id, .. } | Purpose::PutItem { id, .. }) = &e.purpose else { continue };
                out.push(Sending { id: id.clone(), failed: self.mem.parked.contains(&e.id) });
            }
            for id in load_or::<Refused>(p, "refused")?.ids {
                if !out.iter().any(|s| s.id == id) {
                    out.push(Sending { id, failed: true });
                }
            }
            Ok(out)
        })
    }

    /// "Try again": sends that failed may go now. One the server refused is sealed again as a new
    /// version, so it isn't mistaken for what was refused.
    pub fn send_again(&mut self, id: &str) -> Result<()> {
        let Engine { provider, mem } = self;
        mem.parked.clear();
        tx(provider, |p| {
            let mut refused: Refused = load_or(p, "refused")?;
            if !refused.ids.iter().any(|x| x == id) {
                return Ok(());
            }
            refused.ids.retain(|x| x != id);
            save(p, "refused", &refused)?;
            let Some(r) = item(p, id)?.filter(|r| r.mine && r.state == ItemState::Open) else { return Ok(()) };
            let body = r.body.as_deref().map(|b| json_body(b.as_bytes())).unwrap_or_default();
            edit_item(p, id, &body, None)
        })
    }

    /// Whether acks or key backups wait for a quiet moment's catch-up.
    pub fn chores_wait(&self) -> Result<bool> {
        tx(&self.provider, |p| Ok(!load_or::<Acks>(p, "acks")?.seqs.is_empty() || queued(p, |x| matches!(x, Purpose::BackupMany { .. }))?))
    }

    /// The app has just started: sends and catch-ups a killed app had under way are free to go again
    /// (the server takes each once). A commit's lease runs out by itself, as before.
    pub fn release_leases(&mut self) -> Result<()> {
        tx(&self.provider, |p| {
            let mut outbox: Outbox = load_or(p, "outbox")?;
            let mut any = false;
            for e in outbox.entries.iter_mut().filter(|e| e.lease_until != 0 && (is_send(&e.purpose) || matches!(e.purpose, Purpose::Sync | Purpose::BackupMany { .. }))) {
                e.lease_until = 0;
                any = true;
            }
            if any {
                save(p, "outbox", &outbox)?;
            }
            Ok(())
        })
    }

    /// The requests to run now, as [`Engine::next_requests`], but acks and key backups stay for the
    /// next catch-up: a message sent or heard is never kept waiting by them.
    pub fn next_requests_now(&mut self) -> Result<Vec<HttpRequest>> {
        self.lease(false)
    }
}

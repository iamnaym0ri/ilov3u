//! Items that belong to other items, and the jar (phase 4).
//!
//! **Children.** A reaction (`reaction`, `{ "parent": id, "reaction": "heart" }`) and an opened
//! mark (`opened`, `{ "parent": id }`) are small items of their own that point at their parent.
//! The server can't see that link (it can't see reactions, ENCRYPTION.md section 7), so the phones
//! keep it: when a parent is deleted, every device drops its children, and the device of each
//! child's author deletes that child on the server too, as soon as it hears. A child that opens
//! after its parent is gone goes the same way. Children never ask for a content push, but one
//! (2l): a letter's opened mark carries `"of": "letter"` and tells the writer ([`asks_for_push`]).
//!
//! **The jar.** One per person, filled by the partner: the partner's `jar` items
//! (`{ "jar": owner's user id, "text", "feelings": [...] }`), each held until its release time.
//! The owner draws from it on the phone ([`draw`]): notes never drawn first, oldest first; then the
//! mood-aware rotation, never the same note twice in a row. The draw's memory ([`JarState`]) stays on
//! the phone, bounded by the notes in the jar. A note's first draw sends its opened mark (the writer
//! sees it was read, on every one of the owner's devices) and tells the server (`jar_pulls`), which
//! uses it only for the jar's evening reminder.

//!
//! **Chat** (phase 5a). A message is a `chat` item (its words, what it replies to, a spoiler flag,
//! and its files described in `album`, `voice` or `sticker`, each naming a `part` of the item's
//! own sealed `files`); a signal is a `signal` item that carries its own words (a named one's
//! name, emoji and sound travel inside it). A named signal is a `signal_kind` item, and the
//! space's catalogue is the seven defaults and every open one. Reactions and memories are
//! children; a read receipt is one `read` item per person (`{ "through": id, "at" }`), edited
//! forward. None of those but messages and signals asks for a push.

use std::collections::HashSet;

use serde_json::{json, Value};

use crate::model::{Identity, ItemRecord, ItemState, JarPull, JarState, Purpose};
use crate::{forget, item, load_or, newest_first, now, queue, random, records_of, save, tombstone, CoreError, Result};

pub const REACTION: &str = "reaction";
pub const OPENED: &str = "opened";
pub const JAR: &str = "jar";
pub const LETTER: &str = "letter";
pub const NOTE: &str = "note";
/// A chat message (phase 5a).
pub const CHAT: &str = "chat";
/// A signal: `{ "signal": key or a named signal's id, "answers"?, "name"?, "emoji"?, "sound"? }`.
pub const SIGNAL: &str = "signal";
/// A signal the two of them named (`{ "name", "emoji", "sound" }`): the catalogue's own entries.
pub const SIGNAL_KIND: &str = "signal_kind";
/// A read receipt: one per person, `{ "through": item id, "at": ms }`, edited forward.
pub const READ: &str = "read";
/// A memory: a child that keeps its parent in "our memories" (`{ "parent": id }`).
pub const MEMORY: &str = "memory";
/// The shrine (phase 5b; shared/shrine.js): its parts are items either person sets, and the newest
/// of each shows (`shrine_hero`, `shrine_look`, `shrine_bio`); each pin and song is its own item.
/// None of them asks for a push: a change posts a `shrine_notice`, the one that does, and takes
/// reactions. A `comment` is a note left on a pin: a child, gone with it.
pub const SHRINE_HERO: &str = "shrine_hero";
pub const SHRINE_LOOK: &str = "shrine_look";
pub const SHRINE_BIO: &str = "shrine_bio";
pub const PIN: &str = "pin";
pub const SONG: &str = "song";
pub const SHRINE_NOTICE: &str = "shrine_notice";
pub const COMMENT: &str = "comment";
/// Each person's own chat look (phase 5b): `{ theme, bubble, typing, font, sound, background,
/// wallpaper?, photo?, custom?, lock? }`, one per person, edited forward. No push.
pub const LOOK: &str = "look";
/// The quiet shrine and look kinds (no push of their own; never the widgets' news).
pub const SHRINE_QUIET: [&str; 6] = [SHRINE_HERO, SHRINE_LOOK, SHRINE_BIO, PIN, SONG, LOOK];
/// The kinds a child may be.
pub const CHILD_KINDS: [&str; 4] = [REACTION, OPENED, MEMORY, COMMENT];
/// What the badge counts: the partner's messages and signals.
pub const UNREAD_KINDS: [&str; 2] = [CHAT, SIGNAL];
/// The badge never counts past this.
pub const UNREAD_MAX: u32 = 99;
/// A sealed upload (phase 4b): `{ "files": [{ "role": "full" | "thumb", "object", "key", "hash",
/// "size", "sealedSize", "type", ... }], "folder"? }` in the item's media. Plain features (the home
/// gallery, songs, games) keep only `media:<item id>`.
pub const MEDIA: &str = "media";
/// The space's two dates (phase 4b; the Con widget, and phase 5's countdown and distance):
/// "together since" `{ "since": "YYYY-MM-DD", "setAt" }` and "next meeting"
/// `{ "at": ISO 8601 instant, "zone"?, "until"?: "YYYY-MM-DD", "place"?, "setAt" }`. Each person
/// keeps at most one of each (an edit changes it); the newest `setAt` of the two is the space's.
/// `{ "cleared": true, "setAt" }` clears it.
pub const TOGETHER: &str = "together";
pub const MEETING: &str = "meeting";
/// Kinds that are no message: never news for the widgets.
pub const SPACE_VALUES: [&str; 2] = [TOGETHER, MEETING];
/// A check-in (phase 5c), in its author's own day: `{ "day": "YYYY-MM-DD", "zone", "mood"
/// (colour key), "feeling"?, "energy" 0-4, "note"?, "setAt" }`, one per person per day (an edit
/// changes it); the newest is how they are. No push (the source app never sent one).
pub const MOOD: &str = "mood";
/// A feeling note (2k, the Us v2 SPEC section 7): told to the partner once this person's feeling or
/// social battery changed and stayed so for 60 s: `{ "feeling": one of the 16 or null, "battery":
/// 0-8 or null, "changed": "feeling" | "battery", "setAt" }`. It asks for a push, worded on the
/// partner's phone (notify.rs, feelings.rs), and is never the widgets' news.
pub const FEELING_NOTE: &str = "feeling_note";
/// A person's status (phase 5c, was `person_state`): `{ "address"?, "identityCheckin"?,
/// "sharing"?, "motion"?, "cornerSmall"?, "companion"?, "hints"?, "setAt" }`, one per person,
/// edited forward. No push.
pub const STATUS: &str = "status";
/// Distance on or off (phase 5c, decision M6): `{ "on", "setAt" }`, one per person. No push.
pub const DISTANCE: &str = "distance";
/// A game's sealed part (phase 7a, ENCRYPTION.md decision 11): the words typed and the drawings
/// made in a two-player game, which the match's moves name by id and the server never reads:
/// `{ "game", "part", "text"?, "strokes"?, "key"?, "media"? }`. Quiet: the move itself tells the
/// partner ("your move", or "something new ♡" for a made thing), and it's never the widgets' news.
/// Phase 7b's made things: a bouquet, a doll's outfit, a colour's name, a photo for a slide puzzle
/// (its `media` names the sealed photo, `media:<item id>`) with its caption, a fortune, a quiz's
/// questions and a set of answers.
pub const PLAY: &str = "play";
/// The parts a game's sealed item may be.
pub const PLAY_PARTS: [&str; 14] = [
    "drawing", "strip", "word", "clue", "name", "key", "guesses", "bouquet", "outfit", "colour", "photo", "fortune", "quiz", "answers",
];
/// The most a game's sealed item may hold (a drawing's strokes are the big ones).
pub const PLAY_MAX_BYTES: usize = 64 * 1024;
/// The longest typed text in a game's sealed item.
pub const PLAY_TEXT_MAX: usize = 200;
/// The sealed kind of a location (`crate::location`): never one of the space's stored items.
pub const LOCATION: &str = "location";
/// A day worth keeping, for the Us page (request 503): `{ "title", "date": "YYYY-MM-DD", "charm",
/// "setAt" }`. Quiet; kept, synced and backed up like any item, and ignored by older phones.
pub const MILESTONE: &str = "milestone";
/// The name the couple gave their profile page (request 525): `{ "text", "font", "colour", "effect",
/// "setAt" }` or `{ "cleared": true, "setAt" }` (seconds). Each edits their own; the newest shows. Quiet.
pub const US_TITLE: &str = "us_title";
/// Its most characters.
pub const US_TITLE_MAX: usize = 24;
/// A screenshot of this person's lock or home screen, for their partner to draw over (request 503):
/// `{ "which": "lock" | "home", "width", "height", "setAt" }` with the picture as its sealed file.
/// One of each per person; deleting it takes it back on both phones. Quiet.
pub const SCREEN: &str = "screen";
/// "May I draw on your wallpaper?" (request 568): `{ "setAt" }`, the newest per person. It has its own
/// notification and is no message: no chat row, no badge, not the widgets' newest.
pub const SCREEN_WISH: &str = "screen_wish";
/// The couple's one pet (round 7): `{ "species": "dog" | "cat", "breed", "name", "collar", "setAt" }`. Sent once and never
/// edited: the animal can't be changed. When both adopted at once, the older item is the pet on both phones. Quiet.
pub const PET: &str = "pet";
/// Its most characters.
pub const PET_NAME_MAX: usize = 12;
/// How one of them looked after it: `{ "pet", "fed"?, "water"?, "stroked"?, "played"?, "called"?, "name"?: { "text",
/// "at" }, "collar"?: { "key", "at" }, "setAt" }`, all seconds, `pet` its item's id. One per person and pet, edited by
/// its author; the newer of the two counts. After a week without care it goes to look for them, and comes home once
/// both have `called` it. All of that follows from these times alone, on each phone. Quiet.
pub const PET_CARE: &str = "pet_care";
/// A mended streak (round 7): `{ "days": ["YYYY-MM-DD", ..], "paid"?, "setAt" }`, the missed days as its author's calendar
/// has them (stats.rs bridges them on both phones). Quiet.
pub const STREAK_FIX: &str = "streak_fix";
/// The longest break one repair mends, in days.
pub const STREAK_FIX_DAYS: usize = 3;
/// An answer to the question of a day (round 7): `{ "day": "YYYY-MM-DD", "question", "text", "setAt" }`, `question` being
/// the question's own key. One per person and day, edited by its author. The partner reads it once both have answered
/// (the app keeps it covered until then), so its notification never says a word of it and it's never the widgets' news.
pub const DAY_ANSWER: &str = "day_answer";
/// Its most characters.
pub const DAY_ANSWER_MAX: usize = 500;
/// An answer in the question game (round 14): `{ "question", "pick"?, "text"?, "setAt" }`, `question` being the question's own
/// key, `pick` one of [`ASK_PICKS`] ("i" is its author; "skip" and "said" put the question away for both), `text` the words.
/// One per person and question, edited by its author. The partner reads it once both have answered (the app keeps it covered
/// until then). Quiet, but for the bell after a sitting: `{ "tell": { "n", "open" }, "setAt" }`, an item of its own that says how
/// many and nothing else, so nothing that asks for a notification ever holds a word of a question or an answer.
pub const ASK: &str = "ask";
pub const ASK_PICKS: [&str; 6] = ["i", "you", "a", "b", "skip", "said"];
/// An answer's most characters.
pub const ASK_TEXT_MAX: usize = 500;
/// The most answers a bell counts.
pub const ASK_TELL_MAX: u64 = 50;
/// The quiet kinds of a person's own day and settings (phase 5c).
pub const DAY_QUIET: [&str; 3] = [MOOD, STATUS, DISTANCE];
/// How many sealed files one item may carry (full sizes and thumbnails).
pub const MEDIA_FILES_MAX: usize = 20;
/// The longest reaction: "heart" or one emoji (a few code points with its modifiers).
const REACTION_MAX: usize = 16;
/// Pulls kept in the jar's history (kept ones go last).
pub const JAR_HISTORY_MAX: usize = 200;
const JAR_PAGE: usize = 24;

/// A child kind: it belongs to its parent and never asks for a push.
pub fn is_child_kind(kind: Option<&str>) -> bool {
    matches!(kind, Some(REACTION) | Some(OPENED) | Some(MEMORY) | Some(COMMENT))
}

/// A kind that asks for no push: children, sealed uploads (their feature tells the partner),
/// "together since", read receipts and the catalogue's named signals.
pub fn is_quiet_kind(kind: Option<&str>) -> bool {
    is_child_kind(kind)
        || matches!(kind, Some(MEDIA) | Some(TOGETHER) | Some(READ) | Some(SIGNAL_KIND) | Some(PLAY) | Some(MILESTONE) | Some(US_TITLE) | Some(SCREEN) | Some(PET) | Some(PET_CARE) | Some(STREAK_FIX) | Some(ASK))
        || kind.is_some_and(|k| SHRINE_QUIET.contains(&k) || DAY_QUIET.contains(&k))
}

/// Whether a new item asks for a content push: every kind but the quiet ones, and (2l) a letter's
/// opened mark, the one child that does (`{ "parent", "of": "letter" }`): the writer hears their
/// letter was opened ("{name} opened your letter"). A note's or a jar note's opened mark stays quiet. Of the
/// question game only the bell does (round 14, [`ASK`]).
pub fn asks_for_push(kind: Option<&str>, body: &Value) -> bool {
    !is_quiet_kind(kind) || (kind == Some(OPENED) && body.get("of").and_then(Value::as_str) == Some(LETTER)) || (kind == Some(ASK) && body.get("tell").is_some())
}

/// A kind the widgets never show as the latest message.
pub fn is_not_news(kind: Option<&str>) -> bool {
    is_child_kind(kind)
        || matches!(kind, Some(JAR) | Some(MEDIA) | Some(TOGETHER) | Some(MEETING) | Some(READ) | Some(SIGNAL_KIND) | Some(SHRINE_NOTICE) | Some(PLAY) | Some(FEELING_NOTE) | Some(MILESTONE) | Some(US_TITLE) | Some(SCREEN) | Some(SCREEN_WISH) | Some(PET) | Some(PET_CARE) | Some(STREAK_FIX) | Some(DAY_ANSWER) | Some(ASK))
        || kind.is_some_and(|k| SHRINE_QUIET.contains(&k) || DAY_QUIET.contains(&k))
}

/// The stored objects (server ids) an item's media names, for the server to attach to the item.
pub fn media_objects(media: &Option<Value>) -> Vec<String> {
    let Some(files) = media.as_ref().and_then(|m| m.get("files")).and_then(Value::as_array) else { return Vec::new() };
    files
        .iter()
        .filter_map(|f| f.get("object").and_then(Value::as_str))
        .filter(|id| id.len() <= 64 && id.bytes().all(|b| b.is_ascii_alphanumeric() || b == b'-' || b == b'_'))
        .map(str::to_owned)
        .take(MEDIA_FILES_MAX)
        .collect()
}

/// The space's current value of `kind` (one of [`SPACE_VALUES`]): the newest `setAt` among both
/// people's open items, or None when there's none or it was cleared.
pub fn space_value(p: &ilov3u_store::Provider, kind: &str) -> Result<Option<Value>> {
    let mut best: Option<(i64, i64, Value)> = None;
    for r in records_of(p, &[kind])? {
        if r.state != ItemState::Open || r.kind.as_deref() != Some(kind) {
            continue;
        }
        let b = body(&r);
        let set_at = b.get("setAt").and_then(Value::as_i64).unwrap_or(r.created_at);
        if best.as_ref().is_none_or(|(at, upd, _)| (set_at, r.updated_at) > (*at, *upd)) {
            best = Some((set_at, r.updated_at, b));
        }
    }
    Ok(best.map(|(_, _, b)| b).filter(|b| b.get("cleared").and_then(Value::as_bool) != Some(true)))
}

fn body(record: &ItemRecord) -> Value {
    record.body.as_deref().and_then(|b| serde_json::from_str(b).ok()).unwrap_or(Value::Null)
}

/// The item a child points at.
pub fn parent_of(record: &ItemRecord) -> Option<String> {
    if !is_child_kind(record.kind.as_deref()) {
        return None;
    }
    body(record).get("parent").and_then(Value::as_str).map(str::to_owned)
}

fn alive(record: &ItemRecord) -> bool {
    !matches!(record.state, ItemState::Deleted | ItemState::Viewed | ItemState::Hidden)
}

/// Deletes a child this person wrote, on the server and on every device.
fn delete_own(p: &ilov3u_store::Provider, record: &mut ItemRecord) -> Result<()> {
    tombstone(p, record, ItemState::Deleted)?;
    crate::fast::queue_remove(p, &record.id)
}

/// The parent `parent_id` is gone: its children go too, here; the ones this person wrote go
/// from the server and their other devices as well.
pub fn drop_children(p: &ilov3u_store::Provider, me: &Identity, parent_id: &str) -> Result<()> {
    for mut child in records_of(p, &CHILD_KINDS)? {
        if !alive(&child) || parent_of(&child).as_deref() != Some(parent_id) {
            continue;
        }
        if child.mine && child.author_account == me.account_id {
            delete_own(p, &mut child)?;
        } else {
            tombstone(p, &mut child, ItemState::Deleted)?;
        }
    }
    Ok(())
}

/// Deletes `record` here (as the author said, or the server), and its children with it.
pub fn delete_here(p: &ilov3u_store::Provider, me: &Identity, record: &mut ItemRecord) -> Result<()> {
    tombstone(p, record, ItemState::Deleted)?;
    drop_children(p, me, &record.id)
}

/// A child that just opened, whose parent this device knows is deleted, goes at once. Returns
/// true when it went.
pub fn drop_orphan(p: &ilov3u_store::Provider, me: &Identity, record: &mut ItemRecord) -> Result<bool> {
    let Some(parent) = parent_of(record) else { return Ok(false) };
    if !item(p, &parent)?.is_some_and(|r| r.state == ItemState::Deleted) {
        return Ok(false);
    }
    if record.mine && record.author_account == me.account_id {
        delete_own(p, record)?;
    } else {
        tombstone(p, record, ItemState::Deleted)?;
    }
    Ok(true)
}

/// This person's live child of `kind` on `parent`, if any.
pub fn own_child(p: &ilov3u_store::Provider, me: &Identity, parent: &str, kind: &str) -> Result<Option<ItemRecord>> {
    Ok(records_of(p, &[kind])?
        .into_iter()
        .find(|r| alive(r) && r.mine && r.author_account == me.account_id && r.kind.as_deref() == Some(kind) && parent_of(r).as_deref() == Some(parent)))
}

/// A reaction's value: "heart", or one emoji.
pub fn check_reaction(reaction: &str) -> Result<()> {
    let r = reaction.trim();
    if r.is_empty() || r.chars().count() > REACTION_MAX || r.chars().any(|c| c.is_ascii_alphanumeric()) && r != "heart" {
        return Err(CoreError::Format("a reaction is \"heart\" or one emoji".into()));
    }
    Ok(())
}

/// The parent a child may point at: an item open on this device (not one still held for its
/// time, nor one gone), and not itself a child.
pub fn check_parent(p: &ilov3u_store::Provider, parent: &str) -> Result<ItemRecord> {
    match item(p, parent)? {
        Some(r) if r.state == ItemState::Open && !is_child_kind(r.kind.as_deref()) => Ok(r),
        Some(r) if alive(&r) => Err(CoreError::NotReady("that item isn't open yet")),
        _ => Err(CoreError::NotFound),
    }
}

// ---------- Chat (phase 5a) ----------

/// The longest words a chat message carries.
pub const CHAT_TEXT_MAX: usize = 4000;
/// A love note's strokes, as JSON.
pub const DRAWING_MAX_BYTES: usize = 96 * 1024;
/// What a message may be.
pub const CHAT_TYPES: [&str; 6] = ["text", "image", "gif", "sticker", "voice", "song"];
/// The sounds a named signal may play: the bundled ones (SignalsWidget-<sound>.caf).
pub const SIGNAL_SOUNDS: [&str; 7] = ["thinking", "morning", "hug", "kiss", "miss", "night", "water"];
const SIGNAL_NAME_MAX: usize = 40;
const SIGNAL_EMOJI_MAX: usize = 16;

fn chars(v: &Value, field: &str) -> usize {
    v.get(field).and_then(Value::as_str).map_or(0, |t| t.chars().count())
}

/// A message's shape, before it's sealed: a known type, words within bounds, and a song card that
/// holds only its link (the phone fetches its preview and cover, MIGRATION-MAP §5).
pub fn check_chat(body: &Value) -> Result<()> {
    let kind = body.get("type").and_then(Value::as_str).unwrap_or("");
    if !CHAT_TYPES.contains(&kind) {
        return Err(CoreError::Format("a message is text, image, gif, sticker, voice or song".into()));
    }
    if chars(body, "text") > CHAT_TEXT_MAX {
        return Err(CoreError::Format("a message is at most 4,000 characters".into()));
    }
    if kind == "text" && chars(body, "text") == 0 {
        return Err(CoreError::Format("a message needs words".into()));
    }
    // A love note's strokes (src/world/draw/ink.js): an object with its strokes, on a picture.
    if let Some(drawing) = body.get("drawing") {
        let strokes = drawing.get("strokes").and_then(Value::as_array);
        if kind != "image" || strokes.is_none_or(Vec::is_empty) || drawing.to_string().len() > DRAWING_MAX_BYTES {
            return Err(CoreError::Format("a drawing is its strokes on a picture, 96 KB at most".into()));
        }
        // Drawn over the partner's screen (request 503): which one.
        if drawing.get("on").is_some_and(|on| !on.as_str().is_some_and(|on| SCREENS.contains(&on))) {
            return Err(CoreError::Format("a drawing is on a lock or a home screen".into()));
        }
    }
    if kind == "song" {
        let song = body.get("song").cloned().unwrap_or_default();
        let url = song.get("url").and_then(Value::as_str).unwrap_or("");
        let only_link = song.as_object().is_some_and(|o| o.keys().all(|k| k == "url"));
        if !url.starts_with("https://") || url.len() > 600 || !only_link {
            return Err(CoreError::Format("a song card holds its https link and nothing else".into()));
        }
    }
    Ok(())
}

/// The shrine's parts (phase 5b): a pin is one of five types with at most 400 characters; a song
/// and a song pin hold an https link; a comment needs its parent and words (300 at most); a notice
/// names a part of the shrine.
pub fn check_shrine(kind: &str, body: &Value) -> Result<()> {
    let https = |field: &str| body.get(field).and_then(Value::as_str).is_none_or(|u| u.starts_with("https://") && u.len() <= 600);
    match kind {
        PIN => {
            let t = body.get("type").and_then(Value::as_str).unwrap_or("");
            if !["photo", "note", "song", "memory", "drawing"].contains(&t) || chars(body, "text") > 400 || !https("url") {
                return Err(CoreError::Format("a pin is a photo, note, song, memory or drawing, with 400 characters at most".into()));
            }
            check_pin_kind(t, body)?;
        }
        SONG => {
            if body.get("url").and_then(Value::as_str).is_none() || !https("url") || !https("cover") || !https("preview") {
                return Err(CoreError::Format("a song holds its https link".into()));
            }
        }
        COMMENT => {
            if body.get("parent").and_then(Value::as_str).is_none() || chars(body, "text") == 0 || chars(body, "text") > 300 {
                return Err(CoreError::Format("a comment needs words (300 characters at most) and what it's on".into()));
            }
        }
        SHRINE_NOTICE => {
            let part = body.get("part").and_then(Value::as_str).unwrap_or("");
            if !["hero", "pin", "song", "look", "bio", "shrine"].contains(&part) {
                return Err(CoreError::Format("a notice names the part that changed".into()));
            }
            // 2k: the change's type (its NOTIFICATIONS.md line), or a batch's count (2 or more).
            if body.get("type").is_some_and(|t| !t.as_str().is_some_and(crate::notify::is_shrine_type)) {
                return Err(CoreError::Format("a notice's type is one of the shrine's changes".into()));
            }
            let count = body.get("count");
            if count.is_some_and(|n| !n.as_u64().is_some_and(|n| (2..=999).contains(&n))) || (part == "shrine") != count.is_some() {
                return Err(CoreError::Format("a batch of changes says how many, 2 or more".into()));
            }
        }
        _ => {}
    }
    Ok(())
}

/// The pins of request 522, by `about`; a phone's app sends them once [`KNOWS`] has "pin-kinds".
pub const PIN_KINDS: [&str; 7] = ["openwhen", "countdown", "coupons", "places", "scratch", "strip", "drawing"];
/// What an app may ask this core for, by name (the page: `core.knows`). "pin-kinds": the seven pins, a
/// used coupon, and notices for gifts and candles with a note. "day-answer": the daily question. "pet": the couple's pet.
/// "ask": the question game.
pub const KNOWS: [&str; 4] = ["pin-kinds", "day-answer", "pet", "ask"];
/// A pin's drawing: about 8 KB of strokes as the app writes them, with a little room.
const PIN_INK_MAX: usize = 10 * 1024;
const PIN_LINE_MAX: usize = 400;

/// What each new kind of pin needs: its lines, and its day, photos, seed or strokes.
fn check_pin_kind(pin_type: &str, body: &Value) -> Result<()> {
    let about = body.get("about").and_then(Value::as_str).unwrap_or("");
    let (least, most) = match about {
        "openwhen" | "coupons" => (1, 8),
        "places" => (2, 6),
        "countdown" | "scratch" | "strip" | "drawing" => (0, 1),
        "used" => (1, 1),
        _ => return Ok(()),
    };
    let none = Vec::new();
    let items = body.get("items").map_or(Some(&none), Value::as_array);
    let lines_ok = items.is_some_and(|items| {
        (least..=most).contains(&items.len())
            && items.iter().all(|line| line.as_str().is_some_and(|l| !l.trim().is_empty() && l.chars().count() <= PIN_LINE_MAX))
    });
    let own_ok = match about {
        "openwhen" => items.is_some_and(|items| {
            items.iter().filter_map(Value::as_str).all(|l| l.split_once(':').is_some_and(|(when, _)| !when.trim().is_empty()))
        }),
        "countdown" => body.get("date").and_then(Value::as_str).is_some_and(is_day),
        "places" => body.get("seed").is_none_or(|s| s.is_number() || s.as_str().is_some_and(|s| s.len() <= 40)),
        "strip" => body
            .get("photos")
            .and_then(Value::as_array)
            .is_some_and(|photos| (2..=4).contains(&photos.len()) && photos.iter().all(|p| p.as_str().is_some_and(is_media_ref))),
        "drawing" => body.get("ink").is_some_and(|ink| {
            let some = ink.as_str().map_or_else(|| ink.as_array().is_some_and(|a| !a.is_empty()) || ink.is_object(), |s| !s.is_empty());
            some && ink.to_string().len() <= PIN_INK_MAX
        }),
        "used" => {
            body.get("ref").and_then(Value::as_str).is_some_and(|r| !r.is_empty() && r.len() <= 64)
                && body.get("index").and_then(Value::as_u64).is_some_and(|i| i < 8)
                && body.get("board") == Some(&Value::Bool(false))
        }
        _ => true,
    };
    if pin_type != "note" || !lines_ok || !own_ok {
        return Err(CoreError::Format(format!("that isn't a whole \"{about}\" pin")));
    }
    Ok(())
}

/// YYYY-MM-DD, by its shape.
fn is_day(day: &str) -> bool {
    day.len() == 10 && day.char_indices().all(|(i, c)| if matches!(i, 4 | 7) { c == '-' } else { c.is_ascii_digit() })
}

/// The screens a drawing can lie on, and a screenshot can be of.
pub const SCREENS: [&str; 2] = ["lock", "home"];

/// A milestone's title and day, and the charm it hangs on (request 503).
pub fn check_milestone(body: &Value) -> Result<()> {
    let day = body.get("date").and_then(Value::as_str).unwrap_or("");
    if chars(body, "title") == 0 || chars(body, "title") > 120 || !is_day(day) || chars(body, "charm") > 40 {
        return Err(CoreError::Format("a milestone has a title (120 characters at most), a day and a charm".into()));
    }
    Ok(())
}

/// The profile's name: its words (none: it still says "us", in its own look) and look, or that it was cleared.
pub fn check_us_title(body: &Value) -> Result<()> {
    let short = |field: &str| body.get(field).is_none_or(|v| v.as_str().is_some_and(|v| v.len() <= 40));
    let words_ok = body.get("cleared") == Some(&Value::Bool(true)) || body.get("text").and_then(Value::as_str).is_some_and(|t| t.chars().count() <= US_TITLE_MAX);
    if !words_ok || !short("font") || !short("colour") || !short("effect") || !body.get("setAt").is_some_and(Value::is_i64) {
        return Err(CoreError::Format("the profile's name is 24 characters at most, with its look, or cleared".into()));
    }
    Ok(())
}

/// A short key of ours ("corgi", "british-grey").
fn is_key(value: Option<&Value>) -> bool {
    value.and_then(Value::as_str).is_some_and(|k| (1..=24).contains(&k.len()) && k.bytes().all(|b| b.is_ascii_lowercase() || b.is_ascii_digit() || b == b'-'))
}

/// An item's id.
fn is_id(value: &Value) -> bool {
    value.as_str().is_some_and(|id| is_media_ref(&format!("media:{id}")))
}

/// A mended streak: one to three days, and when.
pub fn check_streak_fix(body: &Value) -> Result<()> {
    let days = body.get("days").and_then(Value::as_array).is_some_and(|d| (1..=STREAK_FIX_DAYS).contains(&d.len()) && d.iter().all(|x| x.as_str().is_some_and(|x| crate::stats::day_number(x).is_some())));
    if !days || !body.get("paid").is_none_or(Value::is_boolean) || !body.get("setAt").is_some_and(Value::is_i64) {
        return Err(CoreError::Format("a mended streak has one to three days".into()));
    }
    Ok(())
}

/// The pet: which animal, and the name on its collar.
pub fn check_pet(body: &Value) -> Result<()> {
    let species = matches!(body.get("species").and_then(Value::as_str), Some("dog") | Some("cat"));
    let named = (1..=PET_NAME_MAX).contains(&chars(body, "name"));
    if !species || !is_key(body.get("breed")) || !named || !is_key(body.get("collar")) || !body.get("setAt").is_some_and(Value::is_i64) {
        return Err(CoreError::Format("a pet is a dog or a cat with a breed, a collar and a name of 12 characters at most".into()));
    }
    Ok(())
}

/// An answer to a day's question: its day, which question, and the words.
pub fn check_day_answer(body: &Value) -> Result<()> {
    let day = body.get("day").and_then(Value::as_str).is_some_and(|d| d.len() == 10 && d.bytes().enumerate().all(|(i, b)| if i == 4 || i == 7 { b == b'-' } else { b.is_ascii_digit() }));
    if !day || !is_key(body.get("question")) || !(1..=DAY_ANSWER_MAX).contains(&chars(body, "text")) || !body.get("setAt").is_some_and(Value::is_i64) {
        return Err(CoreError::Format("an answer has its day, its question and 500 characters at most".into()));
    }
    Ok(())
}

/// The question game: an answer (its question, and a vote or words or both), or a bell (how many, and nothing else).
pub fn check_ask(body: &Value) -> Result<()> {
    let time = body.get("setAt").and_then(Value::as_i64).is_some_and(|t| t >= 0);
    let whole = match body.get("tell") {
        Some(tell) => {
            // Only these fields, in it and around it: a word under any other name would travel with the bell.
            let only = |v: &Value, fields: [&str; 2]| v.as_object().is_some_and(|o| o.keys().all(|k| fields.contains(&k.as_str())));
            only(body, ["tell", "setAt"]) && only(tell, ["n", "open"]) && tell.get("n").and_then(Value::as_u64).is_some_and(|n| (1..=ASK_TELL_MAX).contains(&n)) && tell.get("open").is_some_and(Value::is_boolean)
        }
        None => {
            let pick = body.get("pick").is_none_or(|p| p.as_str().is_some_and(|p| ASK_PICKS.contains(&p)));
            let text = body.get("text").is_none_or(|_| (1..=ASK_TEXT_MAX).contains(&chars(body, "text")));
            let says = body.get("pick").is_some() || body.get("text").is_some();
            is_key(body.get("question")) && pick && text && says
        }
    };
    if !time || !whole {
        return Err(CoreError::Format("an answer has its question, and a vote or 500 characters at most; a bell only says how many".into()));
    }
    Ok(())
}

/// The care one of them gave it: the last times, and a name or a collar put right.
pub fn check_pet_care(body: &Value) -> Result<()> {
    let time = |v: &Value| v.as_i64().is_some_and(|t| t >= 0);
    let times = ["fed", "water", "stroked", "played", "called"].iter().all(|field| body.get(field).is_none_or(time));
    let name = body.get("name").is_none_or(|n| (1..=PET_NAME_MAX).contains(&chars(n, "text")) && n.get("at").is_some_and(time));
    let collar = body.get("collar").is_none_or(|c| is_key(c.get("key")) && c.get("at").is_some_and(time));
    if !body.get("pet").is_some_and(is_id) || !times || !name || !collar || !body.get("setAt").is_some_and(time) {
        return Err(CoreError::Format("a pet's care is the last times it was looked after, in seconds".into()));
    }
    Ok(())
}

/// A screenshot says which screen it is of.
pub fn check_screen(body: &Value) -> Result<()> {
    if !body.get("which").and_then(Value::as_str).is_some_and(|w| SCREENS.contains(&w)) {
        return Err(CoreError::Format("a screen is the lock or the home screen".into()));
    }
    Ok(())
}

/// A game's sealed part (phase 7a): a known game id and part, typed text of 200 characters at
/// most, and 64 KB in all.
/// `media:<item id>`: a sealed photo of the space's (phase 7b).
fn is_media_ref(value: &str) -> bool {
    value.strip_prefix("media:").is_some_and(|id| {
        id.len() == 36 && id.char_indices().all(|(i, c)| if matches!(i, 8 | 13 | 18 | 23) { c == '-' } else { c.is_ascii_hexdigit() })
    })
}

pub fn check_play(body: &Value) -> Result<()> {
    let game = body.get("game").and_then(Value::as_str).unwrap_or("");
    let game_ok = !game.is_empty() && game.len() <= 40 && game.bytes().all(|b| b.is_ascii_lowercase() || b.is_ascii_digit() || b == b'-');
    let part = body.get("part").and_then(Value::as_str).unwrap_or("");
    let text_ok = body.get("text").is_none_or(|t| t.as_str().is_some_and(|t| t.chars().count() <= PLAY_TEXT_MAX));
    // A picture in a game's part is a sealed photo of the space's, by reference: never an address.
    let media_ok = body.get("media").is_none_or(|m| m.as_str().is_some_and(is_media_ref));
    let size = serde_json::to_vec(body).map_or(usize::MAX, |b| b.len());
    if !game_ok || !PLAY_PARTS.contains(&part) || !text_ok || !media_ok || size > PLAY_MAX_BYTES {
        return Err(CoreError::Format("a game's part names its game and part, with 200 characters of text, a picture only as media:<item id>, and 64 KB at most".into()));
    }
    Ok(())
}

/// A named signal's words: a name, one emoji and one of the bundled sounds.
pub fn check_signal_kind(body: &Value) -> Result<()> {
    let sound = body.get("sound").and_then(Value::as_str).unwrap_or("thinking");
    if chars(body, "name") == 0 || chars(body, "name") > SIGNAL_NAME_MAX || chars(body, "emoji") == 0 || chars(body, "emoji") > SIGNAL_EMOJI_MAX || !SIGNAL_SOUNDS.contains(&sound) {
        return Err(CoreError::Format("a named signal has a name (40 characters at most), an emoji and a sound".into()));
    }
    Ok(())
}

/// The space's named signals (the catalogue past the seven defaults), oldest first:
/// `[{ id, name, emoji, sound, colour, mine }]`; `colour` ("#rrggbb") is null for one made before
/// there was a colour to choose, or when it isn't one: it takes its sound's then.
pub fn signal_catalogue(p: &ilov3u_store::Provider) -> Result<Vec<Value>> {
    Ok(records_of(p, &[SIGNAL_KIND])?
        .into_iter()
        .filter(|r| r.state == ItemState::Open)
        .map(|r| {
            let b = body(&r);
            json!({ "id": r.id, "name": b.get("name"), "emoji": b.get("emoji"), "sound": b.get("sound").and_then(Value::as_str).unwrap_or("thinking"), "colour": hex_colour(&b), "mine": r.mine })
        })
        .collect())
}

/// A signal's own colour, only when it really is one: it's drawn as it is on the Home Screen.
fn hex_colour(body: &Value) -> Option<&str> {
    let colour = body.get("colour").and_then(Value::as_str)?;
    let digits = colour.strip_prefix('#')?;
    (digits.len() == 6 && digits.bytes().all(|b| b.is_ascii_hexdigit())).then_some(colour)
}

/// This person's read receipt (the newest of theirs, should two devices each have started one).
pub fn read_mark(p: &ilov3u_store::Provider, me: &Identity) -> Result<Option<ItemRecord>> {
    let mut best: Option<(u64, ItemRecord)> = None;
    for r in records_of(p, &[READ])? {
        if r.state != ItemState::Open || !r.mine || r.author_account != me.account_id {
            continue;
        }
        let at = read_place(p, &r)?.unwrap_or(0);
        if best.as_ref().is_none_or(|(b, _)| at >= *b) {
            best = Some((at, r));
        }
    }
    Ok(best.map(|(_, r)| r))
}

/// Where a read receipt reaches on this device: the place of the item it names (or, for one this
/// device hasn't learned, the receipt's own place).
pub fn read_place(p: &ilov3u_store::Provider, mark: &ItemRecord) -> Result<Option<u64>> {
    let through = body(mark).get("through").and_then(Value::as_str).map(str::to_owned);
    Ok(match through {
        Some(id) => item(p, &id)?.and_then(|r| r.place).or(mark.place),
        None => mark.place,
    })
}

/// A drawing for the other one's lock screen travels as a chat item and never shows in the chat (request 597):
/// it's no unread message, and sending one doesn't answer any (src/lib/chatItems.js isCardDrawing).
fn is_card_drawing(r: &ItemRecord) -> bool {
    r.state == ItemState::Open && r.kind.as_deref() == Some(CHAT) && body(r).pointer("/drawing/on").is_some_and(Value::is_string)
}

/// The partner's messages and signals this person hasn't read: those learned after both their
/// read receipt and their own last message (answering is reading), at most [`UNREAD_MAX`].
pub fn unread(p: &ilov3u_store::Provider, me: &Identity) -> Result<u32> {
    let through = match read_mark(p, me)? {
        Some(mark) => read_place(p, &mark)?,
        None => None,
    };
    let mut count = 0;
    newest_first(p, &UNREAD_KINDS, None, |place, id| {
        if through.is_some_and(|t| place <= t) {
            return Ok(false);
        }
        let Some(r) = item(p, id)? else { return Ok(true) };
        if is_card_drawing(&r) {
            return Ok(true);
        }
        if r.mine {
            return Ok(false);
        }
        if r.state == ItemState::Open {
            count += 1;
        }
        Ok(count < UNREAD_MAX)
    })?;
    Ok(count)
}

/// The icon's badge: the chat's unread count, and the partner's notes and letters this person hasn't
/// opened; at most [`UNREAD_MAX`]. The jar never counts (request 519), so `_day` says nothing now.
pub fn badge(p: &ilov3u_store::Provider, me: &Identity, _day: &str) -> Result<u32> {
    let mut count = unread(p, me)?;
    let opened: HashSet<String> = records_of(p, &[OPENED])?.iter().filter(|r| alive(r) && r.mine).filter_map(parent_of).collect();
    count += records_of(p, &[NOTE, LETTER])?.iter().filter(|r| r.state == ItemState::Open && !r.mine && !opened.contains(&r.id)).count() as u32;
    Ok(count.min(UNREAD_MAX))
}

// ---------- The jar ----------

/// A note as the draw sees it.
struct JarNote {
    id: String,
    feelings: Vec<String>,
    theme: String,
    short: bool,
}

/// The jar's notes on this phone, oldest first: the partner's opened `jar` items for this person.
fn pool(p: &ilov3u_store::Provider, me: &Identity) -> Result<(Vec<JarNote>, HashSet<String>)> {
    let all = records_of(p, &[JAR, OPENED])?;
    // Notes this person has drawn (on any of their devices): their opened marks.
    let drawn: HashSet<String> = all
        .iter()
        .filter(|r| alive(r) && r.mine && r.kind.as_deref() == Some(OPENED))
        .filter_map(parent_of)
        .collect();
    let mut notes: Vec<(i64, i64, JarNote)> = all
        .iter()
        .filter(|r| r.state == ItemState::Open && !r.mine && r.kind.as_deref() == Some(JAR))
        .filter_map(|r| {
            let b = body(r);
            if b.get("jar").and_then(Value::as_str).is_some_and(|owner| owner != me.account_id) {
                return None;
            }
            let feelings: Vec<String> = b.get("feelings").and_then(Value::as_array).map(|a| a.iter().filter_map(Value::as_str).map(str::to_owned).collect()).unwrap_or_default();
            let text_len = b.get("text").and_then(Value::as_str).map_or(0, |t| t.chars().count());
            Some((
                r.visible_at.unwrap_or(r.created_at),
                r.created_at,
                JarNote { id: r.id.clone(), theme: feelings.first().cloned().unwrap_or_else(|| "love".into()), feelings, short: text_len < 155 },
            ))
        })
        .collect();
    notes.sort_by_key(|(at, created, _)| (*at, *created));
    let fresh: HashSet<String> = notes.iter().filter(|(_, _, n)| !drawn.contains(&n.id)).map(|(_, _, n)| n.id.clone()).collect();
    Ok((notes.into_iter().map(|(_, _, n)| n).collect(), fresh))
}

fn random_unit() -> Result<f64> {
    let b: [u8; 8] = random()?;
    Ok((u64::from_le_bytes(b) >> 11) as f64 / (1u64 << 53) as f64)
}

struct Chosen {
    id: String,
    theme: String,
    reset_ids: Vec<String>,
    fresh: bool,
}

/// Picks the next note (the source app's rule, now on the phone): notes never drawn come first,
/// oldest first; then notes for today's feeling (or any day), unseen before seen, never the same
/// note twice in a row. `prefer` (the note the app already showed) wins whenever the rules allow it.
fn choose(state: &JarState, pool: &[JarNote], fresh: &HashSet<String>, feeling: Option<&str>, energy: u8, prefer: Option<&str>) -> Result<Option<Chosen>> {
    if pool.is_empty() {
        return Ok(None);
    }
    if let Some(first) = pool.iter().find(|n| fresh.contains(&n.id) && !state.seen.contains(&n.id)) {
        return Ok(Some(Chosen { id: first.id.clone(), theme: first.theme.clone(), reset_ids: Vec::new(), fresh: true }));
    }
    let mut eligible: Vec<&JarNote> = pool.iter().filter(|n| feeling.is_none_or(|f| n.feelings.is_empty() || n.feelings.iter().any(|x| x == f))).collect();
    // Every note is for another mood than today's: a note still beats an empty jar.
    if eligible.is_empty() {
        eligible = pool.iter().collect();
    }
    let mut candidates: Vec<&JarNote> = eligible.iter().copied().filter(|n| !state.seen.contains(&n.id)).collect();
    let reset = candidates.is_empty();
    if reset {
        candidates = eligible.iter().copied().filter(|n| Some(&n.id) != state.last_note.as_ref()).collect();
    }
    if candidates.is_empty() {
        candidates = eligible.clone();
    }
    let reset_ids = if reset { eligible.iter().map(|n| n.id.clone()).collect() } else { Vec::new() };
    if let Some(n) = prefer.and_then(|id| candidates.iter().find(|n| n.id == id)) {
        return Ok(Some(Chosen { id: n.id.clone(), theme: n.theme.clone(), reset_ids, fresh: false }));
    }
    let mut best: Option<(f64, &JarNote)> = None;
    for n in candidates {
        let mut score = random_unit()? * 4.0;
        if feeling.is_some_and(|f| n.feelings.iter().any(|x| x == f)) {
            score += 4.0;
        }
        if n.feelings.is_empty() {
            score += 1.0;
        }
        if state.recent.first() == Some(&n.theme) {
            score -= 3.0;
        }
        if energy <= 1 && n.short {
            score += 2.0;
        }
        if best.as_ref().is_none_or(|(s, _)| score > *s) {
            best = Some((score, n));
        }
    }
    let n = best.expect("candidates aren't empty").1;
    Ok(Some(Chosen { id: n.id.clone(), theme: n.theme.clone(), reset_ids, fresh: false }))
}

/// The state, pruned to the notes still in the jar (bounded: a deleted note leaves no trace).
fn state(p: &ilov3u_store::Provider, pool: &[JarNote]) -> Result<JarState> {
    let mut s: JarState = load_or(p, "jar")?;
    let live: HashSet<&str> = pool.iter().map(|n| n.id.as_str()).collect();
    s.seen.retain(|id| live.contains(id.as_str()));
    s.ever.retain(|id| live.contains(id.as_str()));
    s.pulls.retain(|x| live.contains(x.note_id.as_str()));
    if s.last_note.as_ref().is_some_and(|id| !live.contains(id.as_str())) {
        s.last_note = None;
    }
    Ok(s)
}

/// What the next pull would bring, without taking it: `{ noteId, fresh, revisited }`.
pub fn peek(p: &ilov3u_store::Provider, me: &Identity, feeling: Option<&str>, energy: u8) -> Result<Option<Value>> {
    let (pool, fresh) = pool(p, me)?;
    let s = state(p, &pool)?;
    Ok(choose(&s, &pool, &fresh, feeling, energy, None)?.map(|c| json!({ "noteId": c.id, "fresh": c.fresh, "revisited": s.ever.contains(&c.id) })))
}

/// The jar at a glance: notes in it, notes never drawn (the red heart), pulls so far, today's.
pub fn summary(p: &ilov3u_store::Provider, me: &Identity, day: &str) -> Result<Value> {
    let (pool, fresh) = pool(p, me)?;
    let s = state(p, &pool)?;
    let daily = s.daily.as_ref().filter(|(d, _)| d == day).and_then(|(_, id)| s.pulls.iter().find(|x| &x.id == id));
    Ok(json!({ "total": pool.len(), "fresh": fresh.len(), "pulled": s.revision, "daily": daily, "last": s.pulls.last() }))
}

/// Takes a note out of the jar. `request_id` makes it idempotent (the same id returns the same
/// pull). A note's first draw sends its opened mark (`send_opened`, which returns the new item's
/// id) and tells the server. None when the jar is empty.
pub fn pull(
    p: &ilov3u_store::Provider,
    me: &Identity,
    request_id: &str,
    day: &str,
    feeling: Option<&str>,
    energy: u8,
    prefer: Option<&str>,
    send_opened: impl FnOnce(&str) -> Result<Option<String>>,
) -> Result<Option<(JarPull, Option<String>)>> {
    if request_id.is_empty() || request_id.len() > 64 || day.len() != 10 {
        return Err(CoreError::Format("a pull needs its id and the day".into()));
    }
    let (pool, fresh) = pool(p, me)?;
    let mut s = state(p, &pool)?;
    if let Some(done) = s.pulls.iter().find(|x| x.id == request_id) {
        return Ok(Some((done.clone(), None)));
    }
    let Some(chosen) = choose(&s, &pool, &fresh, feeling, energy, prefer)? else { return Ok(None) };
    let revisited = s.ever.contains(&chosen.id);
    s.revision += 1;
    let record = JarPull {
        id: request_id.into(),
        note_id: chosen.id.clone(),
        day: day.into(),
        at: now(),
        ordinal: s.revision,
        saved: false,
        revisited,
        fresh: chosen.fresh,
    };
    s.seen.retain(|id| !chosen.reset_ids.contains(id));
    s.seen.push(chosen.id.clone());
    if !revisited {
        s.ever.push(chosen.id.clone());
    }
    s.recent.insert(0, chosen.theme.clone());
    s.recent.truncate(4);
    s.last_note = Some(chosen.id.clone());
    if s.daily.as_ref().is_none_or(|(d, _)| d != day) {
        s.daily = Some((day.into(), request_id.into()));
    }
    s.pulls.push(record.clone());
    while s.pulls.len() > JAR_HISTORY_MAX {
        // The oldest pull not kept goes first; kept ones only once every pull is kept.
        let at = s.pulls.iter().position(|x| !x.saved).unwrap_or(0);
        s.pulls.remove(at);
    }
    save(p, "jar", &s)?;
    let mut opened = None;
    if chosen.fresh {
        opened = send_opened(&chosen.id)?;
        queue(p, "POST", format!("/jars/pulls/{}", chosen.id), None, Purpose::Plain)?;
    }
    Ok(Some((record, opened)))
}

/// The history of pulls, newest first, a page at a time (before an ordinal; kept ones only).
pub fn history(p: &ilov3u_store::Provider, me: &Identity, before: Option<u32>, saved_only: bool) -> Result<Value> {
    let (pool, _) = pool(p, me)?;
    let s = state(p, &pool)?;
    let mut list: Vec<&JarPull> = s.pulls.iter().rev().filter(|x| before.is_none_or(|b| x.ordinal < b) && (!saved_only || x.saved)).collect();
    let more = list.len() > JAR_PAGE;
    list.truncate(JAR_PAGE);
    let next = if more { list.last().map(|x| x.ordinal) } else { None };
    Ok(json!({ "items": list, "next": next }))
}

/// Keeps a pull (or lets it go).
pub fn keep(p: &ilov3u_store::Provider, pull_id: &str, saved: bool) -> Result<Option<JarPull>> {
    let mut s: JarState = load_or(p, "jar")?;
    let Some(x) = s.pulls.iter_mut().find(|x| x.id == pull_id) else { return Ok(None) };
    x.saved = saved;
    let out = x.clone();
    save(p, "jar", &s)?;
    Ok(Some(out))
}

/// The longest note text the Notes widget gets (it shows a few lines; the app has the rest).
const WIDGET_TEXT_MAX: usize = 1200;

/// The newest note or letter one side wrote, for the Notes widget (`mine`: this person's own,
/// else the partner's): `{ id, kind, title, text, truncated, at, opened, openedAt, reaction }`,
/// where `opened` and `reaction` are the other side's marks on it. With locked notifications on,
/// only `{ id, at, opened }`: no words.
pub fn latest_note(p: &ilov3u_store::Provider, mine: bool, locked: bool) -> Result<Option<Value>> {
    let all = records_of(p, &[NOTE, LETTER, OPENED, REACTION])?;
    let at = |r: &ItemRecord| r.visible_at.map_or(r.created_at, |v| v.max(r.created_at));
    let Some(r) = all
        .iter()
        .filter(|r| r.state == ItemState::Open && r.mine == mine && matches!(r.kind.as_deref(), Some("note") | Some("letter")))
        .max_by_key(|r| (at(r), r.created_at))
    else {
        return Ok(None);
    };
    let mark = |kind: &str| all.iter().find(|c| alive(c) && c.mine != mine && c.kind.as_deref() == Some(kind) && parent_of(c).as_deref() == Some(r.id.as_str()));
    let opened = mark(OPENED);
    if locked {
        return Ok(Some(json!({ "id": r.id, "at": at(r), "opened": opened.is_some() })));
    }
    let b = body(r);
    let text = b.get("text").and_then(Value::as_str).unwrap_or("").trim();
    let truncated = text.chars().count() > WIDGET_TEXT_MAX;
    let text: String = if truncated { text.chars().take(WIDGET_TEXT_MAX).collect::<String>().trim_end().to_owned() + "…" } else { text.to_owned() };
    let title = b.get("title").and_then(Value::as_str).map(str::trim).filter(|t| !t.is_empty());
    let reaction = mark(REACTION).and_then(|c| body(c).get("reaction").and_then(Value::as_str).map(str::to_owned));
    Ok(Some(json!({
        "id": r.id,
        "kind": r.kind,
        "title": title,
        "text": text,
        "truncated": truncated,
        "at": at(r),
        "opened": opened.is_some(),
        "openedAt": opened.map(|c| c.created_at),
        "reaction": reaction,
    })))
}

/// Forgets the jar's memory (signing out).
pub fn forget_jar(p: &ilov3u_store::Provider) -> Result<()> {
    forget(p, "jar")
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_games_part_is_quiet_never_news_and_checked() {
        assert!(is_quiet_kind(Some(PLAY)));
        assert!(is_not_news(Some(PLAY)));
        assert!(check_play(&json!({ "game": "meet-in-the-middle", "part": "word", "text": "lantern" })).is_ok());
        // Request 503: the Us page's milestones and the screens to draw on.
        assert!(check_milestone(&json!({ "title": "first hug", "date": "2024-02-14", "charm": "heart", "setAt": 1 })).is_ok());
        assert!(check_milestone(&json!({ "title": "", "date": "2024-02-14" })).is_err());
        assert!(check_milestone(&json!({ "title": "x", "date": "soon" })).is_err());
        assert!(check_screen(&json!({ "which": "home" })).is_ok() && check_screen(&json!({ "which": "watch" })).is_err());
        assert!(is_not_news(Some(SCREEN_WISH)) && !UNREAD_KINDS.contains(&SCREEN_WISH) && asks_for_push(Some(SCREEN_WISH), &Value::Null));
        assert!(is_quiet_kind(Some(MILESTONE)) && is_not_news(Some(SCREEN)) && !asks_for_push(Some(SCREEN), &Value::Null));
        // Request 525: the profile's name.
        let title = |text: &str| check_us_title(&json!({ "text": text, "font": "flourish", "colour": "#c43c6a", "effect": "foil", "setAt": 1_798_300_000 }));
        assert!(title("us two ♡").is_ok() && title(&"é".repeat(24)).is_ok() && title(&"x".repeat(25)).is_err() && title("").is_ok());
        assert!(check_us_title(&json!({ "cleared": true, "setAt": 1 })).is_ok() && check_us_title(&json!({ "cleared": true })).is_err());
        // Request 597: the page's look goes with it, checked by the web (src/lib/pageLook.js).
        assert!(check_us_title(&json!({ "text": "us", "scene": "snow", "wear": { "me": { "ring": "bow" }, "you": null }, "setAt": 1 })).is_ok());
        assert!(!asks_for_push(Some(US_TITLE), &Value::Null) && is_not_news(Some(US_TITLE)));
        // Round 7: the couple's pet and its care.
        let pet = |species: &str, name: &str| check_pet(&json!({ "species": species, "breed": "corgi", "name": name, "collar": "red", "setAt": 1 }));
        assert!(pet("dog", "biscuit").is_ok() && pet("cat", "é♡").is_ok());
        assert!(pet("bird", "biscuit").is_err() && pet("dog", "").is_err() && pet("dog", &"x".repeat(13)).is_err());
        let id = "0f8fad5b-d9cb-469f-a165-70867728950e";
        assert!(check_pet_care(&json!({ "pet": id, "fed": 1, "called": 2, "name": { "text": "bun", "at": 2 }, "collar": { "key": "blue", "at": 2 }, "setAt": 3 })).is_ok());
        assert!(check_pet_care(&json!({ "pet": id, "setAt": 3 })).is_ok() && check_pet_care(&json!({ "setAt": 3 })).is_err());
        assert!(check_pet_care(&json!({ "pet": id, "fed": "now", "setAt": 3 })).is_err() && check_pet_care(&json!({ "pet": id, "fed": 1 })).is_err());
        let fix = |days: Value| check_streak_fix(&json!({ "days": days, "setAt": 1 }));
        assert!(fix(json!(["2026-12-27"])).is_ok() && fix(json!([])).is_err() && fix(json!(["sunday"])).is_err());
        assert!(fix(json!(["2026-12-24", "2026-12-25", "2026-12-26", "2026-12-27"])).is_err());
        // The day's question: it tells the partner, and the widgets never show it.
        let answer = |day: &str, text: &str| check_day_answer(&json!({ "day": day, "question": "q-012", "text": text, "setAt": 1 }));
        assert!(answer("2026-12-30", "the lake ♡").is_ok() && answer("2026-12-30", &"é".repeat(500)).is_ok());
        assert!(answer("soon", "x").is_err() && answer("2026-12-30", "").is_err() && answer("2026-12-30", &"x".repeat(501)).is_err());
        assert!(asks_for_push(Some(DAY_ANSWER), &Value::Null) && is_not_news(Some(DAY_ANSWER)) && !UNREAD_KINDS.contains(&DAY_ANSWER));
        // Round 14: the question game. Its answers are quiet; only the bell tells the partner, and a bell holds no word of them.
        let ask = |body: Value| check_ask(&body);
        assert!(ask(json!({ "question": "ml-0012", "pick": "you", "setAt": 1 })).is_ok() && ask(json!({ "question": "tt-0012", "pick": "a", "text": "because", "setAt": 1 })).is_ok());
        assert!(ask(json!({ "question": "dp-0012", "text": "é".repeat(500), "setAt": 1 })).is_ok() && ask(json!({ "question": "dp-0012", "pick": "said", "setAt": 1 })).is_ok());
        assert!(ask(json!({ "question": "dp-0012", "text": "x".repeat(501), "setAt": 1 })).is_err() && ask(json!({ "question": "dp-0012", "text": "", "setAt": 1 })).is_err());
        assert!(ask(json!({ "question": "ml-0012", "pick": "me", "setAt": 1 })).is_err() && ask(json!({ "question": "ml-0012", "pick": 1, "setAt": 1 })).is_err());
        assert!(ask(json!({ "question": "ml-0012", "setAt": 1 })).is_err() && ask(json!({ "pick": "i", "setAt": 1 })).is_err() && ask(json!({ "question": "ml-0012", "pick": "i" })).is_err());
        let bell = json!({ "tell": { "n": 6, "open": false }, "setAt": 1 });
        assert!(check_ask(&bell).is_ok() && ask(json!({ "tell": { "n": 50, "open": true }, "setAt": 1 })).is_ok());
        for bad in [json!({ "n": 0, "open": false }), json!({ "n": 51, "open": false }), json!({ "n": 6 }), json!({ "n": "6", "open": false }), Value::Null] {
            assert!(ask(json!({ "tell": bad.clone(), "setAt": 1 })).is_err(), "{bad}");
        }
        assert!(ask(json!({ "tell": { "n": 6, "open": false }, "text": "the lake", "setAt": 1 })).is_err());
        assert!(ask(json!({ "question": "ml-0012", "pick": "i", "tell": { "n": 6, "open": false }, "setAt": 1 })).is_err());
        assert!(ask(json!({ "tell": { "n": 6, "open": false, "about": "the lake" }, "setAt": 1 })).is_err() && ask(json!({ "tell": { "n": 6, "open": false }, "about": "the lake", "setAt": 1 })).is_err());
        assert!(asks_for_push(Some(ASK), &bell) && !asks_for_push(Some(ASK), &json!({ "question": "ml-0012", "pick": "i", "setAt": 1 })) && !asks_for_push(Some(ASK), &Value::Null));
        assert!(is_quiet_kind(Some(ASK)) && is_not_news(Some(ASK)) && !UNREAD_KINDS.contains(&ASK) && KNOWS.contains(&"ask"));
        assert!([PET, PET_CARE, STREAK_FIX].iter().all(|k| !asks_for_push(Some(k), &Value::Null) && is_not_news(Some(k)) && !UNREAD_KINDS.contains(k)));
        assert!(check_play(&json!({ "game": "doodle-post", "part": "drawing", "strokes": [[1, 2, 3]] })).is_ok());
        assert!(check_play(&json!({ "game": "Doodle Post", "part": "drawing" })).is_err());
        assert!(check_play(&json!({ "game": "doodle-post", "part": "photograph" })).is_err());
        // Phase 7b's made things.
        for part in ["bouquet", "outfit", "colour", "photo", "fortune", "quiz", "answers"] {
            assert!(check_play(&json!({ "game": "bouquet-gift", "part": part })).is_ok(), "{part}");
        }
        let photo = "media:0f8fad5b-d9cb-469f-a165-70867728950e";
        assert!(check_play(&json!({ "game": "us-in-pieces", "part": "photo", "media": photo, "text": "us at the lake", "n": 4 })).is_ok());
        for bad in [json!("https://example.com/a.jpg"), json!("media:not-an-id"), json!("media:0f8fad5b-d9cb-469f-a165-70867728950"), json!(7)] {
            assert!(check_play(&json!({ "game": "us-in-pieces", "part": "photo", "media": bad })).is_err(), "{bad}");
        }
        assert!(check_play(&json!({ "game": "whisper-grid", "part": "clue", "text": "x".repeat(201) })).is_err());
        assert!(check_play(&json!({ "game": "doodle-post", "part": "drawing", "strokes": "x".repeat(PLAY_MAX_BYTES) })).is_err());
    }

    fn note(id: &str, feelings: &[&str], short: bool) -> JarNote {
        let feelings: Vec<String> = feelings.iter().map(|f| f.to_string()).collect();
        JarNote { id: id.into(), theme: feelings.first().cloned().unwrap_or_else(|| "love".into()), feelings, short }
    }

    fn ids(list: &[&str]) -> HashSet<String> {
        list.iter().map(|s| s.to_string()).collect()
    }

    /// Draws `n` times the way `pull` updates the state (without a store).
    fn draw(state: &mut JarState, pool: &[JarNote], fresh: &mut HashSet<String>, feeling: Option<&str>) -> String {
        let c = choose(state, pool, fresh, feeling, 2, None).unwrap().unwrap();
        state.seen.retain(|id| !c.reset_ids.contains(id));
        state.seen.push(c.id.clone());
        if !state.ever.contains(&c.id) {
            state.ever.push(c.id.clone());
        }
        state.recent.insert(0, c.theme.clone());
        state.recent.truncate(4);
        state.last_note = Some(c.id.clone());
        fresh.remove(&c.id);
        c.id
    }

    #[test]
    fn notes_never_drawn_come_first_oldest_first() {
        let pool = [note("a", &[], true), note("b", &["sad"], true), note("c", &[], false)];
        let mut fresh = ids(&["a", "b", "c"]);
        let mut s = JarState::default();
        // Fresh notes win over today's feeling: every note gets read once.
        assert_eq!(draw(&mut s, &pool, &mut fresh, Some("happy")), "a");
        assert_eq!(draw(&mut s, &pool, &mut fresh, Some("happy")), "b");
        assert_eq!(draw(&mut s, &pool, &mut fresh, None), "c");
        assert!(fresh.is_empty());
    }

    #[test]
    fn the_rotation_shows_every_note_before_any_twice_and_never_the_same_twice_in_a_row() {
        let pool = [note("a", &[], true), note("b", &[], true), note("c", &[], true)];
        let mut fresh = HashSet::new();
        let mut s = JarState::default();
        for _ in 0..20 {
            let mut round = HashSet::new();
            for _ in 0..pool.len() {
                let before = s.last_note.clone();
                let id = draw(&mut s, &pool, &mut fresh, None);
                assert_ne!(Some(&id), before.as_ref(), "never twice in a row");
                round.insert(id);
            }
            assert_eq!(round.len(), pool.len(), "a whole round before a repeat");
        }
    }

    #[test]
    fn todays_feeling_picks_its_notes_and_a_note_beats_an_empty_jar() {
        let pool = [note("sad-1", &["sad"], true), note("happy-1", &["happy"], true), note("any", &[], true)];
        let mut s = JarState::default();
        let fresh = HashSet::new();
        for _ in 0..30 {
            let c = choose(&s, &pool, &fresh, Some("sad"), 2, None).unwrap().unwrap();
            assert_ne!(c.id, "happy-1", "not a note for another mood");
        }
        // Only other moods' notes: one still comes.
        let only = [note("happy-1", &["happy"], true)];
        assert_eq!(choose(&s, &only, &fresh, Some("sad"), 2, None).unwrap().unwrap().id, "happy-1");
        // `prefer` wins when the rules allow it, not otherwise.
        assert_eq!(choose(&s, &pool, &fresh, Some("sad"), 2, Some("any")).unwrap().unwrap().id, "any");
        s.seen = vec!["sad-1".into()];
        assert_ne!(choose(&s, &pool, &fresh, Some("sad"), 2, Some("sad-1")).unwrap().unwrap().id, "sad-1", "seen this round");
        assert!(choose(&s, &[], &fresh, None, 2, None).unwrap().is_none(), "an empty jar");
    }

    #[test]
    fn reactions_are_a_heart_or_one_emoji() {
        for ok in ["heart", "🥹", "❤️", "👍🏽", " 💜 "] {
            assert!(check_reaction(ok).is_ok(), "{ok}");
        }
        for bad in ["", "  ", "hi", "<3", "heart!", "x🥹", &"🥹".repeat(17)] {
            assert!(check_reaction(bad).is_err(), "{bad}");
        }
    }
}

/// A check-in's shape (phase 5c): its own day, a colour key, energy 0-4, an optional feeling and a
/// short note.
/// A feeling note's shape: what changed, and that part set (a feeling of the 16, a battery of 0-8);
/// the other part may be unset (null or missing). A note says no more than that.
pub fn check_feeling_note(body: &Value) -> Result<()> {
    let feeling_ok = |v: Option<&Value>| match v {
        None | Some(Value::Null) => true,
        Some(Value::String(k)) => crate::feelings::FEELINGS.iter().any(|f| f.key == k),
        _ => false,
    };
    let battery_ok = |v: Option<&Value>| match v {
        None | Some(Value::Null) => true,
        Some(n) => n.as_u64().is_some_and(|n| n <= 8),
    };
    let changed = body.get("changed").and_then(Value::as_str).unwrap_or("");
    let set = |field: &str| body.get(field).is_some_and(|v| !v.is_null());
    let only_known = body.as_object().is_some_and(|o| o.keys().all(|k| ["feeling", "battery", "changed", "setAt"].contains(&k.as_str())));
    let shape = match changed {
        "feeling" => set("feeling"),
        "battery" => set("battery"),
        _ => false,
    };
    if !shape || !only_known || !feeling_ok(body.get("feeling")) || !battery_ok(body.get("battery")) || body.get("setAt").is_some_and(|t| !t.is_number()) {
        return Err(CoreError::Format("a feeling note says what changed: a feeling of the sixteen, or a battery of 0 to 8".into()));
    }
    Ok(())
}

pub fn check_mood(body: &Value) -> Result<()> {
    let bad = |what: &str| Err(CoreError::Format(format!("a check-in's {what}")));
    let day = body.get("day").and_then(Value::as_str).unwrap_or("");
    if crate::stats::day_number(day).is_none() || day.len() != 10 {
        return bad("day");
    }
    if !body.get("mood").and_then(Value::as_str).is_some_and(|m| !m.is_empty() && m.len() <= 40) {
        return bad("colour");
    }
    if !body.get("energy").and_then(Value::as_u64).is_some_and(|e| e <= 4) {
        return bad("energy");
    }
    if body.get("feeling").is_some_and(|f| !f.is_null() && !f.as_str().is_some_and(|f| f.len() <= 40)) {
        return bad("feeling");
    }
    if body.get("note").is_some_and(|n| !n.is_null() && !n.as_str().is_some_and(|n| n.chars().count() <= 280)) {
        return bad("note");
    }
    Ok(())
}

/// Distance on or off: `{ "on": bool, "setAt" }`.
pub fn check_distance(body: &Value) -> Result<()> {
    match body.get("on") {
        Some(Value::Bool(_)) => Ok(()),
        _ => Err(CoreError::Format("distance's on or off".into())),
    }
}

/// A status is an object of settings.
pub fn check_status(body: &Value) -> Result<()> {
    if body.is_object() { Ok(()) } else { Err(CoreError::Format("a status".into())) }
}

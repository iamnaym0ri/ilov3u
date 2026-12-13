//! How an opened item reads as a notification (ENCRYPTION.md §6): its title, words, sound,
//! category (the buttons the app registers), thread and bundled picture. The server never words a
//! content push (it can't read one): it sends the neutral fallback, and the notification service
//! extension replaces it with this, through [`crate::Engine::handle_push`].
//!
//! With locked notifications on (ENCRYPTION.md decision 5) every item reads as the fallback.

use serde_json::Value;

use crate::signals::SIGNALS;

/// What every content push says until the phone has opened it, and what it keeps saying when it
/// can't (or, with locked notifications, mustn't).
pub const FALLBACK: &str = "something new ♡";
/// The longest words a notification carries (iOS shows a few lines anyway).
const WORDS_MAX: usize = 400;

/// One signal's words (signals.rs, generated from shared/taps.js).
pub(crate) struct Signal {
    pub key: &'static str,
    pub kaomoji: &'static str,
    pub push: &'static str,
    pub note: &'static str,
    pub sound: &'static str,
    pub back_push: &'static str,
    pub back_note: &'static str,
    pub respond_push: &'static str,
}

/// A notification as the extension shows it.
#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct Presentation {
    pub title: Option<String>,
    pub body: String,
    /// A sound file in the app (ios/App/App/Sounds), or `None` for the default sound.
    pub sound: Option<String>,
    pub category: Option<String>,
    pub thread: Option<String>,
    /// `envelope` or `jar`, bundled in the extension; or `thumb` (phase 5a): the item's first
    /// thumbnail, which the extension downloads and opens on its own (never the full file).
    pub picture: Option<String>,
}

impl Presentation {
    /// The neutral notification.
    pub fn fallback() -> Self {
        Presentation { body: FALLBACK.into(), ..Presentation::default() }
    }
}

fn text_of(body: &Value, field: &str) -> Option<String> {
    body.get(field).and_then(Value::as_str).map(str::trim).filter(|t| !t.is_empty()).map(|t| {
        if t.chars().count() > WORDS_MAX {
            format!("{}…", t.chars().take(WORDS_MAX).collect::<String>().trim_end())
        } else {
            t.to_owned()
        }
    })
}

fn signal(key: &str) -> Option<&'static Signal> {
    SIGNALS.iter().find(|s| s.key == key)
}

/// A signal's notification: fresh ("… sent you a big hug 🫂"), sent back ("… hugged you back 🫂")
/// or answering another ("… responded with a long hug 🫂"), the same words whoever sends it.
fn signal_presentation(s: &Signal, answers: Option<&str>, from: &str) -> Presentation {
    let back = answers == Some(s.key);
    let responds = answers.is_some_and(|a| a != s.key && signal(a).is_some());
    let push = if back && !s.back_push.is_empty() {
        s.back_push
    } else if responds && !s.respond_push.is_empty() {
        s.respond_push
    } else {
        s.push
    };
    let note = if back && !s.back_note.is_empty() { s.back_note } else { s.note };
    Presentation {
        title: Some(push.replace("{from}", from)),
        body: format!("{}  {}", s.kaomoji, note),
        sound: Some(format!("SignalsWidget-{}.caf", s.sound)),
        // An answer is answered no further: no buttons. ♡ has just "Send one back"; every other
        // signal also offers itself straight back.
        category: Some(match (answers.is_some(), s.key) {
            (true, _) => String::new(),
            (false, "thinking") => "TAP".into(),
            (false, key) => format!("TAP_{}", key.to_uppercase()),
        }),
        thread: Some("chat".into()),
        picture: None,
    }
}

/// A signal the two of them named (phase 5a): its words travel inside the item.
fn named_signal_presentation(body: &Value, from: &str) -> Option<Presentation> {
    let name = text_of(body, "name")?;
    let emoji = text_of(body, "emoji").unwrap_or_else(|| "♡".into());
    let sound = body.get("sound").and_then(Value::as_str).filter(|s| crate::items::SIGNAL_SOUNDS.contains(s)).unwrap_or("thinking");
    Some(Presentation {
        title: Some(format!("{from} sent you {name} {emoji}")),
        body: format!("{emoji}  just for you"),
        sound: Some(format!("SignalsWidget-{sound}.caf")),
        // A named signal has no buttons of its own.
        category: Some(String::new()),
        thread: Some("chat".into()),
        picture: None,
    })
}

/// A chat message's words (phase 5a): its text, or what it holds; a spoiler or a photo sent to be
/// seen once never shows its words or its picture.
fn chat_words(body: &Value, view_once: bool) -> (String, bool) {
    let kind = body.get("type").and_then(Value::as_str).unwrap_or("text");
    let spoiler = body.get("spoiler") == Some(&Value::Bool(true));
    let caption_hidden = spoiler || body.get("spoilerCaption") == Some(&Value::Bool(true));
    let album = body.get("album").and_then(Value::as_array).map_or(0, Vec::len);
    let videos = body.get("album").and_then(Value::as_array).map_or(0, |a| a.iter().filter(|x| x.get("type").and_then(Value::as_str) == Some("video")).count());
    let words = match kind {
        "image" if view_once => "📷 a photo to see once".to_owned(),
        "image" => {
            let what = match (album, videos) {
                (0 | 1, 1) => "🎞 a video".to_owned(),
                (0 | 1, _) => "📷 a photo".to_owned(),
                (n, 0) => format!("📷 {n} photos"),
                (n, _) => format!("📷 {n} photos and videos"),
            };
            match text_of(body, "text").filter(|_| !caption_hidden) {
                Some(caption) => format!("{what}: {caption}"),
                None if spoiler => format!("{what} (a spoiler)"),
                None => what,
            }
        }
        "gif" => "a GIF".into(),
        "sticker" => "a sticker".into(),
        "voice" => "🎤 a voice note".into(),
        "song" => "🎵 a song for you".into(),
        _ if spoiler => "🙈 a spoiler: open it to see".into(),
        _ => text_of(body, "text").unwrap_or_else(|| FALLBACK.into()),
    };
    // Only a plain photo (not a spoiler, not to be seen once) shows its thumbnail.
    (words, kind == "image" && !spoiler && !view_once)
}

/// An item's notification. `kind` and `body` are the opened item's; `from` is the partner's name
/// (or "your partner"); `locked`: locked notifications are on.
pub fn present(kind: Option<&str>, body: &Value, from: &str, locked: bool) -> Presentation {
    present_item(kind, body, false, from, locked)
}

/// As [`present`], knowing whether the item is to be seen once (a chat photo's words then never
/// say more than that).
pub fn present_item(kind: Option<&str>, body: &Value, view_once: bool, from: &str, locked: bool) -> Presentation {
    if locked {
        return Presentation::fallback();
    }
    let from = if from.trim().is_empty() { "your partner" } else { from.trim() };
    match kind {
        Some("signal") => match body.get("signal").and_then(Value::as_str).and_then(signal) {
            Some(s) => signal_presentation(s, body.get("answers").and_then(Value::as_str), from),
            None => named_signal_presentation(body, from).unwrap_or_else(Presentation::fallback),
        },
        Some("chat") => {
            let (words, thumb) = chat_words(body, view_once);
            Presentation {
                title: Some(from.to_owned()),
                body: words,
                sound: Some("chat.caf".into()),
                category: Some("CHAT".into()),
                thread: Some("chat".into()),
                picture: thumb.then(|| "thumb".to_owned()),
            }
        }
        Some("note") => Presentation {
            title: Some(text_of(body, "title").unwrap_or_else(|| "a little note ♡".into())),
            body: text_of(body, "text").unwrap_or_else(|| FALLBACK.into()),
            sound: Some("letter.caf".into()),
            category: Some("NOTE".into()),
            thread: Some("notes".into()),
            picture: Some("envelope".into()),
        },
        Some("letter") => Presentation {
            title: Some("a new letter for you ✉".into()),
            body: text_of(body, "title").unwrap_or_else(|| "open it when you're ready ♡".into()),
            sound: Some("letter.caf".into()),
            category: Some("LETTER".into()),
            thread: Some("letters".into()),
            picture: Some("envelope".into()),
        },
        Some("meeting") => Presentation {
            title: Some(format!("{from} set the next time you meet")),
            body: "it's on the countdown now ♡".into(),
            sound: None,
            category: None,
            thread: Some("dates".into()),
            picture: None,
        },
        // Phase 5b: a change to the shrine, told to the partner (the parts themselves ask for no push).
        Some("shrine_notice") => Presentation {
            title: Some(format!("{from} decorated your shrine ♡")),
            body: match body.get("part").and_then(Value::as_str) {
                Some("hero") if body.get("action").and_then(Value::as_str) == Some("cleared") => "the hero photo came down".into(),
                Some("hero") => "there's a new hero photo".into(),
                Some("pin") if body.get("action").and_then(Value::as_str) == Some("removed") => "a pin came off the board".into(),
                Some("pin") => "something new on the pinboard".into(),
                Some("song") => "a new song is playing".into(),
                Some("look") => "a whole new look".into(),
                Some("bio") => "the bio has new words".into(),
                _ => "come and see ♡".into(),
            },
            sound: Some("chat.caf".into()),
            category: Some("SHRINE".into()),
            thread: Some("shrine".into()),
            picture: None,
        },
        // 2l: a letter's opened mark, on its writer's phone (a note's or a jar note's never pushes).
        Some("opened") if body.get("of").and_then(Value::as_str) == Some("letter") => {
            let (title, words) = pick(&OPENED_LINES, body.get("parent").and_then(Value::as_str).unwrap_or(""));
            Presentation {
                title: Some(title.replace("{name}", from)),
                body: words.replace("{name}", from),
                sound: Some("letter.caf".into()),
                category: Some("OPENED".into()),
                thread: Some("letters".into()),
                picture: None,
            }
        }
        Some("jar") => Presentation {
            title: Some("new notes in the jar".into()),
            body: "pull one when you need it ♡".into(),
            sound: Some("jar.caf".into()),
            category: Some("JAR".into()),
            thread: Some("jar".into()),
            picture: Some("jar".into()),
        },
        _ => Presentation::fallback(),
    }
}

// ---------- 2l: receipts and deliveries (docs/design/copy-notes-letters.md) ----------

/// A letter the reader opened (to its writer): title, words. `{name}` is the partner.
const OPENED_LINES: [(&str, &str); 3] = [
    ("{name} opened it ✉", "the seal's broken. your words are with them now"),
    ("letter opened ♡", "{name} just broke the seal on your letter"),
    ("it's been read ✧", "{name} opened your letter. somewhere, someone is smiling"),
];
/// A scheduled note that just went out (to its writer).
const DELIVERED_NOTE_LINES: [(&str, &str); 3] = [
    ("your note arrived ✧", "the little ticket you scheduled just reached {name}"),
    ("right on time ♡", "{name} just got the note you wrote earlier"),
    ("delivered ✉", "your scheduled note found its way to {name}"),
];
/// A dated letter whose day came (to its writer).
const DELIVERED_LETTER_LINES: [(&str, &str); 3] = [
    ("it's unsealed ✉", "the letter you dated is open for {name} now"),
    ("today's the day ♡", "{name} can open your letter now"),
    ("letter unlocked ✧", "the wait is over. your letter is with {name}"),
];

/// One of a type's lines, the same for the same item every time (its id picks it), so a
/// notification that's shown again reads the same. Different items spread over the variants.
fn pick<'a>(lines: &'a [(&'a str, &'a str); 3], seed: &str) -> (&'a str, &'a str) {
    let mut h: u32 = 2_166_136_261;
    for b in seed.bytes() {
        h = (h ^ u32::from(b)).wrapping_mul(16_777_619);
    }
    lines[(h % 3) as usize]
}

/// The writer's own held item just went out (2l): the server tells the writer's devices with
/// `delivered` once it releases a scheduled note or a dated letter, and this words it. `id` picks
/// the variant. Anything else, or locked notifications, reads as the fallback.
pub fn present_delivered(kind: Option<&str>, id: &str, partner: &str, locked: bool) -> Presentation {
    if locked {
        return Presentation::fallback();
    }
    let name = if partner.trim().is_empty() { "your partner" } else { partner.trim() };
    let lines = match kind {
        Some("note") => &DELIVERED_NOTE_LINES,
        Some("letter") => &DELIVERED_LETTER_LINES,
        _ => return Presentation::fallback(),
    };
    let (title, words) = pick(lines, id);
    Presentation {
        title: Some(title.replace("{name}", name)),
        body: words.replace("{name}", name),
        sound: Some("letter.caf".into()),
        category: Some("DELIVERED".into()),
        thread: Some(if kind == Some("note") { "notes" } else { "letters" }.into()),
        picture: None,
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn a_shrine_notice_says_what_changed_and_nothing_more() {
        let p = present_item(Some("shrine_notice"), &json!({ "part": "hero", "action": "swapped" }), false, "Sam", false);
        assert_eq!(p.title.as_deref(), Some("Sam decorated your shrine ♡"));
        assert_eq!(p.body, "there's a new hero photo");
        assert_eq!(p.category.as_deref(), Some("SHRINE"));
        assert_eq!(present_item(Some("shrine_notice"), &json!({ "part": "pin", "action": "removed" }), false, "", false).body, "a pin came off the board");
        assert_eq!(present_item(Some("shrine_notice"), &json!({ "part": "hero" }), false, "Sam", true).title, Presentation::fallback().title, "locked: neutral");
    }

    #[test]
    fn signals_read_like_the_app_words_them() {
        let hug = present(Some("signal"), &json!({ "signal": "hug" }), "Sam", false);
        assert_eq!(hug.title.as_deref(), Some("Sam sent you a big hug 🫂"));
        assert_eq!(hug.body, "(っ´▽`)っ  a warm hug");
        assert_eq!(hug.sound.as_deref(), Some("SignalsWidget-hug.caf"));
        assert_eq!(hug.category.as_deref(), Some("TAP_HUG"));
        let back = present(Some("signal"), &json!({ "signal": "hug", "answers": "hug" }), "Sam", false);
        assert_eq!(back.title.as_deref(), Some("Sam hugged you back 🫂"));
        assert_eq!(back.category.as_deref(), Some(""));
        let heart = present(Some("signal"), &json!({ "signal": "thinking" }), "", false);
        assert_eq!(heart.title.as_deref(), Some("your partner is thinking of you ♡"));
        assert_eq!(heart.category.as_deref(), Some("TAP"));
        assert_eq!(present(Some("signal"), &json!({ "signal": "nope" }), "Sam", false), Presentation::fallback());
    }

    #[test]
    fn chat_messages_and_named_signals_read_from_inside_the_item() {
        let text = present(Some("chat"), &json!({ "type": "text", "text": "on my way" }), "Sam", false);
        assert_eq!((text.title.as_deref(), text.body.as_str(), text.picture.as_deref()), (Some("Sam"), "on my way", None));
        let photo = present(Some("chat"), &json!({ "type": "image", "text": "us", "album": [{ "type": "image", "part": 0 }] }), "Sam", false);
        assert_eq!((photo.body.as_str(), photo.picture.as_deref()), ("📷 a photo: us", Some("thumb")));
        let once = present_item(Some("chat"), &json!({ "type": "image", "text": "secret", "album": [{ "type": "image", "part": 0 }] }), true, "Sam", false);
        assert_eq!((once.body.as_str(), once.picture.as_deref()), ("📷 a photo to see once", None));
        let spoiler = present(Some("chat"), &json!({ "type": "text", "text": "the ending", "spoiler": true }), "Sam", false);
        assert!(!spoiler.body.contains("ending"));
        let hidden_caption = present(Some("chat"), &json!({ "type": "image", "text": "boo", "spoilerCaption": true, "album": [{ "type": "image" }, { "type": "image" }] }), "Sam", false);
        assert_eq!(hidden_caption.body, "📷 2 photos");
        assert_eq!(present(Some("chat"), &json!({ "type": "voice", "voice": { "part": 0, "duration": 3.0 } }), "Sam", false).body, "🎤 a voice note");
        assert_eq!(present(Some("chat"), &json!({ "type": "song", "song": { "url": "https://music.apple.com/x" } }), "Sam", false).body, "🎵 a song for you");
        let named = present(Some("signal"), &json!({ "signal": "8b8f…", "name": "boba run", "emoji": "🧋", "sound": "water" }), "Sam", false);
        assert_eq!(named.title.as_deref(), Some("Sam sent you boba run 🧋"));
        assert_eq!(named.sound.as_deref(), Some("SignalsWidget-water.caf"));
        assert_eq!(present(Some("chat"), &json!({ "type": "text", "text": "x" }), "Sam", true), Presentation::fallback());
    }

    #[test]
    fn a_letters_opened_mark_and_a_delivery_read_to_the_writer_in_lowercase() {
        let opened = present(Some("opened"), &json!({ "parent": "abc", "of": "letter" }), "mochi", false);
        assert!(opened.title.as_deref().unwrap().len() <= 24 + 6, "{opened:?}");
        assert!(OPENED_LINES.iter().any(|(t, b)| opened.title.as_deref() == Some(&t.replace("{name}", "mochi")[..]) && opened.body == b.replace("{name}", "mochi")));
        assert_eq!(opened.thread.as_deref(), Some("letters"));
        // The same letter always reads the same; a note's opened mark has no words of its own.
        assert_eq!(present(Some("opened"), &json!({ "parent": "abc", "of": "letter" }), "mochi", false), opened);
        assert_eq!(present(Some("opened"), &json!({ "parent": "abc" }), "mochi", false), Presentation::fallback());
        assert_eq!(present(Some("opened"), &json!({ "parent": "abc", "of": "letter" }), "mochi", true), Presentation::fallback());
        let note = present_delivered(Some("note"), "n1", "mochi", false);
        assert!(note.body.contains("mochi") && note.category.as_deref() == Some("DELIVERED"), "{note:?}");
        let letter = present_delivered(Some("letter"), "l1", "", false);
        assert!(letter.body.contains("your partner"), "{letter:?}");
        assert_eq!(present_delivered(Some("chat"), "c1", "mochi", false), Presentation::fallback());
        assert_eq!(present_delivered(Some("note"), "n1", "mochi", true), Presentation::fallback());
        // The voice: lowercase, no exclamation marks, at most one symbol a line, short enough.
        for (title, words) in OPENED_LINES.iter().chain(DELIVERED_NOTE_LINES.iter()).chain(DELIVERED_LETTER_LINES.iter()) {
            for line in [title, words] {
                let named = line.replace("{name}", "abcdefghij");
                assert_eq!(named, named.to_lowercase(), "{line}");
                assert!(!named.contains('!'), "{line}");
                assert!(named.chars().filter(|c| !c.is_ascii()).count() <= 1, "{line}");
            }
            assert!(title.replace("{name}", "abcdefghij").chars().count() <= 24, "{title}");
            assert!(words.replace("{name}", "abcdefghij").chars().count() <= 90, "{words}");
        }
    }

    #[test]
    fn locked_notifications_and_unknown_kinds_read_as_the_fallback() {
        let chat = present(Some("chat"), &json!({ "text": "on my way" }), "Sam", true);
        assert_eq!(chat, Presentation::fallback());
        assert_eq!(chat.body, "something new ♡");
        assert_eq!(present(Some("mystery"), &json!({}), "Sam", false), Presentation::fallback());
        let note = present(Some("note"), &json!({ "text": "x".repeat(1000) }), "Sam", false);
        assert_eq!(note.picture.as_deref(), Some("envelope"));
        assert_eq!(note.body.chars().count(), WORDS_MAX + 1);
    }
}

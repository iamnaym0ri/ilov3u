//! How an opened item reads as a notification (ENCRYPTION.md §6): its title, words, sound,
//! category (the buttons the app registers), thread and bundled picture. The server never words a
//! content push (it can't read one): it sends the neutral fallback, and the notification service
//! extension replaces it with this, through [`crate::Engine::handle_push`].
//!
//! With locked notifications on (ENCRYPTION.md decision 5) every item reads as the fallback.

use std::collections::BTreeMap;

use serde::{Deserialize, Serialize};
use serde_json::Value;

use crate::feelings::{BATTERY, COMFORTS, FEELINGS};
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

/// A signal's notification: fresh ("… sent you a big hug 🤗"), sent back ("… hugged you back 🤗")
/// or answering another ("… responded with a long hug 🤗"), the same words whoever sends it.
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

// ---------- 2k: feeling notes and comforts (the Us v2 SPEC section 7) ----------

/// The thread every feeling note shares, so they stack under one entry (and the extension clears
/// the older ones).
pub const FEELINGS_THREAD: &str = "feelings";

/// A feeling note: the feeling's line for the sender's battery band (mid with no battery), or the
/// battery's own line when only the battery changed. The title is the name as typed; the body is
/// the line without its leading "{name} is " or "{name}'s ". One that needs care offers its comfort
/// (FEEL_<KEY>); every other is FEELING, with no button. Every one is a normal alert.
fn feeling_presentation(body: &Value, from: &str) -> Option<Presentation> {
    let feeling = body.get("feeling").and_then(Value::as_str).and_then(|k| FEELINGS.iter().find(|f| f.key == k));
    let battery = body.get("battery").and_then(Value::as_u64).filter(|b| *b <= 8).map(|b| b as usize);
    let line = match body.get("changed").and_then(Value::as_str) {
        Some("battery") => BATTERY[battery?].1.replace("{their}", "their"),
        _ => {
            let column = match battery.map(|b| BATTERY[b].0) {
                Some("high") => 0,
                Some("low") => 2,
                _ => 1,
            };
            feeling?.lines[column].to_owned()
        }
    };
    let line = line.replace("{name}", from);
    let words = [format!("{from} is "), format!("{from}'s ")].iter().find_map(|lead| line.strip_prefix(lead.as_str()).map(str::to_owned)).unwrap_or(line);
    Some(Presentation {
        title: Some(from.to_owned()),
        body: words,
        sound: Some("chat.caf".into()),
        category: Some(match feeling.and_then(|f| f.comfort) {
            Some(comfort) => format!("FEEL_{}", comfort.to_uppercase()),
            None => "FEELING".into(),
        }),
        thread: Some(FEELINGS_THREAD.into()),
        picture: None,
    })
}

/// A comfort that arrived: "{name} says i love you ♡", with no buttons of its own.
fn comfort_presentation(body: &Value, from: &str) -> Option<Presentation> {
    let comfort = body.get("comfort").and_then(Value::as_str).and_then(|k| COMFORTS.iter().find(|c| c.key == k))?;
    Some(Presentation {
        title: Some(from.to_owned()),
        body: comfort.arrives.replace("{name}", from),
        sound: Some("SignalsWidget-thinking.caf".into()),
        category: Some(String::new()),
        thread: Some("chat".into()),
        picture: None,
    })
}

/// A chat message's words, its category and whether its thumbnail shows (NOTIFICATIONS.md section
/// 2.1): its text, or what it holds. A spoiler or a photo sent to be seen once never shows its
/// words or its picture. Each kind has its own category, for its line while iOS hides previews
/// (section 2.2; the app registers them, Notifications.swift).
fn chat_words(body: &Value, view_once: bool) -> (String, &'static str, bool) {
    let kind = body.get("type").and_then(Value::as_str).unwrap_or("text");
    let spoiler = body.get("spoiler") == Some(&Value::Bool(true));
    let caption_hidden = spoiler || body.get("spoilerCaption") == Some(&Value::Bool(true));
    let album = body.get("album").and_then(Value::as_array).map_or(0, Vec::len);
    let videos = body.get("album").and_then(Value::as_array).map_or(0, |a| a.iter().filter(|x| x.get("type").and_then(Value::as_str) == Some("video")).count());
    let caption = text_of(body, "text").filter(|_| !caption_hidden);
    let with = |what: String, joiner: &str| match &caption {
        Some(c) => format!("{what}{joiner}{c}"),
        None => what,
    };
    // A love note drawn by hand (src/world/draw): a picture that also carries its strokes. Older
    // phones see it as the photo it also is.
    if kind == "image" && !view_once && !spoiler && body.get("drawing").is_some_and(Value::is_object) {
        // Over this person's own lock or home screen (request 503).
        if body.pointer("/drawing/on").is_some_and(Value::is_string) {
            return (with("drew on your screen ♡".into(), " · "), "CHAT_DRAWING", true);
        }
        return (with("drew you a little love note ♡".into(), " · "), "CHAT_DRAWING", true);
    }
    match kind {
        "image" if view_once => (format!("👀 a view-once {} · opens once", if album <= 1 && videos == 1 { "video" } else { "photo" }), "CHAT_ONCE", false),
        _ if spoiler => ("✧ a spoiler · tap to reveal".into(), "CHAT_SPOILER", false),
        "image" => match (album, videos) {
            (0 | 1, 1) => (caption.map_or_else(|| "🎬 video".into(), |c| format!("🎬 {c}")), "CHAT_VIDEO", true),
            (0 | 1, _) => (caption.map_or_else(|| "📷 photo".into(), |c| format!("📷 {c}")), "CHAT_PHOTO", true),
            (n, v) if v == n => (with(format!("🎬 {n} videos"), " · "), "CHAT_ALBUM", true),
            (n, _) => (with(format!("📷 {n} photos"), " · "), "CHAT_ALBUM", true),
        },
        "gif" => (
            body.get("gif").and_then(|g| text_of(g, "alt")).map_or_else(|| "GIF ✧".into(), |title| format!("GIF · {title}")),
            "CHAT_GIF",
            false,
        ),
        "voice" => {
            let seconds = body.get("voice").and_then(|v| v.get("duration")).and_then(Value::as_f64).filter(|d| d.is_finite() && *d >= 0.5);
            (
                seconds.map_or_else(|| "🎙 voice note".into(), |d| {
                    let d = d.round() as u64;
                    format!("🎙 voice note · {}:{:02}", d / 60, d % 60)
                }),
                "CHAT_VOICE",
                false,
            )
        }
        "sticker" => ("a sticker".into(), "CHAT", false),
        "song" => ("🎵 a song for you".into(), "CHAT", false),
        _ => (text_of(body, "text").unwrap_or_else(|| FALLBACK.into()), "CHAT", false),
    }
}

/// A reply's subtitle (section 2.1): `replying to "{the first 30 characters}…"` of one of this
/// person's own messages.
pub fn reply_subtitle(text: &str) -> Option<String> {
    let text = text.split_whitespace().collect::<Vec<_>>().join(" ");
    if text.is_empty() {
        return None;
    }
    let cut: String = text.chars().take(30).collect();
    Some(if cut.chars().count() < text.chars().count() { format!("replying to \"{}…\"", cut.trim_end()) } else { format!("replying to \"{cut}\"") })
}

/// An item's notification. `kind` and `body` are the opened item's; `from` is the partner's name
/// (or "your partner"); `locked`: locked notifications are on.
pub fn present(kind: Option<&str>, body: &Value, from: &str, locked: bool) -> Presentation {
    present_item(kind, body, false, from, locked)
}

/// As [`present`], knowing whether the item is to be seen once (a chat photo's words then never
/// say more than that).
pub fn present_item(kind: Option<&str>, body: &Value, view_once: bool, from: &str, locked: bool) -> Presentation {
    present_rotating(kind, body, view_once, from, locked, &mut Rotation::default())
}

/// As [`present_item`], keeping which of a type's lines this phone showed last, so the next is
/// never the same (NOTIFICATIONS.md section 0; the extension keeps `rotation` in the store).
pub fn present_rotating(kind: Option<&str>, body: &Value, view_once: bool, from: &str, locked: bool, rotation: &mut Rotation) -> Presentation {
    if locked {
        return Presentation::fallback();
    }
    let from = if from.trim().is_empty() { "your partner" } else { from.trim() };
    match kind {
        // A comfort for the partner's feeling: the "thinking of you" heart in its comfort's words.
        Some("signal") if body.get("comfort").is_some() && body.get("signal").and_then(Value::as_str) == Some("thinking") => {
            comfort_presentation(body, from).unwrap_or_else(|| signal_presentation(signal("thinking").expect("thinking"), None, from))
        }
        Some("feeling_note") => feeling_presentation(body, from).unwrap_or_else(Presentation::fallback),
        Some("signal") => match body.get("signal").and_then(Value::as_str).and_then(signal) {
            Some(s) => signal_presentation(s, body.get("answers").and_then(Value::as_str), from),
            None => named_signal_presentation(body, from).unwrap_or_else(Presentation::fallback),
        },
        Some("chat") => {
            let (words, category, thumb) = chat_words(body, view_once);
            Presentation {
                title: Some(from.to_owned()),
                body: words,
                sound: Some("chat.caf".into()),
                category: Some(category.into()),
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
        // request 568: the wish for their wallpaper; a tap opens the sheet it's given with.
        Some("screen_wish") => Presentation {
            title: Some("your wallpaper ♡".into()),
            body: format!("{from} would love to draw on your wallpaper ♡"),
            sound: Some("chat.caf".into()),
            category: None,
            thread: Some("screens".into()),
            picture: None,
        },
        // Round 7: an answer to the day's question. Never a word of it: it opens once both have answered.
        Some("day_answer") => Presentation {
            title: Some("the daily question ♡".into()),
            body: format!("{from} answered"),
            sound: Some("letter.caf".into()),
            category: None,
            thread: Some("question".into()),
            picture: None,
        },
        // Round 14: the question game's bell, after a sitting. How many, never a word of a question or an answer.
        Some("ask") => {
            let tell = body.get("tell");
            let n = tell.and_then(|t| t.get("n")).and_then(Value::as_u64).unwrap_or(1);
            let open = tell.and_then(|t| t.get("open")).and_then(Value::as_bool) == Some(true);
            Presentation {
                title: Some("questions for you two ♡".into()),
                body: match (open, n) {
                    (true, _) => format!("{from} answered too. see what you both said"),
                    (false, 1) => format!("{from} answered a question. your turn"),
                    (false, n) => format!("{from} answered {n} questions. your turn"),
                },
                sound: Some("letter.caf".into()),
                category: None,
                thread: Some("ask".into()),
                picture: None,
            }
        }
        // A change to the shrine, told to the partner (the parts themselves ask for no push): the
        // NOTIFICATIONS.md section 1 line for its type, or for a batch of them.
        Some("shrine_notice") => shrine_presentation(body, from, rotation),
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
        // The jar's one push is its reminder (request 519): never a word of the note.
        Some("jar") => Presentation {
            title: Some("new notes in the jar".into()),
            body: JAR_LINES[rotation.pick("jar", &body.to_string(), JAR_LINES.len())].into(),
            sound: Some("jar.caf".into()),
            category: Some("JAR".into()),
            thread: Some("jar".into()),
            picture: Some("jar".into()),
        },
        _ => Presentation::fallback(),
    }
}

/// The jar's reminder.
const JAR_LINES: [&str; 3] = [
    "a little note is waiting in your jar, whenever you feel like one",
    "your jar has something for you. no hurry",
    "a folded note is still in your jar ♡",
];

// ---------- 2k: the shrine's notices (NOTIFICATIONS.md section 1) ----------

/// Which of a type's lines this phone showed last, by type ("shrine:photo"…).
#[derive(Debug, Default, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct Rotation(BTreeMap<String, u8>);

impl Rotation {
    /// One of `n` lines for `kind`: the seed's, unless it's the one shown last time, then one of
    /// the others (still from the seed).
    fn pick(&mut self, kind: &str, seed: &str, n: usize) -> usize {
        let h = fnv(seed) as usize;
        let i = match self.0.get(kind).map(|&last| usize::from(last)) {
            Some(last) if last < n && n > 1 => (last + 1 + h % (n - 1)) % n,
            _ => h % n,
        };
        self.0.insert(kind.to_owned(), i as u8);
        i
    }
}

fn fnv(seed: &str) -> u32 {
    let mut h: u32 = 2_166_136_261;
    for b in seed.bytes() {
        h = (h ^ u32::from(b)).wrapping_mul(16_777_619);
    }
    h
}

/// Each shrine change's three lines, (title, body); `{name}` is the one who decorated. A hint,
/// never the reveal: never the photo, the words, the song or the pin's text.
const SHRINE_LINES: &[(&str, [(&str, &str); 3])] = &[
    ("photo", [
        ("your shrine 👀", "{name} swapped your portrait. they clearly had a favourite in mind"),
        ("a new you ✧", "there's a different photo of you in the frame now. {name} chose it"),
        ("new portrait", "{name} found a photo of you they like even more. go see which"),
    ]),
    ("frame", [
        ("something's different ✧", "{name} reframed you. literally. go see what they picked"),
        ("your shrine 👀", "a new frame went up around your portrait. {name}'s choice"),
        ("fresh frame", "{name} dressed your portrait up a little. can you guess how?"),
    ]),
    ("background", [
        ("new scenery ✧", "{name} changed what's behind you. it feels different in there now"),
        ("your shrine 👀", "the light in your shrine changed. {name} did that"),
        ("redecorated", "{name} gave your shrine a new backdrop. go stand in it for a second ♡"),
    ]),
    ("reasons", [
        ("one more reason ♡", "{name} pinned another reason they love you. just the one. for now"),
        ("a new reason ♡", "{name} thought of a reason and pinned it before they forgot"),
        ("your shrine 👀", "there's a new reason on your board. {name} wrote it about you"),
    ]),
    ("favourites", [
        ("noted ✧", "{name} pinned one of your favourites. did they get it right?"),
        ("they remembered 👀", "{name} remembered something you love and put it on your board"),
        ("a new favourite", "your favourites grew by one. {name} has been paying attention"),
    ]),
    ("amazing", [
        ("it's official ✧", "{name} pinned something you're amazing at. they're not wrong"),
        ("show-off 👀", "a new talent of yours is on the board. {name} noticed"),
        ("you, but amazing", "{name} added to the things you're amazing at. go see which"),
    ]),
    ("says", [
        ("quoted ✧", "{name} pinned something you always say. you know the one"),
        ("your words 👀", "one of your lines is on the board now. {name} wrote it down"),
        ("they were listening", "{name} quoted you in your shrine. hope you meant it"),
    ]),
    ("cheer", [
        ("for a grey day ♡", "{name} added to your cheer-up list. save it for when you need it"),
        ("one more smile ✧", "there's a new way to cheer you up on your board. {name}'s idea"),
        ("your shrine ♡", "{name} thought of something for your bad days and pinned it"),
    ]),
    ("wishlist", [
        ("noted 👀", "{name} pinned something to your wishlist. don't ask, just look"),
        ("taking notes ✧", "your wishlist grew by one. {name} is clearly up to something"),
        ("a little wish", "a new wish went up on your board. {name} put it there"),
    ]),
    ("polaroid", [
        ("new polaroid 📷", "{name} pinned a polaroid to your board. guess the day before you look"),
        ("your shrine 👀", "one more polaroid on your board, courtesy of {name}"),
        ("a little memory ✧", "{name} found a photo worth pinning. it's on your board now"),
    ]),
    ("caption", [
        ("new words ✧", "{name} rewrote the line under your portrait. it's very them"),
        ("your shrine ♡", "there are new words under your portrait. {name} chose them carefully"),
        ("rewritten 👀", "your caption changed. {name} has thoughts about you"),
    ]),
    ("name", [
        ("new look ✧", "{name} restyled your name. it's got a whole new look"),
        ("your name 👀", "your name looks a little different today. {name}'s doing"),
        ("fancy", "{name} wrote your name a new way. very fancy ✧"),
    ]),
    ("song", [
        ("♪ now playing", "{name} picked a song for your shrine. press play when you're ready"),
        ("a new song ♪", "your shrine has a new song. {name} thinks it's yours"),
        ("your shrine ♪", "{name} changed your song. this one's about you, probably"),
    ]),
    ("candle", [
        ("a candle for you 🕯", "{name} lit a candle for you. go see it glow"),
        ("thinking of you 🕯", "{name} lit a candle in your shrine. no reason. just you"),
        ("your shrine 🕯", "someone's thinking of you. {name} just lit a candle"),
    ]),
    ("offering", [
        ("a little offering ✧", "{name} left something on your ledge. small, but it's for you"),
        ("your shrine 👀", "there's something new on your candle ledge. it's from {name}"),
        ("for you ♡", "{name} left you an offering. no spoilers. go see"),
    ]),
    // Request 522: the seven new pins (their `about`), and a coupon used (to the one who gave it).
    ("openwhen", [
        ("your shrine ♡", "{name} left you letters for when you need them"),
        ("your shrine ♡", "{name} sealed something for a certain moment"),
        ("your shrine ♡", "there's an envelope from {name} for you"),
    ]),
    ("countdown", [
        ("your shrine ♡", "{name} started counting the days"),
        ("your shrine ♡", "{name} pinned a day to look forward to"),
        ("your shrine ♡", "something is getting closer, says {name}"),
    ]),
    ("coupons", [
        ("your shrine ♡", "{name} made you a book of love coupons"),
        ("your shrine ♡", "{name} owes you something nice"),
        ("your shrine ♡", "coupons from {name}, good for you only"),
    ]),
    ("places", [
        ("your shrine ♡", "{name} drew a map of your places"),
        ("your shrine ♡", "{name} remembered where it all happened"),
        ("your shrine ♡", "your places, on a map from {name}"),
    ]),
    ("scratch", [
        ("your shrine ♡", "{name} left you a scratch card"),
        ("your shrine ♡", "something is hidden under a silver heart"),
        ("your shrine ♡", "scratch it, says {name}"),
    ]),
    ("strip", [
        ("your shrine ♡", "{name} pinned photos from the booth"),
        ("your shrine ♡", "a strip of photos from {name}"),
        ("your shrine ♡", "{name} hung up some pictures of you two"),
    ]),
    ("drawing", [
        ("your shrine ♡", "{name} drew you something"),
        ("your shrine ♡", "a little drawing from {name}"),
        ("your shrine ♡", "{name} picked up a pencil for you"),
    ]),
    ("coupon", [
        ("your coupons ♡", "{name} used a coupon"),
        ("your coupons ♡", "{name} is cashing in. be ready"),
        ("your coupons ♡", "one coupon less, says {name}"),
    ]),
];

/// What a notice's `gift` is called (request 522): shared/shrine.js OFFERINGS' labels, by key
/// (scripts/test-shrine-notices.mjs keeps the two the same).
const GIFTS: &[(&str, &str)] = &[
    ("flower", "a flower"),
    ("note", "a folded note"),
    ("tea", "a cup of tea"),
    ("cake", "a slice of cake"),
    ("star", "a little star"),
    ("mochi", "a sweet"),
    ("rose", "a rose"),
    ("tulips", "tulips"),
    ("heart", "a heart sticker"),
    ("cherry", "a cherry charm"),
    ("moon", "a moon charm"),
    ("shell", "a shell"),
    ("key", "a little key"),
    ("bow", "a bow"),
    ("crane", "a paper crane"),
    ("fireflies", "a jar of fireflies"),
    ("bunny", "a little bunny"),
    ("globe", "a snow globe"),
    ("cat", "a sleeping cat"),
    ("birds", "two little birds"),
    ("mugs", "two mugs"),
    ("ramen", "a bowl of ramen"),
    ("mixtape", "a mixtape"),
    ("record", "a little gramophone"),
    ("snapshot", "a photo of a good day"),
    ("ticket", "two train tickets"),
    ("book", "a book with a ribbon"),
    ("boat", "a paper boat"),
    ("plant", "a little plant"),
    ("lantern", "a lantern"),
    ("snowflake", "a snowflake"),
    ("pumpkin", "a tiny pumpkin"),
];
/// The candles', which share a key with a gift ("rose").
const CANDLES: &[(&str, &str)] = &[("cream", "a cream candle"), ("lavender", "a lavender candle"), ("rose", "a red candle")];

/// A gift or a candle left with words, and words added to one left earlier: which gift, never the words.
const NOTED_LINES: [&str; 2] = ["{name} left {gift} on your shrine, with a note", "there's a note with {gift} from {name}"];
const NOTE_ADDED: &str = "{name} added a note to {gift}";

/// A gift's or a candle's notice that has a note with it; `None` for any other notice.
fn noted_line(body: &Value, seed: &str, rotation: &mut Rotation) -> Option<String> {
    let text = |field: &str| body.get(field).and_then(Value::as_str);
    let (known, plain) = match text("type")? {
        "offering" => (GIFTS, "a little gift"),
        "candle" => (CANDLES, "a candle"),
        _ => return None,
    };
    let line = if text("action") == Some("noted") {
        NOTE_ADDED
    } else if body.get("noted") == Some(&Value::Bool(true)) {
        NOTED_LINES[rotation.pick("shrine:noted", seed, NOTED_LINES.len())]
    } else {
        return None;
    };
    // One this core has never heard of (a newer app's) is still a gift.
    let gift = text("gift").and_then(|key| known.iter().find(|(k, _)| *k == key)).map_or(plain, |(_, label)| label);
    Some(line.replace("{gift}", gift))
}

/// Whether `t` is one of the shrine's change types (a notice's `type`).
pub(crate) fn is_shrine_type(t: &str) -> bool {
    SHRINE_LINES.iter().any(|(k, _)| *k == t)
}

/// A batch of 2 or more changes: the title, then the body for 2, for 3 to 9 (`{n}`) and for 10 or
/// more. Never what changed: the count is the hint.
const SHRINE_MANY: [(&str, [&str; 3]); 3] = [
    ("your shrine ✧", [
        "{name} spent a while in your shrine… 2 things changed ✧",
        "{name} spent a while in your shrine… {n} things changed ✧",
        "{name} spent ages in your shrine… quite a lot changed ✧",
    ]),
    ("someone's been busy 👀", [
        "{name} has been redecorating. a couple of things are different",
        "{name} has been redecorating. {n} things are different",
        "{name} has been redecorating. a lot is different in there",
    ]),
    ("go look ♡", [
        "{name} made two changes to your shrine. can you spot them both?",
        "{name} made {n} changes to your shrine. can you spot them all?",
        "{name} made lots of changes to your shrine. go take it all in",
    ]),
];

/// A shrine notice: `{ type }` (one of SHRINE_LINES), or `{ count }` for a batch of 2 or more. A
/// notice with neither (an older phone's, a part that came down) keeps the plain 5b words.
fn shrine_presentation(body: &Value, from: &str, rotation: &mut Rotation) -> Presentation {
    let seed = body.get("setAt").map(Value::to_string).unwrap_or_default();
    let noted = noted_line(body, &seed, rotation);
    let (title, words) = match (body.get("count").and_then(Value::as_u64), body.get("type").and_then(Value::as_str).and_then(|t| SHRINE_LINES.iter().find(|(k, _)| *k == t))) {
        (Some(n), _) if n >= 2 => {
            let (title, bodies) = SHRINE_MANY[rotation.pick("shrine:many", &seed, SHRINE_MANY.len())];
            let column = match n {
                2 => 0,
                3..=9 => 1,
                _ => 2,
            };
            (title.to_owned(), bodies[column].replace("{n}", &n.to_string()))
        }
        _ if noted.is_some() => ("your shrine ♡".to_owned(), noted.unwrap_or_default()),
        (_, Some((key, lines))) => {
            let (title, words) = lines[rotation.pick(&format!("shrine:{key}"), &seed, lines.len())];
            (title.to_owned(), words.to_owned())
        }
        _ => (
            format!("{from} decorated your shrine ♡"),
            match body.get("part").and_then(Value::as_str) {
                Some("hero") if body.get("action").and_then(Value::as_str) == Some("cleared") => "the hero photo came down".into(),
                Some("hero") => "there's a new hero photo".into(),
                Some("pin") if body.get("action").and_then(Value::as_str) == Some("removed") => "a pin came off the board".into(),
                Some("pin") => "something new on the pinboard".into(),
                Some("song") => "a new song is playing".into(),
                Some("look") => "a whole new look".into(),
                Some("bio") => "the bio has new words".into(),
                _ => "come and see ♡".into(),
            },
        ),
    };
    Presentation {
        title: Some(title.replace("{name}", from)),
        body: words.replace("{name}", from),
        sound: Some("chat.caf".into()),
        category: Some("SHRINE".into()),
        thread: Some("shrine".into()),
        picture: None,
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
    lines[(fnv(seed) % 3) as usize]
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
    fn a_feeling_note_is_worded_from_the_feeling_and_the_battery_band() {
        let p = present_item(Some("feeling_note"), &json!({ "feeling": "happy", "battery": 7, "changed": "feeling" }), false, "bun", false);
        assert_eq!(p.title.as_deref(), Some("bun"));
        assert_eq!(p.body, "super happy right now and talkative ✧");
        assert_eq!(p.category.as_deref(), Some("FEELING"), "a bright feeling has no button");
        assert_eq!(p.thread.as_deref(), Some(FEELINGS_THREAD));
        let mid = present_item(Some("feeling_note"), &json!({ "feeling": "sad", "battery": null, "changed": "feeling" }), false, "bun", false);
        assert_eq!(mid.body, "feeling a bit down", "no battery: the mid line");
        assert_eq!(mid.category.as_deref(), Some("FEEL_LOVE"), "sad offers i love you");
        let low = present_item(Some("feeling_note"), &json!({ "feeling": "grumpy", "battery": 1, "changed": "feeling" }), false, "bun", false);
        assert_eq!(low.body, "grumpy. approach with snacks");
        assert_eq!(low.category.as_deref(), Some("FEEL_KISS"));
        // Only the battery changed: the battery's own line ("{name}'s " dropped too).
        let battery = present_item(Some("feeling_note"), &json!({ "feeling": "cosy", "battery": 2, "changed": "battery" }), false, "bun", false);
        assert_eq!(battery.body, "battery is running low. quiet cuddles only (˘･_･˘)");
        let full = present_item(Some("feeling_note"), &json!({ "feeling": null, "battery": 8, "changed": "battery" }), false, "bun", false);
        assert_eq!(full.body, "fully charged. talk their ear off ☆");
        assert_eq!(full.category.as_deref(), Some("FEELING"));
        // Every care feeling offers its comfort, the rest none.
        for f in FEELINGS {
            let p = present_item(Some("feeling_note"), &json!({ "feeling": f.key, "changed": "feeling" }), false, "bun", false);
            match f.comfort {
                Some(c) => assert_eq!(p.category, Some(format!("FEEL_{}", c.to_uppercase())), "{}", f.key),
                None => assert_eq!(p.category.as_deref(), Some("FEELING"), "{}", f.key),
            }
            assert!(!p.body.starts_with("bun"), "{}: {}", f.key, p.body);
        }
        // Locked notifications, or a note it can't read: the fallback, and nothing about the feeling.
        assert_eq!(present_item(Some("feeling_note"), &json!({ "feeling": "sad", "changed": "feeling" }), false, "bun", true), Presentation::fallback());
        assert_eq!(present_item(Some("feeling_note"), &json!({ "changed": "feeling" }), false, "bun", false), Presentation::fallback());
    }

    #[test]
    fn a_feeling_note_holds_only_what_changed() {
        use crate::items::check_feeling_note as check;
        assert!(check(&json!({ "feeling": "sad", "battery": 3, "changed": "feeling", "setAt": 1797150268 })).is_ok());
        assert!(check(&json!({ "feeling": null, "battery": 0, "changed": "battery" })).is_ok());
        assert!(check(&json!({ "battery": 5, "changed": "feeling" })).is_err(), "a feeling change needs its feeling");
        assert!(check(&json!({ "feeling": "sad", "changed": "battery" })).is_err(), "a battery change needs its battery");
        assert!(check(&json!({ "feeling": "furious", "changed": "feeling" })).is_err(), "one of the sixteen");
        assert!(check(&json!({ "battery": 9, "changed": "battery" })).is_err(), "0 to 8");
        assert!(check(&json!({ "feeling": "sad", "changed": "feeling", "note": "words" })).is_err(), "nothing else rides along");
        assert!(check(&json!({ "feeling": "sad", "changed": "colour" })).is_err());
        assert!(crate::items::is_not_news(Some("feeling_note")) && crate::items::asks_for_push(Some("feeling_note"), &json!({})));
    }

    #[test]
    fn a_comfort_arrives_in_its_own_words_with_no_buttons() {
        let p = present_item(Some("signal"), &json!({ "signal": "thinking", "comfort": "love" }), false, "mochi", false);
        assert_eq!(p.title.as_deref(), Some("mochi"));
        assert_eq!(p.body, "mochi says i love you ♡");
        assert_eq!(p.category.as_deref(), Some(""));
        let hug = present_item(Some("signal"), &json!({ "signal": "thinking", "comfort": "hug" }), false, "mochi", false);
        assert_eq!(hug.body, "mochi sent you a hug (っ˘ω˘)っ");
        // An unknown comfort is the plain heart.
        let plain = present_item(Some("signal"), &json!({ "signal": "thinking", "comfort": "nope" }), false, "mochi", false);
        assert_eq!(plain.category.as_deref(), Some("TAP"));
    }

    /// Every note and comfort as shared/feelings.js words it (scripts/feeling-words-rs.mjs writes
    /// the cases), worded here the same.
    #[test]
    fn every_feeling_note_and_comfort_reads_as_the_app_words_it() {
        let golden: Value = serde_json::from_str(include_str!("feelings_golden.json")).expect("golden cases");
        let from = golden["from"].as_str().expect("from");
        let cases = golden["cases"].as_array().expect("cases");
        assert_eq!(cases.len(), 16 * 10 + 2 * 9 + 6);
        for case in cases {
            let p = present_item(case["kind"].as_str(), &case["body"], false, from, false);
            assert_eq!(p.title.as_deref(), case["title"].as_str(), "{case}");
            assert_eq!(p.body, case["text"].as_str().expect("text"), "{case}");
            assert_eq!(p.category.as_deref(), case["category"].as_str(), "{case}");
            assert!(crate::check_body(case["kind"].as_str().expect("kind"), &case["body"]).is_ok(), "{case}");
        }
    }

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
    fn a_shrine_change_reads_as_its_types_line_and_never_the_same_twice_in_a_row() {
        let mut rotation = Rotation::default();
        let mut last = None;
        for at in 0..40 {
            let body = json!({ "part": "hero", "action": "swapped", "type": "photo", "setAt": 1_000 + at });
            let p = present_rotating(Some("shrine_notice"), &body, false, "Sam", false, &mut rotation);
            let i = SHRINE_LINES[0].1.iter().position(|(t, b)| p.title.as_deref() == Some(*t) && p.body == b.replace("{name}", "Sam")).expect("one of photo's three");
            assert_ne!(Some(i), last, "the same line twice in a row");
            last = Some(i);
            assert_eq!((p.category.as_deref(), p.thread.as_deref()), (Some("SHRINE"), Some("shrine")));
        }
        // Each type keeps its own: a caption between two photos doesn't reset the photo's.
        let photo = rotation.0["shrine:photo"];
        present_rotating(Some("shrine_notice"), &json!({ "type": "caption", "setAt": 7 }), false, "Sam", false, &mut rotation);
        assert_eq!(rotation.0["shrine:photo"], photo);
        // Every type has three lines, each with the name and none of what was changed (but the heart's).
        for (key, lines) in SHRINE_LINES {
            for (title, body) in lines {
                if *body == "something is hidden under a silver heart" {
                    continue;
                }
                assert!(body.contains("{name}") || title.contains("{name}"), "{key}");
            }
        }
        let caption = present_item(Some("shrine_notice"), &json!({ "type": "caption", "lines": ["our secret words"], "setAt": 3 }), false, "Sam", false);
        assert!(!caption.body.contains("secret") && caption.body.contains("Sam"));
    }

    /// Request 522: the new pins, a used coupon, gifts with a note, and the jar's reminder.
    #[test]
    fn the_new_pins_coupons_and_notes_say_what_they_are_never_their_words() {
        let mut rotation = Rotation::default();
        let mut say = |kind: &str, body: Value| present_rotating(Some(kind), &body, false, "Sam", false, &mut rotation).body;
        for key in crate::items::PIN_KINDS.iter().chain(&["coupon"]) {
            let lines = SHRINE_LINES.iter().find(|(k, _)| k == key).unwrap_or_else(|| panic!("{key} has no lines")).1;
            let mut seen = std::collections::BTreeSet::new();
            for at in 0..30 {
                let body = json!({ "part": "pin", "action": "added", "type": key, "items": ["our secret"], "setAt": at });
                assert!(crate::check_body("shrine_notice", &body).is_ok(), "{key}");
                seen.insert(say("shrine_notice", body));
            }
            assert_eq!(seen, lines.iter().map(|(_, b)| b.replace("{name}", "Sam")).collect(), "{key}");
        }
        let left = |kind: &str, gift: &str, action: &str| json!({ "part": "pin", "action": action, "type": kind, "gift": gift, "noted": true, "text": "our secret", "setAt": 3 });
        assert_eq!(say("shrine_notice", left("offering", "tea", "noted")), "Sam added a note to a cup of tea");
        assert_eq!(say("shrine_notice", left("offering", "rose", "noted")), "Sam added a note to a rose");
        assert_eq!(say("shrine_notice", left("candle", "rose", "noted")), "Sam added a note to a red candle");
        assert_eq!(say("shrine_notice", left("offering", "not-yet", "noted")), "Sam added a note to a little gift");
        let two = [say("shrine_notice", left("candle", "cream", "lit")), say("shrine_notice", left("candle", "cream", "lit"))];
        assert!(two.contains(&"Sam left a cream candle on your shrine, with a note".to_owned()) && two.contains(&"there's a note with a cream candle from Sam".to_owned()), "{two:?}");
        // Without a note, a gift keeps its own lines.
        let plain = say("shrine_notice", json!({ "part": "pin", "action": "left", "type": "offering", "gift": "tea", "setAt": 3 }));
        assert!(!plain.contains("tea") && !plain.contains("note"), "{plain}");
        let jar: std::collections::BTreeSet<_> = (0..20).map(|_| say("jar", json!({ "text": "our secret" }))).collect();
        assert_eq!(jar, JAR_LINES.iter().map(|l| (*l).to_owned()).collect());
        assert_eq!(present(Some("shrine_notice"), &left("offering", "tea", "noted"), "Sam", true), Presentation::fallback());
    }

    #[test]
    fn a_new_pin_holds_what_its_kind_needs() {
        let pin = |about: &str, more: Value| {
            let mut body = json!({ "type": "note", "about": about, "setAt": 1 });
            body.as_object_mut().unwrap().extend(more.as_object().unwrap().clone());
            crate::check_body("pin", &body).is_ok()
        };
        let photo = "media:0f8fad5b-d9cb-469f-a165-70867728950e";
        assert!(pin("openwhen", json!({ "items": ["you miss me: look up", "it rains: call me"] })));
        assert!(!pin("openwhen", json!({ "items": ["no moment"] })) && !pin("openwhen", json!({ "items": [] })));
        assert!(pin("coupons", json!({ "items": vec!["a hug"; 8] })) && !pin("coupons", json!({ "items": vec!["a hug"; 9] })));
        assert!(pin("places", json!({ "items": ["a", "b"], "seed": 7 })) && !pin("places", json!({ "items": ["a"], "seed": 7 })) && !pin("places", json!({ "items": vec!["a"; 7], "seed": 7 })));
        assert!(!pin("places", json!({ "items": ["a", "b"], "seed": ["x"] })));
        assert!(pin("countdown", json!({ "items": ["home"], "date": "2027-02-14" })) && !pin("countdown", json!({ "items": ["home"] })) && !pin("countdown", json!({ "date": "soon" })));
        assert!(pin("scratch", json!({ "items": ["look behind you"] })) && !pin("scratch", json!({ "items": ["a", "b"] })));
        assert!(pin("strip", json!({ "photos": [photo, photo] })) && !pin("strip", json!({ "photos": [photo] })) && !pin("strip", json!({ "photos": ["https://x.y/a.jpg", photo] })));
        assert!(pin("drawing", json!({ "ink": [[0, 1, 2]] })) && pin("drawing", json!({ "ink": "0,1,2", "items": ["us"] })) && !pin("drawing", json!({})));
        assert!(!pin("drawing", json!({ "ink": "x".repeat(20_000) })));
        assert!(pin("used", json!({ "ref": "p1", "index": 2, "items": ["a hug"], "board": false })));
        assert!(!pin("used", json!({ "ref": "p1", "index": 2, "items": ["a hug"] })) && !pin("used", json!({ "index": 2, "items": ["a hug"], "board": false })));
        // The older kinds, and one from a newer app, as before.
        assert!(pin("reasons", json!({ "items": vec!["x"; 24] })) && pin("wish", json!({ "text": "x" })));
    }

    #[test]
    fn a_batch_says_how_many_never_what() {
        let many = |n: u64| present_item(Some("shrine_notice"), &json!({ "part": "shrine", "action": "changed", "count": n, "setAt": 5 }), false, "Sam", false);
        let two = many(2);
        assert!(SHRINE_MANY.iter().any(|(_, b)| b[0].replace("{name}", "Sam") == two.body), "{}", two.body);
        let five = many(5);
        assert!(SHRINE_MANY.iter().any(|(_, b)| b[1].replace("{name}", "Sam").replace("{n}", "5") == five.body), "{}", five.body);
        assert!(five.body.contains('5'));
        let lots = many(12);
        assert!(SHRINE_MANY.iter().any(|(_, b)| b[2].replace("{name}", "Sam") == lots.body), "{}", lots.body);
        assert!(!lots.body.chars().any(|c| c.is_ascii_digit()), "never a big number");
        // One change is never coalesced: its own line.
        let one = present_item(Some("shrine_notice"), &json!({ "type": "song", "count": 1, "setAt": 5 }), false, "Sam", false);
        assert!(SHRINE_LINES.iter().find(|(k, _)| *k == "song").expect("song").1.iter().any(|(t, _)| one.title.as_deref() == Some(*t)));
        // What the core lets a phone send.
        let ok = |b: Value| crate::check_body("shrine_notice", &b).is_ok();
        assert!(ok(json!({ "part": "hero", "action": "swapped", "type": "photo", "setAt": 1 })));
        assert!(ok(json!({ "part": "shrine", "action": "changed", "count": 4, "setAt": 1 })));
        assert!(ok(json!({ "part": "pin", "action": "removed", "setAt": 1 })));
        assert!(!ok(json!({ "part": "hero", "type": "selfie", "setAt": 1 })));
        assert!(!ok(json!({ "part": "shrine", "count": 1, "setAt": 1 })));
        assert!(!ok(json!({ "part": "shrine", "setAt": 1 })));
        assert!(!ok(json!({ "part": "hero", "count": 3, "setAt": 1 })));
    }

    #[test]
    fn signals_read_like_the_app_words_them() {
        let hug = present(Some("signal"), &json!({ "signal": "hug" }), "Sam", false);
        assert_eq!(hug.title.as_deref(), Some("Sam sent you a big hug 🤗"));
        assert_eq!(hug.body, "(っ´▽`)っ  a warm hug");
        assert_eq!(hug.sound.as_deref(), Some("SignalsWidget-hug.caf"));
        assert_eq!(hug.category.as_deref(), Some("TAP_HUG"));
        let back = present(Some("signal"), &json!({ "signal": "hug", "answers": "hug" }), "Sam", false);
        assert_eq!(back.title.as_deref(), Some("Sam hugged you back 🤗"));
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
        assert_eq!(text.category.as_deref(), Some("CHAT"));
        // NOTIFICATIONS.md section 2.1, each kind with its own category (2.2).
        let read = |body: Value, once: bool| {
            let p = present_item(Some("chat"), &body, once, "Sam", false);
            (p.body, p.category.unwrap_or_default(), p.picture)
        };
        let thumb = Some("thumb".to_owned());
        assert_eq!(read(json!({ "type": "image", "text": "us", "album": [{ "type": "image", "part": 0 }] }), false), ("📷 us".into(), "CHAT_PHOTO".into(), thumb.clone()));
        assert_eq!(read(json!({ "type": "image", "album": [{ "type": "image", "part": 0 }] }), false), ("📷 photo".into(), "CHAT_PHOTO".into(), thumb.clone()));
        assert_eq!(read(json!({ "type": "image", "album": [{ "type": "video", "part": 0, "duration": 4 }] }), false), ("🎬 video".into(), "CHAT_VIDEO".into(), thumb.clone()));
        assert_eq!(read(json!({ "type": "image", "text": "beach", "album": [{ "type": "image" }, { "type": "video" }, { "type": "image" }] }), false), ("📷 3 photos · beach".into(), "CHAT_ALBUM".into(), thumb.clone()));
        assert_eq!(read(json!({ "type": "image", "album": [{ "type": "image" }, { "type": "image" }] }), false).0, "📷 2 photos");
        assert_eq!(read(json!({ "type": "image", "text": "secret", "album": [{ "type": "image", "part": 0 }] }), true), ("👀 a view-once photo · opens once".into(), "CHAT_ONCE".into(), None));
        assert_eq!(read(json!({ "type": "image", "album": [{ "type": "video", "part": 0 }] }), true).0, "👀 a view-once video · opens once");
        let spoiler = read(json!({ "type": "text", "text": "the ending", "spoiler": true }), false);
        assert_eq!(spoiler, ("✧ a spoiler · tap to reveal".into(), "CHAT_SPOILER".into(), None));
        assert_eq!(read(json!({ "type": "image", "text": "boo", "spoiler": true, "album": [{ "type": "image" }] }), false).2, None, "never the picture under a spoiler");
        assert_eq!(read(json!({ "type": "image", "text": "boo", "spoilerCaption": true, "album": [{ "type": "image" }, { "type": "image" }] }), false).0, "📷 2 photos");
        assert_eq!(read(json!({ "type": "voice", "voice": { "part": 0, "duration": 12.2 } }), false), ("🎙 voice note · 0:12".into(), "CHAT_VOICE".into(), None));
        assert_eq!(read(json!({ "type": "voice", "voice": { "part": 0, "duration": 75 } }), false).0, "🎙 voice note · 1:15");
        assert_eq!(read(json!({ "type": "voice", "voice": { "part": 0 } }), false).0, "🎙 voice note");
        assert_eq!(read(json!({ "type": "gif", "gif": { "slug": "x", "alt": "cat dancing" } }), false), ("GIF · cat dancing".into(), "CHAT_GIF".into(), None));
        assert_eq!(read(json!({ "type": "gif", "gif": { "slug": "x" } }), false).0, "GIF ✧");
        assert_eq!(read(json!({ "type": "song", "song": { "url": "https://music.apple.com/x" } }), false).0, "🎵 a song for you");
        // A love note drawn by hand: its own words and category, with its picture; never one sent once or as a spoiler.
        let drawing = json!({ "type": "image", "drawing": { "v": 1, "strokes": [[0, 0, 10, 10]] }, "album": [{ "type": "image", "part": 0 }] });
        assert_eq!(read(drawing.clone(), false), ("drew you a little love note ♡".into(), "CHAT_DRAWING".into(), thumb.clone()));
        assert_eq!(read(drawing.clone(), true).1, "CHAT_ONCE");
        let mut on_screen = drawing.clone();
        on_screen["drawing"]["on"] = json!("lock");
        assert_eq!(read(on_screen.clone(), false), ("drew on your screen ♡".into(), "CHAT_DRAWING".into(), thumb.clone()));
        assert!(crate::check_body("chat", &on_screen).is_ok());
        on_screen["drawing"]["on"] = json!("fridge");
        assert!(crate::check_body("chat", &on_screen).is_err());
        let mut with_words = drawing.clone();
        with_words["text"] = json!("for you");
        assert_eq!(read(with_words, false).0, "drew you a little love note ♡ · for you");
        assert!(crate::check_body("chat", &drawing).is_ok());
        assert!(crate::check_body("chat", &json!({ "type": "text", "text": "x", "drawing": { "strokes": [[0, 0, 1, 1]] } })).is_err(), "a drawing is a picture");
        assert!(crate::check_body("chat", &json!({ "type": "image", "drawing": { "strokes": [] } })).is_err(), "a drawing has strokes");
        let big = vec![json!([0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6]); 9000];
        assert!(crate::check_body("chat", &json!({ "type": "image", "drawing": { "strokes": big } })).is_err(), "96 KB at most");
        assert_eq!(reply_subtitle("see you at the station at six, ok?").as_deref(), Some("replying to \"see you at the station at six,…\""));
        assert_eq!(reply_subtitle("hi  there").as_deref(), Some("replying to \"hi there\""));
        assert_eq!(reply_subtitle("  "), None);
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
        assert_eq!(present(Some("screen_wish"), &json!({}), "Sam", false).body, "Sam would love to draw on your wallpaper ♡");
        assert_eq!(present(Some("screen_wish"), &json!({}), "Sam", true), Presentation::fallback());
        let answer = present(Some("day_answer"), &json!({ "day": "2026-12-30", "question": "q-012", "text": "the lake" }), "Sam", false);
        assert!(answer.body == "Sam answered" && !format!("{answer:?}").contains("lake"));
        assert_eq!(present(Some("day_answer"), &json!({ "text": "the lake" }), "Sam", true), Presentation::fallback());
        let bell = |n: u64, open: bool| present(Some("ask"), &json!({ "tell": { "n": n, "open": open }, "setAt": 1 }), "Sam", false).body;
        assert_eq!(bell(6, false), "Sam answered 6 questions. your turn");
        assert_eq!(bell(1, false), "Sam answered a question. your turn");
        assert_eq!(bell(6, true), "Sam answered too. see what you both said");
        let never = present(Some("ask"), &json!({ "question": "dp-0012", "text": "the lake", "setAt": 1 }), "Sam", false);
        assert!(!format!("{never:?}").contains("lake") && !format!("{never:?}").contains("dp-0012"));
        assert_eq!(present(Some("ask"), &json!({ "tell": { "n": 6, "open": false } }), "Sam", true), Presentation::fallback());
        assert_eq!(present(Some("mystery"), &json!({}), "Sam", false), Presentation::fallback());
        let note = present(Some("note"), &json!({ "text": "x".repeat(1000) }), "Sam", false);
        assert_eq!(note.picture.as_deref(), Some("envelope"));
        assert_eq!(note.body.chars().count(), WORDS_MAX + 1);
    }
}

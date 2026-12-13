//! Stats (phase 5c; MIGRATION-MAP §7): counts only, worked out on the phone from the space's items,
//! never on the server. For each of the two: chat messages, signals (in all and by signal),
//! letters, notes and jar notes, this week and all time; the days together (from "together since")
//! and the streak of days both of them sent something. Games and wins aren't items: the app counts
//! them from the finished matches' outcomes (phase 7a, src/world/play/together/gameTotals.js), so
//! `games` here stays at zero until the widgets show them.
//!
//! An item's day is its author's sealed send time (`at`, sealed with each version since 5c; older
//! items use the time this phone learned them) moved by the phone's offset from UTC, so "this week"
//! (Monday to Sunday) and the streak follow the phone's own calendar. Deleted items don't count;
//! hidden, waiting and viewed ones do (they were sent).

use std::collections::{BTreeMap, BTreeSet};

use serde_json::{json, Value};

use crate::model::*;
use crate::{items, Result};
use ilov3u_store::Provider;

/// The kinds counted, and what "sent something" means for the streak.
pub const COUNTED: [&str; 5] = [items::CHAT, items::SIGNAL, items::LETTER, items::NOTE, items::JAR];

#[derive(Default, Clone)]
struct Tally {
    messages: u64,
    signals: u64,
    by_signal: BTreeMap<String, u64>,
    letters: u64,
    notes: u64,
    jar: u64,
}

impl Tally {
    fn add(&mut self, kind: &str, body: &Value) {
        match kind {
            items::CHAT => self.messages += 1,
            items::SIGNAL => {
                self.signals += 1;
                let name = body.get("name").or_else(|| body.get("signal")).and_then(Value::as_str).unwrap_or("signal");
                *self.by_signal.entry(name.chars().take(40).collect()).or_default() += 1;
            }
            items::LETTER => self.letters += 1,
            items::NOTE => self.notes += 1,
            items::JAR => self.jar += 1,
            _ => {}
        }
    }

    fn json(&self) -> Value {
        json!({
            "messages": self.messages,
            "signals": self.signals,
            "bySignal": self.by_signal,
            "letters": self.letters,
            "notes": self.notes,
            "jarNotes": self.jar,
        })
    }
}

/// Days since 1970-01-01 of a `YYYY-MM-DD` day.
pub fn day_number(day: &str) -> Option<i64> {
    let parts: Vec<i64> = day.split('-').map(|x| x.parse().ok()).collect::<Option<_>>()?;
    let [y, m, d] = parts.as_slice() else { return None };
    if !(1..=12).contains(m) || !(1..=31).contains(d) {
        return None;
    }
    Some(crate::time::days_from_civil(*y, *m, *d))
}

/// The local day number of a Unix time at a fixed offset from UTC (minutes).
pub fn local_day(at: i64, offset_minutes: i32) -> i64 {
    (at + i64::from(offset_minutes) * 60).div_euclid(86_400)
}

/// Monday = 0 (1970-01-01 was a Thursday).
fn weekday(day: i64) -> i64 {
    (day + 3).rem_euclid(7)
}

/// The stats for a phone whose day is `today` (YYYY-MM-DD) at `offset_minutes` from UTC.
pub fn stats(p: &Provider, me: &str, today: &str, offset_minutes: i32) -> Result<Value> {
    let today_n = day_number(today).ok_or_else(|| crate::CoreError::Format("today's day".into()))?;
    let week_start = today_n - weekday(today_n);
    let (mut week, mut all) = ([Tally::default(), Tally::default()], [Tally::default(), Tally::default()]);
    let mut days: [BTreeSet<i64>; 2] = [BTreeSet::new(), BTreeSet::new()];
    for r in crate::records_of(p, &COUNTED)? {
        if r.state == ItemState::Deleted {
            continue;
        }
        let Some(kind) = r.kind.as_deref() else { continue };
        let who = usize::from(r.author_account != me);
        let body: Value = r.body.as_deref().and_then(|b| serde_json::from_str(b).ok()).unwrap_or(Value::Null);
        let day = local_day(r.created_at, offset_minutes);
        all[who].add(kind, &body);
        if (week_start..=today_n).contains(&day) {
            week[who].add(kind, &body);
        }
        days[who].insert(day);
    }
    // The streak: days in a row both sent something, up to today (or yesterday, while today's
    // still open for one of them).
    let both = |d: i64| days[0].contains(&d) && days[1].contains(&d);
    let mut day = if both(today_n) { today_n } else { today_n - 1 };
    let mut streak = 0u64;
    while both(day) {
        streak += 1;
        day -= 1;
    }
    let together = items::space_value(p, items::TOGETHER)?
        .and_then(|v| v.get("since").and_then(Value::as_str).and_then(day_number))
        // Counted as the profile card does: the first day is day 1.
        .map(|since| today_n - since + 1)
        .filter(|d| *d >= 1);
    Ok(json!({
        "today": today,
        "weekStart": &crate::time::iso8601(week_start * 86_400)[..10],
        "thisWeek": { "mine": week[0].json(), "theirs": week[1].json() },
        "allTime": { "mine": all[0].json(), "theirs": all[1].json() },
        "daysTogether": together,
        "streak": streak,
        "streakToday": both(today_n),
        "games": { "played": 0, "wins": { "mine": 0, "theirs": 0 } },
    }))
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::b64::Bytes;

    /// shared/fixtures/stats-spaces.json: spaces with known counts, the streak over a missed day,
    /// and "this week" over a time-zone edge.
    const FIXTURE: &str = include_str!("../../../../shared/fixtures/stats-spaces.json");
    const ME: &str = "me-account";
    const PARTNER: &str = "partner-account";

    fn store(name: &str) -> (std::path::PathBuf, Provider) {
        let nanos = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).unwrap().as_nanos();
        let dir = std::env::temp_dir().join(format!("ilov3u-stats-{name}-{}-{nanos}", std::process::id()));
        std::fs::create_dir_all(&dir).unwrap();
        let p = Provider::open(&dir, &[9u8; 32]).unwrap();
        (dir, p)
    }

    fn put(p: &Provider, n: usize, item: &Value) {
        let mine = item["who"] == "mine";
        let at = crate::time::parse_iso8601(item["at"].as_str().unwrap()).unwrap();
        let record = ItemRecord {
            id: format!("00000000-0000-4000-8000-{n:012}"),
            version: 1,
            key: Some(Bytes(vec![1; 32])),
            ct_hash: None,
            author_account: (if mine { ME } else { PARTNER }).into(),
            author_device: (if mine { "my-phone" } else { "their-phone" }).into(),
            kind: Some(item["kind"].as_str().unwrap().into()),
            body: Some(item["body"].to_string()),
            media: None,
            visible_at: None,
            view_once: false,
            teaser: None,
            state: if item["deleted"] == true { ItemState::Deleted } else { ItemState::Open },
            mine,
            created_at: at,
            sealed_at: Some(at),
            updated_at: at,
            place: None,
        };
        crate::tx(p, |p| crate::put_item(p, &record)).unwrap();
    }

    #[test]
    fn the_fixture_spaces_count_as_expected() {
        let fixture: Value = serde_json::from_str(FIXTURE).unwrap();
        let spaces = fixture["spaces"].as_array().unwrap();
        assert_eq!(spaces.len(), 3);
        let mut checked = 0;
        for (s, space) in spaces.iter().enumerate() {
            let name = space["name"].as_str().unwrap();
            let (dir, p) = store(&s.to_string());
            for (n, item) in space["items"].as_array().unwrap().iter().enumerate() {
                put(&p, n, item);
            }
            for view in space["views"].as_array().unwrap() {
                let today = view["today"].as_str().unwrap();
                let offset = i32::try_from(view["offsetMinutes"].as_i64().unwrap()).unwrap();
                let got = crate::tx(&p, |p| stats(p, ME, today, offset)).unwrap();
                for (key, want) in view["expect"].as_object().unwrap() {
                    assert_eq!(&got[key], want, "{name}, {today} at {offset}: {key}\n{got:#}");
                    checked += 1;
                }
            }
            drop(p);
            let _ = std::fs::remove_dir_all(dir);
        }
        assert!(checked >= 20, "{checked}");
    }

    #[test]
    fn days_and_weeks_follow_the_phones_calendar() {
        assert_eq!(day_number("1970-01-01"), Some(0));
        assert_eq!(day_number("2026-12-07"), Some(20_794));
        assert_eq!(day_number("2026-13-01"), None);
        assert_eq!(day_number("soon"), None);
        // 2026-12-07 is a Monday; 1970-01-01 a Thursday.
        assert_eq!(weekday(20_794), 0);
        assert_eq!(weekday(0), 3);
        // 23:59 UTC is the next day at UTC+1 and the same day at UTC-1.
        let late = crate::time::parse_iso8601("2026-12-06T23:59:00Z").unwrap();
        assert_eq!(local_day(late, 60), 20_794);
        assert_eq!(local_day(late, -60), 20_793);
        assert_eq!(local_day(late, 0), 20_793);
    }

    #[test]
    fn a_bad_day_is_refused() {
        let (dir, p) = store("bad");
        assert!(crate::tx(&p, |p| stats(p, ME, "tomorrow", 0)).is_err());
        drop(p);
        let _ = std::fs::remove_dir_all(dir);
    }
}

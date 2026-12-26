//! Distance (phase 5c; MIGRATION-MAP §7, decision M6; ENCRYPTION.md §3 "Locations").
//!
//! Each person turns distance on with their own `distance` item (`{ "on", "setAt" }`, quiet); it
//! shows only while both people's newest one says on. A location is an item with three
//! differences: it isn't kept with the space's items (no index, no history, no widget news), its
//! key is never backed up, and only the newest per device exists. The phone seals
//! `{ "lat", "lon", "at" }` (rounded to 0.01°, from iOS's reduced-accuracy fix) under a fresh key
//! as item `loc-<device>`, puts the ciphertext at `PUT /items/locations` (one row per device on the
//! server, replaced each time and deleted after 24 hours) and sends the key to the space in an
//! `AppMessage::Location`. The partner's phone keeps the key, fetches the row and opens it. Every
//! read drops what is older than 24 hours; turning distance off deletes this person's rows on the
//! server (`DELETE /items/locations`) and here, and every other phone (the partner's, and this
//! person's other devices) drops them once it sees the `distance` item say off or the rows gone.

use serde::{Deserialize, Serialize};
use serde_json::{json, Value};

use crate::b64::Bytes;
use crate::model::*;
use crate::{items, now, CoreError, Result};
use ilov3u_store::Provider;

/// Locations older than this are dropped everywhere.
pub const LOCATION_SECS: i64 = 24 * 3600;
/// The grid a location is rounded to before it's sealed (about 1.1 km of latitude).
const GRID: f64 = 100.0;

/// What this device knows of one device's newest location.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct LocEntry {
    pub device: String,
    pub account: String,
    pub mine: bool,
    pub v: u32,
    pub k: Bytes,
    pub h: Bytes,
    pub at: i64,
    /// The opened `{ lat, lon, at }`, once the ciphertext has been fetched.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub body: Option<String>,
}

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
pub struct Locations {
    #[serde(default)]
    pub entries: Vec<LocEntry>,
}

pub fn item_id(device: &str) -> String {
    format!("loc-{device}")
}

/// A location's sealed body from what the phone measured: `{ lat, lon }` in degrees, rounded.
pub fn clean_body(body: &Value, at: i64) -> Result<Value> {
    let coord = |name: &str, max: f64| {
        body.get(name)
            .and_then(Value::as_f64)
            .filter(|v| v.is_finite() && v.abs() <= max)
            .map(|v| (v * GRID).round() / GRID)
            .ok_or_else(|| CoreError::Format(format!("a location's {name}")))
    };
    Ok(json!({ "lat": coord("lat", 90.0)?, "lon": coord("lon", 180.0)?, "at": at }))
}

pub fn load(p: &Provider) -> Result<Locations> {
    crate::load_or(p, "locations")
}

pub fn save(p: &Provider, l: &Locations) -> Result<()> {
    crate::save(p, "locations", l)
}

/// Whether `account`'s newest `distance` item says on (None: they never chose).
pub fn turned_on(p: &Provider, account: &str) -> Result<Option<bool>> {
    let mut best: Option<(i64, i64, bool)> = None;
    for r in crate::records_of(p, &[items::DISTANCE])? {
        if r.state != ItemState::Open || r.author_account != account {
            continue;
        }
        let b: Value = r.body.as_deref().and_then(|b| serde_json::from_str(b).ok()).unwrap_or(Value::Null);
        let set_at = b.get("setAt").and_then(Value::as_i64).unwrap_or(r.created_at);
        let on = b.get("on").and_then(Value::as_bool).unwrap_or(false);
        if best.is_none_or(|(at, upd, _)| (set_at, r.updated_at) > (at, upd)) {
            best = Some((set_at, r.updated_at, on));
        }
    }
    Ok(best.map(|(_, _, on)| on))
}

/// The partner turned distance on (their newest `distance` item says so). A phone shares its
/// location only while both have (decision M6): never to a partner who hasn't.
pub fn partner_on(p: &Provider, me: &str) -> Result<bool> {
    let partner = crate::space_meta(p)?.partner.map(|x| x.account_id).filter(|a| !a.is_empty());
    let account = partner.or_else(|| {
        crate::records_of(p, &[items::DISTANCE]).ok()?.into_iter().find(|r| r.author_account != me).map(|r| r.author_account)
    });
    Ok(match account {
        Some(a) => turned_on(p, &a)? == Some(true),
        None => false,
    })
}

/// Drops what is older than 24 hours, and anyone's locations while their own distance is off: the
/// partner's, and (phase 5d, a phase 5 QC nit) this person's own, from all their devices. The device
/// that turns it off forgets its person's at once ([`crate::Engine::forget_locations`]); their other
/// devices do here, as soon as the `distance` item that says off arrives.
pub fn prune(p: &Provider, _me: &str) -> Result<Locations> {
    let mut l = load(p)?;
    let cutoff = now() - LOCATION_SECS;
    let before = l.entries.len();
    let mut off = Vec::new();
    for e in &l.entries {
        if !off.contains(&e.account) && turned_on(p, &e.account)? != Some(true) {
            off.push(e.account.clone());
        }
    }
    l.entries.retain(|e| e.at >= cutoff && !off.contains(&e.account));
    if l.entries.len() != before {
        save(p, &l)?;
    }
    Ok(l)
}

fn point(e: &LocEntry) -> Option<(f64, f64)> {
    let b: Value = serde_json::from_str(e.body.as_deref()?).ok()?;
    Some((b.get("lat")?.as_f64()?, b.get("lon")?.as_f64()?))
}

/// Great-circle distance in km (haversine on the mean Earth radius, as shared/meetCountdown.js).
pub fn great_circle_km(a: (f64, f64), b: (f64, f64)) -> f64 {
    let rad = |d: f64| d.to_radians();
    let h = (rad(b.0 - a.0) / 2.0).sin().powi(2) + rad(a.0).cos() * rad(b.0).cos() * (rad(b.1 - a.1) / 2.0).sin().powi(2);
    2.0 * 6371.0088 * h.sqrt().min(1.0).asin()
}

/// Both places in whole degrees, or null unless both share and both are known.
fn sky(both: bool, mine: Option<(f64, f64)>, theirs: Option<(f64, f64)>) -> Value {
    let whole = |(lat, lon): (f64, f64)| json!({ "lat": lat.round() as i64, "lon": lon.round() as i64 });
    match (both, mine, theirs) {
        (true, Some(a), Some(b)) => json!({ "mine": whole(a), "theirs": whole(b) }),
        _ => Value::Null,
    }
}

/// `{ mine, theirs, km, mineAt, theirsAt }`: who has distance on, and the km between the two
/// newest locations (each under 24 hours old) once both have; `km` is null until then. `sky`
/// (request 503): each one's place in whole degrees (about 100 km), only while both share, for the
/// colour of the sky there by its sunrise and sunset; never shown as a place. Null until then.
pub fn distance(p: &Provider, me: &str) -> Result<Value> {
    let l = prune(p, me)?;
    let mine = turned_on(p, me)? == Some(true);
    let theirs = partner_on(p, me)?;
    let newest = |own: bool| {
        l.entries
            .iter()
            .filter(|e| (e.account == me) == own && point(e).is_some())
            .max_by_key(|e| e.at)
            .cloned()
    };
    let (a, b) = (newest(true), newest(false));
    let km = match (mine && theirs, &a, &b) {
        (true, Some(a), Some(b)) => Some(great_circle_km(point(a).unwrap_or_default(), point(b).unwrap_or_default())),
        _ => None,
    };
    Ok(json!({
        "mine": mine,
        "theirs": theirs,
        "km": km,
        "sky": sky(mine && theirs, a.as_ref().and_then(point), b.as_ref().and_then(point)),
        "mineAt": a.filter(|_| mine).map(|e| e.at),
        "theirsAt": b.filter(|_| mine && theirs).map(|e| e.at),
    }))
}

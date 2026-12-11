//! Checks ilov3u-crypto against the JSON vectors in `core/vectors/`, which a separate
//! implementation (`core/vectors/generate.mjs`, node:crypto only) wrote. Each test also checks
//! the tamper cases in its file: wrong additional data, flipped bytes, reordered and truncated
//! chunks, wrong commitments, bad padding, forged certificates.

use std::path::PathBuf;

use ilov3u_crypto::item::{self, ItemContext};
use ilov3u_crypto::link::{LinkOffer, LinkQr, LinkedKeys};
use ilov3u_crypto::pairing::{InviteKeys, Role};
use ilov3u_crypto::{backup, cert, link, media, pad, recovery, safety, sha256, vault, CryptoError};
use zeroize::Zeroizing;
use serde_json::Value;

fn load(name: &str) -> Value {
    let path = PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../../vectors").join(name);
    serde_json::from_str(&std::fs::read_to_string(&path).unwrap_or_else(|e| panic!("{}: {e}", path.display()))).unwrap()
}

fn list<'a>(v: &'a Value, key: &str) -> &'a Vec<Value> {
    let list = v[key].as_array().unwrap_or_else(|| panic!("no '{key}' list"));
    assert!(!list.is_empty(), "'{key}' is empty");
    list
}

fn s<'a>(v: &'a Value, key: &str) -> &'a str {
    v[key].as_str().unwrap_or_else(|| panic!("no string '{key}' in {v}"))
}

fn bytes(v: &Value, key: &str) -> Vec<u8> {
    hex::decode(s(v, key)).unwrap()
}

fn arr<const N: usize>(v: &Value, key: &str) -> [u8; N] {
    bytes(v, key).try_into().unwrap_or_else(|_| panic!("'{key}' is not {N} bytes"))
}

fn num(v: &Value, key: &str) -> u64 {
    v[key].as_u64().unwrap_or_else(|| panic!("no number '{key}'"))
}

fn error(name: &str) -> CryptoError {
    match name {
        "Decrypt" => CryptoError::Decrypt,
        "Commitment" => CryptoError::Commitment,
        "Padding" => CryptoError::Padding,
        "Format" => CryptoError::Format,
        "Checksum" => CryptoError::Checksum,
        "Signature" => CryptoError::Signature,
        "Mac" => CryptoError::Mac,
        other => panic!("unknown error name {other}"),
    }
}

/// `det(label, n)` from generate.mjs: SHA-256("ilov3u-vectors/<label>/<i>") blocks.
fn det(label: &str, n: usize) -> Vec<u8> {
    let mut out = Vec::with_capacity(n + 32);
    let mut i = 0;
    while out.len() < n {
        out.extend_from_slice(&sha256(format!("ilov3u-vectors/{label}/{i}").as_bytes()));
        i += 1;
    }
    out.truncate(n);
    out
}

#[test]
fn padme() {
    let v = load("padme.json");
    for c in list(&v, "cases") {
        let len = num(c, "len");
        assert_eq!(pad::padme(len), num(c, "padme"), "padme({len})");
        assert_eq!(pad::padded_len(len as usize) as u64, num(c, "padded_len"), "padded_len({len})");
    }
}

fn item_ctx(c: &Value) -> ItemContext {
    ItemContext {
        space_id: s(c, "space_id").into(),
        item_id: s(c, "item_id").into(),
        version: num(c, "version") as u32,
        author_account: s(c, "author_account").into(),
        author_device: s(c, "author_device").into(),
    }
}

#[test]
fn item() {
    let v = load("item.json");
    for c in list(&v, "cases") {
        let name = s(c, "name");
        let key: [u8; 32] = arr(c, "item_key");
        let ctx = item_ctx(c);
        let derived = item::derive(&key, &ctx.item_id);
        assert_eq!(&derived.enc_key[..], &bytes(c, "enc_key")[..], "{name}: enc_key");
        assert_eq!(derived.nonce.to_vec(), bytes(c, "nonce"), "{name}: nonce");
        assert_eq!(derived.commitment.to_vec(), bytes(c, "commitment"), "{name}: commitment");
        assert_eq!(ctx.additional_data().unwrap(), bytes(c, "additional_data"), "{name}: additional data");
        let plaintext = bytes(c, "plaintext");
        let sealed = item::seal_item(&key, &ctx, &plaintext).unwrap();
        assert_eq!(sealed.ciphertext, bytes(c, "ciphertext"), "{name}: ciphertext");
        assert_eq!(sealed.ciphertext.len(), num(c, "padded_len") as usize + 16, "{name}: length");
        assert_eq!(item::ciphertext_hash(&sealed.ciphertext).to_vec(), bytes(c, "ciphertext_sha256"), "{name}: hash");
        item::verify_ciphertext_hash(&sealed.ciphertext, &bytes(c, "ciphertext_sha256")).unwrap();
        let opened = item::open_item(&key, &ctx, &bytes(c, "ciphertext"), &bytes(c, "commitment")).unwrap();
        assert_eq!(opened, plaintext, "{name}: opens");
    }
    for c in list(&v, "invalid") {
        let name = s(c, "name");
        let result = item::open_item(&arr(c, "item_key"), &item_ctx(c), &bytes(c, "ciphertext"), &bytes(c, "commitment"));
        match s(c, "expect") {
            "ok" => assert!(result.is_ok(), "{name}: should open"),
            want => assert_eq!(result.unwrap_err(), error(want), "{name}"),
        }
    }
}

#[test]
fn commitment() {
    let v = load("commitment.json");
    for c in list(&v, "cases") {
        assert_eq!(item::commitment(&arr(c, "item_key"), s(c, "item_id")).to_vec(), bytes(c, "commitment"));
    }
    for c in list(&v, "checks") {
        let result = item::verify_commitment(&arr(c, "item_key"), s(c, "item_id"), &bytes(c, "commitment"));
        match s(c, "expect") {
            "ok" => result.unwrap(),
            want => assert_eq!(result.unwrap_err(), error(want), "{}", s(c, "name")),
        }
    }
}

/// Applies one tamper operation from media.json to a blob.
fn tamper(blob: &[u8], op: &Value, keys: &media::MediaKeys, plaintext: &[u8]) -> Vec<u8> {
    let chunks: Vec<Vec<u8>> = blob.chunks(media::SEALED_CHUNK_LEN).map(<[u8]>::to_vec).collect();
    let join = |c: Vec<Vec<u8>>| c.concat();
    if let Some(pair) = op.get("swap") {
        let (a, b) = (pair[0].as_u64().unwrap() as usize, pair[1].as_u64().unwrap() as usize);
        let mut c = chunks;
        c.swap(a, b);
        join(c)
    } else if let Some(i) = op.get("drop") {
        let mut c = chunks;
        c.remove(i.as_u64().unwrap() as usize);
        join(c)
    } else if let Some(i) = op.get("duplicate") {
        let i = i.as_u64().unwrap() as usize;
        let mut c = chunks;
        let copy = c[i].clone();
        c.insert(i + 1, copy);
        join(c)
    } else if let Some(at) = op.get("flip") {
        let mut b = blob.to_vec();
        b[at.as_u64().unwrap() as usize] ^= 1;
        b
    } else if let Some(len) = op.get("truncate") {
        blob[..len.as_u64().unwrap() as usize].to_vec()
    } else if let Some(r) = op.get("reseal") {
        let i = num(r, "index") as usize;
        let last = r["last"].as_bool().unwrap();
        let padded = pad::pad(plaintext);
        let chunk = padded.chunks(media::CHUNK_LEN).nth(i).unwrap();
        let mut c = chunks;
        c[i] = media::seal_chunk(keys, i as u32, last, chunk);
        join(c)
    } else {
        panic!("unknown op {op}")
    }
}

#[test]
fn media() {
    let v = load("media.json");
    assert_eq!(num(&v, "chunk_len") as usize, media::CHUNK_LEN);
    for c in list(&v, "small") {
        let name = s(c, "name");
        let key: [u8; 32] = arr(c, "file_key");
        let keys = media::derive(&key);
        assert_eq!(&keys.enc_key[..], &bytes(c, "enc_key")[..], "{name}");
        assert_eq!(keys.nonce_prefix.to_vec(), bytes(c, "nonce_prefix"), "{name}");
        let plaintext = bytes(c, "plaintext");
        let blob = media::seal_media(&key, &plaintext).unwrap();
        assert_eq!(blob, bytes(c, "blob"), "{name}: blob");
        assert_eq!(blob.len(), media::sealed_len(plaintext.len()), "{name}: sealed_len");
        assert_eq!(media::chunk_count(blob.len()).unwrap() as u64, num(c, "chunk_count"), "{name}");
        assert_eq!(media::blob_hash(&blob).to_vec(), bytes(c, "blob_sha256"), "{name}");
        assert_eq!(media::open_media(&key, &blob).unwrap(), plaintext, "{name}: opens");
        for piece in [1, 3, 4096] {
            assert_eq!(stream_seal(&key, &plaintext, piece).0, blob, "{name}: streamed in {piece}s");
            assert_eq!(stream_open(&key, plaintext.len() as u64, &blob, piece).unwrap().0, plaintext, "{name}: streamed open in {piece}s");
        }
    }
    let mut large = std::collections::HashMap::new();
    for c in list(&v, "large") {
        let name = s(c, "name");
        let key: [u8; 32] = arr(c, "file_key");
        let keys = media::derive(&key);
        assert_eq!(&keys.enc_key[..], &bytes(c, "enc_key")[..], "{name}");
        let spec = &c["plaintext_det"];
        let plaintext = det(s(spec, "label"), num(spec, "len") as usize);
        assert_eq!(sha256(&plaintext).to_vec(), bytes(c, "plaintext_sha256"), "{name}: det()");
        assert_eq!(pad::padded_len(plaintext.len()) as u64, num(c, "padded_len"), "{name}");
        let blob = media::seal_media(&key, &plaintext).unwrap();
        assert_eq!(blob.len() as u64, num(c, "blob_len"), "{name}: blob length");
        assert_eq!(media::blob_hash(&blob).to_vec(), bytes(c, "blob_sha256"), "{name}: blob hash");
        let chunks = list(c, "chunks");
        assert_eq!(chunks.len() as u64, num(c, "chunk_count"));
        assert_eq!(media::chunk_count(blob.len()).unwrap(), chunks.len(), "{name}: chunk_count");
        for (sealed, want) in blob.chunks(media::SEALED_CHUNK_LEN).zip(chunks) {
            let index = num(want, "index") as u32;
            let last = want["last"].as_bool().unwrap();
            assert_eq!(media::chunk_nonce(&keys.nonce_prefix, index, last).to_vec(), bytes(want, "nonce"), "{name} chunk {index}");
            assert_eq!(sealed.len() as u64, num(want, "len"), "{name} chunk {index}");
            assert_eq!(sha256(sealed).to_vec(), bytes(want, "sha256"), "{name} chunk {index}");
            media::open_chunk(&keys, index, last, sealed).unwrap();
        }
        assert_eq!(media::open_media(&key, &blob).unwrap(), plaintext, "{name}: opens");
        // The streaming sealer and opener give the same bytes, fed in pieces that straddle chunks.
        assert_eq!(stream_seal(&key, &plaintext, 40_000), (blob.clone(), media::blob_hash(&blob)), "{name}: streamed");
        assert_eq!(stream_open(&key, plaintext.len() as u64, &blob, 70_001).unwrap(), (plaintext.clone(), media::blob_hash(&blob)), "{name}: streamed open");
        large.insert(name.to_owned(), (key, plaintext, blob));
    }
    for t in list(&v, "invalid") {
        let name = s(t, "name");
        let (key, plaintext, blob) = &large[s(t, "case")];
        let keys = media::derive(key);
        let bad = tamper(blob, &t["op"], &keys, plaintext);
        assert_eq!(media::open_media(key, &bad).unwrap_err(), error(s(t, "expect")), "{name}");
    }
}

#[test]
fn backup() {
    let v = load("backup.json");
    for c in list(&v, "cases") {
        let (item_id, version) = (s(c, "item_id"), num(c, "version") as u32);
        assert_eq!(backup::additional_data(item_id, version).unwrap(), bytes(c, "additional_data"));
        let record =
            backup::wrap_item_key(&arr(c, "backup_key"), &arr(c, "salt"), item_id, version, &arr(c, "item_key")).unwrap();
        assert_eq!(record, bytes(c, "record"), "{item_id}: record");
        assert_eq!(record.len(), backup::RECORD_LEN);
        let key = backup::unwrap_item_key(&arr(c, "backup_key"), item_id, version, &record).unwrap();
        assert_eq!(key.to_vec(), bytes(c, "item_key"));
    }
    for c in list(&v, "invalid") {
        let result =
            backup::unwrap_item_key(&arr(c, "backup_key"), s(c, "item_id"), num(c, "version") as u32, &bytes(c, "record"));
        assert_eq!(result.unwrap_err(), error(s(c, "expect")), "{}", s(c, "name"));
    }
}

#[test]
fn vault() {
    let v = load("vault.json");
    for c in list(&v, "cases") {
        let name = s(c, "name");
        let secret: [u8; 16] = arr(c, "recovery_secret");
        assert_eq!(recovery::encode(&secret), s(c, "recovery_code"), "{name}: code");
        let w = &c["contents"];
        let contents = vault::VaultContents {
            account_key: arr(w, "account_key"),
            backup_key: arr(w, "backup_key"),
            partner_account_key: w["partner_account_key"].as_str().map(|h| hex::decode(h).unwrap().try_into().unwrap()),
            partner_verified: w["partner_verified"].as_bool().unwrap(),
        };
        assert_eq!(contents.encode().unwrap().to_vec(), bytes(c, "encoded"), "{name}: encoded");
        assert_eq!(vault::additional_data(s(c, "account_id")).unwrap(), bytes(c, "additional_data"));
        let sealed = vault::seal_vault(&secret, &arr(c, "salt"), s(c, "account_id"), &contents).unwrap();
        assert_eq!(sealed, bytes(c, "sealed"), "{name}: sealed");
        let secret_from_code = recovery::parse(s(c, "recovery_code")).unwrap();
        let opened = vault::open_vault(&secret_from_code, s(c, "account_id"), &sealed).unwrap();
        assert!(opened == contents, "{name}: opens");
    }
    for c in list(&v, "invalid") {
        let result = vault::open_vault(&arr(c, "recovery_secret"), s(c, "account_id"), &bytes(c, "sealed"));
        assert_eq!(result.unwrap_err(), error(s(c, "expect")), "{}", s(c, "name"));
    }
}

#[test]
fn recovery_code() {
    let v = load("recovery-code.json");
    for c in list(&v, "cases") {
        let secret: [u8; 16] = arr(c, "secret");
        assert_eq!(u64::from(recovery::checksum(&secret)), num(c, "checksum"));
        let code = recovery::encode(&secret);
        assert_eq!(code, s(c, "code"));
        assert_eq!(code.len(), 34);
        assert_eq!(*recovery::parse(&code).unwrap(), secret);
    }
    for c in list(&v, "parse") {
        let name = s(c, "name");
        let result = recovery::parse(s(c, "input"));
        match s(c, "expect") {
            "ok" => assert_eq!(result.unwrap().to_vec(), bytes(c, "secret"), "{name}"),
            want => assert_eq!(result.unwrap_err(), error(want), "{name}"),
        }
    }
}

#[test]
fn safety_code() {
    let v = load("safety-code.json");
    assert_eq!(num(&v, "iterations") as usize, safety::ITERATIONS);
    for c in list(&v, "cases") {
        let (a, b) = (&c["account_a"], &c["account_b"]);
        let (ka, kb): ([u8; 32], [u8; 32]) = (arr(a, "key"), arr(b, "key"));
        assert_eq!(safety::fingerprint(s(a, "id"), &ka), s(a, "fingerprint"));
        assert_eq!(safety::fingerprint(s(b, "id"), &kb), s(b, "fingerprint"));
        let from_a = safety::safety_code(s(a, "id"), &ka, s(b, "id"), &kb);
        let from_b = safety::safety_code(s(b, "id"), &kb, s(a, "id"), &ka);
        assert_eq!(from_a, s(c, "code"));
        assert_eq!(from_b, s(c, "code"), "both phones show the same code");
        assert_eq!(safety::format_code(&from_a), s(c, "formatted"));
        assert_eq!(safety::qr_payload(&ka, &kb), bytes(a, "qr"));
        assert_eq!(safety::qr_payload(&kb, &ka), bytes(b, "qr"));
    }
    for c in list(&v, "scans") {
        let name = s(c, "name");
        let result = safety::verify_scan(&bytes(c, "payload"), &arr(c, "my_key"), &arr(c, "partner_key"));
        let want = &c["expect"];
        match (want["result"].as_str(), want["error"].as_str()) {
            (Some("match"), _) => assert_eq!(result.unwrap(), safety::ScanResult::Match, "{name}"),
            (Some("mismatch"), _) => assert_eq!(
                result.unwrap(),
                safety::ScanResult::Mismatch {
                    their_key: want["their_key"].as_bool().unwrap(),
                    my_key: want["my_key"].as_bool().unwrap()
                },
                "{name}"
            ),
            (_, Some(e)) => assert_eq!(result.unwrap_err(), error(e), "{name}"),
            _ => panic!("{name}: bad expectation"),
        }
    }
}

#[test]
fn device_certificate() {
    let v = load("device-certificate.json");
    for c in list(&v, "cases") {
        let seed: [u8; 32] = arr(c, "account_seed");
        assert_eq!(cert::account_public_key(&seed).to_vec(), bytes(c, "account_key"));
        let issued_at: u64 = s(c, "issued_at").parse().unwrap();
        let made = cert::certify_device(&seed, s(c, "account_id"), s(c, "device_id"), &arr(c, "device_key"), issued_at).unwrap();
        assert_eq!(made, bytes(c, "certificate"), "{}: certificate", s(c, "device_id"));
        let parsed = cert::verify_certificate(&made).unwrap();
        assert_eq!(parsed.to_be_signed().unwrap(), bytes(c, "to_be_signed"));
        assert_eq!(made[made.len() - 64..].to_vec(), bytes(c, "signature"));
        assert_eq!((parsed.account_id.as_str(), parsed.device_id.as_str()), (s(c, "account_id"), s(c, "device_id")));
        assert_eq!(parsed.device_key.to_vec(), bytes(c, "device_key"));
        assert_eq!(parsed.issued_at, issued_at);
    }
    for c in list(&v, "invalid") {
        let result = cert::verify_certificate(&bytes(c, "certificate"));
        assert_eq!(result.unwrap_err(), error(s(c, "expect")), "{}", s(c, "name"));
    }
}

fn role(name: &str) -> Role {
    match name {
        "a" => Role::Inviter,
        "b" => Role::Joiner,
        other => panic!("unknown role {other}"),
    }
}

#[test]
fn pairing() {
    let v = load("pairing.json");
    for c in list(&v, "cases") {
        let k = InviteKeys::derive(&arr(c, "secret"));
        assert_eq!(k.invite_id.to_vec(), bytes(c, "invite_id"));
        assert_eq!(k.mac_key().to_vec(), bytes(c, "mac_key"));
        assert_eq!(k.card_key().to_vec(), bytes(c, "card_key"));
        for (side, r) in [("inviter", Role::Inviter), ("joiner", Role::Joiner)] {
            let p = &c[side];
            let (id, key) = (s(p, "account_id"), arr::<32>(p, "account_key"));
            assert_eq!(k.mac_input(r, id, &key).unwrap(), bytes(p, "mac_input"), "{side}: mac input");
            assert_eq!(k.account_key_mac(r, id, &key).unwrap().to_vec(), bytes(p, "mac"), "{side}: mac");
            k.check_account_key_mac(r, id, &key, &bytes(p, "mac")).unwrap();
        }
        assert_eq!(k.card_additional_data(), bytes(c, "card_additional_data"));
        let sealed = k.seal_card(&arr(c, "card_nonce"), &bytes(c, "card"));
        assert_eq!(sealed, bytes(c, "sealed_card"));
        assert_eq!(sealed.len(), 1 + 12 + num(c, "padded_card_len") as usize + 16);
        assert_eq!(k.open_card(&sealed).unwrap(), bytes(c, "card"));
    }
    for c in list(&v, "mac_checks") {
        let k = InviteKeys::derive(&arr(c, "secret"));
        let result = k.check_account_key_mac(role(s(c, "role")), s(c, "account_id"), &arr(c, "account_key"), &bytes(c, "mac"));
        match s(c, "expect") {
            "ok" => result.unwrap_or_else(|e| panic!("{}: {e}", s(c, "name"))),
            e => assert_eq!(result.unwrap_err(), error(e), "{}", s(c, "name")),
        }
    }
    for c in list(&v, "card_invalid") {
        let k = InviteKeys::derive(&arr(c, "secret"));
        assert_eq!(k.open_card(&bytes(c, "sealed_card")).unwrap_err(), error(s(c, "expect")), "{}", s(c, "name"));
    }
}

#[test]
fn link() {
    let v = load("link.json");
    let linked = |c: &Value| LinkedKeys {
        account_id: s(c, "account_id").to_owned(),
        account_seed: Zeroizing::new(arr(c, "account_seed")),
        backup_key: Zeroizing::new(arr(c, "backup_key")),
    };
    for c in list(&v, "cases") {
        let offer = LinkOffer::new(arr(c, "offer_secret"), arr(c, "link_secret"), arr(c, "account_key"));
        assert_eq!(offer.public_key().to_vec(), bytes(c, "offer_key"));
        assert_eq!(offer.qr(), bytes(c, "qr"));
        assert_eq!(offer.offer_id().to_vec(), bytes(c, "offer_id"));
        let qr = LinkQr::parse(&offer.qr()).unwrap();
        assert_eq!(qr.offer_id(), offer.offer_id());
        let (reply, channel) = qr.accept(arr(c, "reply_secret")).unwrap();
        assert_eq!(reply, bytes(c, "reply"));
        assert_eq!(channel.transcript(), bytes(c, "transcript"));
        let sealed = offer.seal_keys(&reply, &linked(c)).unwrap();
        assert_eq!(sealed, bytes(c, "sealed_keys"));
        let keys = channel.open_keys(&sealed).unwrap();
        assert_eq!(keys.account_id, s(c, "account_id"));
        assert_eq!(keys.account_seed.to_vec(), bytes(c, "account_seed"));
        assert_eq!(keys.backup_key.to_vec(), bytes(c, "backup_key"));
    }
    let c = &list(&v, "cases")[0];
    let offer = LinkOffer::new(arr(c, "offer_secret"), arr(c, "link_secret"), arr(c, "account_key"));
    for bad in list(&v, "reply_invalid") {
        let result = offer.seal_keys(&bytes(bad, "reply"), &linked(c));
        assert_eq!(result.unwrap_err(), error(s(bad, "expect")), "{}", s(bad, "name"));
    }
    let (_, channel) = LinkQr::parse(&bytes(c, "qr")).unwrap().accept(arr(c, "reply_secret")).unwrap();
    for bad in list(&v, "keys_invalid") {
        let result = channel.open_keys(&bytes(bad, "sealed_keys"));
        assert_eq!(result.err().unwrap(), error(s(bad, "expect")), "{}", s(bad, "name"));
    }
    assert_eq!(link::offer_id(&arr(c, "link_secret")).to_vec(), bytes(c, "offer_id"));
    assert_eq!(LinkQr::parse(&bytes(c, "qr")[..80]).err().unwrap(), CryptoError::Format);
}

/// Prints how many vectors each file holds (`cargo test -- --nocapture vector_counts`).
#[test]
fn vector_counts() {
    let files = [
        ("padme.json", &["cases"][..]),
        ("item.json", &["cases", "invalid"]),
        ("commitment.json", &["cases", "checks"]),
        ("media.json", &["small", "large", "invalid"]),
        ("backup.json", &["cases", "invalid"]),
        ("vault.json", &["cases", "invalid"]),
        ("recovery-code.json", &["cases", "parse"]),
        ("safety-code.json", &["cases", "scans"]),
        ("device-certificate.json", &["cases", "invalid"]),
        ("pairing.json", &["cases", "mac_checks", "card_invalid"]),
        ("link.json", &["cases", "reply_invalid", "keys_invalid"]),
    ];
    let mut total = 0;
    for (file, keys) in files {
        let v = load(file);
        let counts: Vec<String> = keys.iter().map(|k| format!("{k} {}", list(&v, k).len())).collect();
        total += keys.iter().map(|k| list(&v, k).len()).sum::<usize>();
        println!("vectors: {file}: {}", counts.join(", "));
    }
    println!("vectors: {total} in all");
}

/// Seals `data` through the streaming [`media::Sealer`], `piece` bytes at a time.
fn stream_seal(key: &[u8; 32], data: &[u8], piece: usize) -> (Vec<u8>, [u8; 32]) {
    let mut sealer = media::Sealer::new(key, data.len() as u64).unwrap();
    let mut out = Vec::new();
    for part in data.chunks(piece.max(1)) {
        sealer.write(part, &mut out).unwrap();
    }
    let (hash, len) = sealer.finish(&mut out).unwrap();
    assert_eq!(len, out.len() as u64);
    (out, hash)
}

/// Opens `blob` through the streaming [`media::Opener`], `piece` bytes at a time.
fn stream_open(key: &[u8; 32], size: u64, blob: &[u8], piece: usize) -> Result<(Vec<u8>, [u8; 32]), CryptoError> {
    let mut opener = media::Opener::new(key, size, blob.len() as u64)?;
    let mut out = Vec::new();
    for part in blob.chunks(piece.max(1)) {
        opener.write(part, &mut out)?;
    }
    Ok((out, opener.finish()?))
}

/// Streaming at the chunk edges: files that end just before, on and after a chunk boundary, and
/// files whose padding (not their bytes) crosses one, each equal to the whole-file blob.
#[test]
fn media_streaming_chunk_edges() {
    let c = media::CHUNK_LEN;
    // From 4 MiB Padmé rounds to 128 KiB, so the padding itself crosses chunks: at 4 MiB - 1 the
    // 0x80 is a chunk's last byte; at 4 MiB it opens a new chunk; at 4 MiB + 1 a whole chunk is
    // nothing but padding.
    let mib4 = 4 << 20;
    assert_eq!(pad::padded_len(mib4 - 1), mib4);
    assert_eq!(pad::padded_len(mib4), mib4 + 2 * c);
    assert_eq!(pad::padded_len(mib4 + 1), mib4 + 2 * c);
    let crossing = [mib4 - 1, mib4, mib4 + 1];
    let key = [7u8; 32];
    for len in [0, 1, 2, c - 2, c - 1, c, c + 1, 2 * c - 1, 2 * c, 2 * c + 1, 3 * c + 5].into_iter().chain(crossing) {
        let data = det("edge", len);
        let whole = media::seal_media(&key, &data).unwrap();
        assert_eq!(whole.len(), media::sealed_len(len), "{len}: length");
        for piece in [1usize, c - 1, c, c + 1, 3 * c] {
            if piece == 1 && len > 2 * c {
                continue; // byte-at-a-time is slow and covered by the shorter files
            }
            let (blob, hash) = stream_seal(&key, &data, piece);
            assert_eq!(blob, whole, "{len} in {piece}s: same blob");
            assert_eq!(hash, media::blob_hash(&whole), "{len} in {piece}s: hash");
            let (opened, hash2) = stream_open(&key, len as u64, &blob, piece).unwrap();
            assert_eq!(opened, data, "{len} in {piece}s: opens");
            assert_eq!(hash2, hash, "{len}: open hash");
        }
    }
}

/// What a sealer refuses: more or fewer bytes than it was told.
#[test]
fn media_streaming_length_is_exact() {
    let key = [1u8; 32];
    let mut out = Vec::new();
    let mut sealer = media::Sealer::new(&key, 10).unwrap();
    assert_eq!(sealer.write(&[0u8; 11], &mut out), Err(CryptoError::Format), "too many");
    let mut sealer = media::Sealer::new(&key, 10).unwrap();
    sealer.write(&[0u8; 9], &mut out).unwrap();
    assert_eq!(sealer.finish(&mut out).err(), Some(CryptoError::Format), "too few");
}

/// Truncation, reordering, extension, flipped bytes, a wrong size and a wrong key all fail.
#[test]
fn media_streaming_refuses_tampering() {
    let c = media::CHUNK_LEN;
    let key = [9u8; 32];
    let data = det("tamper", 3 * c + 100);
    let blob = media::seal_media(&key, &data).unwrap();
    let n = data.len() as u64;
    let chunks: Vec<&[u8]> = blob.chunks(media::SEALED_CHUNK_LEN).collect();
    assert_eq!(chunks.len(), 4);
    let open = |b: &[u8], size: u64, k: &[u8; 32]| stream_open(k, size, b, 50_000).map(|(d, _)| d);

    assert_eq!(open(&blob, n, &key).unwrap(), data, "the untouched blob opens");
    // Truncated at a chunk boundary: the length no longer fits the file's size...
    let cut = &blob[..3 * media::SEALED_CHUNK_LEN];
    assert_eq!(open(cut, n, &key).err(), Some(CryptoError::Format), "cut: wrong length");
    // ...and claiming a smaller size to match, the chunk that's now last was sealed as not last.
    let smaller = (0..n).rev().find(|&m| media::sealed_len(m as usize) == cut.len()).unwrap_or(0);
    if media::sealed_len(smaller as usize) == cut.len() {
        assert!(open(cut, smaller, &key).is_err(), "cut with a matching size");
    }
    // Truncated mid-chunk, or streamed short: finish() says the blob didn't all arrive.
    let mut opener = media::Opener::new(&key, n, blob.len() as u64).unwrap();
    let mut sink = Vec::new();
    opener.write(&blob[..blob.len() - 10], &mut sink).unwrap();
    assert_eq!(opener.finish().err(), Some(CryptoError::Format), "short stream");
    // Two chunks swapped.
    let mut swapped = Vec::new();
    for i in [1, 0, 2, 3] {
        swapped.extend_from_slice(chunks[i]);
    }
    assert_eq!(open(&swapped, n, &key).err(), Some(CryptoError::Decrypt), "reordered");
    // Extended by a byte: wrong length for the size.
    let mut longer = blob.clone();
    longer.push(0);
    assert_eq!(open(&longer, n, &key).err(), Some(CryptoError::Format), "extended");
    // More bytes than the opener was told: refused as they arrive.
    let mut opener = media::Opener::new(&key, n, blob.len() as u64).unwrap();
    opener.write(&blob, &mut sink).unwrap();
    assert_eq!(opener.write(&[0], &mut sink), Err(CryptoError::Format), "past the end");
    // A flipped byte in the middle chunk.
    let mut flipped = blob.clone();
    flipped[media::SEALED_CHUNK_LEN + 17] ^= 1;
    assert_eq!(open(&flipped, n, &key).err(), Some(CryptoError::Decrypt), "flipped");
    // A wrong key.
    assert_eq!(open(&blob, n, &[8u8; 32]).err(), Some(CryptoError::Decrypt), "wrong key");
    // A wrong size of the same sealed length: the padding check refuses it.
    let same_len = (n.saturating_sub(5000)..n).find(|&m| media::sealed_len(m as usize) == blob.len()).expect("a smaller size of the same length");
    assert_eq!(open(&blob, same_len, &key).err(), Some(CryptoError::Padding), "wrong size");
}

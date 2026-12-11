//! Scenario tests (ENCRYPTION.md §2, §4, §10): pairing (and a server that swaps keys), linking,
//! the recovery join, removal and signing out, refused commits and Welcomes, a commit race,
//! key-package exhaustion, and two OS processes sharing one store. Every phone has its own SQLite
//! store (`ilov3u-store`); the delivery service is `common::Ds`.

mod common;

use std::process::Command;
use std::time::Duration;

use common::{bytes32, key_package_in, Ds, Phone, TempDir, TxError, NOW};
use ilov3u_crypto::cert::account_public_key;
use ilov3u_crypto::link::{LinkOffer, LinkQr, LinkedKeys};
use ilov3u_crypto::pairing::{InviteKeys, Role};
use ilov3u_crypto::vault::{open_vault, seal_vault, VaultContents};
use ilov3u_crypto::{recovery, CryptoError};
use ilov3u_mls::openmls::prelude::{tls_codec::Serialize as _, *};
use ilov3u_mls::{Device, Incoming, MlsError, Refusal, Restored, Space, SpaceAccounts};
use ilov3u_store::Provider;
use openmls_rust_crypto::OpenMlsRustCrypto;
use openmls_traits::storage::StorageProvider as _;
use zeroize::Zeroizing;

const GROUP_ID: &str = "group-id";

struct Paired {
    ds: Ds,
    a1: Phone,
    b1: Phone,
    seed_a: [u8; 32],
    seed_b: [u8; 32],
    accounts: SpaceAccounts,
}

fn invite_secret(label: &str) -> [u8; 16] {
    bytes32(label)[..16].try_into().unwrap()
}

/// What the server relays at pairing: the card, and each side's account key and MAC.
struct Relayed {
    card: Vec<u8>,
    inviter_key: [u8; 32],
    inviter_mac: [u8; 32],
    joiner_key: [u8; 32],
    joiner_mac: [u8; 32],
}

fn exchange(secret: &[u8; 16], key_a: [u8; 32], key_b: [u8; 32]) -> Relayed {
    let inviter = InviteKeys::derive(secret);
    let joiner = InviteKeys::derive(secret);
    Relayed {
        card: inviter.seal_card(&bytes32("card-nonce")[..12].try_into().unwrap(), br#"{"name":"Example Inviter"}"#),
        inviter_key: key_a,
        inviter_mac: inviter.account_key_mac(Role::Inviter, "account-a", &key_a).unwrap(),
        joiner_key: key_b,
        joiner_mac: joiner.account_key_mac(Role::Joiner, "account-b", &key_b).unwrap(),
    }
}

/// Pairing, end to end: the invite, both MACs checked, the inviter's device founds the group
/// with the partner's device, which joins from the Welcome against the keys it pinned.
fn pair() -> Paired {
    let (seed_a, seed_b) = (bytes32("account-a"), bytes32("account-b"));
    let (key_a, key_b) = (account_public_key(&seed_a), account_public_key(&seed_b));
    let mut ds = Ds::default();
    let mut a1 = Phone::new("account-a", "a1", &seed_a);
    let mut b1 = Phone::new("account-b", "b1", &seed_b);

    let secret = invite_secret("invite");
    let relayed = exchange(&secret, key_a, key_b);
    // The joiner opens the link: the card, then the inviter's key.
    let joiner = InviteKeys::derive(&secret);
    assert_eq!(joiner.open_card(&relayed.card).unwrap(), br#"{"name":"Example Inviter"}"#);
    joiner.check_account_key_mac(Role::Inviter, "account-a", &relayed.inviter_key, &relayed.inviter_mac).unwrap();
    // The inviter checks the joiner's.
    let inviter = InviteKeys::derive(&secret);
    inviter.check_account_key_mac(Role::Joiner, "account-b", &relayed.joiner_key, &relayed.joiner_mac).unwrap();
    let accounts = SpaceAccounts::new(relayed.inviter_key, relayed.joiner_key).unwrap();

    ds.upload("b1", b1.key_packages());
    let kp = ds.claim_in("b1");
    let (space, out) = a1.tx(|p, d, _| Space::found(p, d, accounts, &bytes32(GROUP_ID), vec![kp])).unwrap();
    a1.space = Some(space);
    assert_eq!(out.epoch, 1);
    ds.commit("a1", &out, &["b1"], &[]).unwrap();
    a1.tx(|p, _, s| s.as_mut().unwrap().confirm_commit(p)).unwrap();
    b1.join(&mut ds, Some(accounts)).unwrap();
    assert_eq!((a1.epoch(), b1.epoch()), (1, 1));
    Paired { ds, a1, b1, seed_a, seed_b, accounts }
}

/// A sends to B and B to A, both through the delivery service.
fn talk(ds: &mut Ds, x: &mut Phone, y: &mut Phone) {
    let m = x.send(format!("hello from {}", x.id).as_bytes());
    ds.send(&x.id, m);
    assert_eq!(y.read(ds), format!("hello from {}", x.id).as_bytes());
    let m = y.send(format!("hello from {}", y.id).as_bytes());
    ds.send(&y.id, m);
    assert_eq!(x.read(ds), format!("hello from {}", y.id).as_bytes());
}

fn device_ids(space: &Space) -> Vec<String> {
    let mut ids: Vec<String> = space.members().into_iter().map(|m| m.device_id).collect();
    ids.sort();
    ids
}

#[test]
fn pairing_founds_the_space() {
    let Paired { mut ds, mut a1, mut b1, accounts, .. } = pair();
    assert_eq!(a1.space().accounts(), accounts);
    assert_eq!(device_ids(b1.space()), ["a1", "b1"]);
    assert_eq!(a1.space().group_id(), bytes32(GROUP_ID));
    // Handshakes and application messages travel encrypted.
    let m = a1.send(b"hi");
    assert_eq!(MlsMessageIn::tls_deserialize_exact_bytes(&m).unwrap().wire_format(), WireFormat::PrivateMessage);
    ds.send("a1", m);
    assert_eq!(b1.read(&mut ds), b"hi");
    talk(&mut ds, &mut b1, &mut a1);
}

#[test]
fn pairing_with_a_server_that_swaps_keys_fails_the_mac() {
    let (key_a, key_b) = (account_public_key(&bytes32("account-a")), account_public_key(&bytes32("account-b")));
    let key_server = account_public_key(&bytes32("server's own account"));
    let secret = invite_secret("invite");
    let relayed = exchange(&secret, key_a, key_b);
    let keys = InviteKeys::derive(&secret);
    // The server swaps the joiner's key on its way to the inviter, and the inviter's on its way to
    // the joiner: both MACs fail.
    let swapped_b = keys.check_account_key_mac(Role::Joiner, "account-b", &key_server, &relayed.joiner_mac);
    assert_eq!(swapped_b, Err(CryptoError::Mac));
    let swapped_a = keys.check_account_key_mac(Role::Inviter, "account-a", &key_server, &relayed.inviter_mac);
    assert_eq!(swapped_a, Err(CryptoError::Mac));
    // Nor can it pass the inviter's own key and MAC off as the joiner's.
    let reflected = keys.check_account_key_mac(Role::Joiner, "account-a", &key_a, &relayed.inviter_mac);
    assert_eq!(reflected, Err(CryptoError::Mac));
    // A server without the secret can't make a MAC for its own key.
    let guessed = InviteKeys::derive(&invite_secret("server's guess"));
    let forged = guessed.account_key_mac(Role::Joiner, "account-b", &key_server).unwrap();
    assert_eq!(keys.check_account_key_mac(Role::Joiner, "account-b", &key_server, &forged), Err(CryptoError::Mac));

    // And had the joiner pinned a swapped inviter key, the real group's Welcome is refused.
    let Paired { mut ds, mut a1, seed_b, .. } = pair();
    let mut b2 = Phone::new("account-b", "b2", &seed_b);
    ds.upload("b2", b2.key_packages());
    let kp = ds.claim_in("b2");
    // (a1 adding b2 only to hand b2 a Welcome to check; the rules forbid it outside founding,
    // and b2 refuses it before any rule matters.)
    let welcome = a1
        .tx(|p, d, _| {
            let mut g = MlsGroup::load(p.storage(), &GroupId::from_slice(&bytes32(GROUP_ID))).unwrap().unwrap();
            let (_, welcome, _) = g.add_members(p, &d.signer, &[kp.validate(p.crypto(), ProtocolVersion::Mls10).unwrap()]).unwrap();
            g.clear_pending_commit(p.storage()).unwrap();
            Ok(welcome.tls_serialize_detached().unwrap())
        })
        .unwrap();
    let pinned_wrong = SpaceAccounts::new(key_server, key_b).unwrap();
    let refused = b2.tx(|p, d, _| Space::join_from_welcome(p, d, &welcome, Some(pinned_wrong)).map(|_| ()));
    assert!(matches!(refused, Err(TxError::Mls(MlsError::Refused(Refusal::AccountKeysChanged)))), "{refused:?}");
}

#[test]
fn linking_moves_the_account_keys_and_adds_the_device() {
    let Paired { mut ds, mut a1, mut b1, seed_a, .. } = pair();
    let key_a = account_public_key(&seed_a);
    // a1 shows the QR code; the new device scans it and replies through the server's relay.
    let offer = LinkOffer::new(bytes32("a1 one-time"), invite_secret("link secret"), key_a);
    let scanned = LinkQr::parse(&offer.qr()).unwrap();
    assert_eq!(scanned.offer_id(), offer.offer_id());
    let (reply, channel) = scanned.accept(bytes32("a2 one-time")).unwrap();
    ds.relay.insert("reply".into(), reply.clone());
    let keys = LinkedKeys {
        account_id: "account-a".into(),
        account_seed: Zeroizing::new(seed_a),
        backup_key: Zeroizing::new(bytes32("backup-a")),
    };
    // A server that swaps the reply's one-time key for its own is refused.
    let server_reply = LinkQr::parse(&offer.qr()).unwrap().accept(bytes32("server one-time")).unwrap().0;
    let spliced = [&reply[..1], &server_reply[1..33], &reply[33..]].concat();
    assert_eq!(offer.seal_keys(&spliced, &keys).err(), Some(CryptoError::Mac));
    // The real reply gets the keys.
    let sealed = offer.seal_keys(&ds.relay["reply"], &keys).unwrap();
    let received = channel.open_keys(&sealed).unwrap();
    assert_eq!((received.account_id.as_str(), *received.account_seed, *received.backup_key), ("account-a", seed_a, bytes32("backup-a")));

    // The new device certifies itself and publishes key packages; a1 adds it.
    let mut a2 = Phone::new("account-a", "a2", &received.account_seed);
    ds.upload("a2", a2.key_packages());
    let kp = ds.claim_in("a2");
    a1.commit(&mut ds, &["a2"], &[], |p, d, s| s.add_devices(p, d, vec![kp])).unwrap();
    match b1.sync(&mut ds).as_slice() {
        [Incoming::Commit { committer, joined, removed, .. }] => {
            assert_eq!(committer.device_id, "a1");
            assert_eq!(joined.iter().map(|m| m.device_id.as_str()).collect::<Vec<_>>(), ["a2"]);
            // The joined device's leaf, known once the commit merged (an Option, never a stand-in).
            let a2_leaf = b1.space().members().into_iter().find(|m| m.device_id == "a2").unwrap().leaf;
            assert!(a2_leaf.is_some());
            assert_eq!(joined[0].leaf, a2_leaf);
            assert!(removed.is_empty());
        }
        other => panic!("{other:?}"),
    }
    a2.join(&mut ds, None).unwrap();
    assert_eq!(device_ids(a2.space()), ["a1", "a2", "b1"]);
    talk(&mut ds, &mut a2, &mut b1);
    assert_eq!(a1.sync(&mut ds).len(), 2, "a1 reads both too");
}

#[test]
fn recovery_join_by_external_commit() {
    let Paired { mut ds, mut a1, mut b1, seed_a, accounts, .. } = pair();
    // At setup, a1 sealed the vault with the recovery key.
    let secret = invite_secret("recovery secret");
    let code = recovery::encode(&secret);
    let contents = VaultContents {
        account_key: seed_a,
        backup_key: bytes32("backup-a"),
        partner_account_key: Some(accounts.b),
        partner_verified: true,
    };
    let vault = seal_vault(&secret, &bytes32("vault salt"), "account-a", &contents).unwrap();

    // a1 is lost. A new phone: the code opens the vault, the device certifies itself and joins
    // by external commit from the GroupInfo the server holds.
    let opened = open_vault(&recovery::parse(&code).unwrap(), "account-a", &vault).unwrap();
    let mut a3 = Phone::new("account-a", "a3", &opened.account_key);
    let pinned = SpaceAccounts::new(account_public_key(&opened.account_key), opened.partner_account_key.unwrap()).unwrap();
    let group_info = ds.group_info.clone();
    let (space, out) = a3.tx(|p, d, _| Space::join_by_external_commit(p, d, &group_info, Some(pinned))).unwrap();
    a3.space = Some(space);
    assert_eq!(
        MlsMessageIn::tls_deserialize_exact_bytes(&out.commit).unwrap().wire_format(),
        WireFormat::PublicMessage,
        "external joins are public, as MLS requires"
    );
    ds.commit("a3", &out, &[], &[]).unwrap();
    match b1.sync(&mut ds).as_slice() {
        [Incoming::Commit { committer, joined, .. }] => {
            assert_eq!(committer.device_id, "a3");
            assert_eq!(joined.len(), 1);
            let a3_leaf = b1.space().members().into_iter().find(|m| m.device_id == "a3").unwrap().leaf;
            assert!(a3_leaf.is_some());
            assert_eq!((committer.leaf, joined[0].leaf), (a3_leaf, a3_leaf));
        }
        other => panic!("{other:?}"),
    }
    // The recovered device removes the lost one.
    a3.commit(&mut ds, &[], &["a1"], |p, d, s| s.remove_devices(p, d, &["a1"])).unwrap();
    match b1.sync(&mut ds).as_slice() {
        [Incoming::Commit { removed, .. }] => assert_eq!(removed[0].device_id, "a1"),
        other => panic!("{other:?}"),
    }
    assert_eq!(device_ids(b1.space()), ["a3", "b1"]);
    talk(&mut ds, &mut a3, &mut b1);
    // The lost phone (say, found by someone else) learns it was removed and reads nothing new.
    let lost: Vec<Incoming> = a1.sync(&mut ds);
    assert!(matches!(lost.last(), Some(Incoming::Commit { removed_self: true, .. })), "{lost:?}");
    let later = b1.send(b"after the recovery");
    assert!(a1.process(&later).is_err());

    // A wrong recovery code opens nothing.
    let mut wrong = secret;
    wrong[0] ^= 1;
    assert_eq!(open_vault(&wrong, "account-a", &vault).unwrap_err(), CryptoError::Decrypt);
}

#[test]
fn removal_the_removed_device_cannot_read_new_epochs() {
    let Paired { mut ds, mut a1, mut b1, seed_a, seed_b, .. } = pair();
    let mut a2 = Phone::new("account-a", "a2", &seed_a);
    ds.upload("a2", a2.key_packages());
    let kp = ds.claim_in("a2");
    a1.commit(&mut ds, &["a2"], &[], |p, d, s| s.add_devices(p, d, vec![kp])).unwrap();
    a2.join(&mut ds, None).unwrap();
    b1.sync(&mut ds);
    let before = a1.send(b"before the removal");
    ds.send("a1", before);
    assert_eq!(a2.read(&mut ds), b"before the removal");
    b1.sync(&mut ds);

    // a1 removes a2.
    a1.commit(&mut ds, &[], &["a2"], |p, d, s| s.remove_devices(p, d, &["a2"])).unwrap();
    assert!(matches!(b1.sync(&mut ds).as_slice(), [Incoming::Commit { removed, .. }] if removed[0].device_id == "a2"));
    assert!(matches!(a2.sync(&mut ds).as_slice(), [Incoming::Commit { removed_self: true, .. }]));
    assert!(!a2.space().is_active());
    let after = a1.send(b"after the removal");
    ds.send("a1", after.clone());
    assert_eq!(b1.read(&mut ds), b"after the removal");
    assert!(ds.take("a2").is_empty(), "the server stops delivering to a2");
    assert!(a2.process(&after).is_err(), "a2 can't read the new epoch");
    // b1 can't remove a1: not its account (refused before anything is sent).
    let refused = b1.tx(|p, d, s| s.as_mut().unwrap().remove_devices(p, d, &["a1"]).map(|_| ()));
    assert!(matches!(refused, Err(TxError::Mls(MlsError::NotFound))), "{refused:?}");

    // Signing out: b2 proposes its own removal; b1 commits it with its next update.
    let mut b2 = Phone::new("account-b", "b2", &seed_b);
    ds.upload("b2", b2.key_packages());
    let kp = ds.claim_in("b2");
    b1.commit(&mut ds, &["b2"], &[], |p, d, s| s.add_devices(p, d, vec![kp])).unwrap();
    b2.join(&mut ds, None).unwrap();
    a1.sync(&mut ds);
    let leave = b2.tx(|p, d, s| s.as_mut().unwrap().leave(p, d)).unwrap();
    ds.send("b2", leave);
    assert!(matches!(a1.sync(&mut ds).as_slice(), [Incoming::Proposal { sender }] if sender.device_id == "b2"));
    assert!(matches!(b1.sync(&mut ds).as_slice(), [Incoming::Proposal { .. }]));
    b1.commit(&mut ds, &[], &["b2"], |p, d, s| s.update(p, d)).unwrap();
    assert!(matches!(a1.sync(&mut ds).as_slice(), [Incoming::Commit { removed, .. }] if removed[0].device_id == "b2"));
    assert!(matches!(b2.sync(&mut ds).as_slice(), [Incoming::Commit { removed_self: true, .. }]));
    assert_eq!(device_ids(a1.space()), ["a1", "b1"]);
    talk(&mut ds, &mut a1, &mut b1);
}

const DAY: i64 = 86_400;

/// Phase 6c (ENCRYPTION.md §12.4): a device whose leaf is 30 days old is away. Any member's next
/// commit removes it, whichever account it belongs to; before then the partner's removal of it is
/// refused, as any removal of the other account's devices is.
#[test]
fn a_device_away_for_30_days_is_removed_by_the_next_commit_of_either_account() {
    let Paired { mut ds, mut a1, mut b1, seed_a, .. } = pair();
    // a2 joins and is never opened again: its leaf stays its key package's.
    let mut a2 = Phone::new("account-a", "a2", &seed_a);
    ds.upload("a2", a2.key_packages());
    let kp = ds.claim_in("a2");
    a1.commit(&mut ds, &["a2"], &[], |p, d, s| s.add_devices(p, d, vec![kp])).unwrap();
    a2.join(&mut ds, None).unwrap();
    b1.sync(&mut ds);
    let a2_leaf = a1.space().members().into_iter().find(|m| m.device_id == "a2").and_then(|m| m.leaf).unwrap();

    // 20 days on, a1 and b1 update their leaves (the core's weekly Update); a2 isn't away yet, and
    // b1 removing it is refused.
    ilov3u_mls::clock::shift(20 * DAY);
    a1.commit(&mut ds, &[], &[], |p, d, s| s.update(p, d)).unwrap();
    b1.sync(&mut ds);
    b1.commit(&mut ds, &[], &[], |p, d, s| s.update(p, d)).unwrap();
    a1.sync(&mut ds);
    assert!(b1.space().away_members().is_empty());
    let c = raw_commit(&mut b1, |p, d, g| g.remove_members(p, &d.signer, &[LeafNodeIndex::new(a2_leaf)]).unwrap().0);
    match a1.process(&c).unwrap() {
        Incoming::Refused(warning) => assert_eq!(warning.refusal, Refusal::OtherAccountsDevice),
        other => panic!("not refused: {other:?}"),
    }
    // (b1 spent its handshake secret for this epoch on that refused commit: a1 moves the epoch on.)
    a1.commit(&mut ds, &[], &[], |p, d, s| s.update(p, d)).unwrap();
    b1.sync(&mut ds);
    // Each leaf says when it was made (the leaf-time extension), a2's its key package's date.
    let made = |leaf: u32| a1.space().leaf_made_at(leaf).unwrap() as i64;
    let now = ilov3u_mls::clock::now() as i64;
    assert!((now - made(a1.space().own_leaf())).abs() < 60);
    assert!((now - made(a2_leaf) - 20 * DAY).abs() < 2 * 3600);

    // 31 days after a2's key package: b1's next commit (an update) removes it, as away.
    ilov3u_mls::clock::shift(11 * DAY);
    let away: Vec<String> = b1.space().away_members().into_iter().map(|m| m.device_id).collect();
    assert_eq!(away, ["a2"]);
    let out = b1.tx(|p, d, s| s.as_mut().unwrap().update(p, d)).unwrap();
    assert_eq!(out.away.iter().map(|m| m.device_id.as_str()).collect::<Vec<_>>(), ["a2"]);
    ds.commit("b1", &out, &[], &["a2"]).unwrap();
    b1.tx(|p, _, s| s.as_mut().unwrap().confirm_commit(p)).unwrap();
    match a1.sync(&mut ds).as_slice() {
        [Incoming::Commit { committer, removed, away, removed_self: false, .. }] => {
            assert_eq!(committer.device_id, "b1");
            assert_eq!(removed.iter().map(|m| m.device_id.as_str()).collect::<Vec<_>>(), ["a2"]);
            assert_eq!(away.iter().map(|m| m.device_id.as_str()).collect::<Vec<_>>(), ["a2"]);
        }
        other => panic!("{other:?}"),
    }
    assert_eq!(device_ids(a1.space()), ["a1", "b1"]);
    assert_eq!(device_ids(b1.space()), ["a1", "b1"]);
    // A device in use is never away: a1's and b1's leaves are 11 days old and 0.
    assert!(a1.space().away_members().is_empty() && b1.space().away_members().is_empty());
    talk(&mut ds, &mut a1, &mut b1);
    ilov3u_mls::clock::shift(-31 * DAY);
}

/// Has a1 build a commit with raw OpenMLS (bypassing ilov3u-mls's own checks), then drops it
/// locally, as a misbehaving device would after sending it.
fn raw_commit(
    a1: &mut Phone,
    f: impl FnOnce(&Provider, &Device, &mut MlsGroup) -> MlsMessageOut,
) -> Vec<u8> {
    a1.tx(|p, d, _| {
        let mut g = MlsGroup::load(p.storage(), &GroupId::from_slice(&bytes32(GROUP_ID))).unwrap().unwrap();
        let commit = f(p, d, &mut g);
        g.clear_pending_commit(p.storage()).unwrap();
        Ok(commit.tls_serialize_detached().unwrap())
    })
    .unwrap()
}

fn other_device_kp(account_id: &str, device_id: &str, seed: &[u8; 32]) -> KeyPackage {
    let provider = OpenMlsRustCrypto::default();
    Device::create(&provider, seed, account_id, device_id, NOW).unwrap().key_package(&provider).unwrap()
}

#[test]
fn an_external_join_with_a_new_key_under_an_existing_device_id_is_refused() {
    // QC6 F1: someone who holds account a's key (its recovery code and the vault) certifies a new
    // signature key under a1's device id and joins by external commit, hoping to take a1's place.
    let Paired { mut ds, mut a1, mut b1, seed_a, .. } = pair();
    let a1_leaf = a1.space().own_leaf();
    let mut fake = Phone::new("account-a", "a1", &seed_a);
    assert_ne!(fake.device.cert.device_key, a1.device.cert.device_key);

    // OpenMLS's own builder removes only a leaf with the joiner's key, so its commit keeps the real
    // a1 and the group would hold "a1" twice: refused (here by the joiner's own check, as every
    // receiver's limits would).
    let group_info = ds.group_info.clone();
    let built = fake.tx(|p, d, _| Space::join_by_external_commit(p, d, &group_info, None).map(|_| ()));
    assert!(matches!(built, Err(TxError::Mls(MlsError::Refused(Refusal::DuplicateDevice)))), "{built:?}");
    // A hand-made one that also removes the real a1 (OpenMLS leaves that check to the
    // application): refused by the external-join rule, through the receivers' own code.
    assert_eq!(b1.space().check_external_join(&fake.device.cert, &[a1_leaf]), Err(Refusal::ExternalRemoval));
    assert_eq!(a1.space().check_external_join(&fake.device.cert, &[a1_leaf]), Err(Refusal::ExternalRemoval));
    // The real a1 rejoining as itself (the self-heal's resync) removes its own old leaf: allowed,
    // but only that one leaf.
    assert_eq!(b1.space().check_external_join(&a1.device.cert, &[a1_leaf]), Ok(()));
    let b1_leaf = b1.space().own_leaf();
    assert_eq!(b1.space().check_external_join(&a1.device.cert, &[a1_leaf, b1_leaf]), Err(Refusal::ExternalRemoval));
    // A new device under its own new id may join (a recovery), but removes nothing on the way in.
    let a3 = Phone::new("account-a", "a3", &seed_a);
    assert_eq!(b1.space().check_external_join(&a3.device.cert, &[]), Ok(()));
    assert_eq!(b1.space().check_external_join(&a3.device.cert, &[a1_leaf]), Err(Refusal::ExternalRemoval));

    // Nothing changed: the real a1 and b1 still talk in epoch 1.
    assert_eq!(b1.epoch(), 1);
    assert_eq!(device_ids(b1.space()), ["a1", "b1"]);
    talk(&mut ds, &mut a1, &mut b1);
}

#[test]
fn a_rule_breaking_commit_is_refused() {
    let Paired { mut ds, mut a1, mut b1, seed_a, seed_b, accounts } = pair();
    let refused_with = |b1: &mut Phone, commit: &[u8]| match b1.process(commit).unwrap() {
        Incoming::Refused(warning) => {
            assert_eq!(warning.epoch, 1);
            warning.refusal
        }
        other => panic!("not refused: {other:?}"),
    };
    let b1_leaf = LeafNodeIndex::new(b1.space().own_leaf());

    // a1 removes b1, a device of the other account.
    let c = raw_commit(&mut a1, |p, d, g| g.remove_members(p, &d.signer, &[b1_leaf]).unwrap().0);
    assert_eq!(refused_with(&mut b1, &c), Refusal::OtherAccountsDevice);
    // a1 adds a device of the other account.
    let kp = other_device_kp("account-b", "b9", &seed_b);
    let c = raw_commit(&mut a1, |p, d, g| g.add_members(p, &d.signer, &[kp]).unwrap().0);
    assert_eq!(refused_with(&mut b1, &c), Refusal::OtherAccountsDevice);
    // a1 adds a stranger's device.
    let kp = other_device_kp("account-c", "c1", &bytes32("account-c"));
    let c = raw_commit(&mut a1, |p, d, g| g.add_members(p, &d.signer, &[kp]).unwrap().0);
    assert_eq!(refused_with(&mut b1, &c), Refusal::UnknownAccount);
    // a1 adds five more of its own devices: six on one account.
    let kps: Vec<KeyPackage> = (2..=6).map(|i| other_device_kp("account-a", &format!("a{i}"), &seed_a)).collect();
    let c = raw_commit(&mut a1, |p, d, g| g.add_members(p, &d.signer, &kps).unwrap().0);
    assert_eq!(refused_with(&mut b1, &c), Refusal::TooManyDevices);
    // a1 swaps the space's account keys.
    let swapped = SpaceAccounts::new(accounts.a, account_public_key(&bytes32("account-c"))).unwrap();
    let c = raw_commit(&mut a1, |p, d, g| {
        g.update_group_context_extensions(p, swapped.group_context_extensions(), &d.signer).unwrap().0
    });
    assert_eq!(refused_with(&mut b1, &c), Refusal::BadRestore, "a key change that isn't a whole restore");

    // Nothing was merged: b1 is still in epoch 1, and the two still talk.
    assert_eq!(b1.epoch(), 1);
    a1.tx(|p, _, s| {
        *s = Space::load(p, &bytes32(GROUP_ID))?;
        Ok(())
    })
    .unwrap();
    talk(&mut ds, &mut a1, &mut b1);
    // ilov3u-mls itself won't build such a commit.
    let kp = key_package_in(&other_device_kp("account-b", "b9", &seed_b).tls_serialize_detached().unwrap());
    let refused = a1.tx(|p, d, s| s.as_mut().unwrap().add_devices(p, d, vec![kp]).map(|_| ()));
    assert!(matches!(refused, Err(TxError::Mls(MlsError::Refused(Refusal::OtherAccountsDevice)))), "{refused:?}");

    // A Welcome into a group with a stranger in it is refused too.
    let mut b2 = Phone::new("account-b", "b2", &seed_b);
    ds.upload("b2", b2.key_packages());
    let b2_kp = ds.claim_in("b2");
    let stranger = other_device_kp("account-c", "c1", &bytes32("account-c"));
    let welcome = a1
        .tx(|p, d, _| {
            let mut g = MlsGroup::load(p.storage(), &GroupId::from_slice(&bytes32(GROUP_ID))).unwrap().unwrap();
            let b2_kp = b2_kp.validate(p.crypto(), ProtocolVersion::Mls10).unwrap();
            let (_, welcome, _) = g.add_members(p, &d.signer, &[b2_kp, stranger]).unwrap();
            g.clear_pending_commit(p.storage()).unwrap();
            Ok(welcome.tls_serialize_detached().unwrap())
        })
        .unwrap();
    let refused = b2.tx(|p, d, _| Space::join_from_welcome(p, d, &welcome, Some(accounts)).map(|_| ()));
    assert!(matches!(refused, Err(TxError::Mls(MlsError::Refused(Refusal::UnknownAccount)))), "{refused:?}");
}

#[test]
fn a_commit_race_one_wins_and_the_other_retries() {
    let Paired { mut ds, mut a1, mut b1, .. } = pair();
    // Both commit an update in epoch 1.
    let out_a = a1.tx(|p, d, s| s.as_mut().unwrap().update(p, d)).unwrap();
    let out_b = b1.tx(|p, d, s| s.as_mut().unwrap().update(p, d)).unwrap();
    assert_eq!((out_a.epoch, out_b.epoch), (2, 2));
    // a1's arrives first and wins; b1's gets a 409.
    ds.commit("a1", &out_a, &[], &[]).unwrap();
    a1.tx(|p, _, s| s.as_mut().unwrap().confirm_commit(p)).unwrap();
    assert_eq!(ds.commit("b1", &out_b, &[], &[]), Err(409));
    // b1 drops its own, processes the winner, and retries.
    b1.tx(|p, _, s| s.as_mut().unwrap().discard_commit(p)).unwrap();
    assert!(!b1.space().has_pending_commit());
    assert!(matches!(b1.sync(&mut ds).as_slice(), [Incoming::Commit { committer, epoch: 2, .. }] if committer.device_id == "a1"));
    b1.commit(&mut ds, &[], &[], |p, d, s| s.update(p, d)).unwrap();
    assert!(matches!(a1.sync(&mut ds).as_slice(), [Incoming::Commit { epoch: 3, .. }]));
    assert_eq!((a1.epoch(), b1.epoch(), ds.epoch), (3, 3, 3));
    talk(&mut ds, &mut a1, &mut b1);
    // A message from the epoch before still opens (5 past epochs kept).
    let late = a1.send(b"sent in epoch 3");
    b1.commit(&mut ds, &[], &[], |p, d, s| s.update(p, d)).unwrap();
    a1.sync(&mut ds);
    assert!(matches!(b1.process(&late).unwrap(), Incoming::Application { data, .. } if data == b"sent in epoch 3"));
}

#[test]
fn key_package_exhaustion_falls_back_to_the_last_resort_package() {
    let Paired { mut ds, mut a1, mut b1, seed_b, accounts, .. } = pair();
    let mut b2 = Phone::new("account-b", "b2", &seed_b);
    let uploaded = b2.key_packages();
    assert_eq!(uploaded.len(), 11, "10 one-time packages and a last-resort one");
    ds.upload("b2", uploaded.clone());
    let claimed: Vec<Vec<u8>> = (0..13).map(|_| ds.claim("b2").unwrap()).collect();
    assert_eq!(claimed[..10], uploaded[..10], "each one-time package handed out once");
    assert!(claimed[10..].iter().all(|kp| *kp == uploaded[10]), "then the last-resort one, again and again");
    let crypto = OpenMlsRustCrypto::default();
    let validate = |kp: &[u8]| key_package_in(kp).validate(crypto.crypto(), ProtocolVersion::Mls10).unwrap();
    assert!(claimed[..10].iter().all(|kp| !validate(kp).last_resort()));
    let last_resort = validate(&claimed[10]);
    assert!(last_resort.last_resort());
    assert_eq!(last_resort.life_time().not_after() - last_resort.life_time().not_before(), 30 * 24 * 3600 + 3600);

    // b1 adds b2 from the last-resort package; b2 joins, and keeps its private part for next time.
    b1.commit(&mut ds, &["b2"], &[], |p, d, s| s.add_devices(p, d, vec![key_package_in(&claimed[10])])).unwrap();
    a1.sync(&mut ds);
    b2.join(&mut ds, Some(accounts)).unwrap();
    let kept = b2
        .tx(|p, _, _| {
            let r = last_resort.hash_ref(p.crypto()).unwrap();
            Ok(p.storage().key_package::<_, KeyPackageBundle>(&r).unwrap().is_some())
        })
        .unwrap();
    assert!(kept, "a last-resort package survives its use");
    talk(&mut ds, &mut b2, &mut a1);

    // A one-time package is deleted on use.
    let mut b3 = Phone::new("account-b", "b3", &seed_b);
    ds.upload("b3", b3.key_packages());
    let one_time = ds.claim("b3").unwrap();
    b1.commit(&mut ds, &["b3"], &[], |p, d, s| s.add_devices(p, d, vec![key_package_in(&one_time)])).unwrap();
    b3.join(&mut ds, Some(accounts)).unwrap();
    let kept = b3
        .tx(|p, _, _| {
            let r = validate(&one_time).hash_ref(p.crypto()).unwrap();
            Ok(p.storage().key_package::<_, KeyPackageBundle>(&r).unwrap().is_some())
        })
        .unwrap();
    assert!(!kept, "a one-time package is gone after its Welcome");
}

const CHILD_ENV: &str = "ILOV3U_TEST_SHARED_STORE";
const MESSAGES: u32 = 24;

fn load_messages(inbox: &std::path::Path) -> Vec<Vec<u8>> {
    (0..MESSAGES).map(|i| std::fs::read(inbox.join(format!("{i}.bin"))).unwrap()).collect()
}

/// Two OS processes (as the app and its notification extension would be) share b1's store. Each
/// loops: take the lock, load the device and the group from the store (cold), process the next
/// message, save the plaintext, release. Whoever holds the lock, every message is processed once
/// and in order, and the store is left consistent for a third process.
#[test]
fn two_processes_share_one_store() {
    let Paired { mut ds, mut a1, mut b1, .. } = pair();
    let inbox = TempDir::new("inbox");
    for i in 0..MESSAGES {
        let m = a1.send(format!("message {i}").as_bytes());
        std::fs::write(inbox.path().join(format!("{i}.bin")), m).unwrap();
    }
    b1.tx(|p, _, s| {
        p.store().put_meta("group", &s.as_ref().unwrap().group_id()).map_err(|_| MlsError::NotFound)?;
        Ok(())
    })
    .unwrap();
    let exe = std::env::current_exe().unwrap();
    let children: Vec<_> = (0..2)
        .map(|_| {
            Command::new(&exe)
                .args(["--exact", "child_process_takes_messages", "--ignored", "--nocapture", "--test-threads", "1"])
                .env(CHILD_ENV, format!("{}|{}", b1.dir.path().display(), inbox.path().display()))
                .output_async()
        })
        .collect();
    let mut processed = 0;
    for child in children {
        let out = child.wait_with_output().unwrap();
        let stdout = String::from_utf8_lossy(&out.stdout);
        assert!(out.status.success(), "child failed:\n{stdout}\n{}", String::from_utf8_lossy(&out.stderr));
        assert!(stdout.contains("1 passed"), "the child test didn't run:\n{stdout}");
        let line = stdout
            .lines()
            .find_map(|l| l.find("child: ").map(|at| &l[at..]))
            .unwrap_or_else(|| panic!("no child report:\n{stdout}"));
        println!("{line}");
        processed += line.split("processed ").nth(1).unwrap().split(' ').next().unwrap().parse::<u32>().unwrap();
    }
    assert_eq!(processed, MESSAGES, "every message processed exactly once");

    // A third process (this one) loads the state the two left and carries on.
    b1.space = None;
    let items = b1
        .tx(|p, _, s| {
            *s = Space::load(p, &bytes32(GROUP_ID))?;
            let next = p.store().meta("next").unwrap().unwrap();
            assert_eq!(u32::from_be_bytes(next.as_slice().try_into().unwrap()), MESSAGES);
            Ok((0..MESSAGES).map(|i| p.store().item(&format!("m{i}")).unwrap().unwrap().to_vec()).collect::<Vec<_>>())
        })
        .unwrap();
    for (i, item) in items.iter().enumerate() {
        assert_eq!(item, format!("message {i}").as_bytes());
    }
    talk(&mut ds, &mut a1, &mut b1);
}

/// The child side of [`two_processes_share_one_store`]; does nothing when run on its own.
#[test]
#[ignore = "run by two_processes_share_one_store in child processes"]
fn child_process_takes_messages() {
    let Ok(paths) = std::env::var(CHILD_ENV) else { return };
    let (store_dir, inbox) = paths.split_once('|').unwrap();
    // Messages are read before any lock is taken: the lock is never held across I/O.
    let messages = load_messages(std::path::Path::new(inbox));
    let provider = Provider::open(std::path::Path::new(store_dir), &bytes32("store-key/b1")).unwrap();
    let mut count = 0;
    loop {
        let done = provider
            .store()
            .transact(|store| {
                let next = store.meta("next")?.map(|v| u32::from_be_bytes(v.as_slice().try_into().unwrap())).unwrap_or(0);
                if next >= MESSAGES {
                    return Ok::<_, TxError>(true);
                }
                let device = Device::load(&provider, &store.meta("certificate")?.unwrap())?;
                let mut space = Space::load(&provider, &store.meta("group")?.unwrap())?.unwrap();
                match space.process(&provider, &messages[next as usize])? {
                    Incoming::Application { data, sender } => {
                        assert_eq!(sender.device_id, "a1");
                        let _ = device.account_key();
                        store.put_item(&format!("m{next}"), &data)?;
                    }
                    other => panic!("{other:?}"),
                }
                store.put_meta("next", &(next + 1).to_be_bytes())?;
                Ok(false)
            })
            .unwrap();
        if done {
            break;
        }
        count += 1;
        std::thread::sleep(Duration::from_millis(1));
    }
    let stats = provider.store().lock_stats();
    println!(
        "child: pid {} processed {count} messages; lock held at most {:?}, {:?} on average, over {} holds",
        std::process::id(),
        stats.max,
        stats.total / stats.count as u32,
        stats.count
    );
    assert!(stats.max < Duration::from_secs(1), "the lock is held for milliseconds, not seconds");
}

trait SpawnOutput {
    fn output_async(&mut self) -> std::process::Child;
}

impl SpawnOutput for Command {
    fn output_async(&mut self) -> std::process::Child {
        self.stdout(std::process::Stdio::piped()).stderr(std::process::Stdio::piped()).spawn().unwrap()
    }
}

/// The founding exception, narrowly (the owner's call on 3b): only the founding commit adds the
/// other account's devices, and only devices of the two account keys pinned by the pairing MACs.
/// A founding with a third account is refused by the founder's own core, and by every joiner,
/// which checks the whole Welcome.
#[test]
fn a_founding_commit_with_a_third_account_is_refused() {
    let (seed_a, seed_b, seed_c) = (bytes32("account-a"), bytes32("account-b"), bytes32("account-c"));
    let accounts = SpaceAccounts::new(account_public_key(&seed_a), account_public_key(&seed_b)).unwrap();
    let mut ds = Ds::default();
    let mut a1 = Phone::new("account-a", "a1", &seed_a);
    let mut b1 = Phone::new("account-b", "b1", &seed_b);
    let mut c1 = Phone::new("account-c", "c1", &seed_c);
    ds.upload("b1", b1.key_packages());
    ds.upload("c1", c1.key_packages());

    // ilov3u-mls won't found a space with a third account's device in it.
    let (b1_kp, c1_kp) = (ds.claim_in("b1"), ds.claim_in("c1"));
    let refused = a1.tx(|p, d, _| Space::found(p, d, accounts, &bytes32(GROUP_ID), vec![b1_kp, c1_kp]).map(|_| ()));
    assert!(matches!(refused, Err(TxError::Mls(MlsError::Refused(Refusal::UnknownAccount)))), "{refused:?}");

    // A founder that skips the check (raw OpenMLS): b1 refuses the Welcome.
    let raw_founding = |a1: &mut Phone, ds: &mut Ds, keys: SpaceAccounts, adds: &[&str]| -> Vec<u8> {
        let kps: Vec<KeyPackageIn> = adds.iter().map(|id| ds.claim_in(id)).collect();
        a1.tx(|p, d, _| {
            let config = MlsGroupCreateConfig::builder()
                .ciphersuite(ilov3u_mls::CIPHERSUITE)
                .use_ratchet_tree_extension(true)
                .capabilities(ilov3u_mls::accounts::capabilities())
                .with_group_context_extensions(keys.group_context_extensions())
                .build();
            let mut g =
                MlsGroup::new_with_group_id(p, &d.signer, &config, GroupId::random(p.rand()), d.credential.clone()).unwrap();
            let kps: Vec<KeyPackage> =
                kps.into_iter().map(|k| k.validate(p.crypto(), ProtocolVersion::Mls10).unwrap()).collect();
            let (_, welcome, _) = g.add_members(p, &d.signer, &kps).unwrap();
            Ok(welcome.tls_serialize_detached().unwrap())
        })
        .unwrap()
    };
    let welcome = raw_founding(&mut a1, &mut ds, accounts, &["b1", "c1"]);
    let refused = b1.tx(|p, d, _| Space::join_from_welcome(p, d, &welcome, Some(accounts)).map(|_| ()));
    assert!(matches!(refused, Err(TxError::Mls(MlsError::Refused(Refusal::UnknownAccount)))), "{refused:?}");

    // A founding that names the third account in place of the partner's pinned key.
    let swapped = SpaceAccounts::new(account_public_key(&seed_a), account_public_key(&seed_c)).unwrap();
    ds.upload("b1", b1.key_packages());
    let welcome = raw_founding(&mut a1, &mut ds, swapped, &["b1"]);
    let refused = b1.tx(|p, d, _| Space::join_from_welcome(p, d, &welcome, Some(accounts)).map(|_| ()));
    assert!(matches!(refused, Err(TxError::Mls(MlsError::Refused(Refusal::AccountKeysChanged)))), "{refused:?}");
    // Nothing was joined.
    assert!(b1.space.is_none());
}

/// a1 commits a restore-shaped commit with raw OpenMLS: the extensions, adds and removals given.
fn raw_restore(a1: &mut Phone, accounts: SpaceAccounts, adds: Vec<KeyPackage>, removals: Vec<LeafNodeIndex>) -> Vec<u8> {
    raw_commit(a1, |p, d, g| {
        g.commit_builder()
            .propose_group_context_extensions(accounts.group_context_extensions())
            .unwrap()
            .propose_adds(adds)
            .propose_removals(removals)
            .force_self_update(true)
            .load_psks(p.storage())
            .unwrap()
            .build(p.rand(), p.crypto(), &d.signer, |_| true)
            .unwrap()
            .stage_commit(p)
            .unwrap()
            .into_messages()
            .0
    })
}

/// ENCRYPTION.md §4, decision 3: b starts over without the recovery key (a new account key, no
/// device left), and a1, having checked the new key in person, restores b's place in the space.
#[test]
fn a_partner_assisted_restore_replaces_one_key_and_nothing_else() {
    let Paired { mut ds, mut a1, mut b1, seed_a, seed_b, accounts } = pair();
    let mut a2 = Phone::new("account-a", "a2", &seed_a);
    ds.upload("a2", a2.key_packages());
    let kp = ds.claim_in("a2");
    a1.commit(&mut ds, &["a2"], &[], |p, d, s| s.add_devices(p, d, vec![kp])).unwrap();
    a2.join(&mut ds, None).unwrap();
    b1.sync(&mut ds);
    let seed_new = bytes32("account-b-again");
    let new_key = account_public_key(&seed_new);
    let restored = SpaceAccounts::new(accounts.a, new_key).unwrap();
    let mut b2 = Phone::new("account-b", "b2", &seed_new);
    ds.upload("b2", b2.key_packages());

    // Receivers refuse commits that break the rules (a2 checks; nothing merges).
    let refused_with = |x: &mut Phone, commit: &[u8]| match x.process(commit).unwrap() {
        Incoming::Refused(warning) => warning.refusal,
        other => panic!("not refused: {other:?}"),
    };
    let b1_leaf = LeafNodeIndex::new(b1.space().own_leaf());
    let a2_leaf = LeafNodeIndex::new(a2.space().own_leaf());
    let new_kp = || other_device_kp("account-b", "b8", &seed_new);
    // The old device stays.
    let c = raw_restore(&mut a1, restored, vec![new_kp()], vec![]);
    assert_eq!(refused_with(&mut a2, &c), Refusal::BadRestore);
    // The committer removes one of its own devices too.
    let c = raw_restore(&mut a1, restored, vec![new_kp()], vec![b1_leaf, a2_leaf]);
    assert_eq!(refused_with(&mut a2, &c), Refusal::BadRestore);
    // The committer's own key changes instead.
    let mine = SpaceAccounts::new(account_public_key(&bytes32("account-a-again")), accounts.b).unwrap();
    let c = raw_restore(&mut a1, mine, vec![other_device_kp("account-a", "a9", &bytes32("account-a-again"))], vec![]);
    assert!(matches!(refused_with(&mut a2, &c), Refusal::BadRestore | Refusal::NotOwnLeaf | Refusal::BadCertificate));
    // A device of another account under the new key.
    let c = raw_restore(&mut a1, restored, vec![other_device_kp("account-c", "c1", &seed_new)], vec![b1_leaf]);
    assert_eq!(refused_with(&mut a2, &c), Refusal::BadRestore);
    // A key change with no device under the new key.
    let c = raw_restore(&mut a1, restored, vec![], vec![b1_leaf]);
    assert_eq!(refused_with(&mut a2, &c), Refusal::BadRestore);
    assert_eq!(a2.epoch(), 2);
    a1.tx(|p, _, s| {
        *s = Space::load(p, &bytes32(GROUP_ID))?;
        Ok(())
    })
    .unwrap();

    // ilov3u-mls won't build those either.
    let refused = a1.tx(|p, d, s| {
        let kp = key_package_in(&other_device_kp("account-b", "b9", &seed_b).tls_serialize_detached().unwrap());
        s.as_mut().unwrap().restore_partner(p, d, new_key, vec![kp]).map(|_| ())
    });
    assert!(matches!(refused, Err(TxError::Mls(MlsError::Refused(_)))), "a device under the old key: {refused:?}");
    let refused = a1.tx(|p, d, s| {
        let kp = key_package_in(&other_device_kp("account-c", "c1", &seed_new).tls_serialize_detached().unwrap());
        s.as_mut().unwrap().restore_partner(p, d, new_key, vec![kp]).map(|_| ())
    });
    assert!(matches!(refused, Err(TxError::Mls(MlsError::Refused(Refusal::BadRestore)))), "{refused:?}");
    let refused = a1.tx(|p, d, s| s.as_mut().unwrap().restore_partner(p, d, accounts.a, vec![]).map(|_| ()));
    assert!(matches!(refused, Err(TxError::Mls(MlsError::Refused(Refusal::BadRestore)))), "{refused:?}");

    // The restore: a1 replaces b's key, removes b1 and adds b2.
    let kp = ds.claim_in("b2");
    a1.commit(&mut ds, &["b2"], &["b1"], |p, d, s| s.restore_partner(p, d, new_key, vec![kp])).unwrap();
    assert_eq!(a1.space().accounts(), restored);
    match a2.sync(&mut ds).as_slice() {
        [Incoming::Commit { restored: Some(r), removed, joined, .. }] => {
            assert_eq!(*r, Restored { old_key: accounts.b, new_key });
            assert_eq!(removed.iter().map(|m| m.device_id.as_str()).collect::<Vec<_>>(), ["b1"]);
            assert_eq!(joined.iter().map(|m| m.device_id.as_str()).collect::<Vec<_>>(), ["b2"]);
        }
        other => panic!("{other:?}"),
    }
    assert_eq!(a2.space().accounts(), restored);
    assert!(matches!(b1.sync(&mut ds).as_slice(), [Incoming::Commit { removed_self: true, .. }]));
    // b2 joins against the two keys it checked in person (in either order).
    let wrong = b2.tx(|p, d, _| {
        Space::join_from_welcome(p, d, ds.welcomes.get("b2").unwrap(), Some(accounts)).map(|_| ())
    });
    assert!(matches!(wrong, Err(TxError::Mls(MlsError::Refused(Refusal::AccountKeysChanged)))), "{wrong:?}");
    b2.join(&mut ds, Some(SpaceAccounts::new(new_key, accounts.a).unwrap())).unwrap();
    assert_eq!(device_ids(b2.space()), ["a1", "a2", "b2"]);
    talk(&mut ds, &mut a1, &mut b2);
    assert_eq!(a2.sync(&mut ds).len(), 2, "a2 reads both");
    talk(&mut ds, &mut b2, &mut a2);
    a1.sync(&mut ds);
    // Ordinary commits work afterwards, under the new keys.
    let mut b3 = Phone::new("account-b", "b3", &seed_new);
    ds.upload("b3", b3.key_packages());
    let kp = ds.claim_in("b3");
    b2.commit(&mut ds, &["b3"], &[], |p, d, s| s.add_devices(p, d, vec![kp])).unwrap();
    b3.join(&mut ds, None).unwrap();
    a1.sync(&mut ds);
    a2.sync(&mut ds);
    talk(&mut ds, &mut a2, &mut b3);
}

/// Phase 6b (ENCRYPTION.md §2, §12.3): joins check the lifetime of every leaf that still comes from
/// a key package, and an Update of that device's own leaf renews it (a commit's leaf carries none).
#[test]
fn joins_refuse_a_run_out_leaf_until_its_device_updates_it() {
    let Paired { mut ds, mut a1, mut b1, seed_a, seed_b, accounts } = pair();
    // b2 joins with a key package that runs out in a few seconds, and then isn't seen for a while.
    let mut b2 = Phone::new("account-b", "b2", &seed_b);
    let short = b2.tx(|p, d, _| d.key_package_lasting(p, 12)).unwrap().tls_serialize_detached().unwrap();
    b1.commit(&mut ds, &["b2"], &[], |p, d, s| s.add_devices(p, d, vec![key_package_in(&short)])).unwrap();
    b2.join(&mut ds, None).unwrap();
    assert!(b2.space().own_leaf_ends().is_some(), "a key package's leaf has a lifetime");

    assert_eq!(a1.space().own_leaf_ends(), None, "a1's leaf came from its founding commit");
    a1.sync(&mut ds);
    let ends = b2.space().own_leaf_ends().unwrap();
    while std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).unwrap().as_secs() <= ends {
        std::thread::sleep(Duration::from_millis(250));
    }

    // A recovered device's external join refuses the tree while b2's leaf is out of date.
    let (account_a, pinned) = (seed_a, Some(accounts));
    let mut a3 = Phone::new("account-a", "a3", &account_a);
    let group_info = ds.group_info.clone();
    let refused = a3.tx(|p, d, _| Space::join_by_external_commit(p, d, &group_info, pinned).map(|_| ()));
    assert!(refused.is_err(), "an out-of-date leaf is refused: {refused:?}");
    // A Welcome is refused too.
    let mut a2 = Phone::new("account-a", "a2", &account_a);
    ds.upload("a2", a2.key_packages());
    let kp = ds.claim_in("a2");
    a1.commit(&mut ds, &["a2"], &[], |p, d, s| s.add_devices(p, d, vec![kp])).unwrap();
    let refused = a2.join(&mut ds, None);
    assert!(refused.is_err(), "a Welcome naming an out-of-date leaf is refused: {refused:?}");

    // b2 comes back and updates its leaf: it no longer has a lifetime, and joins work again.
    b1.sync(&mut ds);
    b2.sync(&mut ds);
    b2.commit(&mut ds, &[], &[], |p, d, s| s.update(p, d)).unwrap();
    assert_eq!(b2.space().own_leaf_ends(), None);
    a1.sync(&mut ds);
    let mut a4 = Phone::new("account-a", "a4", &account_a);
    let group_info = ds.group_info.clone();
    let (space, out) = a4.tx(|p, d, _| Space::join_by_external_commit(p, d, &group_info, pinned)).unwrap();
    a4.space = Some(space);
    ds.commit("a4", &out, &[], &[]).unwrap();
    b2.sync(&mut ds);
    talk(&mut ds, &mut a4, &mut b2);
}

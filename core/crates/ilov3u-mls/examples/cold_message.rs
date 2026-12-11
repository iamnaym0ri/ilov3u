//! Measures processing one application message from a cold store: a fresh process opens the
//! SQLite store, loads the device and the group, and processes the message, as the notification
//! service extension will. Run under `/usr/bin/time -l` for peak memory (core/scripts/measure-cold.sh).
//!
//!   cold_message setup <dir>   pair two devices (b1's store in <dir>/b1) and write <dir>/message.bin
//!   cold_message open <dir>    the measured run: open, load, process; prints the times
//!   cold_message noop          exits at once: the process's own baseline

use std::path::Path;
use std::time::Instant;

use ilov3u_crypto::cert::account_public_key;
use ilov3u_crypto::sha256;
use ilov3u_mls::openmls::prelude::{tls_codec::Deserialize as _, tls_codec::Serialize as _, KeyPackageIn};
use ilov3u_mls::{Device, Incoming, MlsError, Space, SpaceAccounts};
use ilov3u_store::{Provider, StoreError};
use openmls_rust_crypto::OpenMlsRustCrypto;

/// Errors, shown through `Debug` when a step fails.
#[derive(Debug)]
#[allow(dead_code)]
enum E {
    Store(StoreError),
    Mls(MlsError),
}

impl From<StoreError> for E {
    fn from(e: StoreError) -> Self {
        E::Store(e)
    }
}

impl From<MlsError> for E {
    fn from(e: MlsError) -> Self {
        E::Mls(e)
    }
}

fn key(label: &str) -> [u8; 32] {
    sha256(format!("ilov3u-measure/{label}").as_bytes())
}

fn setup(dir: &Path) -> Result<(), E> {
    let (seed_a, seed_b) = (key("account-a"), key("account-b"));
    let accounts = SpaceAccounts::new(account_public_key(&seed_a), account_public_key(&seed_b)).map_err(MlsError::from)?;
    let a = OpenMlsRustCrypto::default();
    let a1 = Device::create(&a, &seed_a, "account-a", "a1", 1_800_000_000)?;
    let b = Provider::open(&dir.join("b1"), &key("store"))?;
    let (b1, kp) = b.store().transact(|s| {
        let b1 = Device::create(&b, &seed_b, "account-b", "b1", 1_800_000_000)?;
        s.put_meta("certificate", &b1.certificate())?;
        let kp = b1.key_packages(&b)?.remove(0).tls_serialize_detached().unwrap();
        Ok::<_, E>((b1, kp))
    })?;
    let kp = KeyPackageIn::tls_deserialize_exact(kp).unwrap();
    let (mut space_a, out) = Space::found(&a, &a1, accounts, &key("group"), vec![kp])?;
    space_a.confirm_commit(&a)?;
    b.store().transact(|s| {
        let space = Space::join_from_welcome(&b, &b1, out.welcome.as_ref().unwrap(), Some(accounts))?;
        s.put_meta("group", &space.group_id())?;
        Ok::<_, E>(())
    })?;
    // A chat-sized message: about 200 bytes, as an item's sealed key and hash would be.
    let message = space_a.send(&a, &a1, &[0x42; 200])?;
    std::fs::write(dir.join("message.bin"), &message).unwrap();
    println!("setup: message {} bytes, store {} bytes", message.len(), std::fs::metadata(dir.join("b1/core.sqlite")).unwrap().len());
    Ok(())
}

fn open(dir: &Path) -> Result<(), E> {
    let message = std::fs::read(dir.join("message.bin")).unwrap();
    let t0 = Instant::now();
    let b = Provider::open(&dir.join("b1"), &key("store"))?;
    let t1 = Instant::now();
    let (loaded, processed) = b.store().transact(|s| {
        let device = Device::load(&b, &s.meta("certificate")?.unwrap())?;
        let mut space = Space::load(&b, &s.meta("group")?.unwrap())?.unwrap();
        let loaded = Instant::now();
        match space.process(&b, &message)? {
            Incoming::Application { data, .. } => assert_eq!(data.len(), 200),
            other => panic!("{other:?}"),
        }
        let _ = device;
        Ok::<_, E>((loaded, Instant::now()))
    })?;
    let t3 = Instant::now();
    let ms = |a: Instant, b: Instant| (b - a).as_secs_f64() * 1000.0;
    println!(
        "open: store {:.2} ms, load device+group {:.2} ms, process {:.2} ms, commit+unlock {:.2} ms, total {:.2} ms, lock held {:.2} ms",
        ms(t0, t1),
        ms(t1, loaded),
        ms(loaded, processed),
        ms(processed, t3),
        ms(t0, t3),
        b.store().lock_stats().last.as_secs_f64() * 1000.0
    );
    Ok(())
}

fn main() {
    let args: Vec<String> = std::env::args().collect();
    match args.get(1).map(String::as_str) {
        Some("setup") => setup(Path::new(&args[2])).unwrap(),
        Some("open") => open(Path::new(&args[2])).unwrap(),
        Some("noop") => {}
        _ => eprintln!("usage: cold_message setup|open <dir> | noop"),
    }
}

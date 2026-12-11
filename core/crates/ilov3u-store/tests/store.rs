//! The store: values sealed on disk, the wrong key refused, every access under the lock, rollback
//! on error, and the cross-process lock between two OS processes.

use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};
use std::time::{Duration, Instant};

use ilov3u_store::{Store, StoreError, Table, DB_FILE};

struct TempDir(PathBuf);

impl TempDir {
    fn new(name: &str) -> Self {
        let dir = std::env::temp_dir().join(format!("ilov3u-store-{}-{name}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(&dir).unwrap();
        TempDir(dir)
    }
}

impl Drop for TempDir {
    fn drop(&mut self) {
        let _ = std::fs::remove_dir_all(&self.0);
    }
}

const KEY: [u8; 32] = [0x5a; 32];

fn contains(haystack: &[u8], needle: &[u8]) -> bool {
    haystack.windows(needle.len()).any(|w| w == needle)
}

#[test]
fn values_and_names_are_sealed_on_disk() {
    let dir = TempDir::new("sealed");
    let store = Store::open(&dir.0, &KEY).unwrap();
    store
        .transact(|s| {
            s.put_item("item-plain-id-0001", b"a plaintext letter that must not reach the disk")?;
            s.put_meta("device-plain-name", b"another plaintext value")
        })
        .unwrap();
    let value = store.transact(|s| s.item("item-plain-id-0001")).unwrap().unwrap();
    assert_eq!(value.as_slice(), b"a plaintext letter that must not reach the disk");
    drop(store);
    let file = std::fs::read(dir.0.join(DB_FILE)).unwrap();
    for plain in [&b"plaintext letter"[..], b"another plaintext", b"item-plain-id", b"device-plain-name"] {
        assert!(!contains(&file, plain), "{} is on disk", String::from_utf8_lossy(plain));
    }
}

#[test]
fn the_wrong_store_key_is_refused() {
    let dir = TempDir::new("wrong-key");
    Store::open(&dir.0, &KEY).unwrap().transact(|s| s.put_item("x", b"y")).unwrap();
    assert!(matches!(Store::open(&dir.0, &[0x5b; 32]), Err(StoreError::WrongKey)));
    // The right key still opens it.
    let store = Store::open(&dir.0, &KEY).unwrap();
    assert_eq!(store.transact(|s| s.item("x")).unwrap().unwrap().as_slice(), b"y");
}

#[test]
fn every_access_needs_the_lock() {
    let dir = TempDir::new("needs-lock");
    let store = Store::open(&dir.0, &KEY).unwrap();
    assert!(matches!(store.put_item("x", b"y"), Err(StoreError::NotLocked)));
    assert!(matches!(store.item("x"), Err(StoreError::NotLocked)));
    assert!(matches!(store.delete_item("x"), Err(StoreError::NotLocked)));
}

#[test]
fn a_failed_transaction_rolls_back() {
    let dir = TempDir::new("rollback");
    let store = Store::open(&dir.0, &KEY).unwrap();
    store.transact(|s| s.put_item("kept", b"1")).unwrap();
    let failed: Result<(), StoreError> = store.transact(|s| {
        s.put_item("kept", b"2")?;
        s.put_item("dropped", b"3")?;
        Err(StoreError::Serialization)
    });
    assert!(failed.is_err());
    store
        .transact(|s| {
            assert_eq!(s.item("kept")?.unwrap().as_slice(), b"1");
            assert!(s.item("dropped")?.is_none());
            assert_eq!(s.count(Table::Items)?, 1);
            s.clear(Table::Items)?;
            assert_eq!(s.count(Table::Items)?, 0);
            Ok::<_, StoreError>(())
        })
        .unwrap();
    let stats = store.lock_stats();
    assert_eq!(stats.count, 4, "open + 3 transactions");
}

const CHILD_ENV: &str = "ILOV3U_TEST_STORE_CHILD";
const INCREMENTS: u64 = 150;

fn spawn_child(test: &str, arg: &str) -> std::process::Child {
    Command::new(std::env::current_exe().unwrap())
        .args(["--exact", test, "--ignored", "--nocapture", "--test-threads", "1"])
        .env(CHILD_ENV, arg)
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .spawn()
        .unwrap()
}

fn finish(child: std::process::Child) -> String {
    let out = child.wait_with_output().unwrap();
    let stdout = String::from_utf8_lossy(&out.stdout).into_owned();
    assert!(out.status.success(), "child failed:\n{stdout}\n{}", String::from_utf8_lossy(&out.stderr));
    assert!(stdout.contains("1 passed"), "the child test didn't run:\n{stdout}");
    stdout
}

fn counter(store: &Store) -> u64 {
    store.meta("counter").unwrap().map(|v| u64::from_be_bytes(v.as_slice().try_into().unwrap())).unwrap_or(0)
}

/// Two processes each add 1 to a counter 150 times, a read and a write per transaction: with the
/// lock, no increment is lost.
#[test]
fn two_processes_increment_one_counter_without_losing_any() {
    let dir = TempDir::new("counter");
    Store::open(&dir.0, &KEY).unwrap();
    let arg = dir.0.display().to_string();
    let children = [spawn_child("child_increments", &arg), spawn_child("child_increments", &arg)];
    for child in children {
        let stdout = finish(child);
        println!("{}", stdout.lines().find_map(|l| l.find("child: ").map(|at| &l[at..])).unwrap());
    }
    let store = Store::open(&dir.0, &KEY).unwrap();
    assert_eq!(store.transact(|s| Ok::<_, StoreError>(counter(s))).unwrap(), 2 * INCREMENTS);
}

#[test]
#[ignore = "run by two_processes_increment_one_counter_without_losing_any"]
fn child_increments() {
    let Ok(dir) = std::env::var(CHILD_ENV) else { return };
    let store = Store::open(Path::new(&dir), &KEY).unwrap();
    for _ in 0..INCREMENTS {
        store.transact(|s| s.put_meta("counter", &(counter(s) + 1).to_be_bytes())).unwrap();
    }
    let stats = store.lock_stats();
    println!(
        "child: pid {} held the lock at most {:?}, {:?} on average, over {} holds",
        std::process::id(),
        stats.max,
        stats.total / stats.count as u32,
        stats.count
    );
    assert!(stats.max < Duration::from_millis(500));
}

/// While one process holds the lock, another waits; past its wait it gets `Busy`, before SQLite
/// is touched; once the lock is free, it gets in.
#[test]
fn a_process_waits_for_the_lock_then_gives_up() {
    let dir = TempDir::new("busy");
    // Opened first: opening takes the lock too.
    let store = Store::open(&dir.0, &KEY).unwrap();
    let ready = dir.0.join("holding");
    let holder = spawn_child("child_holds_the_lock", &dir.0.display().to_string());
    let start = Instant::now();
    while !ready.exists() {
        assert!(start.elapsed() < Duration::from_secs(20), "the child never took the lock");
        std::thread::sleep(Duration::from_millis(5));
    }
    let t = Instant::now();
    let busy = store.transact_within(Duration::from_millis(150), |s| s.put_item("late", b"x"));
    assert!(matches!(busy, Err(StoreError::Busy)), "{busy:?}");
    assert!(t.elapsed() >= Duration::from_millis(150));
    finish(holder);
    store.transact_within(Duration::from_millis(150), |s| s.put_item("late", b"x")).unwrap();
}

#[test]
#[ignore = "run by a_process_waits_for_the_lock_then_gives_up"]
fn child_holds_the_lock() {
    let Ok(dir) = std::env::var(CHILD_ENV) else { return };
    let store = Store::open(Path::new(&dir), &KEY).unwrap();
    store
        .transact(|_| {
            std::fs::write(Path::new(&dir).join("holding"), b"").unwrap();
            // Holding the lock this long is only for the test.
            std::thread::sleep(Duration::from_millis(1200));
            Ok::<_, StoreError>(())
        })
        .unwrap();
}

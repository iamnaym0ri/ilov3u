//! Media files stream with flat memory (ENCRYPTION.md §3, "Media"): sealing and opening a 200 MB
//! file holds about as much memory as a 2 MB one. Every heap allocation in this test binary is
//! counted, so the figure is exact for the Rust side, whatever the platform.
//!
//! Run alone (it writes ~600 MB to the temp folder and deletes it):
//! `cargo test -p ilov3u-core --test media_memory -- --nocapture`

use std::alloc::{GlobalAlloc, Layout, System};
use std::io::{Read, Write};
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicUsize, Ordering::SeqCst};
use std::time::Instant;

use ilov3u_core::Engine;

struct Counting;

static NOW: AtomicUsize = AtomicUsize::new(0);
static PEAK: AtomicUsize = AtomicUsize::new(0);

fn grew(by: usize) {
    let now = NOW.fetch_add(by, SeqCst) + by;
    PEAK.fetch_max(now, SeqCst);
}

// SAFETY: every call is passed straight to the system allocator; only the counters are added.
unsafe impl GlobalAlloc for Counting {
    unsafe fn alloc(&self, layout: Layout) -> *mut u8 {
        let p = unsafe { System.alloc(layout) };
        if !p.is_null() {
            grew(layout.size());
        }
        p
    }

    unsafe fn alloc_zeroed(&self, layout: Layout) -> *mut u8 {
        let p = unsafe { System.alloc_zeroed(layout) };
        if !p.is_null() {
            grew(layout.size());
        }
        p
    }

    unsafe fn dealloc(&self, p: *mut u8, layout: Layout) {
        unsafe { System.dealloc(p, layout) };
        NOW.fetch_sub(layout.size(), SeqCst);
    }

    unsafe fn realloc(&self, p: *mut u8, layout: Layout, new_size: usize) -> *mut u8 {
        let q = unsafe { System.realloc(p, layout, new_size) };
        if !q.is_null() {
            if new_size > layout.size() {
                grew(new_size - layout.size());
            } else {
                NOW.fetch_sub(layout.size() - new_size, SeqCst);
            }
        }
        q
    }
}

#[global_allocator]
static ALLOCATOR: Counting = Counting;

/// The peak heap above where it started, while `f` runs.
fn peak_during<T>(f: impl FnOnce() -> T) -> (T, usize) {
    let base = NOW.load(SeqCst);
    PEAK.store(base, SeqCst);
    let out = f();
    (out, PEAK.load(SeqCst).saturating_sub(base))
}

const MB: u64 = 1024 * 1024;

/// A file of `len` bytes, written 1 MiB at a time (each MiB different).
fn write_file(path: &Path, len: u64) {
    let mut file = std::io::BufWriter::new(std::fs::File::create(path).unwrap());
    let mut block = vec![0u8; MB as usize];
    let mut left = len;
    let mut n = 0u64;
    while left > 0 {
        for (i, b) in block.iter_mut().enumerate() {
            *b = (i as u64 ^ n.wrapping_mul(0x9e37_79b9)).to_le_bytes()[i % 8];
        }
        let take = left.min(MB) as usize;
        file.write_all(&block[..take]).unwrap();
        left -= take as u64;
        n += 1;
    }
    file.flush().unwrap();
}

fn same_files(a: &Path, b: &Path) -> bool {
    let (mut fa, mut fb) = (std::fs::File::open(a).unwrap(), std::fs::File::open(b).unwrap());
    if fa.metadata().unwrap().len() != fb.metadata().unwrap().len() {
        return false;
    }
    let (mut ba, mut bb) = (vec![0u8; MB as usize], vec![0u8; MB as usize]);
    loop {
        let n = fa.read(&mut ba).unwrap();
        if n == 0 {
            return true;
        }
        fb.read_exact(&mut bb[..n]).unwrap();
        if ba[..n] != bb[..n] {
            return false;
        }
    }
}

struct Run {
    seal_peak: usize,
    open_peak: usize,
    seal_secs: f64,
    open_secs: f64,
}

fn round_trip(dir: &Path, len: u64) -> Run {
    let (plain, sealed, opened) = (dir.join(format!("plain-{len}")), dir.join(format!("sealed-{len}")), dir.join(format!("opened-{len}")));
    write_file(&plain, len);
    let start = Instant::now();
    let (media_ref, seal_peak) = peak_during(|| Engine::seal_file(&plain, &sealed).unwrap());
    let seal_secs = start.elapsed().as_secs_f64();
    assert_eq!(media_ref.size, len);
    assert_eq!(std::fs::metadata(&sealed).unwrap().len(), media_ref.sealed_size);
    let start = Instant::now();
    let ((), open_peak) = peak_during(|| Engine::open_file(&media_ref, &sealed, &opened).unwrap());
    let open_secs = start.elapsed().as_secs_f64();
    assert!(same_files(&plain, &opened), "{len}: the opened file is the original");
    for path in [&plain, &sealed, &opened] {
        std::fs::remove_file(path).unwrap();
    }
    Run { seal_peak, open_peak, seal_secs, open_secs }
}

fn temp_dir() -> PathBuf {
    let dir = std::env::temp_dir().join(format!("ilov3u-media-memory-{}", std::process::id()));
    std::fs::create_dir_all(&dir).unwrap();
    dir
}

#[test]
fn a_200_mb_file_seals_and_opens_in_flat_memory() {
    let dir = temp_dir();
    let small = round_trip(&dir, 2 * MB);
    let big = round_trip(&dir, 200 * MB);
    std::fs::remove_dir_all(&dir).unwrap();
    let kib = |b: usize| b as f64 / 1024.0;
    let rate = |secs: f64| 200.0 / secs;
    println!(
        "MEDIA-MEMORY 2 MB: seal peak {:.0} KiB, open peak {:.0} KiB | 200 MB: seal peak {:.0} KiB in {:.2} s ({:.0} MB/s), open peak {:.0} KiB in {:.2} s ({:.0} MB/s)",
        kib(small.seal_peak),
        kib(small.open_peak),
        kib(big.seal_peak),
        big.seal_secs,
        rate(big.seal_secs),
        kib(big.open_peak),
        big.open_secs,
        rate(big.open_secs),
    );
    // Flat: a hundred times the file, the same memory (within one chunk), and under 1 MiB at all.
    for (name, small, big) in [("seal", small.seal_peak, big.seal_peak), ("open", small.open_peak, big.open_peak)] {
        assert!(big <= small + 64 * 1024, "{name}: 200 MB peaked at {big} bytes, 2 MB at {small}");
        assert!(big < 1024 * 1024, "{name}: peak {big} bytes");
    }
}

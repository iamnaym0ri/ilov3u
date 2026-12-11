//! ilov3u's on-device store (ENCRYPTION.md §6, §10).
//!
//! - **SQLite** (rusqlite, bundled), one file in the App Group, shared by the app and its
//!   extensions. A small page cache (256 KiB), no memory map, a rollback journal rather than WAL
//!   (WAL keeps a lock on its shared-memory file for as long as a connection is open, and iOS
//!   kills a suspended process that holds a lock in a shared container), and `secure_delete`, so
//!   an old epoch's deleted secrets don't linger in free pages.
//! - **Sealed values.** Row keys are HMACs and every value is sealed with the store key
//!   ([`ilov3u_crypto::store`]). The wrong store key is refused at open.
//! - **One cross-process lock**, a file lock beside the database. Every read and write happens
//!   inside [`Store::transact`], which takes the lock (waiting at most the given time), opens a
//!   SQLite transaction, runs the closure and commits. The closure only touches the store: the
//!   core is sans-I/O, so the lock is held for milliseconds and never across a network call.
//! - [`MlsStorage`]: OpenMLS's `StorageProvider` on table `mls`. [`Provider`]: OpenMLS's provider
//!   with RustCrypto and this storage.
//! - **The item store** (`items`) and a few named values (`meta`).
//!
//! Native only; the web gets an IndexedDB store later.

#![forbid(unsafe_code)]

mod storage;

use std::cell::Cell;
use std::fs::{File, OpenOptions};
use std::path::{Path, PathBuf};
use std::time::{Duration, Instant};

use ilov3u_crypto::store::StoreKeys;
use ilov3u_crypto::CryptoError;
use openmls_rust_crypto::RustCrypto;
use openmls_traits::OpenMlsProvider;
use rusqlite::{params, Connection, OptionalExtension};
use zeroize::Zeroizing;

pub use storage::MlsStorage;

/// The store's schema version (`PRAGMA user_version`).
pub const SCHEMA_VERSION: u32 = 1;
/// The database file, in the directory passed to [`Store::open`].
pub const DB_FILE: &str = "core.sqlite";
/// The lock file beside it.
pub const LOCK_FILE: &str = "core.lock";
/// The page cache: 256 KiB (`PRAGMA cache_size = -256`).
pub const CACHE_KIB: i64 = 256;
/// How long [`Store::transact`] waits for the lock by default: the service extension's budget.
pub const DEFAULT_WAIT: Duration = Duration::from_secs(5);

/// The tables. Each row key includes the table, so a value can't be moved between tables.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
#[repr(u8)]
pub enum Table {
    /// OpenMLS's state.
    Mls = 1,
    /// Opened items.
    Items = 2,
    /// Named values: the device's identity, the space, settings.
    Meta = 3,
}

impl Table {
    fn sql_name(self) -> &'static str {
        match self {
            Table::Mls => "mls",
            Table::Items => "items",
            Table::Meta => "meta",
        }
    }
}

/// What can go wrong.
#[derive(Debug, thiserror::Error)]
pub enum StoreError {
    /// SQLite failed.
    #[error("sqlite: {0}")]
    Sqlite(#[from] rusqlite::Error),
    /// The file lock or the directory failed.
    #[error("io: {0}")]
    Io(#[from] std::io::Error),
    /// The store key doesn't open this store.
    #[error("the store key does not open this store")]
    WrongKey,
    /// A sealed value failed to open: changed bytes, or a value moved between rows.
    #[error("a sealed value failed to open: {0}")]
    Sealed(CryptoError),
    /// A value didn't (de)serialize.
    #[error("a value failed to serialize or parse")]
    Serialization,
    /// Another process held the lock for longer than the wait.
    #[error("the store is busy: another process holds the lock")]
    Busy,
    /// A read or write outside [`Store::transact`].
    #[error("the store was used without holding its lock")]
    NotLocked,
    /// The schema is newer than this build understands.
    #[error("the store's schema version {0} is newer than this build's")]
    NewerSchema(u32),
    /// The system's random number generator failed.
    #[error("no randomness available")]
    Random,
}

impl From<serde_json::Error> for StoreError {
    fn from(_: serde_json::Error) -> Self {
        StoreError::Serialization
    }
}

/// How long the lock has been held: the last time, the longest, and how many times.
#[derive(Debug, Clone, Copy, Default, PartialEq, Eq)]
pub struct LockStats {
    /// The last hold.
    pub last: Duration,
    /// The longest hold since the store was opened.
    pub max: Duration,
    /// Holds since the store was opened.
    pub count: u64,
    /// All holds together.
    pub total: Duration,
}

/// The store: one SQLite connection, the derived store keys and the lock file.
pub struct Store {
    conn: Connection,
    keys: StoreKeys,
    lock_file: File,
    dir: PathBuf,
    locked: Cell<bool>,
    stats: Cell<LockStats>,
}

/// The key check's row: a fixed row key rather than an HMAC, so it's found under any store key,
/// and a wrong key fails to open it.
const CHECK_ROW: [u8; 32] = [0; 32];
const CHECK_VALUE: &[u8] = b"ilov3u store";

impl Store {
    /// Opens (or creates) the store in `dir` with the 32-byte store key.
    pub fn open(dir: &Path, store_key: &[u8; 32]) -> Result<Self, StoreError> {
        std::fs::create_dir_all(dir)?;
        let lock_file = OpenOptions::new().read(true).write(true).create(true).truncate(false).open(dir.join(LOCK_FILE))?;
        let conn = Connection::open(dir.join(DB_FILE))?;
        conn.busy_timeout(DEFAULT_WAIT)?;
        conn.execute_batch(&format!(
            "PRAGMA journal_mode = TRUNCATE; PRAGMA synchronous = FULL; PRAGMA cache_size = -{CACHE_KIB}; \
             PRAGMA mmap_size = 0; PRAGMA temp_store = MEMORY; PRAGMA secure_delete = ON;"
        ))?;
        let store = Store {
            conn,
            keys: StoreKeys::derive(store_key),
            lock_file,
            dir: dir.to_owned(),
            locked: Cell::new(false),
            stats: Cell::new(LockStats::default()),
        };
        store.transact(|s| {
            let version: u32 = s.conn.query_row("PRAGMA user_version", [], |r| r.get(0))?;
            if version > SCHEMA_VERSION {
                return Err(StoreError::NewerSchema(version));
            }
            s.conn.execute_batch(
                "CREATE TABLE IF NOT EXISTS mls (k BLOB PRIMARY KEY, v BLOB NOT NULL) WITHOUT ROWID;
                 CREATE TABLE IF NOT EXISTS items (k BLOB PRIMARY KEY, v BLOB NOT NULL) WITHOUT ROWID;
                 CREATE TABLE IF NOT EXISTS meta (k BLOB PRIMARY KEY, v BLOB NOT NULL) WITHOUT ROWID;",
            )?;
            s.conn.execute_batch(&format!("PRAGMA user_version = {SCHEMA_VERSION}"))?;
            match s.get_row(Table::Meta, &CHECK_ROW) {
                Ok(Some(v)) if v.as_slice() == CHECK_VALUE => Ok(()),
                Ok(Some(_)) | Err(StoreError::Sealed(_)) => Err(StoreError::WrongKey),
                Ok(None) => s.put_row(Table::Meta, &CHECK_ROW, CHECK_VALUE),
                Err(e) => Err(e),
            }
        })?;
        Ok(store)
    }

    /// The directory the store lives in.
    pub fn dir(&self) -> &Path {
        &self.dir
    }

    /// Runs `f` holding the cross-process lock and inside one SQLite transaction, waiting at most
    /// [`DEFAULT_WAIT`] for the lock. `f` must only touch the store: no network, no waiting.
    /// The transaction commits if `f` succeeds and rolls back otherwise. Nested calls join the
    /// outer one.
    pub fn transact<T, E: From<StoreError>>(&self, f: impl FnOnce(&Self) -> Result<T, E>) -> Result<T, E> {
        self.transact_within(DEFAULT_WAIT, f)
    }

    /// [`Store::transact`], waiting at most `wait` for the lock.
    pub fn transact_within<T, E: From<StoreError>>(
        &self,
        wait: Duration,
        f: impl FnOnce(&Self) -> Result<T, E>,
    ) -> Result<T, E> {
        if self.locked.get() {
            return f(self);
        }
        let guard = LockGuard::acquire(self, wait)?;
        self.conn.execute_batch("BEGIN IMMEDIATE").map_err(StoreError::from)?;
        let mut tx = TxGuard { store: self, done: false };
        let result = f(self);
        if result.is_ok() {
            self.conn.execute_batch("COMMIT").map_err(StoreError::from)?;
        } else {
            self.conn.execute_batch("ROLLBACK").map_err(StoreError::from)?;
        }
        tx.done = true;
        drop(tx);
        drop(guard);
        result
    }

    /// How long the lock has been held.
    pub fn lock_stats(&self) -> LockStats {
        self.stats.get()
    }

    fn check_locked(&self) -> Result<(), StoreError> {
        if self.locked.get() { Ok(()) } else { Err(StoreError::NotLocked) }
    }

    /// Writes a sealed value.
    pub fn put(&self, table: Table, name: &[u8], value: &[u8]) -> Result<(), StoreError> {
        self.put_row(table, &self.keys.row_key(table as u8, name), value)
    }

    /// Reads and opens a value.
    pub fn get(&self, table: Table, name: &[u8]) -> Result<Option<Zeroizing<Vec<u8>>>, StoreError> {
        self.get_row(table, &self.keys.row_key(table as u8, name))
    }

    fn put_row(&self, table: Table, row: &[u8; 32], value: &[u8]) -> Result<(), StoreError> {
        self.check_locked()?;
        let mut nonce = [0u8; 12];
        getrandom::fill(&mut nonce).map_err(|_| StoreError::Random)?;
        let sealed = self.keys.seal(row, &nonce, value);
        self.conn
            .prepare_cached(&format!("INSERT OR REPLACE INTO {} (k, v) VALUES (?1, ?2)", table.sql_name()))?
            .execute(params![row.as_slice(), sealed])?;
        Ok(())
    }

    fn get_row(&self, table: Table, row: &[u8; 32]) -> Result<Option<Zeroizing<Vec<u8>>>, StoreError> {
        self.check_locked()?;
        let sealed: Option<Vec<u8>> = self
            .conn
            .prepare_cached(&format!("SELECT v FROM {} WHERE k = ?1", table.sql_name()))?
            .query_row(params![row.as_slice()], |r| r.get(0))
            .optional()?;
        sealed.map(|s| self.keys.open(row, &s).map_err(StoreError::Sealed)).transpose()
    }

    /// Deletes a value.
    pub fn delete(&self, table: Table, name: &[u8]) -> Result<(), StoreError> {
        self.check_locked()?;
        let row = self.keys.row_key(table as u8, name);
        self.conn
            .prepare_cached(&format!("DELETE FROM {} WHERE k = ?1", table.sql_name()))?
            .execute(params![row.as_slice()])?;
        Ok(())
    }

    /// How many rows a table holds.
    pub fn count(&self, table: Table) -> Result<u64, StoreError> {
        self.check_locked()?;
        let n: i64 = self.conn.query_row(&format!("SELECT count(*) FROM {}", table.sql_name()), [], |r| r.get(0))?;
        Ok(n as u64)
    }

    /// Deletes every row of a table (leaving a space, a break-up, signing out).
    pub fn clear(&self, table: Table) -> Result<(), StoreError> {
        self.check_locked()?;
        self.conn.execute(&format!("DELETE FROM {}", table.sql_name()), [])?;
        Ok(())
    }

    /// Stores an opened item.
    pub fn put_item(&self, id: &str, value: &[u8]) -> Result<(), StoreError> {
        self.put(Table::Items, id.as_bytes(), value)
    }

    /// An opened item.
    pub fn item(&self, id: &str) -> Result<Option<Zeroizing<Vec<u8>>>, StoreError> {
        self.get(Table::Items, id.as_bytes())
    }

    /// Deletes an item.
    pub fn delete_item(&self, id: &str) -> Result<(), StoreError> {
        self.delete(Table::Items, id.as_bytes())
    }

    /// Stores a named value.
    pub fn put_meta(&self, name: &str, value: &[u8]) -> Result<(), StoreError> {
        self.put(Table::Meta, name.as_bytes(), value)
    }

    /// A named value.
    pub fn meta(&self, name: &str) -> Result<Option<Zeroizing<Vec<u8>>>, StoreError> {
        self.get(Table::Meta, name.as_bytes())
    }
}

/// Holds the file lock; releases it on drop, recording how long it was held.
struct LockGuard<'a> {
    store: &'a Store,
    since: Instant,
}

impl<'a> LockGuard<'a> {
    fn acquire(store: &'a Store, wait: Duration) -> Result<Self, StoreError> {
        let deadline = Instant::now() + wait;
        let mut pause = Duration::from_micros(200);
        loop {
            match store.lock_file.try_lock() {
                Ok(()) => break,
                Err(std::fs::TryLockError::WouldBlock) => {
                    if Instant::now() >= deadline {
                        return Err(StoreError::Busy);
                    }
                    std::thread::sleep(pause.min(deadline.saturating_duration_since(Instant::now())));
                    pause = (pause * 2).min(Duration::from_millis(5));
                }
                Err(std::fs::TryLockError::Error(e)) => return Err(e.into()),
            }
        }
        store.locked.set(true);
        Ok(LockGuard { store, since: Instant::now() })
    }
}

impl Drop for LockGuard<'_> {
    fn drop(&mut self) {
        let held = self.since.elapsed();
        self.store.locked.set(false);
        let _ = self.store.lock_file.unlock();
        let mut stats = self.store.stats.get();
        stats.last = held;
        stats.max = stats.max.max(held);
        stats.count += 1;
        stats.total += held;
        self.store.stats.set(stats);
    }
}

/// Rolls the SQLite transaction back if the closure panicked.
struct TxGuard<'a> {
    store: &'a Store,
    done: bool,
}

impl Drop for TxGuard<'_> {
    fn drop(&mut self) {
        if !self.done {
            let _ = self.store.conn.execute_batch("ROLLBACK");
        }
    }
}

/// OpenMLS's provider: RustCrypto for the cryptography and randomness, and the store.
pub struct Provider {
    crypto: RustCrypto,
    storage: MlsStorage,
}

impl Provider {
    /// Opens the store in `dir` with the store key.
    pub fn open(dir: &Path, store_key: &[u8; 32]) -> Result<Self, StoreError> {
        Ok(Provider { crypto: RustCrypto::default(), storage: MlsStorage::new(Store::open(dir, store_key)?) })
    }

    /// The store.
    pub fn store(&self) -> &Store {
        self.storage.store()
    }
}

impl OpenMlsProvider for Provider {
    type CryptoProvider = RustCrypto;
    type RandProvider = RustCrypto;
    type StorageProvider = MlsStorage;

    fn storage(&self) -> &Self::StorageProvider {
        &self.storage
    }

    fn crypto(&self) -> &Self::CryptoProvider {
        &self.crypto
    }

    fn rand(&self) -> &Self::RandProvider {
        &self.crypto
    }
}

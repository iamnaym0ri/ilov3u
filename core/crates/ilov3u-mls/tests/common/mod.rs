//! The scenario tests' harness: phones (a device with its own SQLite store) and a delivery
//! service that does what the server will (ENCRYPTION.md §2): one commit per epoch (the first to
//! arrive; the rest get a 409), an ordered inbox per device, Welcomes for added devices, the latest
//! GroupInfo, key packages handed out once (the last-resort one never deleted), and a relay for
//! the linking channel.

#![allow(dead_code)]

use std::collections::{BTreeMap, BTreeSet, VecDeque};
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicU32, Ordering};

use ilov3u_crypto::sha256;
use ilov3u_mls::openmls::prelude::{tls_codec::Deserialize as _, tls_codec::Serialize as _, KeyPackageIn};
use ilov3u_mls::{Device, Incoming, MlsError, Outgoing, Space, SpaceAccounts};
use ilov3u_store::{Provider, StoreError};

pub const NOW: u64 = 1_800_000_000;

/// 32 bytes from a label (tests only: fixed, readable inputs).
pub fn bytes32(label: &str) -> [u8; 32] {
    sha256(format!("ilov3u-scenario/{label}").as_bytes())
}

/// A directory under the system temp folder, deleted on drop.
pub struct TempDir(pub PathBuf);

static COUNTER: AtomicU32 = AtomicU32::new(0);

impl TempDir {
    pub fn new(name: &str) -> Self {
        let n = COUNTER.fetch_add(1, Ordering::SeqCst);
        let dir = std::env::temp_dir().join(format!("ilov3u-mls-{}-{name}-{n}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(&dir).unwrap();
        TempDir(dir)
    }

    pub fn path(&self) -> &Path {
        &self.0
    }
}

impl Drop for TempDir {
    fn drop(&mut self) {
        let _ = std::fs::remove_dir_all(&self.0);
    }
}

/// Errors in a store transaction.
#[derive(Debug)]
pub enum TxError {
    Store(StoreError),
    Mls(MlsError),
}

impl From<StoreError> for TxError {
    fn from(e: StoreError) -> Self {
        TxError::Store(e)
    }
}

impl From<MlsError> for TxError {
    fn from(e: MlsError) -> Self {
        TxError::Mls(e)
    }
}

/// One device with its own store.
pub struct Phone {
    pub id: String,
    pub account_id: String,
    pub provider: Provider,
    pub device: Device,
    pub space: Option<Space>,
    pub dir: TempDir,
}

impl Phone {
    /// A new device of an account, certified by the account key's seed.
    pub fn new(account_id: &str, device_id: &str, account_seed: &[u8; 32]) -> Self {
        let dir = TempDir::new(device_id);
        Self::new_in(dir, account_id, device_id, account_seed)
    }

    pub fn new_in(dir: TempDir, account_id: &str, device_id: &str, account_seed: &[u8; 32]) -> Self {
        let provider = Provider::open(dir.path(), &bytes32(&format!("store-key/{device_id}"))).unwrap();
        let device = provider
            .store()
            .transact(|s| {
                let d = Device::create(&provider, account_seed, account_id, device_id, NOW)?;
                s.put_meta("certificate", &d.certificate())?;
                Ok::<_, TxError>(d)
            })
            .unwrap();
        Phone { id: device_id.to_owned(), account_id: account_id.to_owned(), provider, device, space: None, dir }
    }

    /// Runs `f` on this phone's state inside one store transaction.
    pub fn tx<T>(&mut self, f: impl FnOnce(&Provider, &Device, &mut Option<Space>) -> Result<T, MlsError>) -> Result<T, TxError> {
        let Phone { provider, device, space, .. } = self;
        provider.store().transact(|_| f(provider, device, space).map_err(TxError::Mls))
    }

    pub fn space(&self) -> &Space {
        self.space.as_ref().expect("in a space")
    }

    pub fn epoch(&self) -> u64 {
        self.space().epoch()
    }

    /// The batch of key packages to upload: 10 one-time ones and the last-resort one.
    pub fn key_packages(&mut self) -> Vec<Vec<u8>> {
        self.tx(|p, d, _| Ok(d.key_packages(p)?)).unwrap().iter().map(|kp| kp.tls_serialize_detached().unwrap()).collect()
    }

    pub fn send(&mut self, data: &[u8]) -> Vec<u8> {
        self.tx(|p, d, s| s.as_mut().unwrap().send(p, d, data)).unwrap()
    }

    pub fn process(&mut self, message: &[u8]) -> Result<Incoming, TxError> {
        self.tx(|p, _, s| s.as_mut().unwrap().process(p, message))
    }

    /// Processes everything in this device's inbox.
    pub fn sync(&mut self, ds: &mut Ds) -> Vec<Incoming> {
        ds.take(&self.id).iter().map(|m| self.process(m).unwrap()).collect()
    }

    /// Reads one application message from the inbox.
    pub fn read(&mut self, ds: &mut Ds) -> Vec<u8> {
        let incoming = self.sync(ds);
        match incoming.as_slice() {
            [Incoming::Application { data, .. }] => data.clone(),
            other => panic!("{}: expected one application message, got {other:?}", self.id),
        }
    }

    pub fn join(&mut self, ds: &mut Ds, expected: Option<SpaceAccounts>) -> Result<(), TxError> {
        let welcome = ds.welcomes.remove(&self.id).expect("a Welcome");
        let space = self.tx(|p, d, _| Space::join_from_welcome(p, d, &welcome, expected))?;
        self.space = Some(space);
        Ok(())
    }

    /// Commits with `f`, then hands it to the server, confirming on 200 and discarding on 409.
    pub fn commit(
        &mut self,
        ds: &mut Ds,
        added: &[&str],
        removed: &[&str],
        f: impl FnOnce(&Provider, &Device, &mut Space) -> Result<Outgoing, MlsError>,
    ) -> Result<(), u16> {
        let out = self.tx(|p, d, s| f(p, d, s.as_mut().unwrap())).unwrap();
        let result = ds.commit(&self.id, &out, added, removed);
        self.tx(|p, _, s| {
            let s = s.as_mut().unwrap();
            if result.is_ok() { s.confirm_commit(p) } else { s.discard_commit(p) }
        })
        .unwrap();
        result
    }
}

/// The delivery service.
#[derive(Default)]
pub struct Ds {
    pub epoch: u64,
    pub group_info: Vec<u8>,
    pub members: BTreeSet<String>,
    pub inboxes: BTreeMap<String, VecDeque<Vec<u8>>>,
    pub welcomes: BTreeMap<String, Vec<u8>>,
    pub one_time: BTreeMap<String, VecDeque<Vec<u8>>>,
    pub last_resort: BTreeMap<String, Vec<u8>>,
    pub relay: BTreeMap<String, Vec<u8>>,
}

impl Ds {
    /// A device uploads its key packages; the last one is its last-resort package.
    pub fn upload(&mut self, device: &str, mut key_packages: Vec<Vec<u8>>) {
        let last = key_packages.pop().unwrap();
        self.one_time.entry(device.to_owned()).or_default().extend(key_packages);
        self.last_resort.insert(device.to_owned(), last);
    }

    /// Hands out one key package: a one-time one, deleted, or else the last-resort one, kept.
    pub fn claim(&mut self, device: &str) -> Option<Vec<u8>> {
        if let Some(kp) = self.one_time.get_mut(device).and_then(|q| q.pop_front()) {
            return Some(kp);
        }
        self.last_resort.get(device).cloned()
    }

    pub fn claim_in(&mut self, device: &str) -> KeyPackageIn {
        key_package_in(&self.claim(device).unwrap())
    }

    /// One commit per epoch: the first to arrive wins; the rest get a 409.
    pub fn commit(&mut self, from: &str, out: &Outgoing, added: &[&str], removed: &[&str]) -> Result<(), u16> {
        if out.epoch != self.epoch + 1 {
            return Err(409);
        }
        self.epoch = out.epoch;
        self.group_info = out.group_info.clone();
        for member in self.members.iter().filter(|m| m.as_str() != from) {
            self.inboxes.entry(member.clone()).or_default().push_back(out.commit.clone());
        }
        for gone in removed {
            self.members.remove(*gone);
        }
        for new in added {
            if let Some(welcome) = &out.welcome {
                self.welcomes.insert((*new).to_owned(), welcome.clone());
            }
            self.members.insert((*new).to_owned());
        }
        self.members.insert(from.to_owned());
        Ok(())
    }

    /// Application messages go to every other member device.
    pub fn send(&mut self, from: &str, message: Vec<u8>) {
        for member in self.members.iter().filter(|m| m.as_str() != from) {
            self.inboxes.entry(member.clone()).or_default().push_back(message.clone());
        }
    }

    pub fn take(&mut self, device: &str) -> Vec<Vec<u8>> {
        self.inboxes.remove(device).map(Vec::from).unwrap_or_default()
    }
}

pub fn key_package_in(bytes: &[u8]) -> KeyPackageIn {
    KeyPackageIn::tls_deserialize_exact(bytes).unwrap()
}

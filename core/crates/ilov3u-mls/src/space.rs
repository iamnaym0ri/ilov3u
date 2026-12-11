//! One MLS group per space (ENCRYPTION.md §2): founding it at pairing, joining (Welcome or
//! external commit), adding and removing your own account's devices, updates, messages, and the
//! commit rules every receiver enforces.
//!
//! **Who may commit what.** Any device may commit an Update of its own leaf, an Add or Remove of
//! its own account's devices, and an external join for its own account. No device may add or
//! remove the other account's devices. The one place the partner's devices are added is the
//! group's founding commit (epoch 0 to 1), made by the inviter's device at pairing: nobody else
//! processes that commit, because everyone else joins from its Welcome, which they check whole.
//!
//! **The partner-assisted restore** (ENCRYPTION.md §4, decision 3) is the one other exception:
//! after someone starts over without their recovery key (a new account key, no device left in the
//! group), their partner's device, once the two have checked each other's safety codes again,
//! commits [`Space::restore_partner`]: one GroupContextExtensions proposal that replaces the other
//! account's key (and only that one), the removal of every device still under the old key, and
//! the addition of devices certified by the new key. Every receiver checks exactly that
//! ([`Refusal::BadRestore`] otherwise), and the restored device checks the Welcome against the key
//! it checked in person.
//!
//! **The server takes one commit per epoch.** A device that commits keeps it pending until the
//! server accepts it ([`Space::confirm_commit`]); on a 409 it drops it ([`Space::discard_commit`]),
//! processes the winner, and tries again.

use std::collections::BTreeMap;

use ilov3u_crypto::cert::DeviceCertificate;
use openmls::prelude::{tls_codec::Deserialize as _, tls_codec::Serialize as _, *};
use openmls_traits::OpenMlsProvider;

use crate::accounts::{capabilities, certificate, check_counts, check_credential, SpaceAccounts};
use crate::device::Device;
use crate::{clock, join_config, openmls_err, MlsError, Refusal, AWAY_MARGIN_SECS, AWAY_SECS, CIPHERSUITE, LEAF_TIME_EXTENSION};

/// A member device, as its certificate describes it.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Member {
    /// Its leaf in the group's tree. `None` for a device a commit adds (or an external join
    /// brings in) whose leaf isn't known yet: OpenMLS places it when the commit merges.
    pub leaf: Option<u32>,
    /// Its account.
    pub account_id: String,
    /// Its account key.
    pub account_key: [u8; 32],
    /// The device.
    pub device_id: String,
    /// The device's MLS signature key (QC6 F1): a device is the same device only with the same
    /// key, so an account-key holder can't put a new key under an existing device id unnoticed.
    pub device_key: [u8; 32],
}

impl Member {
    fn new(leaf: Option<u32>, cert: &DeviceCertificate) -> Self {
        Member {
            leaf,
            account_id: cert.account_id.clone(),
            account_key: cert.account_key,
            device_id: cert.device_id.clone(),
            device_key: cert.device_key,
        }
    }

    /// Whether two members are the same device: the same account, id and signature key.
    pub fn same_device(&self, other: &Member) -> bool {
        self.account_key == other.account_key && self.device_id == other.device_id && self.device_key == other.device_key
    }
}

/// What a commit hands the host to send: the commit (to the delivery service), the Welcome for
/// added devices, and the new GroupInfo (public keys and certificates only), which the server
/// keeps for external joins.
#[derive(Debug, Clone)]
pub struct Outgoing {
    /// The commit (an MLS message).
    pub commit: Vec<u8>,
    /// The Welcome, if devices were added.
    pub welcome: Option<Vec<u8>>,
    /// The GroupInfo for the epoch the commit starts, with the ratchet tree.
    pub group_info: Vec<u8>,
    /// The epoch the commit starts.
    pub epoch: u64,
    /// Devices this commit removes because they're away (phase 6c: no new leaf for 30 days). The
    /// server isn't told to sign them out: each rejoins as itself when it next opens.
    pub away: Vec<Member>,
}

/// A refused message, which the space shows as a security warning.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct SecurityWarning {
    /// Why.
    pub refusal: Refusal,
    /// The epoch the device was in.
    pub epoch: u64,
}

/// What processing a message gave.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum Incoming {
    /// Application data from a member.
    Application {
        /// Who sent it.
        sender: Member,
        /// The data.
        data: Vec<u8>,
    },
    /// A commit, checked and merged.
    Commit {
        /// Who committed (for an external join, the device that joined).
        committer: Member,
        /// Devices that joined.
        joined: Vec<Member>,
        /// Devices that were removed.
        removed: Vec<Member>,
        /// Whether this device was removed.
        removed_self: bool,
        /// Of `removed`, the devices removed for being away (phase 6c): no new leaf for 30 days.
        away: Vec<Member>,
        /// The new epoch.
        epoch: u64,
        /// A partner-assisted restore: the account key it replaced, and the new one.
        restored: Option<Restored>,
    },
    /// A proposal, checked and kept for the next commit (a device signing itself out).
    Proposal {
        /// Who proposed it.
        sender: Member,
    },
    /// Refused: nothing changed, and the space shows a warning.
    Refused(SecurityWarning),
    /// One of this device's own messages, fanned back by the server.
    Own,
}

/// What a partner-assisted restore changed: one account's key, old and new.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Restored {
    /// The account key it replaced.
    pub old_key: [u8; 32],
    /// The new one.
    pub new_key: [u8; 32],
}

/// A space's group, with its two account keys.
pub struct Space {
    group: MlsGroup,
    accounts: SpaceAccounts,
}

/// The parameters of every leaf this device makes (phase 6c): the capabilities, and the leaf-time
/// extension saying it was made now.
fn leaf_parameters() -> Result<LeafNodeParameters, MlsError> {
    let time = Extension::Unknown(LEAF_TIME_EXTENSION, UnknownExtension(clock::now().to_be_bytes().to_vec()));
    let extensions = Extensions::single(time).map_err(openmls_err)?;
    Ok(LeafNodeParameters::builder().with_capabilities(capabilities()).with_extensions(extensions).build())
}

/// When a leaf was made (Unix seconds): its leaf-time extension, or for a leaf that still comes
/// from its key package, when the key package was made. `None` for a commit's leaf without the
/// extension (none is made since phase 6c).
fn leaf_time(leaf: &LeafNode) -> Option<u64> {
    if let Some(time) = leaf.extensions().unknown(LEAF_TIME_EXTENSION) {
        return <[u8; 8]>::try_from(time.0.as_slice()).ok().map(u64::from_be_bytes);
    }
    match leaf.leaf_node_source() {
        openmls::treesync::LeafNodeSource::KeyPackage(lifetime) => Some(lifetime.not_before()),
        _ => None,
    }
}

fn to_bytes(message: &MlsMessageOut) -> Result<Vec<u8>, MlsError> {
    message.tls_serialize_detached().map_err(openmls_err)
}

fn parse(bytes: &[u8]) -> Result<MlsMessageIn, MlsError> {
    MlsMessageIn::tls_deserialize_exact(bytes).map_err(|_| MlsError::Format)
}

/// Checks a key package as a candidate member: valid, suite 0x0001, certified, one of the space's
/// accounts. Returns it with its certificate.
fn checked_key_package<P: OpenMlsProvider>(
    provider: &P,
    key_package: KeyPackageIn,
    accounts: &SpaceAccounts,
) -> Result<(KeyPackage, DeviceCertificate), MlsError> {
    let kp = key_package.validate(provider.crypto(), ProtocolVersion::Mls10).map_err(|_| MlsError::Format)?;
    if kp.ciphersuite() != CIPHERSUITE {
        return Err(Refusal::WrongCiphersuite.into());
    }
    let leaf = kp.leaf_node();
    let cert = check_credential(leaf.credential(), leaf.signature_key().as_slice(), accounts)?;
    Ok((kp, cert))
}

impl Space {
    /// The inviter's device founds the space's group at pairing: a random 32-byte group id, the
    /// two account keys in the extension, and one commit that adds the inviter's other devices
    /// and the partner's devices from their key packages (at least one of the partner's).
    pub fn found<P: OpenMlsProvider>(
        provider: &P,
        device: &Device,
        accounts: SpaceAccounts,
        group_id: &[u8; 32],
        key_packages: Vec<KeyPackageIn>,
    ) -> Result<(Space, Outgoing), MlsError> {
        if !accounts.contains(&device.account_key()) {
            return Err(Refusal::OwnAccountMissing.into());
        }
        let mut certs = vec![device.cert.clone()];
        let mut adds = Vec::with_capacity(key_packages.len());
        for kp in key_packages {
            let (kp, cert) = checked_key_package(provider, kp, &accounts)?;
            certs.push(cert);
            adds.push(kp);
        }
        check_counts(&certs, &accounts)?;
        if !certs.iter().any(|c| c.account_key != device.account_key()) {
            return Err(MlsError::NoPartnerDevice);
        }
        let config = MlsGroupCreateConfig::builder()
            .ciphersuite(CIPHERSUITE)
            .wire_format_policy(MIXED_CIPHERTEXT_WIRE_FORMAT_POLICY)
            .use_ratchet_tree_extension(true)
            .max_past_epochs(crate::MAX_PAST_EPOCHS)
            .capabilities(capabilities())
            .with_group_context_extensions(accounts.group_context_extensions())
            .build();
        let group = MlsGroup::new_with_group_id(
            provider,
            &device.signer,
            &config,
            GroupId::from_slice(group_id),
            device.credential.clone(),
        )
        .map_err(openmls_err)?;
        let mut space = Space { group, accounts };
        let out = space.commit(provider, device, adds, Vec::new())?;
        Ok((space, out))
    }

    /// Loads a space's group from storage.
    pub fn load<P: OpenMlsProvider>(provider: &P, group_id: &[u8]) -> Result<Option<Space>, MlsError> {
        let Some(group) = MlsGroup::load(provider.storage(), &GroupId::from_slice(group_id)).map_err(openmls_err)? else {
            return Ok(None);
        };
        let accounts = SpaceAccounts::from_extensions(group.extensions())?;
        Ok(Some(Space { group, accounts }))
    }

    /// Joins from a Welcome, after checking every member's certificate, the account keys (against
    /// `expected`, the keys this device pinned, when it has them) and the limits.
    pub fn join_from_welcome<P: OpenMlsProvider>(
        provider: &P,
        device: &Device,
        welcome: &[u8],
        expected: Option<SpaceAccounts>,
    ) -> Result<Space, MlsError> {
        Self::join_from_welcome_by(provider, device, welcome, expected).map(|(space, _)| space)
    }

    /// [`Space::join_from_welcome`], also naming the member who sent the Welcome: the signer of its
    /// GroupInfo, i.e. the device that committed this device's add (a partner-assisted restore's
    /// committer, whose key messages alone the restored device then takes).
    pub fn join_from_welcome_by<P: OpenMlsProvider>(
        provider: &P,
        device: &Device,
        welcome: &[u8],
        expected: Option<SpaceAccounts>,
    ) -> Result<(Space, Member), MlsError> {
        let MlsMessageBodyIn::Welcome(welcome) = parse(welcome)?.extract() else {
            return Err(MlsError::Format);
        };
        // OpenMLS checks the lifetime of every leaf that still comes from a key package (phase 6b):
        // every device updates its own leaf at least weekly (the core's `leaf_at`), so only a
        // device added and never seen again for its key package's 30 days can run out. Members are
        // also checked by their certificate under one of the space's two account keys.
        let staged = StagedWelcome::build_from_welcome(provider, &join_config(), welcome)
            .map_err(openmls_err)?
            .build()
            .map_err(openmls_err)?;
        let context = staged.group_context();
        let accounts = Self::check_new_group(
            device,
            context.ciphersuite(),
            context.extensions(),
            staged.members().map(|m| (m.credential, m.signature_key)),
            expected,
        )?;
        let index = staged.welcome_sender_index();
        let sender = staged.welcome_sender().map_err(openmls_err)?;
        let cert = certificate(sender.credential(), sender.signature_key().as_slice())?;
        let sender = Member::new(Some(index.u32()), &cert);
        let group = staged.into_group(provider).map_err(openmls_err)?;
        Ok((Space { group, accounts }, sender))
    }

    /// Joins with an external commit from the GroupInfo the server holds: how a device recovered
    /// with the recovery key gets back in, and how a device left behind its space rejoins as itself
    /// (phase 6a, ENCRYPTION.md §12.3: its signature key is the same, so OpenMLS's external commit
    /// removes its old leaf in the same commit). Checks the group as [`Space::join_from_welcome`]
    /// does, leaf lifetimes included (phase 6b); on a refusal nothing is sent and the group is
    /// deleted.
    pub fn join_by_external_commit<P: OpenMlsProvider>(
        provider: &P,
        device: &Device,
        group_info: &[u8],
        expected: Option<SpaceAccounts>,
    ) -> Result<(Space, Outgoing), MlsError> {
        let MlsMessageBodyIn::GroupInfo(group_info) = parse(group_info)?.extract() else {
            return Err(MlsError::Format);
        };
        if group_info.ciphersuite() != CIPHERSUITE {
            return Err(Refusal::WrongCiphersuite.into());
        }
        let (mut group, bundle) = MlsGroup::external_commit_builder()
            .with_config(join_config())
            .build_group(provider, group_info, device.credential.clone())
            .map_err(openmls_err)?
            .leaf_node_parameters(leaf_parameters()?)
            .load_psks(provider.storage())
            .map_err(openmls_err)?
            .build(provider.rand(), provider.crypto(), &device.signer, |_| true)
            .map_err(openmls_err)?
            .finalize(provider)
            .map_err(openmls_err)?;
        let members: Vec<_> = group.members().map(|m| (m.credential, m.signature_key)).collect();
        let checked =
            Self::check_new_group(device, group.ciphersuite(), group.extensions(), members.into_iter(), expected);
        let accounts = match checked {
            Ok(a) => a,
            Err(e) => {
                group.delete(provider.storage()).map_err(openmls_err)?;
                return Err(e);
            }
        };
        let (commit, _, _) = bundle.into_messages();
        let space = Space { group, accounts };
        let group_info = space.group_info(provider, device)?;
        let epoch = space.epoch();
        Ok((space, Outgoing { commit: to_bytes(&commit)?, welcome: None, group_info, epoch, away: Vec::new() }))
    }

    fn check_new_group(
        device: &Device,
        ciphersuite: Ciphersuite,
        extensions: &Extensions<GroupContext>,
        members: impl Iterator<Item = (Credential, Vec<u8>)>,
        expected: Option<SpaceAccounts>,
    ) -> Result<SpaceAccounts, MlsError> {
        if ciphersuite != CIPHERSUITE {
            return Err(Refusal::WrongCiphersuite.into());
        }
        let accounts = SpaceAccounts::from_extensions(extensions)?;
        // The same two keys (a restored device knows both keys but not which seat is whose).
        if expected.is_some_and(|e| !e.same_pair(&accounts)) {
            return Err(Refusal::AccountKeysChanged.into());
        }
        if !accounts.contains(&device.account_key()) {
            return Err(Refusal::OwnAccountMissing.into());
        }
        let certs = members
            .map(|(credential, key)| check_credential(&credential, &key, &accounts))
            .collect::<Result<Vec<_>, _>>()?;
        check_counts(&certs, &accounts)?;
        Ok(accounts)
    }

    /// Deletes the group's state from storage: a recovery join that lost its race (409) or whose
    /// group doesn't hold the keys the device expected, leaving a space, a break-up.
    pub fn delete<P: OpenMlsProvider>(mut self, provider: &P) -> Result<(), MlsError> {
        self.group.delete(provider.storage()).map_err(openmls_err)
    }

    /// The group id.
    /// The epoch a message from the delivery service was made in (its header says, in the clear),
    /// or None for one that isn't a group message. A message from a later epoch than this group's
    /// means a commit never reached this device (phase 6a).
    pub fn message_epoch(message: &[u8]) -> Option<u64> {
        let protocol = parse(message).ok()?.try_into_protocol_message().ok()?;
        Some(protocol.epoch().as_u64())
    }

    pub fn group_id(&self) -> Vec<u8> {
        self.group.group_id().as_slice().to_vec()
    }

    /// The current epoch.
    pub fn epoch(&self) -> u64 {
        self.group.epoch().as_u64()
    }

    /// The space's two account keys.
    pub fn accounts(&self) -> SpaceAccounts {
        self.accounts
    }

    /// Every member device.
    pub fn members(&self) -> Vec<Member> {
        self.group
            .members()
            .filter_map(|m| certificate(&m.credential, &m.signature_key).ok().map(|c| Member::new(Some(m.index.u32()), &c)))
            .collect()
    }

    /// This device's leaf.
    pub fn own_leaf(&self) -> u32 {
        self.group.own_leaf_index().u32()
    }

    /// Whether this device is still a member.
    pub fn is_active(&self) -> bool {
        self.group.is_active()
    }

    /// Whether a commit of this device's waits for the server.
    pub fn has_pending_commit(&self) -> bool {
        self.group.pending_commit().is_some()
    }

    /// The current GroupInfo, with the ratchet tree and the external public key.
    pub fn group_info<P: OpenMlsProvider>(&self, provider: &P, device: &Device) -> Result<Vec<u8>, MlsError> {
        to_bytes(&self.group.export_group_info(provider.crypto(), &device.signer, true).map_err(openmls_err)?)
    }

    /// An ordinary commit (adds, removals, an update): it also removes every device that is away
    /// (phase 6c, [`Space::away_members`]), whichever account it belongs to.
    fn commit<P: OpenMlsProvider>(
        &mut self,
        provider: &P,
        device: &Device,
        adds: Vec<KeyPackage>,
        mut removals: Vec<LeafNodeIndex>,
    ) -> Result<Outgoing, MlsError> {
        let away: Vec<Member> = self
            .away_members()
            .into_iter()
            .filter(|m| m.leaf.is_some_and(|l| !removals.contains(&LeafNodeIndex::new(l))))
            .collect();
        removals.extend(away.iter().filter_map(|m| m.leaf).map(LeafNodeIndex::new));
        let mut out = self.commit_with(provider, device, None, adds, removals)?;
        out.away = away;
        Ok(out)
    }

    /// When a member's leaf was made (phase 6c): see [`leaf_time`].
    pub fn leaf_made_at(&self, leaf: u32) -> Option<u64> {
        self.group.public_group().leaf(LeafNodeIndex::new(leaf)).and_then(leaf_time)
    }

    /// Whether a member's leaf is `AWAY_SECS` old, or within `margin` of it.
    fn is_away(&self, leaf: u32, margin: u64) -> bool {
        self.leaf_made_at(leaf).is_some_and(|t| t.saturating_add(AWAY_SECS) <= clock::now().saturating_add(margin))
    }

    /// The other devices that are away (phase 6c, ENCRYPTION.md §12.4): their leaf is 30 days old
    /// (by its leaf-time extension, or its key package's date for a device that never committed).
    /// Every device in use makes a new leaf at least weekly, so these haven't opened for a month.
    pub fn away_members(&self) -> Vec<Member> {
        let own = self.own_leaf();
        self.members().into_iter().filter(|m| m.leaf.is_some_and(|l| l != own && self.is_away(l, 0))).collect()
    }

    fn commit_with<P: OpenMlsProvider>(
        &mut self,
        provider: &P,
        device: &Device,
        extensions: Option<Extensions<GroupContext>>,
        adds: Vec<KeyPackage>,
        removals: Vec<LeafNodeIndex>,
    ) -> Result<Outgoing, MlsError> {
        if self.has_pending_commit() {
            return Err(MlsError::PendingCommit);
        }
        let mut builder = self.group.commit_builder();
        if let Some(extensions) = extensions {
            builder = builder.propose_group_context_extensions(extensions).map_err(openmls_err)?;
        }
        let bundle = builder
            .propose_adds(adds)
            .propose_removals(removals)
            .consume_proposal_store(true)
            .force_self_update(true)
            .leaf_node_parameters(leaf_parameters()?)
            .load_psks(provider.storage())
            .map_err(openmls_err)?
            .build(provider.rand(), provider.crypto(), &device.signer, |_| true)
            .map_err(openmls_err)?
            .stage_commit(provider)
            .map_err(openmls_err)?;
        let (commit, welcome, group_info) = bundle.into_messages();
        let group_info = group_info.ok_or(MlsError::OpenMls("no GroupInfo with the commit".into()))?;
        Ok(Outgoing {
            commit: to_bytes(&commit)?,
            welcome: welcome.as_ref().map(to_bytes).transpose()?,
            group_info: to_bytes(&group_info)?,
            epoch: self.epoch() + 1,
            away: Vec::new(),
        })
    }

    /// Adds devices of this device's own account (linking), from their key packages.
    pub fn add_devices<P: OpenMlsProvider>(
        &mut self,
        provider: &P,
        device: &Device,
        key_packages: Vec<KeyPackageIn>,
    ) -> Result<Outgoing, MlsError> {
        let mut certs: Vec<DeviceCertificate> = self.member_certs().into_values().collect();
        let mut adds = Vec::with_capacity(key_packages.len());
        for kp in key_packages {
            let (kp, cert) = checked_key_package(provider, kp, &self.accounts)?;
            if cert.account_key != device.account_key() {
                return Err(Refusal::OtherAccountsDevice.into());
            }
            certs.push(cert);
            adds.push(kp);
        }
        check_counts(&certs, &self.accounts)?;
        self.commit(provider, device, adds, Vec::new())
    }

    /// Removes devices of this device's own account (not itself: a device signs itself out with
    /// [`Space::leave`]).
    pub fn remove_devices<P: OpenMlsProvider>(
        &mut self,
        provider: &P,
        device: &Device,
        device_ids: &[&str],
    ) -> Result<Outgoing, MlsError> {
        let mut leaves = Vec::with_capacity(device_ids.len());
        for id in device_ids {
            let member = self
                .members()
                .into_iter()
                .find(|m| m.account_key == device.account_key() && m.device_id == *id)
                .ok_or(MlsError::NotFound)?;
            let leaf = member.leaf.ok_or(MlsError::NotFound)?;
            if leaf == self.own_leaf() {
                return Err(MlsError::NotFound);
            }
            leaves.push(LeafNodeIndex::new(leaf));
        }
        self.commit(provider, device, Vec::new(), leaves)
    }

    /// The partner-assisted restore, by the partner's device (ENCRYPTION.md §4): the other
    /// account's key becomes `new_key`, every device still under its old key is removed, and the
    /// devices in `key_packages` (certified by `new_key`) are added. The caller has checked the new
    /// key in person (the safety code); this checks everything else.
    pub fn restore_partner<P: OpenMlsProvider>(
        &mut self,
        provider: &P,
        device: &Device,
        new_key: [u8; 32],
        key_packages: Vec<KeyPackageIn>,
    ) -> Result<Outgoing, MlsError> {
        let own = device.account_key();
        let old = self.accounts.other(&own).ok_or(Refusal::OwnAccountMissing)?;
        if new_key == old || new_key == own {
            return Err(Refusal::BadRestore.into());
        }
        let new_accounts = if self.accounts.a == old {
            SpaceAccounts::new(new_key, self.accounts.b)?
        } else {
            SpaceAccounts::new(self.accounts.a, new_key)?
        };
        let members = self.members();
        let old_account_id = members.iter().find(|m| m.account_key == old).map(|m| m.account_id.clone());
        let mut certs: Vec<DeviceCertificate> =
            self.member_certs().into_values().filter(|c| c.account_key != old).collect();
        let mut adds = Vec::with_capacity(key_packages.len());
        for kp in key_packages {
            let (kp, cert) = checked_key_package(provider, kp, &new_accounts)?;
            if cert.account_key != new_key || old_account_id.as_ref().is_some_and(|id| *id != cert.account_id) {
                return Err(Refusal::BadRestore.into());
            }
            certs.push(cert);
            adds.push(kp);
        }
        if adds.is_empty() {
            return Err(MlsError::NoPartnerDevice);
        }
        check_counts(&certs, &new_accounts)?;
        let removals: Vec<LeafNodeIndex> =
            members.iter().filter(|m| m.account_key == old).filter_map(|m| m.leaf).map(LeafNodeIndex::new).collect();
        self.commit_with(provider, device, Some(new_accounts.group_context_extensions()), adds, removals)
    }

    /// When this device's own leaf runs out (seconds since 1970): only while it still comes from
    /// the key package it joined with. A leaf from a commit (every commit of its own, an update, an
    /// external join) carries no lifetime and gives `None`.
    pub fn own_leaf_ends(&self) -> Option<u64> {
        match self.group.own_leaf()?.leaf_node_source() {
            openmls::treesync::LeafNodeSource::KeyPackage(lifetime) => Some(lifetime.not_after()),
            _ => None,
        }
    }

    /// An Update of this device's own leaf (at least every 7 days, and after any removal); it
    /// also commits any proposals waiting, such as a sibling device signing itself out.
    pub fn update<P: OpenMlsProvider>(&mut self, provider: &P, device: &Device) -> Result<Outgoing, MlsError> {
        self.commit(provider, device, Vec::new(), Vec::new())
    }

    /// Signing out: a proposal to remove this device, for another device to commit.
    pub fn leave<P: OpenMlsProvider>(&mut self, provider: &P, device: &Device) -> Result<Vec<u8>, MlsError> {
        to_bytes(&self.group.leave_group(provider, &device.signer).map_err(openmls_err)?)
    }

    /// The server accepted this device's commit: move to the new epoch.
    pub fn confirm_commit<P: OpenMlsProvider>(&mut self, provider: &P) -> Result<(), MlsError> {
        self.group.merge_pending_commit(provider).map_err(openmls_err)?;
        // A restore commit changed the keys.
        self.accounts = SpaceAccounts::from_extensions(self.group.extensions())?;
        Ok(())
    }

    /// The server took another commit first (409): drop this one, then process the winner and
    /// try again.
    pub fn discard_commit<P: OpenMlsProvider>(&mut self, provider: &P) -> Result<(), MlsError> {
        self.group.clear_pending_commit(provider.storage()).map_err(openmls_err)
    }

    /// Encrypts application data for the space.
    pub fn send<P: OpenMlsProvider>(&mut self, provider: &P, device: &Device, data: &[u8]) -> Result<Vec<u8>, MlsError> {
        to_bytes(&self.group.create_message(provider, &device.signer, data).map_err(openmls_err)?)
    }

    fn member_certs(&self) -> BTreeMap<u32, DeviceCertificate> {
        self.group
            .members()
            .filter_map(|m| certificate(&m.credential, &m.signature_key).ok().map(|c| (m.index.u32(), c)))
            .collect()
    }

    /// Processes one message from the delivery service. A message that breaks the rules is
    /// refused: nothing is merged, and [`Incoming::Refused`] carries the warning to show.
    pub fn process<P: OpenMlsProvider>(&mut self, provider: &P, message: &[u8]) -> Result<Incoming, MlsError> {
        let protocol = parse(message)?.try_into_protocol_message().map_err(|_| MlsError::Format)?;
        let epoch = self.epoch();
        let processed = self.group.process_message(provider, protocol).map_err(openmls_err)?;
        let before = self.member_certs();
        let sender = processed.sender().clone();
        let refused = |refusal| Ok(Incoming::Refused(SecurityWarning { refusal, epoch }));
        match processed.into_content() {
            ProcessedMessageContent::ApplicationMessage(m) => match &sender {
                Sender::Member(i) => match before.get(&i.u32()) {
                    Some(cert) => Ok(Incoming::Application { sender: Member::new(Some(i.u32()), cert), data: m.into_bytes() }),
                    None => refused(Refusal::BadCertificate),
                },
                _ => refused(Refusal::ExternalSender),
            },
            ProcessedMessageContent::ProposalMessage(proposal) => {
                match self.check_proposals(&before, &sender, std::iter::once(proposal.as_ref())) {
                    Ok(_) => {
                        let Sender::Member(i) = sender else { return refused(Refusal::ExternalSender) };
                        let member = Member::new(Some(i.u32()), &before[&i.u32()]);
                        self.group.store_pending_proposal(provider.storage(), *proposal).map_err(openmls_err)?;
                        Ok(Incoming::Proposal { sender: member })
                    }
                    Err(r) => refused(r),
                }
            }
            ProcessedMessageContent::ExternalJoinProposalMessage(_) => refused(Refusal::ExternalSender),
            ProcessedMessageContent::StagedCommitMessage(staged) => match self.check_commit(&before, &sender, &staged) {
                Ok((mut committer, mut joined, removed, restored)) => {
                    let removed_self = removed.iter().any(|m| m.leaf == Some(self.own_leaf()));
                    // Which removals were for being away (phase 6c), read before the tree changes.
                    let away: Vec<Member> = if restored.is_some() {
                        Vec::new()
                    } else {
                        removed.iter().filter(|m| m.leaf.is_some_and(|l| self.is_away(l, AWAY_MARGIN_SECS))).cloned().collect()
                    };
                    self.group.merge_staged_commit(provider, *staged).map_err(openmls_err)?;
                    if restored.is_some() && !removed_self {
                        self.accounts = SpaceAccounts::from_extensions(self.group.extensions())?;
                    }
                    // Now that OpenMLS has placed them, give the joined devices their leaves.
                    let members = self.members();
                    let placed = |m: &Member| {
                        members.iter().find(|n| n.same_device(m)).and_then(|n| n.leaf)
                    };
                    for m in joined.iter_mut().filter(|m| m.leaf.is_none()) {
                        m.leaf = placed(m);
                    }
                    if committer.leaf.is_none() {
                        committer.leaf = placed(&committer);
                    }
                    Ok(Incoming::Commit { committer, joined, removed, removed_self, away, epoch: self.epoch(), restored })
                }
                Err(r) => refused(r),
            },
            // This device's own messages, fanned back: nothing to do (the server confirms an own
            // commit separately, with confirm_commit).
            ProcessedMessageContent::OwnPendingCommit | ProcessedMessageContent::OwnPrivateMessage => Ok(Incoming::Own),
        }
    }

    /// The account key a proposal's sender speaks for.
    fn proposer_account(
        before: &BTreeMap<u32, DeviceCertificate>,
        sender: &Sender,
        joiner: Option<&DeviceCertificate>,
    ) -> Result<[u8; 32], Refusal> {
        match sender {
            Sender::Member(i) => before.get(&i.u32()).map(|c| c.account_key).ok_or(Refusal::BadCertificate),
            Sender::NewMemberCommit => joiner.map(|c| c.account_key).ok_or(Refusal::BadCertificate),
            _ => Err(Refusal::ExternalSender),
        }
    }

    /// Checks proposals against the rules; returns the devices they add and the leaves they
    /// remove, and applies updates to `after`.
    fn check_proposals<'a>(
        &self,
        before: &BTreeMap<u32, DeviceCertificate>,
        commit_sender: &Sender,
        proposals: impl Iterator<Item = &'a QueuedProposal>,
    ) -> Result<(Vec<DeviceCertificate>, Vec<u32>, Vec<(u32, DeviceCertificate)>), Refusal> {
        self.check_proposals_with(before, commit_sender, None, proposals)
    }

    /// The rule for one Remove. Each account removes its own devices; any member may remove a
    /// device that's away (phase 6c: its leaf 30 days old, give or take the clocks' margin). An
    /// external join (QC6 F1) removes at most one leaf, and only its own old one: the leaf with the
    /// joiner's signature key (MLS's resync, how a device rejoins as itself). OpenMLS leaves this
    /// check to the application; without it, someone holding the account key could certify a new
    /// key under an existing device id and swap that device out in one commit with no notice.
    fn check_removal(
        &self,
        before: &BTreeMap<u32, DeviceCertificate>,
        commit_sender: &Sender,
        proposer: [u8; 32],
        joiner: Option<&DeviceCertificate>,
        leaf: u32,
        removed_so_far: &[u32],
    ) -> Result<(), Refusal> {
        let gone = before.get(&leaf).ok_or(Refusal::BadCertificate)?;
        if matches!(commit_sender, Sender::NewMemberCommit) {
            let joiner = joiner.ok_or(Refusal::BadCertificate)?;
            let own_old_leaf = gone.device_key == joiner.device_key
                && gone.account_key == joiner.account_key
                && gone.device_id == joiner.device_id;
            if !removed_so_far.is_empty() || !own_old_leaf {
                return Err(Refusal::ExternalRemoval);
            }
            return Ok(());
        }
        if gone.account_key != proposer && !self.is_away(leaf, AWAY_MARGIN_SECS) {
            return Err(Refusal::OtherAccountsDevice);
        }
        Ok(())
    }

    /// Runs the receivers' rules for an external join by `joiner` that removes `removals`
    /// (`test-hooks` only, never in the app). OpenMLS's builder only ever removes the joiner's own
    /// old leaf, so a hostile external commit can't be built with it; this checks the shape such a
    /// commit would have through the same code [`Space::process`] uses: each Remove, then the
    /// limits after it.
    #[cfg(feature = "test-hooks")]
    pub fn check_external_join(&self, joiner: &DeviceCertificate, removals: &[u32]) -> Result<(), Refusal> {
        let before = self.member_certs();
        let mut removed = Vec::new();
        for leaf in removals {
            self.check_removal(&before, &Sender::NewMemberCommit, joiner.account_key, Some(joiner), *leaf, &removed)?;
            removed.push(*leaf);
        }
        let mut after = before;
        for leaf in &removed {
            after.remove(leaf);
        }
        let all: Vec<DeviceCertificate> = after.into_values().chain(std::iter::once(joiner.clone())).collect();
        check_counts(&all, &self.accounts)
    }

    fn check_proposals_with<'a>(
        &self,
        before: &BTreeMap<u32, DeviceCertificate>,
        commit_sender: &Sender,
        joiner: Option<&DeviceCertificate>,
        proposals: impl Iterator<Item = &'a QueuedProposal>,
    ) -> Result<(Vec<DeviceCertificate>, Vec<u32>, Vec<(u32, DeviceCertificate)>), Refusal> {
        let (mut added, mut removed, mut updated) = (Vec::new(), Vec::new(), Vec::new());
        for queued in proposals {
            let proposer = Self::proposer_account(before, queued.sender(), joiner)?;
            match queued.proposal() {
                Proposal::Add(add) => {
                    let leaf = add.key_package().leaf_node();
                    let cert = check_credential(leaf.credential(), leaf.signature_key().as_slice(), &self.accounts)?;
                    if cert.account_key != proposer {
                        return Err(Refusal::OtherAccountsDevice);
                    }
                    added.push(cert);
                }
                Proposal::Remove(remove) => {
                    self.check_removal(before, commit_sender, proposer, joiner, remove.removed().u32(), &removed)?;
                    removed.push(remove.removed().u32());
                }
                Proposal::Update(update) => {
                    let Sender::Member(i) = queued.sender() else { return Err(Refusal::ProposalNotAllowed) };
                    let leaf = update.leaf_node();
                    let cert = check_credential(leaf.credential(), leaf.signature_key().as_slice(), &self.accounts)?;
                    let old = before.get(&i.u32()).ok_or(Refusal::BadCertificate)?;
                    if cert.account_key != old.account_key || cert.device_id != old.device_id {
                        return Err(Refusal::NotOwnLeaf);
                    }
                    updated.push((i.u32(), cert));
                }
                Proposal::ExternalInit(_) if matches!(commit_sender, Sender::NewMemberCommit) => {}
                _ => return Err(Refusal::ProposalNotAllowed),
            }
        }
        Ok((added, removed, updated))
    }

    /// The commit rules: the committer's own path leaf, its proposals, the account keys
    /// unchanged, and the limits after the commit.
    fn check_commit(
        &self,
        before: &BTreeMap<u32, DeviceCertificate>,
        sender: &Sender,
        staged: &StagedCommit,
    ) -> Result<(Member, Vec<Member>, Vec<Member>, Option<Restored>), Refusal> {
        let new_accounts = SpaceAccounts::from_extensions(staged.group_context().extensions())?;
        if new_accounts != self.accounts {
            return self.check_restore(before, sender, staged, new_accounts);
        }
        let (committer, joined, removed) = self.check_ordinary_commit(before, sender, staged)?;
        Ok((committer, joined, removed, None))
    }

    /// The restore rules (see the module docs): a member commits; its own key stays; exactly the
    /// other key changes; its proposals are one GroupContextExtensions, removals of devices under
    /// the old key (all of them), and additions under the new key (at least one, same account);
    /// nothing else; the committer's path leaf is its own; the limits hold afterwards.
    fn check_restore(
        &self,
        before: &BTreeMap<u32, DeviceCertificate>,
        sender: &Sender,
        staged: &StagedCommit,
        new_accounts: SpaceAccounts,
    ) -> Result<(Member, Vec<Member>, Vec<Member>, Option<Restored>), Refusal> {
        let Sender::Member(i) = sender else { return Err(Refusal::BadRestore) };
        let committer_cert = before.get(&i.u32()).ok_or(Refusal::BadCertificate)?;
        let own = committer_cert.account_key;
        let (Some(old_key), Some(new_key)) = (self.accounts.other(&own), new_accounts.other(&own)) else {
            return Err(Refusal::BadRestore);
        };
        if old_key == new_key || self.accounts.contains(&new_key) {
            return Err(Refusal::BadRestore);
        }
        if let Some(leaf) = staged.update_path_leaf_node() {
            let cert = check_credential(leaf.credential(), leaf.signature_key().as_slice(), &new_accounts)?;
            if cert.account_key != committer_cert.account_key || cert.device_id != committer_cert.device_id {
                return Err(Refusal::NotOwnLeaf);
            }
        }
        let old_account_id = before.values().find(|c| c.account_key == old_key).map(|c| c.account_id.clone());
        let (mut extensions, mut added, mut removed) = (0, Vec::new(), Vec::new());
        for queued in staged.queued_proposals() {
            if !matches!(queued.sender(), Sender::Member(s) if s == i) {
                return Err(Refusal::BadRestore);
            }
            match queued.proposal() {
                Proposal::GroupContextExtensions(gce) => {
                    if SpaceAccounts::from_extensions(gce.extensions())? != new_accounts {
                        return Err(Refusal::BadRestore);
                    }
                    extensions += 1;
                }
                Proposal::Add(add) => {
                    let leaf = add.key_package().leaf_node();
                    let cert = check_credential(leaf.credential(), leaf.signature_key().as_slice(), &new_accounts)?;
                    if cert.account_key != new_key || cert.account_id == committer_cert.account_id || old_account_id.as_ref().is_some_and(|id| *id != cert.account_id) {
                        return Err(Refusal::BadRestore);
                    }
                    added.push(cert);
                }
                Proposal::Remove(remove) => {
                    let gone = before.get(&remove.removed().u32()).ok_or(Refusal::BadCertificate)?;
                    if gone.account_key != old_key {
                        return Err(Refusal::BadRestore);
                    }
                    removed.push(remove.removed().u32());
                }
                _ => return Err(Refusal::BadRestore),
            }
        }
        if extensions != 1 || added.is_empty() {
            return Err(Refusal::BadRestore);
        }
        let mut after = before.clone();
        let removed_members: Vec<Member> =
            removed.iter().filter_map(|leaf| after.remove(leaf).map(|c| Member::new(Some(*leaf), &c))).collect();
        if after.values().any(|c| c.account_key == old_key) {
            return Err(Refusal::BadRestore);
        }
        let joined: Vec<Member> = added.iter().map(|c| Member::new(None, c)).collect();
        let all: Vec<DeviceCertificate> = after.into_values().chain(added).collect();
        check_counts(&all, &new_accounts)?;
        Ok((Member::new(Some(i.u32()), committer_cert), joined, removed_members, Some(Restored { old_key, new_key })))
    }

    fn check_ordinary_commit(
        &self,
        before: &BTreeMap<u32, DeviceCertificate>,
        sender: &Sender,
        staged: &StagedCommit,
    ) -> Result<(Member, Vec<Member>, Vec<Member>), Refusal> {
        let path_cert = staged
            .update_path_leaf_node()
            .map(|leaf| check_credential(leaf.credential(), leaf.signature_key().as_slice(), &self.accounts))
            .transpose()?;
        let committer = match sender {
            Sender::Member(i) => {
                let old = before.get(&i.u32()).ok_or(Refusal::BadCertificate)?;
                if let Some(cert) = &path_cert {
                    if cert.account_key != old.account_key || cert.device_id != old.device_id {
                        return Err(Refusal::NotOwnLeaf);
                    }
                }
                Member::new(Some(i.u32()), old)
            }
            Sender::NewMemberCommit => {
                let cert = path_cert.as_ref().ok_or(Refusal::BadCertificate)?;
                // OpenMLS places the joiner in the leftmost free leaf after the proposals apply:
                // `process` fills the leaf in once the commit has merged.
                Member::new(None, cert)
            }
            _ => return Err(Refusal::ExternalSender),
        };
        let (added, removed, updated) =
            self.check_proposals_with(before, sender, path_cert.as_ref(), staged.queued_proposals())?;
        if SpaceAccounts::from_extensions(staged.group_context().extensions())? != self.accounts {
            return Err(Refusal::AccountKeysChanged);
        }
        let mut after = before.clone();
        for (leaf, cert) in updated {
            after.insert(leaf, cert);
        }
        if let (Sender::Member(i), Some(cert)) = (sender, &path_cert) {
            after.insert(i.u32(), cert.clone());
        }
        let removed_members: Vec<Member> =
            removed.iter().filter_map(|leaf| after.remove(leaf).map(|c| Member::new(Some(*leaf), &c))).collect();
        let mut joined: Vec<Member> = added.iter().map(|c| Member::new(None, c)).collect();
        let mut all: Vec<DeviceCertificate> = after.into_values().chain(added).collect();
        if matches!(sender, Sender::NewMemberCommit) {
            all.push(path_cert.clone().expect("checked above"));
            joined.push(committer.clone());
        }
        check_counts(&all, &self.accounts)?;
        Ok((committer, joined, removed_members))
    }
}

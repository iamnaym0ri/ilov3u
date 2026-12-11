//! OpenMLS's `StorageProvider` on the store's `mls` table.
//!
//! Each OpenMLS entity is one row, named `label length (u16) || label || key || storage version`,
//! where the key is the entity's JSON key (group id, hash reference, public key), as OpenMLS's own
//! storages do. Values are JSON; lists (own leaf nodes, queued proposal refs) are one row holding
//! a JSON list. The row name is HMAC'd and the value sealed by [`Store`].

use openmls_traits::storage::{traits, Key, StorageProvider, CURRENT_VERSION};
use serde::de::DeserializeOwned;
use serde::Serialize;

use crate::{Store, StoreError, Table};

const KEY_PACKAGE: &[u8] = b"KeyPackage";
const PSK: &[u8] = b"Psk";
const ENCRYPTION_KEY_PAIR: &[u8] = b"EncryptionKeyPair";
const SIGNATURE_KEY_PAIR: &[u8] = b"SignatureKeyPair";
const EPOCH_KEY_PAIRS: &[u8] = b"EpochKeyPairs";
const TREE: &[u8] = b"Tree";
const GROUP_CONTEXT: &[u8] = b"GroupContext";
const INTERIM_TRANSCRIPT_HASH: &[u8] = b"InterimTranscriptHash";
const CONFIRMATION_TAG: &[u8] = b"ConfirmationTag";
const JOIN_CONFIG: &[u8] = b"MlsGroupJoinConfig";
const OWN_LEAF_NODES: &[u8] = b"OwnLeafNodes";
const GROUP_STATE: &[u8] = b"GroupState";
const QUEUED_PROPOSAL: &[u8] = b"QueuedProposal";
const PROPOSAL_QUEUE_REFS: &[u8] = b"ProposalQueueRefs";
const OWN_LEAF_NODE_INDEX: &[u8] = b"OwnLeafNodeIndex";
const EPOCH_SECRETS: &[u8] = b"EpochSecrets";
const RESUMPTION_PSK_STORE: &[u8] = b"ResumptionPsk";
const MESSAGE_SECRETS: &[u8] = b"MessageSecrets";

/// OpenMLS's storage, on the store.
pub struct MlsStorage {
    store: Store,
}

fn json<K: Serialize + ?Sized>(key: &K) -> Result<Vec<u8>, StoreError> {
    Ok(serde_json::to_vec(key)?)
}

fn row_name(label: &[u8], key: &[u8]) -> Vec<u8> {
    let mut name = Vec::with_capacity(2 + label.len() + key.len() + 2);
    name.extend_from_slice(&(label.len() as u16).to_be_bytes());
    name.extend_from_slice(label);
    name.extend_from_slice(key);
    name.extend_from_slice(&CURRENT_VERSION.to_be_bytes());
    name
}

fn epoch_key<G: Key<CURRENT_VERSION>, E: Key<CURRENT_VERSION>>(
    group_id: &G,
    epoch: &E,
    leaf_index: u32,
) -> Result<Vec<u8>, StoreError> {
    Ok([json(group_id)?, json(epoch)?, json(&leaf_index)?].concat())
}

impl MlsStorage {
    /// Wraps a store.
    pub fn new(store: Store) -> Self {
        MlsStorage { store }
    }

    /// The store.
    pub fn store(&self) -> &Store {
        &self.store
    }

    fn write<V: Serialize + ?Sized>(&self, label: &[u8], key: &[u8], value: &V) -> Result<(), StoreError> {
        self.store.put(Table::Mls, &row_name(label, key), &json(value)?)
    }

    fn read<V: DeserializeOwned>(&self, label: &[u8], key: &[u8]) -> Result<Option<V>, StoreError> {
        match self.store.get(Table::Mls, &row_name(label, key))? {
            Some(bytes) => Ok(Some(serde_json::from_slice(&bytes)?)),
            None => Ok(None),
        }
    }

    fn delete(&self, label: &[u8], key: &[u8]) -> Result<(), StoreError> {
        self.store.delete(Table::Mls, &row_name(label, key))
    }

    fn raw_list(&self, label: &[u8], key: &[u8]) -> Result<Vec<Vec<u8>>, StoreError> {
        Ok(self.read::<Vec<Vec<u8>>>(label, key)?.unwrap_or_default())
    }

    fn append(&self, label: &[u8], key: &[u8], item: Vec<u8>) -> Result<(), StoreError> {
        let mut list = self.raw_list(label, key)?;
        list.push(item);
        self.write(label, key, &list)
    }

    fn remove_from_list(&self, label: &[u8], key: &[u8], item: &[u8]) -> Result<(), StoreError> {
        let mut list = self.raw_list(label, key)?;
        if let Some(pos) = list.iter().position(|stored| stored == item) {
            list.remove(pos);
        }
        self.write(label, key, &list)
    }

    fn read_list<V: DeserializeOwned>(&self, label: &[u8], key: &[u8]) -> Result<Vec<V>, StoreError> {
        self.raw_list(label, key)?.iter().map(|item| Ok(serde_json::from_slice(item)?)).collect()
    }
}

impl StorageProvider<CURRENT_VERSION> for MlsStorage {
    type Error = StoreError;

    fn write_mls_join_config<G: traits::GroupId<CURRENT_VERSION>, C: traits::MlsGroupJoinConfig<CURRENT_VERSION>>(
        &self,
        group_id: &G,
        config: &C,
    ) -> Result<(), StoreError> {
        self.write(JOIN_CONFIG, &json(group_id)?, config)
    }

    fn append_own_leaf_node<G: traits::GroupId<CURRENT_VERSION>, L: traits::LeafNode<CURRENT_VERSION>>(
        &self,
        group_id: &G,
        leaf_node: &L,
    ) -> Result<(), StoreError> {
        self.append(OWN_LEAF_NODES, &json(group_id)?, json(leaf_node)?)
    }

    fn queue_proposal<
        G: traits::GroupId<CURRENT_VERSION>,
        R: traits::ProposalRef<CURRENT_VERSION>,
        P: traits::QueuedProposal<CURRENT_VERSION>,
    >(
        &self,
        group_id: &G,
        proposal_ref: &R,
        proposal: &P,
    ) -> Result<(), StoreError> {
        self.write(QUEUED_PROPOSAL, &json(&(group_id, proposal_ref))?, proposal)?;
        self.append(PROPOSAL_QUEUE_REFS, &json(group_id)?, json(proposal_ref)?)
    }

    fn write_tree<G: traits::GroupId<CURRENT_VERSION>, T: traits::TreeSync<CURRENT_VERSION>>(
        &self,
        group_id: &G,
        tree: &T,
    ) -> Result<(), StoreError> {
        self.write(TREE, &json(group_id)?, tree)
    }

    fn write_interim_transcript_hash<
        G: traits::GroupId<CURRENT_VERSION>,
        H: traits::InterimTranscriptHash<CURRENT_VERSION>,
    >(
        &self,
        group_id: &G,
        interim_transcript_hash: &H,
    ) -> Result<(), StoreError> {
        self.write(INTERIM_TRANSCRIPT_HASH, &json(group_id)?, interim_transcript_hash)
    }

    fn write_context<G: traits::GroupId<CURRENT_VERSION>, C: traits::GroupContext<CURRENT_VERSION>>(
        &self,
        group_id: &G,
        group_context: &C,
    ) -> Result<(), StoreError> {
        self.write(GROUP_CONTEXT, &json(group_id)?, group_context)
    }

    fn write_confirmation_tag<G: traits::GroupId<CURRENT_VERSION>, T: traits::ConfirmationTag<CURRENT_VERSION>>(
        &self,
        group_id: &G,
        confirmation_tag: &T,
    ) -> Result<(), StoreError> {
        self.write(CONFIRMATION_TAG, &json(group_id)?, confirmation_tag)
    }

    fn write_group_state<S: traits::GroupState<CURRENT_VERSION>, G: traits::GroupId<CURRENT_VERSION>>(
        &self,
        group_id: &G,
        group_state: &S,
    ) -> Result<(), StoreError> {
        self.write(GROUP_STATE, &json(group_id)?, group_state)
    }

    fn write_message_secrets<G: traits::GroupId<CURRENT_VERSION>, M: traits::MessageSecrets<CURRENT_VERSION>>(
        &self,
        group_id: &G,
        message_secrets: &M,
    ) -> Result<(), StoreError> {
        self.write(MESSAGE_SECRETS, &json(group_id)?, message_secrets)
    }

    fn write_resumption_psk_store<
        G: traits::GroupId<CURRENT_VERSION>,
        R: traits::ResumptionPskStore<CURRENT_VERSION>,
    >(
        &self,
        group_id: &G,
        resumption_psk_store: &R,
    ) -> Result<(), StoreError> {
        self.write(RESUMPTION_PSK_STORE, &json(group_id)?, resumption_psk_store)
    }

    fn write_own_leaf_index<G: traits::GroupId<CURRENT_VERSION>, I: traits::LeafNodeIndex<CURRENT_VERSION>>(
        &self,
        group_id: &G,
        own_leaf_index: &I,
    ) -> Result<(), StoreError> {
        self.write(OWN_LEAF_NODE_INDEX, &json(group_id)?, own_leaf_index)
    }

    fn write_group_epoch_secrets<
        G: traits::GroupId<CURRENT_VERSION>,
        S: traits::GroupEpochSecrets<CURRENT_VERSION>,
    >(
        &self,
        group_id: &G,
        group_epoch_secrets: &S,
    ) -> Result<(), StoreError> {
        self.write(EPOCH_SECRETS, &json(group_id)?, group_epoch_secrets)
    }

    fn write_signature_key_pair<
        K: traits::SignaturePublicKey<CURRENT_VERSION>,
        P: traits::SignatureKeyPair<CURRENT_VERSION>,
    >(
        &self,
        public_key: &K,
        signature_key_pair: &P,
    ) -> Result<(), StoreError> {
        self.write(SIGNATURE_KEY_PAIR, &json(public_key)?, signature_key_pair)
    }

    fn write_encryption_key_pair<K: traits::EncryptionKey<CURRENT_VERSION>, P: traits::HpkeKeyPair<CURRENT_VERSION>>(
        &self,
        public_key: &K,
        key_pair: &P,
    ) -> Result<(), StoreError> {
        self.write(ENCRYPTION_KEY_PAIR, &json(public_key)?, key_pair)
    }

    fn write_encryption_epoch_key_pairs<
        G: traits::GroupId<CURRENT_VERSION>,
        E: traits::EpochKey<CURRENT_VERSION>,
        P: traits::HpkeKeyPair<CURRENT_VERSION>,
    >(
        &self,
        group_id: &G,
        epoch: &E,
        leaf_index: u32,
        key_pairs: &[P],
    ) -> Result<(), StoreError> {
        self.write(EPOCH_KEY_PAIRS, &epoch_key(group_id, epoch, leaf_index)?, key_pairs)
    }

    fn write_key_package<R: traits::HashReference<CURRENT_VERSION>, P: traits::KeyPackage<CURRENT_VERSION>>(
        &self,
        hash_ref: &R,
        key_package: &P,
    ) -> Result<(), StoreError> {
        self.write(KEY_PACKAGE, &json(hash_ref)?, key_package)
    }

    fn write_psk<I: traits::PskId<CURRENT_VERSION>, B: traits::PskBundle<CURRENT_VERSION>>(
        &self,
        psk_id: &I,
        psk: &B,
    ) -> Result<(), StoreError> {
        self.write(PSK, &json(psk_id)?, psk)
    }

    fn mls_group_join_config<G: traits::GroupId<CURRENT_VERSION>, C: traits::MlsGroupJoinConfig<CURRENT_VERSION>>(
        &self,
        group_id: &G,
    ) -> Result<Option<C>, StoreError> {
        self.read(JOIN_CONFIG, &json(group_id)?)
    }

    fn own_leaf_nodes<G: traits::GroupId<CURRENT_VERSION>, L: traits::LeafNode<CURRENT_VERSION>>(
        &self,
        group_id: &G,
    ) -> Result<Vec<L>, StoreError> {
        self.read_list(OWN_LEAF_NODES, &json(group_id)?)
    }

    fn queued_proposal_refs<G: traits::GroupId<CURRENT_VERSION>, R: traits::ProposalRef<CURRENT_VERSION>>(
        &self,
        group_id: &G,
    ) -> Result<Vec<R>, StoreError> {
        self.read_list(PROPOSAL_QUEUE_REFS, &json(group_id)?)
    }

    fn queued_proposals<
        G: traits::GroupId<CURRENT_VERSION>,
        R: traits::ProposalRef<CURRENT_VERSION>,
        P: traits::QueuedProposal<CURRENT_VERSION>,
    >(
        &self,
        group_id: &G,
    ) -> Result<Vec<(R, P)>, StoreError> {
        let refs: Vec<R> = self.read_list(PROPOSAL_QUEUE_REFS, &json(group_id)?)?;
        refs.into_iter()
            .map(|r| {
                let proposal = self.read(QUEUED_PROPOSAL, &json(&(group_id, &r))?)?.ok_or(StoreError::Serialization)?;
                Ok((r, proposal))
            })
            .collect()
    }

    fn tree<G: traits::GroupId<CURRENT_VERSION>, T: traits::TreeSync<CURRENT_VERSION>>(
        &self,
        group_id: &G,
    ) -> Result<Option<T>, StoreError> {
        self.read(TREE, &json(group_id)?)
    }

    fn group_context<G: traits::GroupId<CURRENT_VERSION>, C: traits::GroupContext<CURRENT_VERSION>>(
        &self,
        group_id: &G,
    ) -> Result<Option<C>, StoreError> {
        self.read(GROUP_CONTEXT, &json(group_id)?)
    }

    fn interim_transcript_hash<
        G: traits::GroupId<CURRENT_VERSION>,
        H: traits::InterimTranscriptHash<CURRENT_VERSION>,
    >(
        &self,
        group_id: &G,
    ) -> Result<Option<H>, StoreError> {
        self.read(INTERIM_TRANSCRIPT_HASH, &json(group_id)?)
    }

    fn confirmation_tag<G: traits::GroupId<CURRENT_VERSION>, T: traits::ConfirmationTag<CURRENT_VERSION>>(
        &self,
        group_id: &G,
    ) -> Result<Option<T>, StoreError> {
        self.read(CONFIRMATION_TAG, &json(group_id)?)
    }

    fn group_state<S: traits::GroupState<CURRENT_VERSION>, G: traits::GroupId<CURRENT_VERSION>>(
        &self,
        group_id: &G,
    ) -> Result<Option<S>, StoreError> {
        self.read(GROUP_STATE, &json(group_id)?)
    }

    fn message_secrets<G: traits::GroupId<CURRENT_VERSION>, M: traits::MessageSecrets<CURRENT_VERSION>>(
        &self,
        group_id: &G,
    ) -> Result<Option<M>, StoreError> {
        self.read(MESSAGE_SECRETS, &json(group_id)?)
    }

    fn resumption_psk_store<G: traits::GroupId<CURRENT_VERSION>, R: traits::ResumptionPskStore<CURRENT_VERSION>>(
        &self,
        group_id: &G,
    ) -> Result<Option<R>, StoreError> {
        self.read(RESUMPTION_PSK_STORE, &json(group_id)?)
    }

    fn own_leaf_index<G: traits::GroupId<CURRENT_VERSION>, I: traits::LeafNodeIndex<CURRENT_VERSION>>(
        &self,
        group_id: &G,
    ) -> Result<Option<I>, StoreError> {
        self.read(OWN_LEAF_NODE_INDEX, &json(group_id)?)
    }

    fn group_epoch_secrets<G: traits::GroupId<CURRENT_VERSION>, S: traits::GroupEpochSecrets<CURRENT_VERSION>>(
        &self,
        group_id: &G,
    ) -> Result<Option<S>, StoreError> {
        self.read(EPOCH_SECRETS, &json(group_id)?)
    }

    fn signature_key_pair<
        K: traits::SignaturePublicKey<CURRENT_VERSION>,
        P: traits::SignatureKeyPair<CURRENT_VERSION>,
    >(
        &self,
        public_key: &K,
    ) -> Result<Option<P>, StoreError> {
        self.read(SIGNATURE_KEY_PAIR, &json(public_key)?)
    }

    fn encryption_key_pair<P: traits::HpkeKeyPair<CURRENT_VERSION>, K: traits::EncryptionKey<CURRENT_VERSION>>(
        &self,
        public_key: &K,
    ) -> Result<Option<P>, StoreError> {
        self.read(ENCRYPTION_KEY_PAIR, &json(public_key)?)
    }

    fn encryption_epoch_key_pairs<
        G: traits::GroupId<CURRENT_VERSION>,
        E: traits::EpochKey<CURRENT_VERSION>,
        P: traits::HpkeKeyPair<CURRENT_VERSION>,
    >(
        &self,
        group_id: &G,
        epoch: &E,
        leaf_index: u32,
    ) -> Result<Vec<P>, StoreError> {
        Ok(self.read(EPOCH_KEY_PAIRS, &epoch_key(group_id, epoch, leaf_index)?)?.unwrap_or_default())
    }

    fn key_package<R: traits::HashReference<CURRENT_VERSION>, P: traits::KeyPackage<CURRENT_VERSION>>(
        &self,
        hash_ref: &R,
    ) -> Result<Option<P>, StoreError> {
        self.read(KEY_PACKAGE, &json(hash_ref)?)
    }

    fn psk<B: traits::PskBundle<CURRENT_VERSION>, I: traits::PskId<CURRENT_VERSION>>(
        &self,
        psk_id: &I,
    ) -> Result<Option<B>, StoreError> {
        self.read(PSK, &json(psk_id)?)
    }

    fn remove_proposal<G: traits::GroupId<CURRENT_VERSION>, R: traits::ProposalRef<CURRENT_VERSION>>(
        &self,
        group_id: &G,
        proposal_ref: &R,
    ) -> Result<(), StoreError> {
        self.remove_from_list(PROPOSAL_QUEUE_REFS, &json(group_id)?, &json(proposal_ref)?)?;
        self.delete(QUEUED_PROPOSAL, &json(&(group_id, proposal_ref))?)
    }

    fn delete_own_leaf_nodes<G: traits::GroupId<CURRENT_VERSION>>(&self, group_id: &G) -> Result<(), StoreError> {
        self.delete(OWN_LEAF_NODES, &json(group_id)?)
    }

    fn delete_group_config<G: traits::GroupId<CURRENT_VERSION>>(&self, group_id: &G) -> Result<(), StoreError> {
        self.delete(JOIN_CONFIG, &json(group_id)?)
    }

    fn delete_tree<G: traits::GroupId<CURRENT_VERSION>>(&self, group_id: &G) -> Result<(), StoreError> {
        self.delete(TREE, &json(group_id)?)
    }

    fn delete_confirmation_tag<G: traits::GroupId<CURRENT_VERSION>>(&self, group_id: &G) -> Result<(), StoreError> {
        self.delete(CONFIRMATION_TAG, &json(group_id)?)
    }

    fn delete_group_state<G: traits::GroupId<CURRENT_VERSION>>(&self, group_id: &G) -> Result<(), StoreError> {
        self.delete(GROUP_STATE, &json(group_id)?)
    }

    fn delete_context<G: traits::GroupId<CURRENT_VERSION>>(&self, group_id: &G) -> Result<(), StoreError> {
        self.delete(GROUP_CONTEXT, &json(group_id)?)
    }

    fn delete_interim_transcript_hash<G: traits::GroupId<CURRENT_VERSION>>(
        &self,
        group_id: &G,
    ) -> Result<(), StoreError> {
        self.delete(INTERIM_TRANSCRIPT_HASH, &json(group_id)?)
    }

    fn delete_message_secrets<G: traits::GroupId<CURRENT_VERSION>>(&self, group_id: &G) -> Result<(), StoreError> {
        self.delete(MESSAGE_SECRETS, &json(group_id)?)
    }

    fn delete_all_resumption_psk_secrets<G: traits::GroupId<CURRENT_VERSION>>(
        &self,
        group_id: &G,
    ) -> Result<(), StoreError> {
        self.delete(RESUMPTION_PSK_STORE, &json(group_id)?)
    }

    fn delete_own_leaf_index<G: traits::GroupId<CURRENT_VERSION>>(&self, group_id: &G) -> Result<(), StoreError> {
        self.delete(OWN_LEAF_NODE_INDEX, &json(group_id)?)
    }

    fn delete_group_epoch_secrets<G: traits::GroupId<CURRENT_VERSION>>(&self, group_id: &G) -> Result<(), StoreError> {
        self.delete(EPOCH_SECRETS, &json(group_id)?)
    }

    fn clear_proposal_queue<G: traits::GroupId<CURRENT_VERSION>, R: traits::ProposalRef<CURRENT_VERSION>>(
        &self,
        group_id: &G,
    ) -> Result<(), StoreError> {
        let refs: Vec<R> = self.read_list(PROPOSAL_QUEUE_REFS, &json(group_id)?)?;
        for r in refs {
            self.delete(QUEUED_PROPOSAL, &json(&(group_id, &r))?)?;
        }
        self.delete(PROPOSAL_QUEUE_REFS, &json(group_id)?)
    }

    fn delete_signature_key_pair<K: traits::SignaturePublicKey<CURRENT_VERSION>>(
        &self,
        public_key: &K,
    ) -> Result<(), StoreError> {
        self.delete(SIGNATURE_KEY_PAIR, &json(public_key)?)
    }

    fn delete_encryption_key_pair<K: traits::EncryptionKey<CURRENT_VERSION>>(&self, public_key: &K) -> Result<(), StoreError> {
        self.delete(ENCRYPTION_KEY_PAIR, &json(public_key)?)
    }

    fn delete_encryption_epoch_key_pairs<G: traits::GroupId<CURRENT_VERSION>, E: traits::EpochKey<CURRENT_VERSION>>(
        &self,
        group_id: &G,
        epoch: &E,
        leaf_index: u32,
    ) -> Result<(), StoreError> {
        self.delete(EPOCH_KEY_PAIRS, &epoch_key(group_id, epoch, leaf_index)?)
    }

    fn delete_key_package<R: traits::HashReference<CURRENT_VERSION>>(&self, hash_ref: &R) -> Result<(), StoreError> {
        self.delete(KEY_PACKAGE, &json(hash_ref)?)
    }

    fn delete_psk<I: traits::PskId<CURRENT_VERSION>>(&self, psk_id: &I) -> Result<(), StoreError> {
        self.delete(PSK, &json(psk_id)?)
    }
}


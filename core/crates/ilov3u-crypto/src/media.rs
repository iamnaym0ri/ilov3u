//! Media files in 64 KiB chunks, STREAM-style (ENCRYPTION.md §3, "Media"; Hoang, Reyhanitabar,
//! Rogaway and Vizár, "Online authenticated-encryption and its nonce-reuse misuse-resistance",
//! CRYPTO 2015).
//!
//! Each file has its own random 256-bit key. HKDF-SHA256 (empty salt) derives an AES-256 key
//! (info `ilov3u/media/v1 key`) and a 7-byte nonce prefix (info `ilov3u/media/v1 nonce`).
//!
//! The file is padded with [`crate::pad`] first, so the stored blob shows only a Padmé size, then
//! cut into 64 KiB chunks. Chunk `i` is sealed with AES-256-GCM under the nonce
//! `prefix (7) || i (u32, big-endian) || last (1 byte: 1 for the final chunk, else 0)` and the
//! additional data `ilov3u/media/v1`. The blob is the sealed chunks in order, so it's
//! `padme(n + 1) + 16 × chunks` bytes long.
//!
//! Reordering chunks breaks their nonces; cutting the blob at a chunk boundary leaves a final
//! chunk sealed as "not last"; both fail to open. The item that points at the file carries its key
//! and the SHA-256 of the blob ([`blob_hash`]).

use zeroize::Zeroizing;

use crate::aead::{hkdf, open, seal, TAG_LEN};
use crate::pad::{pad, padded_len, unpad};
use crate::CryptoError;

/// Plaintext bytes per chunk.
pub const CHUNK_LEN: usize = 64 * 1024;
/// Bytes per sealed chunk (all but the last are exactly this long).
pub const SEALED_CHUNK_LEN: usize = CHUNK_LEN + TAG_LEN;
/// The additional data of every chunk.
pub const AD: &[u8] = b"ilov3u/media/v1";

/// The values derived from a file key.
pub struct MediaKeys {
    /// The AES-256-GCM key.
    pub enc_key: Zeroizing<[u8; 32]>,
    /// The first 7 bytes of every chunk's nonce.
    pub nonce_prefix: [u8; 7],
}

/// Derives the AES key and nonce prefix from a file key.
pub fn derive(file_key: &[u8; 32]) -> MediaKeys {
    MediaKeys {
        enc_key: hkdf::<32>(b"", file_key, b"ilov3u/media/v1 key"),
        nonce_prefix: *hkdf::<7>(b"", file_key, b"ilov3u/media/v1 nonce"),
    }
}

/// The nonce for chunk `index`.
pub fn chunk_nonce(prefix: &[u8; 7], index: u32, last: bool) -> [u8; 12] {
    let mut nonce = [0u8; 12];
    nonce[..7].copy_from_slice(prefix);
    nonce[7..11].copy_from_slice(&index.to_be_bytes());
    nonce[11] = u8::from(last);
    nonce
}

/// Seals one chunk of padded plaintext (at most [`CHUNK_LEN`] bytes).
pub fn seal_chunk(keys: &MediaKeys, index: u32, last: bool, chunk: &[u8]) -> Vec<u8> {
    debug_assert!(chunk.len() <= CHUNK_LEN);
    seal(&keys.enc_key, &chunk_nonce(&keys.nonce_prefix, index, last), AD, chunk)
}

/// Opens one sealed chunk. A streaming reader calls this chunk by chunk, with `last` set only for
/// the final chunk of the blob, and strips the padding from the end once it has seen it.
pub fn open_chunk(keys: &MediaKeys, index: u32, last: bool, sealed: &[u8]) -> Result<Vec<u8>, CryptoError> {
    if sealed.len() <= TAG_LEN || sealed.len() > SEALED_CHUNK_LEN || (!last && sealed.len() != SEALED_CHUNK_LEN) {
        return Err(CryptoError::Format);
    }
    open(&keys.enc_key, &chunk_nonce(&keys.nonce_prefix, index, last), AD, sealed)
}

/// The blob length for a file of `len` bytes.
pub fn sealed_len(len: usize) -> usize {
    let padded = padded_len(len);
    padded + padded.div_ceil(CHUNK_LEN) * TAG_LEN
}

/// How many chunks a blob of `blob_len` bytes holds, or an error if no blob can be that long.
pub fn chunk_count(blob_len: usize) -> Result<usize, CryptoError> {
    let full = blob_len / SEALED_CHUNK_LEN;
    match blob_len % SEALED_CHUNK_LEN {
        0 if full > 0 => Ok(full),
        rest if rest > TAG_LEN => Ok(full + 1),
        _ => Err(CryptoError::Format),
    }
}

/// Seals a whole file into a blob.
pub fn seal_media(file_key: &[u8; 32], data: &[u8]) -> Result<Vec<u8>, CryptoError> {
    let keys = derive(file_key);
    let padded = Zeroizing::new(pad(data));
    let count = padded.len().div_ceil(CHUNK_LEN);
    if u32::try_from(count).is_err() {
        return Err(CryptoError::TooLong);
    }
    let mut blob = Vec::with_capacity(sealed_len(data.len()));
    for (i, chunk) in padded.chunks(CHUNK_LEN).enumerate() {
        blob.extend_from_slice(&seal_chunk(&keys, i as u32, i + 1 == count, chunk));
    }
    Ok(blob)
}

/// Opens a whole blob made by [`seal_media`].
pub fn open_media(file_key: &[u8; 32], blob: &[u8]) -> Result<Vec<u8>, CryptoError> {
    let keys = derive(file_key);
    let count = chunk_count(blob.len())?;
    let index_limit = u32::try_from(count).map_err(|_| CryptoError::TooLong)?;
    let mut padded = Zeroizing::new(Vec::with_capacity(blob.len()));
    for (i, sealed) in blob.chunks(SEALED_CHUNK_LEN).enumerate() {
        let last = i + 1 == count;
        debug_assert!((i as u32) < index_limit);
        padded.extend_from_slice(&open_chunk(&keys, i as u32, last, sealed)?);
    }
    Ok(unpad(&padded)?.to_vec())
}

/// The SHA-256 of a blob: what the item carries for each file.
pub fn blob_hash(blob: &[u8]) -> [u8; 32] {
    crate::sha256(blob)
}

/// How many chunks a padded file of `padded` bytes makes.
fn chunks_for(padded: u64) -> u64 {
    padded.div_ceil(CHUNK_LEN as u64)
}

/// Plaintext bytes in chunk `index` of a padded file of `padded` bytes.
fn chunk_plain_len(padded: u64, index: u64) -> usize {
    (padded - index * CHUNK_LEN as u64).min(CHUNK_LEN as u64) as usize
}

/// Seals a file of a known length as it is read, with constant memory: the same blob
/// [`seal_media`] makes, chunk by chunk. Feed the file to [`Sealer::write`] in pieces of any size,
/// write out what each call appends to `out`, then call [`Sealer::finish`]. It holds at most one
/// chunk of plaintext.
pub struct Sealer {
    keys: MediaKeys,
    len: u64,
    padded: u64,
    index: u64,
    taken: u64,
    chunk: Zeroizing<Vec<u8>>,
    hasher: sha2::Sha256,
    sealed: u64,
}

impl Sealer {
    /// A sealer for a file of exactly `len` bytes.
    pub fn new(file_key: &[u8; 32], len: u64) -> Result<Self, CryptoError> {
        use sha2::Digest;
        let padded = crate::pad::padme(len.checked_add(1).ok_or(CryptoError::TooLong)?);
        if u32::try_from(chunks_for(padded)).is_err() {
            return Err(CryptoError::TooLong);
        }
        Ok(Self {
            keys: derive(file_key),
            len,
            padded,
            index: 0,
            taken: 0,
            chunk: Zeroizing::new(Vec::with_capacity(CHUNK_LEN)),
            hasher: sha2::Sha256::new(),
            sealed: 0,
        })
    }

    fn emit(&mut self, out: &mut Vec<u8>) {
        use sha2::Digest;
        let last = self.index + 1 == chunks_for(self.padded);
        let sealed = seal_chunk(&self.keys, self.index as u32, last, &self.chunk);
        self.hasher.update(&sealed);
        self.sealed += sealed.len() as u64;
        out.extend_from_slice(&sealed);
        self.chunk.clear();
        self.index += 1;
    }

    /// Takes the next `data` of the file, appending every chunk it completes to `out`. More bytes
    /// than the length given to [`Sealer::new`] is an error.
    pub fn write(&mut self, mut data: &[u8], out: &mut Vec<u8>) -> Result<(), CryptoError> {
        if self.taken + data.len() as u64 > self.len {
            return Err(CryptoError::Format);
        }
        self.taken += data.len() as u64;
        while !data.is_empty() {
            let room = CHUNK_LEN - self.chunk.len();
            let (now, rest) = data.split_at(room.min(data.len()));
            self.chunk.extend_from_slice(now);
            data = rest;
            // A chunk full of the file's own bytes is never the last: the padding's 0x80 comes after.
            if self.chunk.len() == CHUNK_LEN {
                self.emit(out);
            }
        }
        Ok(())
    }

    /// Pads the end one chunk at a time: appends the next chunk to `out` and says whether it was
    /// the last. Call until it returns `true` (writing `out` away in between, so memory stays at
    /// one chunk: Padmé can add megabytes of padding to a big file), then [`Sealer::finish`].
    /// Fewer bytes than the length given to [`Sealer::new`] is an error.
    pub fn finish_chunk(&mut self, out: &mut Vec<u8>) -> Result<bool, CryptoError> {
        let count = chunks_for(self.padded);
        if self.taken != self.len {
            return Err(CryptoError::Format);
        }
        if self.index >= count {
            return Ok(true);
        }
        let want = chunk_plain_len(self.padded, self.index);
        // The padding's 0x80 goes right after the file's last byte, in whichever chunk holds it.
        if self.index * CHUNK_LEN as u64 + self.chunk.len() as u64 == self.len {
            self.chunk.push(0x80);
        }
        self.chunk.resize(want, 0);
        self.emit(out);
        Ok(self.index >= count)
    }

    /// Appends whatever chunks remain to `out` and returns the blob's SHA-256 and length.
    pub fn finish(mut self, out: &mut Vec<u8>) -> Result<([u8; 32], u64), CryptoError> {
        use sha2::Digest;
        while !self.finish_chunk(out)? {}
        let hash = core::mem::take(&mut self.hasher).finalize().into();
        Ok((hash, self.sealed))
    }
}

/// Opens a blob as it is read, with constant memory: feed it to [`Opener::write`] in pieces of
/// any size, write out what each call appends to `out`, then call [`Opener::finish`] and compare
/// the hash it returns with the item's. `size` is the file's length from the item; the blob must
/// be exactly [`sealed_len`] of it, and the padding after it exactly canonical. A wrong key, a
/// changed, reordered, cut or extended blob each fail; the plaintext already written must then be
/// thrown away.
pub struct Opener {
    keys: MediaKeys,
    size: u64,
    padded: u64,
    index: u64,
    plain_at: u64,
    sealed: Vec<u8>,
    hasher: sha2::Sha256,
}

impl Opener {
    /// An opener for a file of `size` bytes stored as a blob of `blob_len` bytes.
    pub fn new(file_key: &[u8; 32], size: u64, blob_len: u64) -> Result<Self, CryptoError> {
        use sha2::Digest;
        let padded = crate::pad::padme(size.checked_add(1).ok_or(CryptoError::TooLong)?);
        let count = chunks_for(padded);
        if u32::try_from(count).is_err() {
            return Err(CryptoError::TooLong);
        }
        if padded + count * TAG_LEN as u64 != blob_len {
            return Err(CryptoError::Format);
        }
        Ok(Self { keys: derive(file_key), size, padded, index: 0, plain_at: 0, sealed: Vec::with_capacity(SEALED_CHUNK_LEN), hasher: sha2::Sha256::new() })
    }

    fn open_one(&mut self, out: &mut Vec<u8>) -> Result<(), CryptoError> {
        let last = self.index + 1 == chunks_for(self.padded);
        let plain = Zeroizing::new(open_chunk(&self.keys, self.index as u32, last, &self.sealed)?);
        if plain.len() != chunk_plain_len(self.padded, self.index) {
            return Err(CryptoError::Format);
        }
        // The file's own bytes, then (from `size` on) the padding: 0x80 and zeros, nothing else.
        let start = self.plain_at;
        let data = self.size.saturating_sub(start).min(plain.len() as u64) as usize;
        for (i, &byte) in plain[data..].iter().enumerate() {
            let at = start + (data + i) as u64;
            if byte != if at == self.size { 0x80 } else { 0 } {
                return Err(CryptoError::Padding);
            }
        }
        self.plain_at += plain.len() as u64;
        out.extend_from_slice(&plain[..data]);
        self.sealed.clear();
        self.index += 1;
        Ok(())
    }

    /// Takes the next `data` of the blob, appending the file's bytes of every chunk it completes
    /// (and opens) to `out`.
    pub fn write(&mut self, mut data: &[u8], out: &mut Vec<u8>) -> Result<(), CryptoError> {
        use sha2::Digest;
        while !data.is_empty() {
            if self.index >= chunks_for(self.padded) {
                return Err(CryptoError::Format);
            }
            let want = chunk_plain_len(self.padded, self.index) + TAG_LEN;
            let room = want - self.sealed.len();
            let (now, rest) = data.split_at(room.min(data.len()));
            self.hasher.update(now);
            self.sealed.extend_from_slice(now);
            data = rest;
            if self.sealed.len() == want {
                self.open_one(out)?;
            }
        }
        Ok(())
    }

    /// Checks the whole blob arrived and returns its SHA-256.
    pub fn finish(self) -> Result<[u8; 32], CryptoError> {
        use sha2::Digest;
        if self.index != chunks_for(self.padded) || !self.sealed.is_empty() {
            return Err(CryptoError::Format);
        }
        Ok(self.hasher.finalize().into())
    }
}

//! The recovery code (ENCRYPTION.md §4): 128 random bits shown as 28 characters in 7 groups of 4,
//! with a checksum.
//!
//! The 140 bits behind the 28 characters are the 128-bit secret followed by a 12-bit checksum: the
//! first 12 bits of SHA-256(`ilov3u/recovery/v1` || secret). They're written 5 bits a character,
//! most significant first, in Crockford's base 32 (`0-9`, `A-Z` without `I L O U`), grouped
//! `XXXX-XXXX-XXXX-XXXX-XXXX-XXXX-XXXX`.
//!
//! Reading one back forgives what people do when they copy a code by hand: any case, spaces and
//! dashes anywhere, `O` for `0`, and `I` or `L` for `1`. A wrong character fails the checksum
//! (with probability 4095/4096) instead of opening nothing.

use sha2::Digest;
use zeroize::Zeroizing;

use crate::CryptoError;

/// Crockford's base-32 alphabet.
pub const ALPHABET: &[u8; 32] = b"0123456789ABCDEFGHJKMNPQRSTVWXYZ";
/// Characters in a code, not counting dashes.
pub const CODE_CHARS: usize = 28;
/// Characters per group.
pub const GROUP_CHARS: usize = 4;
/// The checksum's label.
pub const LABEL: &[u8] = b"ilov3u/recovery/v1";

/// The 12-bit checksum of a secret.
pub fn checksum(secret: &[u8; 16]) -> u16 {
    let mut h = sha2::Sha256::new();
    h.update(LABEL);
    h.update(secret);
    let digest = h.finalize();
    (u16::from(digest[0]) << 4) | (u16::from(digest[1]) >> 4)
}

/// The 140 bits, packed into 18 bytes (the last 4 bits zero).
fn bits(secret: &[u8; 16]) -> [u8; 18] {
    let c = checksum(secret);
    let mut out = [0u8; 18];
    out[..16].copy_from_slice(secret);
    out[16] = (c >> 4) as u8;
    out[17] = ((c & 0xf) as u8) << 4;
    out
}

/// Writes a secret as a recovery code, `XXXX-XXXX-…` (34 characters with the dashes).
pub fn encode(secret: &[u8; 16]) -> String {
    let packed = Zeroizing::new(bits(secret));
    let mut out = String::with_capacity(CODE_CHARS + CODE_CHARS / GROUP_CHARS - 1);
    for i in 0..CODE_CHARS {
        if i > 0 && i % GROUP_CHARS == 0 {
            out.push('-');
        }
        let bit = i * 5;
        let pair = (u16::from(packed[bit / 8]) << 8) | u16::from(*packed.get(bit / 8 + 1).unwrap_or(&0));
        let value = (pair >> (11 - bit % 8)) & 0x1f;
        out.push(ALPHABET[value as usize] as char);
    }
    out
}

fn value_of(c: char) -> Option<u8> {
    let c = match c.to_ascii_uppercase() {
        'O' => '0',
        'I' | 'L' => '1',
        c => c,
    };
    ALPHABET.iter().position(|&a| a as char == c).map(|v| v as u8)
}

/// Reads a recovery code back into its secret.
pub fn parse(code: &str) -> Result<Zeroizing<[u8; 16]>, CryptoError> {
    let mut packed = Zeroizing::new([0u8; 18]);
    let mut n = 0;
    for c in code.chars() {
        if c == '-' || c.is_whitespace() {
            continue;
        }
        let v = value_of(c).ok_or(CryptoError::Format)?;
        if n == CODE_CHARS {
            return Err(CryptoError::Format);
        }
        let bit = n * 5;
        let shifted = u16::from(v) << (11 - bit % 8);
        packed[bit / 8] |= (shifted >> 8) as u8;
        if bit / 8 + 1 < packed.len() {
            packed[bit / 8 + 1] |= shifted as u8;
        }
        n += 1;
    }
    if n != CODE_CHARS || packed[17] & 0x0f != 0 {
        return Err(CryptoError::Format);
    }
    let mut secret = Zeroizing::new([0u8; 16]);
    secret.copy_from_slice(&packed[..16]);
    let stored = (u16::from(packed[16]) << 4) | (u16::from(packed[17]) >> 4);
    if stored != checksum(&secret) {
        return Err(CryptoError::Checksum);
    }
    Ok(secret)
}

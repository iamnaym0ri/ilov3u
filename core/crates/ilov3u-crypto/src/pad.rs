//! Padmé (Nikitin et al., "Reducing metadata leakage from encrypted files and communication with
//! PURBs", PETS 2019): rounds a length up so that at most O(log log L) bits of it show, with at
//! most 12% overhead.
//!
//! ilov3u pads a plaintext of `n` bytes to `padme(n + 1)` bytes: the plaintext, one `0x80` byte,
//! then zeros (ISO/IEC 7816-4). Unpadding is strict: the padded length must be exactly
//! `padme(n + 1)` for the `n` it reveals, so there is one padded form per plaintext.

use crate::CryptoError;

/// The Padmé length for `len` bytes. `padme(0) = 0` and `padme(1) = 1`.
pub fn padme(len: u64) -> u64 {
    if len < 2 {
        return len;
    }
    let e = 63 - u64::from(len.leading_zeros()); // floor(log2 len)
    let s = 64 - u64::from(e.leading_zeros()); // floor(log2 e) + 1 (0 when e = 0)
    let last_bits = e - s.min(e);
    let mask = (1u64 << last_bits) - 1;
    (len + mask) & !mask
}

/// The padded length for a plaintext of `len` bytes: `padme(len + 1)`.
pub fn padded_len(len: usize) -> usize {
    padme(len as u64 + 1) as usize
}

/// Pads `data` to [`padded_len`] bytes.
pub fn pad(data: &[u8]) -> Vec<u8> {
    let mut out = Vec::with_capacity(padded_len(data.len()));
    out.extend_from_slice(data);
    out.push(0x80);
    out.resize(padded_len(data.len()), 0);
    out
}

/// Removes the padding added by [`pad`], refusing anything but the one canonical form.
pub fn unpad(padded: &[u8]) -> Result<&[u8], CryptoError> {
    let marker = padded.iter().rposition(|&b| b != 0).ok_or(CryptoError::Padding)?;
    if padded[marker] != 0x80 || padded_len(marker) != padded.len() {
        return Err(CryptoError::Padding);
    }
    Ok(&padded[..marker])
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn small_lengths_match_the_paper() {
        // From the PURBs paper's definition, worked by hand.
        let expect = [(2, 2), (3, 3), (7, 7), (8, 8), (9, 10), (17, 18), (33, 36), (100, 104), (1000, 1024)];
        for (len, padded) in expect {
            assert_eq!(padme(len), padded, "padme({len})");
        }
    }

    #[test]
    fn overhead_is_at_most_12_percent() {
        for len in 1..20_000u64 {
            let p = padme(len);
            assert!(p >= len);
            assert!((p - len) * 100 <= len * 12, "padme({len}) = {p}");
        }
    }

    #[test]
    fn pad_round_trips_and_refuses_other_forms() {
        for n in 0..300 {
            let data: Vec<u8> = (0..n).map(|i| (i * 7 + 1) as u8).collect();
            let padded = pad(&data);
            assert_eq!(padded.len(), padded_len(n));
            assert_eq!(unpad(&padded).unwrap(), &data[..]);
        }
        assert_eq!(unpad(&[]), Err(CryptoError::Padding));
        assert_eq!(unpad(&[0, 0, 0]), Err(CryptoError::Padding));
        assert_eq!(unpad(&[1, 2, 0x81]), Err(CryptoError::Padding));
        // One zero too many: not the canonical length for a 3-byte plaintext.
        assert_eq!(unpad(&[1, 2, 3, 0x80, 0]), Err(CryptoError::Padding));
    }
}

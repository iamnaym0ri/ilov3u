import Foundation

/// The recovery code as the native alert shows it: seven groups of four, a space between.
///
/// The core writes it `XXXX-XXXX-…`; this groups its letters and numbers only, so the dashes
/// aren't counted into the groups ("ABCD -EFG H-IJ …" before). The code itself (sealed,
/// kept in iCloud Keychain, typed back in) is untouched.
public enum RecoveryCodeText {
    public static func grouped(_ code: String) -> String {
        let plain = Array(code.filter { $0.isLetter || $0.isNumber })
        return stride(from: 0, to: plain.count, by: 4)
            .map { String(plain[$0..<min($0 + 4, plain.count)]) }
            .joined(separator: " ")
    }
}

// A report sealed to the moderation public key on the phone (ACCOUNTS.md section 6): the same format
// scripts/moderation/report-seal.mjs opens on the owner's laptop, checked against
// core/vectors/report.json (ReportSealTests).
//
//   sealed = 0x01 || ephemeral X25519 public (32) || nonce (12) || AES-256-GCM(key, nonce,
//            ad = "ilov3u report v1" || ephemeral public || moderation public, the report JSON)
//   key    = HKDF-SHA256(ikm = X25519(ephemeral, moderation), salt = ephemeral public ||
//            moderation public, info = "ilov3u/report/v1", 32 bytes)
//
// The report JSON: { v: 1, reason, note?, reporterId, reportedId, spaceId, items: [{ id, version,
// key, authorAccount, authorDevice, plaintext }], files?: [{ item, part, role, mime, object, key,
// hash, size, original }], missingFiles? } (keys, hashes and plaintext base64). The items come from
// the core (Core.reportItems); the files are the items' files sealed again by this phone for the
// report (ReportFiles.swift, phase 6a). None of it ever reaches the page.
import CryptoKit
import Foundation

public enum ReportSeal {
    public static let version: UInt8 = 1
    static let label = Data("ilov3u report v1".utf8)
    static let info = Data("ilov3u/report/v1".utf8)

    /// The reasons the server accepts (server/lib/reports.js REASONS).
    public static let reasons: Set<String> = ["harassment", "threats", "non_consensual", "minor_safety", "spam", "other"]

    /// Seals `json` to `moderationKey` (raw X25519, 32 bytes). `ephemeral` and `nonce` are fresh
    /// unless a test gives them.
    public static func seal(_ json: Data, to moderationKey: Data, ephemeral: Curve25519.KeyAgreement.PrivateKey = .init(), nonce: AES.GCM.Nonce = .init()) throws -> Data {
        let recipient = try Curve25519.KeyAgreement.PublicKey(rawRepresentation: moderationKey)
        let ephemeralPublic = ephemeral.publicKey.rawRepresentation
        let shared = try ephemeral.sharedSecretFromKeyAgreement(with: recipient)
        let key = shared.hkdfDerivedSymmetricKey(using: SHA256.self, salt: ephemeralPublic + moderationKey, sharedInfo: info, outputByteCount: 32)
        let box = try AES.GCM.seal(json, using: key, nonce: nonce, authenticating: label + ephemeralPublic + moderationKey)
        return Data([version]) + ephemeralPublic + Data(nonce) + box.ciphertext + box.tag
    }

    /// The report's JSON. Keys and content go in base64, the rest as given.
    public static func report(reason: String, note: String?, reporterId: String, reportedId: String, spaceId: String?, items: [ReportItem], files: [[String: Any]] = [], missingFiles: Int = 0) throws -> Data {
        guard reasons.contains(reason) else { throw CoreHostError.badInput("unknown reason") }
        var body: [String: Any] = [
            "v": Int(version),
            "reason": reason,
            "reporterId": reporterId,
            "reportedId": reportedId,
            "spaceId": spaceId ?? NSNull(),
            "items": items.map { item in
                [
                    "id": item.id, "version": Int(item.version), "key": item.key.base64EncodedString(),
                    "authorAccount": item.authorAccount, "authorDevice": item.authorDevice, "plaintext": item.plaintext.base64EncodedString(),
                ] as [String: Any]
            },
        ]
        if let note, !note.isEmpty { body["note"] = String(note.prefix(2000)) }
        if !files.isEmpty { body["files"] = files }
        if missingFiles > 0 { body["missingFiles"] = missingFiles }
        return try JSONSerialization.data(withJSONObject: body, options: [.sortedKeys])
    }
}

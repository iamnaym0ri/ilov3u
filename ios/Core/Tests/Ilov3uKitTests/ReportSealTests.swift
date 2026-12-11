import CryptoKit
import Foundation
import XCTest
@testable import Ilov3uKit

/// The phone's report sealing against core/vectors/report.json, which the owner's moderation tool
/// opens (scripts/test-core-vectors.mjs): the same inputs give the same bytes.
final class ReportSealTests: XCTestCase {
    private func hex(_ text: String) -> Data {
        var data = Data()
        var index = text.startIndex
        while index < text.endIndex {
            let next = text.index(index, offsetBy: 2)
            data.append(UInt8(text[index..<next], radix: 16)!)
            index = next
        }
        return data
    }

    private func vectors() throws -> [[String: Any]] {
        let url = URL(fileURLWithPath: #filePath)
            .deletingLastPathComponent().deletingLastPathComponent().deletingLastPathComponent().deletingLastPathComponent().deletingLastPathComponent()
            .appendingPathComponent("core/vectors/report.json")
        guard let data = try? Data(contentsOf: url) else { throw XCTSkip("core/vectors/report.json isn't readable from here") }
        return try XCTUnwrap((try JSONSerialization.jsonObject(with: data) as? [String: Any])?["cases"] as? [[String: Any]])
    }

    func testSealMatchesTheVectors() throws {
        let cases = try vectors()
        XCTAssertEqual(cases.count, 2)
        for c in cases {
            let ephemeral = try Curve25519.KeyAgreement.PrivateKey(rawRepresentation: hex(try XCTUnwrap(c["ephemeral_secret"] as? String)))
            let nonce = try AES.GCM.Nonce(data: hex(try XCTUnwrap(c["nonce"] as? String)))
            let report = Data(try XCTUnwrap(c["report"] as? String).utf8)
            let sealed = try ReportSeal.seal(report, to: hex(try XCTUnwrap(c["moderation_key"] as? String)), ephemeral: ephemeral, nonce: nonce)
            XCTAssertEqual(sealed, hex(try XCTUnwrap(c["sealed"] as? String)))
        }
    }

    func testFreshSealsDifferAndHaveTheLayout() throws {
        let moderation = Curve25519.KeyAgreement.PrivateKey()
        let json = Data("{}".utf8)
        let a = try ReportSeal.seal(json, to: moderation.publicKey.rawRepresentation)
        let b = try ReportSeal.seal(json, to: moderation.publicKey.rawRepresentation)
        XCTAssertNotEqual(a, b)
        XCTAssertEqual(a.first, 1)
        XCTAssertEqual(a.count, 1 + 32 + 12 + json.count + 16)
        XCTAssertThrowsError(try ReportSeal.seal(json, to: Data(count: 31)))
    }

    func testReportJSON() throws {
        let item = ReportItem(id: "i", version: 2, key: Data([1, 2]), authorAccount: "a", authorDevice: "d", plaintext: Data("{}".utf8))
        let json = try ReportSeal.report(reason: "spam", note: "", reporterId: "r", reportedId: "p", spaceId: "s", items: [item])
        let body = try XCTUnwrap(JSONSerialization.jsonObject(with: json) as? [String: Any])
        XCTAssertEqual(body["v"] as? Int, 1)
        XCTAssertNil(body["note"], "an empty note is left out")
        let items = try XCTUnwrap(body["items"] as? [[String: Any]])
        XCTAssertEqual(items.first?["key"] as? String, "AQI=")
        XCTAssertEqual(items.first?["plaintext"] as? String, "e30=")
        XCTAssertThrowsError(try ReportSeal.report(reason: "boredom", note: nil, reporterId: "r", reportedId: "p", spaceId: nil, items: []))
        XCTAssertNil(body["files"], "no files: none named")
        XCTAssertNil(body["missingFiles"])
    }

    /// Phase 6a: a report about a photo carries its files, sealed again by this phone; the files are
    /// read from the reported version's own plaintext (ReportFiles.swift).
    func testReportFilesComeFromTheReportedVersionAndGoInTheSealedJSON() throws {
        let plaintext = Data(#"{"kind":"media","body":{},"media":{"files":[{"object":"AAAAAAAAAAAAAAAAAAAAAA","role":"full","part":0,"mime":"image/jpeg","ref":{"key":"a2V5","hash":"aGFzaA==","size":5,"sealed_size":32}},{"object":"BBBBBBBBBBBBBBBBBBBBBB","role":"thumb","part":0,"mime":"image/jpeg","ref":{"key":"a2V5","hash":"aGFzaA==","size":3,"sealed_size":32}}]}}"#.utf8)
        let item = ReportItem(id: "i", version: 1, key: Data([1]), authorAccount: "a", authorDevice: "d", plaintext: plaintext)
        let files = CoreHost.reportedFiles(item)
        XCTAssertEqual(files.map(\.object), ["AAAAAAAAAAAAAAAAAAAAAA", "BBBBBBBBBBBBBBBBBBBBBB"])
        XCTAssertEqual(files.map(\.role), ["full", "thumb"])
        XCTAssertEqual(files.first?.size, 5)
        XCTAssertTrue(CoreHost.reportedFiles(ReportItem(id: "n", version: 1, key: Data(), authorAccount: "a", authorDevice: "d", plaintext: Data(#"{"kind":"chat","body":{"text":"hi"}}"#.utf8))).isEmpty)
        XCTAssertTrue(CoreHost.reportedFiles(ReportItem(id: "x", version: 1, key: Data(), authorAccount: "a", authorDevice: "d", plaintext: Data("not json".utf8))).isEmpty)

        let entry: [String: Any] = ["item": "i", "part": 0, "role": "full", "mime": "image/jpeg", "object": "CCCCCCCCCCCCCCCCCCCCCC", "key": "bmV3", "hash": "bmV3aA==", "size": 5, "original": "AAAAAAAAAAAAAAAAAAAAAA"]
        let json = try ReportSeal.report(reason: "non_consensual", note: nil, reporterId: "r", reportedId: "p", spaceId: "s", items: [item], files: [entry], missingFiles: 1)
        let body = try XCTUnwrap(JSONSerialization.jsonObject(with: json) as? [String: Any])
        let sent = try XCTUnwrap(body["files"] as? [[String: Any]])
        XCTAssertEqual(sent.count, 1)
        XCTAssertEqual(sent.first?["original"] as? String, "AAAAAAAAAAAAAAAAAAAAAA")
        XCTAssertEqual(sent.first?["key"] as? String, "bmV3")
        XCTAssertEqual(body["missingFiles"] as? Int, 1)
        XCTAssertEqual(CoreHost.reportFilesMax, 20, "the server's REPORT_FILES_MAX")
    }
}

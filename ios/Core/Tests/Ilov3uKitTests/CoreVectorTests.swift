// Calls the Rust core through the generated bindings and checks it against the same JSON vectors
// `cargo test` checks (core/vectors/, written by an independent implementation). Runs on the
// simulator: `xcodebuild test` in ios/Core (see core/README.md). The vectors are read from the
// repository through #filePath, which the simulator can reach.
import Foundation
import XCTest
import Ilov3uKit

final class CoreVectorTests: XCTestCase {
    private func vectors(_ name: String) throws -> [String: Any] {
        let url = URL(fileURLWithPath: #filePath)
            .deletingLastPathComponent() // Ilov3uKitTests
            .deletingLastPathComponent() // Tests
            .deletingLastPathComponent() // Core
            .deletingLastPathComponent() // ios
            .deletingLastPathComponent() // the repository
            .appendingPathComponent("core/vectors/\(name)")
        let object = try JSONSerialization.jsonObject(with: Data(contentsOf: url))
        return try XCTUnwrap(object as? [String: Any], "\(name) is not a JSON object")
    }

    private func bytes(_ hex: Any?) throws -> Data {
        let text = try XCTUnwrap(hex as? String)
        var out = Data(capacity: text.count / 2)
        var index = text.startIndex
        while index < text.endIndex {
            let next = text.index(index, offsetBy: 2)
            out.append(try XCTUnwrap(UInt8(text[index..<next], radix: 16)))
            index = next
        }
        return out
    }

    func testTheSafetyCodeMatchesTheVectors() throws {
        let json = try vectors("safety-code.json")
        let cases = try XCTUnwrap(json["cases"] as? [[String: Any]])
        XCTAssertFalse(cases.isEmpty)
        for c in cases {
            let a = try XCTUnwrap(c["account_a"] as? [String: Any])
            let b = try XCTUnwrap(c["account_b"] as? [String: Any])
            let (idA, idB) = (try XCTUnwrap(a["id"] as? String), try XCTUnwrap(b["id"] as? String))
            let (keyA, keyB) = (try bytes(a["key"]), try bytes(b["key"]))

            let fromA = try safetyCode(myAccountId: idA, myAccountKey: keyA, partnerAccountId: idB, partnerAccountKey: keyB)
            let fromB = try safetyCode(myAccountId: idB, myAccountKey: keyB, partnerAccountId: idA, partnerAccountKey: keyA)
            XCTAssertEqual(fromA, c["code"] as? String, "the code for \(idA)")
            XCTAssertEqual(fromB, fromA, "both phones show the same code")
            XCTAssertEqual(formatSafetyCode(code: fromA), c["formatted"] as? String)
            XCTAssertEqual(try safetyQrPayload(ownAccountKey: keyA, partnerAccountKey: keyB), try bytes(a["qr"]))
        }

        let scans = try XCTUnwrap(json["scans"] as? [[String: Any]])
        for scan in scans {
            let name = scan["name"] as? String ?? "?"
            let expect = try XCTUnwrap(scan["expect"] as? [String: Any])
            do {
                let result = try verifySafetyScan(
                    payload: try bytes(scan["payload"]),
                    myAccountKey: try bytes(scan["my_key"]),
                    partnerAccountKey: try bytes(scan["partner_key"])
                )
                switch (result, expect["result"] as? String) {
                case (.match, "match"):
                    break
                case let (.mismatch(theirKey, myKey), "mismatch"):
                    XCTAssertEqual(theirKey, expect["their_key"] as? Bool, name)
                    XCTAssertEqual(myKey, expect["my_key"] as? Bool, name)
                default:
                    XCTFail("\(name): got \(result)")
                }
            } catch let error as CoreError {
                XCTAssertEqual(expect["error"] as? String, "Format", name)
                XCTAssertEqual(error, .Format, name)
            }
        }
    }

    func testRecoveryCodesAreCheckedLikeTheVectors() throws {
        let json = try vectors("recovery-code.json")
        let parse = try XCTUnwrap(json["parse"] as? [[String: Any]])
        XCTAssertFalse(parse.isEmpty)
        for entry in parse {
            let input = try XCTUnwrap(entry["input"] as? String)
            let name = entry["name"] as? String ?? input
            switch entry["expect"] as? String {
            case "ok":
                XCTAssertNoThrow(try checkRecoveryCode(code: input), name)
            case "Checksum":
                XCTAssertThrowsError(try checkRecoveryCode(code: input), name) { XCTAssertEqual($0 as? CoreError, .Checksum, name) }
            default:
                XCTAssertThrowsError(try checkRecoveryCode(code: input), name) { XCTAssertEqual($0 as? CoreError, .Format, name) }
            }
        }
        let fresh = try newRecoveryCode()
        XCTAssertEqual(fresh.count, 34)
        XCTAssertNoThrow(try checkRecoveryCode(code: fresh))
        XCTAssertFalse(coreVersion().isEmpty)
    }
}

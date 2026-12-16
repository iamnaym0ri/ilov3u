import Foundation
import XCTest
@testable import Ilov3uKit

/// CoreTraffic (request 470): sends go out by themselves, whoever asks for a catch-up while one
/// waits shares it, and a live event with a gap before it brings what's missing. With the real server
/// on PGlite (see CoreHostTests).
extension CoreHostTests {
    private func eventually(_ what: String, _ is: () throws -> Bool) rethrows {
        for _ in 0..<100 {
            if try `is`() { return }
            Thread.sleep(forTimeInterval: 0.05)
        }
        XCTFail("never: \(what)")
    }

    func testTheTrafficSendsCatchesUpOnceAndFillsAGap() throws {
        let server = try server()
        let (a, b, _, _) = try paired(server)
        let outgoing = CoreTraffic(host: { a }, tell: { _ in })
        let incoming = CoreTraffic(host: { b }, tell: { _ in })

        // Sent: the store has it at once, and it goes by itself.
        let first = try a.core.send(kind: "note", json: #"{"text":"one"}"#, media: nil, visibleAt: nil, viewOnce: false)
        XCTAssertEqual(try a.core.sending().map(\.id), [first])
        outgoing.send()
        try eventually("it went") { try a.core.sending().isEmpty }

        // Five ask at once: each is answered, and the note is here, once.
        let answered = (0..<5).map { expectation(description: "catch-up \($0)") }
        for one in answered {
            incoming.catchUp { result in
                if case .failure(let error) = result { XCTFail("\(error)") }
                one.fulfill()
            }
        }
        wait(for: answered, timeout: 20)
        XCTAssertEqual(try b.core.itemsWhere(kinds: ["note"], since: nil, limit: nil, before: nil).map(\.id), [first])

        // An event that says numbers far ahead: the gap is noticed, and what was missed comes.
        let second = try a.core.send(kind: "note", json: #"{"text":"two"}"#, media: nil, visibleAt: nil, viewOnce: false)
        outgoing.send()
        try eventually("the second went") { try a.core.sending().isEmpty }
        let device = try XCTUnwrap(try b.core.status().deviceId)
        let live = try incoming.live(#"{"v":1,"from":"x","to":{"\#(device)":[900,899]},"change":[900,899]}"#, host: b)
        XCTAssertFalse(live.applied)
        try eventually("the second is here") { try b.core.openItem(id: second)?.state == "open" }
        XCTAssertEqual(try b.core.itemsWhere(kinds: ["note"], since: nil, limit: nil, before: nil).map(\.id), [first, second])
    }
}

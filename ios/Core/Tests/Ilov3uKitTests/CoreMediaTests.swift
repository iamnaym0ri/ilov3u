import CoreGraphics
import Foundation
import ImageIO
import XCTest
@testable import Ilov3uKit

/// Phase 4b on the phone: a photo sealed on one phone and opened on the other through the local
/// server's storage (core-test-server.mjs: local disk behind the same adapter as Supabase), its
/// thumbnail opened by an extension host within an extension's memory, and the widget snapshot's
/// "together since" and "next meeting" on both phones, gone while notifications are locked.
extension CoreHostTests {
    /// A picture big enough to matter (a phone photo's pixels), as a JPEG file.
    private func photo(width: Int = 3024, height: Int = 4032) throws -> URL {
        let url = FileManager.default.temporaryDirectory.appendingPathComponent("photo-\(UUID().uuidString).jpg")
        dirs.append(url)
        let space = CGColorSpaceCreateDeviceRGB()
        let context = try XCTUnwrap(CGContext(data: nil, width: width, height: height, bitsPerComponent: 8, bytesPerRow: 0, space: space,
                                              bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue))
        // Stripes and noise, so the JPEG isn't tiny.
        for row in stride(from: 0, to: height, by: 16) {
            context.setFillColor(red: CGFloat(row % 255) / 255, green: CGFloat((row * 7) % 255) / 255, blue: 0.6, alpha: 1)
            context.fill(CGRect(x: 0, y: row, width: width, height: 16))
        }
        var seed: UInt64 = 0x9E37_79B9_7F4A_7C15
        func next() -> CGFloat {
            seed = seed &* 6_364_136_223_846_793_005 &+ 1_442_695_040_888_963_407
            return CGFloat(seed >> 40) / CGFloat(1 << 24)
        }
        for _ in 0..<60_000 {
            context.setFillColor(red: next(), green: next(), blue: next(), alpha: 1)
            context.fill(CGRect(x: next() * CGFloat(width), y: next() * CGFloat(height), width: 3 + next() * 14, height: 3 + next() * 14))
        }
        let image = try XCTUnwrap(context.makeImage())
        let dest = try XCTUnwrap(CGImageDestinationCreateWithURL(url as CFURL, "public.jpeg" as CFString, 1, nil))
        CGImageDestinationAddImage(dest, image, [kCGImageDestinationLossyCompressionQuality: 0.95] as CFDictionary)
        XCTAssertTrue(CGImageDestinationFinalize(dest))
        return url
    }

    /// This process's footprint now (the peak ledger is the whole test run's, so a step is measured
    /// by sampling the footprint while it runs).
    private static func footprint() -> UInt64 {
        var info = task_vm_info_data_t()
        var count = mach_msg_type_number_t(MemoryLayout<task_vm_info_data_t>.size / MemoryLayout<natural_t>.size)
        let result = withUnsafeMutablePointer(to: &info) {
            $0.withMemoryRebound(to: integer_t.self, capacity: Int(count)) { task_info(mach_task_self_, task_flavor_t(TASK_VM_INFO), $0, &count) }
        }
        return result == KERN_SUCCESS ? info.phys_footprint : 0
    }

    /// The most `work` adds to the footprint, sampled every 2 ms while it runs.
    private func growth(_ work: () throws -> Void) rethrows -> UInt64 {
        let base = Self.footprint()
        let lock = NSLock()
        var peak = base
        var running = true
        let sampler = Thread {
            while lock.withLock({ running }) {
                let now = Self.footprint()
                lock.withLock { peak = max(peak, now) }
                usleep(2_000)
            }
        }
        sampler.start()
        defer { lock.withLock { running = false } }
        try work()
        lock.withLock { peak = max(peak, Self.footprint()) }
        return lock.withLock { peak } - base
    }

    func testAPhotoIsSealedOnOnePhoneAndItsThumbnailOpensInAnExtensionWithinItsMemory() throws {
        let server = try server()
        let (a, b, bKeys, bo) = try paired(server)
        let picture = try photo()
        let thumb = FileManager.default.temporaryDirectory.appendingPathComponent("thumb-\(UUID().uuidString).jpg")
        dirs.append(thumb)
        let size = try XCTUnwrap(CoreHost.thumbnail(of: picture, to: thumb))
        XCTAssertEqual(max(size.width, size.height), CoreHost.thumbnailEdge)
        let thumbBytes = try Data(contentsOf: thumb)
        XCTAssertLessThan(thumbBytes.count, 200_000, "a thumbnail is small")

        let started = Date()
        let id = try a.sendMedia(body: ["caption": "the lighthouse"], files: [
            (picture, ["role": "full", "mime": "image/jpeg", "width": 3024, "height": 4032]),
            (thumb, ["role": "thumb", "mime": "image/jpeg", "width": size.width, "height": size.height]),
        ])
        let sent = Date().timeIntervalSince(started)

        // The partner's phone syncs; its notification card (an extension host on the same store)
        // opens the thumbnail.
        try b.sync()
        let x = try extensionHost(server, of: b, keys: bKeys, token: bo.token)
        let item = try XCTUnwrap(try x.core.openItem(id: id))
        XCTAssertEqual(item.kind, "media")
        let files = CoreHost.mediaFiles(item.media)
        XCTAssertEqual(files.map(\.role).sorted(), ["full", "thumb"])
        XCTAssertFalse(CoreHost.pageMedia(item.media).contains { $0["ref"] != nil }, "the page never sees a key")
        let small = try XCTUnwrap(files.first { $0.role == "thumb" })
        let opened = FileManager.default.temporaryDirectory.appendingPathComponent("opened-\(UUID().uuidString)")
        dirs.append(opened)
        let thumbStarted = Date()
        let grew = try growth { try x.downloadMedia(small, to: opened) }
        let thumbSeconds = Date().timeIntervalSince(thumbStarted)
        XCTAssertEqual(try Data(contentsOf: opened), thumbBytes, "byte for byte")
        // A notification content extension's memory is a few tens of MB; opening a thumbnail adds
        // a fraction of it (the open streams in 64 KiB chunks).
        XCTAssertLessThan(grew, 12 * 1_048_576, "opening the thumbnail grew the footprint by \(grew) bytes")

        // The full photo, in the app.
        let full = try XCTUnwrap(files.first { $0.role == "full" })
        let fullOut = FileManager.default.temporaryDirectory.appendingPathComponent("full-\(UUID().uuidString)")
        dirs.append(fullOut)
        try b.downloadMedia(full, to: fullOut)
        XCTAssertEqual(try Data(contentsOf: fullOut), try Data(contentsOf: picture))
        print(String(format: "MEDIA-METRICS photo bytes=%d send seconds=%.3f thumb-open seconds=%.3f thumb-open growthMB=%.2f",
                     (try? Data(contentsOf: picture).count) ?? 0, sent, thumbSeconds, Double(grew) / 1_048_576))

        // The server only ever held sealed bytes: its link serves ciphertext, not the JPEG.
        let (status, link) = try call(server, "GET", "/media/\(small.object)", token: bo.token)
        XCTAssertEqual(status, 200)
        let sealed = try Data(contentsOf: try XCTUnwrap((link["url"] as? String).flatMap(URL.init(string:))))
        XCTAssertNotEqual(sealed.prefix(3), Data([0xFF, 0xD8, 0xFF]), "no JPEG header on the server")
        XCTAssertNil(sealed.range(of: thumbBytes.prefix(64)))
        // Deleting the item takes its objects with it.
        try a.core.delete(id: id)
        try a.drive()
        XCTAssertEqual(try call(server, "GET", "/media/\(small.object)", token: bo.token).0, 404)
    }

    /// Phase 5a: a chat photo's push as the notification service extension handles it: the core
    /// words it and says to show its thumbnail, and only the thumbnail is downloaded
    /// (`pushThumbnail`, within the extension's memory); the badge is this phone's own count. A photo
    /// to see once shows no picture, and its thumbnail never goes into a notification.
    func testAChatPhotoPushOpensOnlyItsThumbnailAndCountsTheBadge() throws {
        let server = try server()
        let (a, b, bKeys, bo) = try paired(server)
        let x = try extensionHost(server, of: b, keys: bKeys, token: bo.token)
        try x.core.setPartnerName(name: "Sam")
        let picture = try photo()
        let thumb = FileManager.default.temporaryDirectory.appendingPathComponent("thumb-\(UUID().uuidString).jpg")
        dirs.append(thumb)
        let size = try XCTUnwrap(CoreHost.thumbnail(of: picture, to: thumb))
        let files: [(URL, [String: Any])] = [
            (picture, ["role": "full", "mime": "image/jpeg", "width": 3024, "height": 4032, "part": 0]),
            (thumb, ["role": "thumb", "mime": "image/jpeg", "width": size.width, "height": size.height, "part": 0]),
        ]
        let day = "2026-12-09"
        XCTAssertEqual(try x.core.badge(day: day), 0)

        var before = try pushesRaw(server).count
        let id = try a.sendMedia(kind: "chat", body: ["type": "image"], files: files)
        let payload = try XCTUnwrap(try pushes(server, to: bo.deviceId, from: before).last)
        XCTAssertFalse(String(decoding: payload, as: UTF8.self).contains("image/jpeg"), "nothing of the photo in the push")
        let r = x.handlePush(payload)
        XCTAssertEqual(r.outcome?.opened, true)
        XCTAssertEqual(r.outcome?.kind, "chat")
        XCTAssertEqual(r.outcome?.title, "Sam")
        XCTAssertEqual(r.outcome?.body, "📷 photo") // NOTIFICATIONS.md section 2's words (core notify.rs)
        XCTAssertEqual(r.outcome?.picture, "thumb")
        let full = try XCTUnwrap(CoreHost.mediaFiles(try x.core.openItem(id: id)?.media).first { $0.role == "full" })
        var attached: URL?
        let grew = try growth { attached = x.pushThumbnail(itemId: id) }
        let file = try XCTUnwrap(attached)
        dirs.append(file)
        XCTAssertEqual(file.pathExtension, "jpg")
        XCTAssertEqual(try Data(contentsOf: file), try Data(contentsOf: thumb), "the thumbnail, byte for byte")
        XCTAssertLessThan(UInt64(try Data(contentsOf: file).count), full.size, "never the full picture")
        XCTAssertLessThan(grew, 12 * 1_048_576, "the thumbnail grew the footprint by \(grew) bytes")
        XCTAssertEqual(try x.core.badge(day: day), 1, "one unread message")

        // A photo to see once: its words only, and no picture.
        before = try pushesRaw(server).count
        let once = try a.sendMedia(kind: "chat", body: ["type": "image"], files: files, viewOnce: true)
        let r2 = x.handlePush(try XCTUnwrap(try pushes(server, to: bo.deviceId, from: before).last))
        XCTAssertEqual(r2.outcome?.body, "👀 a view-once photo · opens once")
        XCTAssertNil(r2.outcome?.picture)
        XCTAssertNil(x.pushThumbnail(itemId: once), "a photo to see once never goes into a notification")
        XCTAssertEqual(try x.core.badge(day: day), 2)

        // Read in the app: the badge clears.
        _ = try b.core.markRead(through: once)
        XCTAssertEqual(try x.core.badge(day: day), 0)
    }

    func testTogetherSinceAndTheNextMeetingReachBothWidgetsAndHideWhileLocked() throws {
        let server = try server()
        let (a, b, bKeys, bo) = try paired(server)
        let setAt = Int(Date().timeIntervalSince1970)
        _ = try a.core.send(kind: "together", json: #"{"since":"2024-02-14","setAt":\#(setAt)}"#, media: nil, visibleAt: nil, viewOnce: false)
        _ = try b.core.send(kind: "meeting", json: #"{"at":"2027-01-10T18:00:00Z","zone":"Europe/Lisbon","place":"the station","setAt":\#(setAt)}"#,
                            media: nil, visibleAt: nil, viewOnce: false)
        try a.drive()
        try b.drive()
        try a.sync()
        try b.sync()
        let x = try extensionHost(server, of: b, keys: bKeys, token: bo.token)
        for (name, host) in [("a", a), ("b's widget", x)] {
            let w = try XCTUnwrap(try JSONSerialization.jsonObject(with: Data(try host.core.widgetSnapshot().utf8)) as? [String: Any], name)
            XCTAssertEqual((w["together"] as? [String: Any])?["since"] as? String, "2024-02-14", name)
            let meeting = try XCTUnwrap(w["meeting"] as? [String: Any], name)
            XCTAssertEqual(meeting["at"] as? String, "2027-01-10T18:00:00Z", name)
            XCTAssertEqual(meeting["place"] as? String, "the station", name)
        }
        // Locked notifications: the widgets show neither.
        try b.core.setLockedNotifications(locked: true)
        let locked = try XCTUnwrap(try JSONSerialization.jsonObject(with: Data(try x.core.widgetSnapshot().utf8)) as? [String: Any])
        XCTAssertEqual(locked["locked"] as? Bool, true)
        XCTAssertTrue(locked["together"] is NSNull || locked["together"] == nil)
        XCTAssertTrue(locked["meeting"] is NSNull || locked["meeting"] == nil)
    }
}

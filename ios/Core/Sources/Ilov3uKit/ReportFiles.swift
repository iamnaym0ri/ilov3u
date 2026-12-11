import Foundation

/// A report's files (phase 6a; ACCOUNTS.md section 6, ENCRYPTION.md section 8). A report about a
/// photo has to carry the photo: the reporter's phone downloads and opens each file of the reported
/// items, seals it again under a key of its own (the same streaming format, `sealFile`) and uploads
/// that copy to the report's store (`POST /reports/files`, then a PUT of the sealed bytes). The new
/// keys go only inside the report sealed to the moderation key, with each file's `original` object,
/// so the owner's tool (scripts/moderation/read.mjs) can open the copy and check it against the
/// hash in the sender's item. The copy outlives the sender deleting the item; the server holds
/// ciphertext only, under `reports/<object id>`.
extension CoreHost {
    /// The most files one report carries (server/lib/reports.js REPORT_FILES_MAX).
    public static let reportFilesMax = 20

    /// The files of a report's items, as the report names them: `entries` for the sealed report
    /// JSON (with the keys) and `uploads` (the object ids only) for `POST /reports`. A file that
    /// can't be had (gone, or the download failed) is left out and counted in `missing`; uploads
    /// already made are kept for the report (the server sweeps unclaimed ones after a day).
    public func reportFiles(items: [ReportItem], timeout: TimeInterval = 600) throws -> (entries: [[String: Any]], uploads: [String], missing: Int) {
        let fm = FileManager.default
        var entries: [[String: Any]] = []
        var missing = 0
        for item in items {
            for file in CoreHost.reportedFiles(item) {
                guard entries.count < CoreHost.reportFilesMax else { missing += 1; continue }
                let plain = fm.temporaryDirectory.appendingPathComponent("report-\(UUID().uuidString)")
                defer { try? fm.removeItem(at: plain) }
                do {
                    try downloadMedia(file, to: plain, timeout: timeout)
                } catch {
                    missing += 1
                    continue
                }
                var entry = try uploadReportFile(plain, timeout: timeout)
                entry["item"] = item.id
                entry["part"] = file.part
                entry["role"] = file.role
                entry["mime"] = file.mime
                entry["original"] = file.object
                entries.append(entry)
            }
        }
        return (entries, entries.compactMap { $0["object"] as? String }, missing)
    }

    /// The files an item names, read from its reported plaintext (the exact version reported).
    static func reportedFiles(_ item: ReportItem) -> [MediaFile] {
        guard let root = try? JSONSerialization.jsonObject(with: item.plaintext) as? [String: Any],
              let media = root["media"] as? [String: Any],
              let data = try? JSONSerialization.data(withJSONObject: media) else { return [] }
        return mediaFiles(String(decoding: data, as: UTF8.self))
    }

    /// Seals `plain` under a fresh key and uploads it to the report store; returns {object, key,
    /// hash, size} (key and hash base64). The sealed copy is removed.
    func uploadReportFile(_ plain: URL, timeout: TimeInterval) throws -> [String: Any] {
        let fm = FileManager.default
        let sealed = fm.temporaryDirectory.appendingPathComponent("report-seal-\(UUID().uuidString)")
        defer { try? fm.removeItem(at: sealed) }
        let reference = try sealFile(input: plain.path, output: sealed.path)
        guard let ref = try JSONSerialization.jsonObject(with: Data(reference.utf8)) as? [String: Any] else { throw MediaError.noFile }
        let sealedSize = (try fm.attributesOfItem(atPath: sealed.path)[.size] as? NSNumber)?.intValue ?? 0
        let device = try core.status().deviceId
        let (status, body) = perform(CoreRequest(id: 0, method: "POST", path: "/reports/files", body: #"{"size":\#(sealedSize)}"#), device: device)
        guard status == 201, let answer = try? JSONSerialization.jsonObject(with: body) as? [String: Any],
              let object = answer["id"] as? String, let upload = answer["upload"] as? [String: Any],
              let link = (upload["url"] as? String).flatMap(URL.init(string:)) else { throw MediaError.server(Int(status)) }
        var request = URLRequest(url: link, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: timeout)
        request.httpMethod = upload["method"] as? String ?? "PUT"
        for (name, value) in upload["headers"] as? [String: String] ?? [:] { request.setValue(value, forHTTPHeaderField: name) }
        let done = DispatchSemaphore(value: 0)
        var put = 0
        URLSession.shared.uploadTask(with: request, fromFile: sealed) { _, response, _ in
            put = (response as? HTTPURLResponse)?.statusCode ?? 0
            done.signal()
        }.resume()
        done.wait()
        guard (200..<300).contains(put) else { throw MediaError.server(put) }
        return ["object": object, "key": ref["key"] ?? NSNull(), "hash": ref["hash"] ?? NSNull(), "size": ref["size"] ?? NSNull()]
    }
}

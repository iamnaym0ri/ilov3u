import Photos
import UIKit

/// request 590: finds the photo that's on their lock screen in their library. Everything happens on this phone, on small
/// copies in memory: nothing of the look, the photos or the search is written down, logged or sent. Newest first, coarse to
/// fine (WallMatch.swift); it stops at a sure one.
final class WallFinder: @unchecked Sendable {
    static let shared = WallFinder()
    private let lock = NSLock()
    private var turn = 0
    #if DEBUG
    /// For the timed run only: numbers.
    var counted: [String: Int] = [:]
    private func count(_ what: String, _ n: Int = 1) { lock.withLock { counted[what, default: 0] += n } }
    #else
    private func count(_ what: String, _ n: Int = 1) {}
    #endif
    private let work = DispatchQueue(label: "love.ilov3u.wall.search", qos: .userInitiated)

    /// `shown`: a smaller one with the filter that lies over their lock screen, if there's one: as they know it.
    struct Found { let picture: UIImage; let sure: Bool; var shown: UIImage? }
    enum Answer { case found(Found), none, off, stopped }

    static var access: String {
        switch PHPhotoLibrary.authorizationStatus(for: .readWrite) {
        case .notDetermined: return "ask"
        case .authorized, .limited: return "on"
        default: return "off"
        }
    }

    func stop() { lock.withLock { turn += 1 } }

    /// `ask`: iOS's own question for the library may come. Without it only what's open already is looked through.
    func find(screen: CGSize, ask: Bool) async -> Answer {
        let answer = await looked(screen: screen, ask: ask)
        guard case var .found(found) = answer, let look = WallTurn.lookFile().flatMap({ LoveNotes.image(at: $0, edge: 900) })?.cgImage,
              let a = WallSmall(look, w: WallMatch.wide, h: WallMatch.high(look)), let b = found.picture.cgImage.flatMap({ WallSmall($0, w: a.w, h: a.h) }),
              let style = WallStyle.fitted(look: a, photo: b) else { return answer }
        found.shown = style.over(ScreenPhoto.picture(found.picture, size: CGSize(width: 480, height: (480 * screen.height / max(1, screen.width)).rounded())))
        return .found(found)
    }

    private func looked(screen: CGSize, ask: Bool) async -> Answer {
        let mine = lock.withLock { () -> Int in turn += 1; return turn }
        guard let look = WallTurn.lookFile().flatMap({ LoveNotes.image(at: $0, edge: 3000) }), let wanted = WallMatch.Wanted(look), !wanted.plain else { return .none }
        // The one we have already, before anybody is asked for anything.
        if let kept = ScreenPhoto.file("lock").flatMap({ LoveNotes.image(at: $0, edge: 3000) }), let image = kept.cgImage,
           let small = WallSmall(image, w: wanted.small.w, h: wanted.small.h), WallMatch.compare(wanted.small, small).sure { return .found(Found(picture: kept, sure: true)) }
        if Self.access == "ask", ask { _ = await PHPhotoLibrary.requestAuthorization(for: .readWrite) }
        guard Self.access == "on" else { return .off }
        return await withCheckedContinuation { done in
            work.async { [self] in done.resume(returning: search(wanted, screen: screen, going: { self.lock.withLock { self.turn == mine } })) }
        }
    }

    private struct Rough { let index: Int; let alike: Float; let cut: CGRect }
    private struct Checked { let index: Int; let likeness: WallMatch.Likeness; let cut: CGRect }

    private func search(_ wanted: WallMatch.Wanted, screen: CGSize, going: @escaping () -> Bool) -> Answer {
        let options = PHFetchOptions()
        options.sortDescriptors = [NSSortDescriptor(key: "creationDate", ascending: false)]
        let all = PHAsset.fetchAssets(with: .image, options: options)
        let line = OperationQueue()
        line.qualityOfService = .userInitiated
        // One is left for the screen.
        line.maxConcurrentOperationCount = max(1, min(4, ProcessInfo.processInfo.activeProcessorCount - 1))
        var later: [Rough] = [], best: Checked?, at = 0, looked = 0
        let step = 96
        count("photos", all.count)

        func check(_ r: Rough) -> Checked? {
            autoreleasepool {
                Self.image(all.object(at: r.index), edge: 640, exact: true).map { image in
                    count("checked")
                    let e = WallMatch.exact(wanted, image, from: r.cut)
                    return Checked(index: r.index, likeness: e.is, cut: e.cut)
                }
            }
        }
        while at < all.count, going() {
            let range = at..<min(all.count, at + step)
            var found = [Rough?](repeating: nil, count: range.count)
            let guardian = NSLock()
            for i in range {
                line.addOperation {
                    autoreleasepool {
                        guard going(), let image = Self.small(all.object(at: i)) else { return }
                        self.count("loaded")
                        guard let small = WallMatch.rough(image, tall: wanted.tall) else { return }
                        let r = WallMatch.rough(wanted, small)
                        self.count("rough\(Int(r.alike * 10))")
                        if r.alike > 0.55 { guardian.withLock { found[i - range.lowerBound] = Rough(index: i, alike: r.alike, cut: r.cut) } }
                    }
                }
            }
            line.waitUntilAllOperationsAreFinished()
            let rough = found.compactMap { $0 }
            let now = Set(rough.filter { $0.alike > 0.9 }.sorted { $0.alike > $1.alike }.prefix(min(6, max(0, 90 - looked))).map(\.index))
            looked += now.count
            for r in rough where now.contains(r.index) && going() {
                guard let c = check(r) else { continue }
                if c.likeness.score > best?.likeness.score ?? 0 { best = c }
                guard c.likeness.sure else { continue }
                // Taken in the same minute: near twins. The most alike of them is it.
                var most = c
                let taken = all.object(at: c.index).creationDate ?? .distantPast
                for i in max(0, c.index - 8)..<min(all.count, c.index + 12) where i != c.index && going() {
                    guard abs((all.object(at: i).creationDate ?? .distantFuture).timeIntervalSince(taken)) < 60 else { continue }
                    if let twin = check(Rough(index: i, alike: 1, cut: c.cut)), twin.likeness.score > most.likeness.score { most = twin }
                }
                return finish(most, all, wanted, screen, going)
            }
            later = Array((later + rough.filter { !now.contains($0.index) }).sorted { $0.alike > $1.alike }.prefix(40))
            at = range.upperBound
        }
        for r in later where going() {
            guard let c = check(r) else { continue }
            if c.likeness.score > best?.likeness.score ?? 0 { best = c }
            if c.likeness.sure { break }
        }
        guard going() else { return .stopped }
        guard let best, best.likeness.likely else { return .none }
        return finish(best, all, wanted, screen, going)
    }

    /// Its exact place, and the piece of it that's on their screen, in the screen's own pixels.
    private func finish(_ c: Checked, _ all: PHFetchResult<PHAsset>, _ wanted: WallMatch.Wanted, _ screen: CGSize, _ going: () -> Bool) -> Answer {
        let asset = all.object(at: c.index)
        // As large as the screen needs it; one that's only in their iCloud comes from there.
        let edge = min(8000, max(screen.width / c.cut.width, screen.height / c.cut.height, 1600))
        guard let image = Self.image(asset, edge: edge, exact: true, cloud: true) ?? Self.image(asset, edge: 1600, exact: true) else { return .none }
        let e = WallMatch.exact(wanted, image, from: c.cut, fine: true)
        guard going() else { return .stopped }
        return .found(Found(picture: ScreenPhoto.piece(of: image, e.cut, size: screen), sure: e.is.sure))
    }

    /// The small copy Photos keeps; where it has none (yet), one made of the photo.
    private static func small(_ asset: PHAsset) -> CGImage? { image(asset, edge: 120) ?? image(asset, edge: 120, exact: true) }

    private static func image(_ asset: PHAsset, edge: CGFloat, exact: Bool = false, cloud: Bool = false) -> CGImage? {
        let options = PHImageRequestOptions()
        options.isSynchronous = true
        options.deliveryMode = exact ? .highQualityFormat : .fastFormat
        options.resizeMode = exact ? .exact : .fast
        options.isNetworkAccessAllowed = cloud
        var out: UIImage?
        PHImageManager.default().requestImage(for: asset, targetSize: CGSize(width: edge, height: edge), contentMode: .aspectFit, options: options) { image, _ in out = image }
        guard let out else { return nil }
        guard out.imageOrientation != .up else { return out.cgImage }
        let format = UIGraphicsImageRendererFormat()
        format.scale = 1
        return UIGraphicsImageRenderer(size: out.size, format: format).image { _ in out.draw(in: CGRect(origin: .zero, size: out.size)) }.cgImage
    }
}

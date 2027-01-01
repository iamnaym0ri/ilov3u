import ImageIO
import UIKit

/// The viewer's pictures, read off the main thread and never larger in memory than they're shown (ImageIO reads a photo at
/// the size it's asked for). Small ones and whole ones wait in queues of their own, so a long download never holds up a
/// strip of small pictures.
final class ViewerPictures {
    /// What somebody waits for; `cancel()` and nothing comes any more.
    final class Wanted {
        fileprivate weak var operation: Operation? // (its queue holds it until it's done)
        fileprivate(set) var isCancelled = false
        /// Main thread.
        func cancel() {
            isCancelled = true
            operation?.cancel()
        }
    }

    private let smallOnes = OperationQueue()
    private let wholeOnes = OperationQueue()
    private let kept = NSCache<NSString, UIImage>()

    init() {
        smallOnes.maxConcurrentOperationCount = 4
        smallOnes.qualityOfService = .userInitiated
        wholeOnes.maxConcurrentOperationCount = 2
        wholeOnes.qualityOfService = .userInitiated
        kept.countLimit = 160
    }

    /// A small one of the strip, if it was read before.
    func had(_ url: URL?, pixels: Int) -> UIImage? { url.flatMap { kept.object(forKey: "\($0.absoluteString) \(pixels)" as NSString) } }

    /// Reads the picture at `url`, `pixels` at its longest edge at most. `done` on the main thread: nil when it can't be read.
    @discardableResult
    func small(_ url: URL, pixels: Int, done: @escaping (UIImage?) -> Void) -> Wanted {
        let key = "\(url.absoluteString) \(pixels)" as NSString
        return start(in: smallOnes, done: { [weak self] picture in
            if let picture { self?.kept.setObject(picture, forKey: key) }
            done(picture)
        }, work: {
            guard let found = try? MediaScheme.find(url) else { return nil }
            defer { if found.temporary { try? FileManager.default.removeItem(at: found.url) } }
            return ViewerPictures.read(found.url, pixels: pixels)
        })
    }

    /// A whole photo. `from`: where its file is, opened (it may have to come down first).
    func photo(pixels: Int, from: @escaping () throws -> URL, done: @escaping (UIImage?) -> Void) -> Wanted {
        start(in: wholeOnes, done: done, work: {
            guard let file = try? from() else { return nil }
            return ViewerPictures.read(file, pixels: pixels)
        })
    }

    /// Whatever of this picture is on the phone already, so the viewer opens with it: the small one, else the whole one read
    /// small. Nil after `within` seconds at the latest: then it opens without.
    func first(_ addresses: [URL?], pixels: Int, within: TimeInterval, done: @escaping (UIImage?) -> Void) {
        var told = false
        let tell: (UIImage?) -> Void = { picture in
            guard !told else { return }
            told = true
            done(picture)
        }
        _ = start(in: smallOnes, done: tell, work: {
            for address in addresses {
                if let found = MediaScheme.ready(address), let picture = ViewerPictures.read(found.url, pixels: pixels) { return picture }
            }
            return nil
        })
        DispatchQueue.main.asyncAfter(deadline: .now() + within) { tell(nil) }
    }

    private func start(in queue: OperationQueue, done: @escaping (UIImage?) -> Void, work: @escaping () -> UIImage?) -> Wanted {
        let wanted = Wanted()
        let operation = BlockOperation()
        wanted.operation = operation
        operation.addExecutionBlock { [weak operation] in
            guard operation?.isCancelled == false else { return }
            let picture = autoreleasepool { work() }
            DispatchQueue.main.async {
                guard !wanted.isCancelled else { return }
                done(picture)
            }
        }
        queue.addOperation(operation)
        return wanted
    }

    /// The picture in this file, `pixels` at its longest edge at most, the right way up, ready to be drawn.
    static func read(_ file: URL, pixels: Int) -> UIImage? {
        guard let source = CGImageSourceCreateWithURL(file as CFURL, [kCGImageSourceShouldCache: false] as CFDictionary) else { return nil }
        let options: [CFString: Any] = [
            kCGImageSourceCreateThumbnailFromImageAlways: true,
            kCGImageSourceCreateThumbnailWithTransform: true,
            kCGImageSourceShouldCacheImmediately: true,
            kCGImageSourceThumbnailMaxPixelSize: pixels,
        ]
        return CGImageSourceCreateThumbnailAtIndex(source, 0, options as CFDictionary).map { UIImage(cgImage: $0) }
    }

    /// How many pictures are in it: more than one is a GIF that moves.
    static func moves(_ file: URL) -> Bool {
        guard let source = CGImageSourceCreateWithURL(file as CFURL, [kCGImageSourceShouldCache: false] as CFDictionary) else { return false }
        return CGImageSourceGetCount(source) > 1
    }
}

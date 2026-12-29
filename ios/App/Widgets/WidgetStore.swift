import Foundation
import Ilov3uKit

/// The core's store in the widgets' own process. Opening it is the slow part of everything here (the key, the files' protection, the
/// database), so a press and the timelines straight after it share one opening. Its lock is only ever held for a single call.
enum WidgetStore {
    private static let lock = NSLock()
    nonisolated(unsafe) private static var opened: (host: CoreHost, at: Date)?

    static func host() -> CoreHost? {
        lock.lock(); defer { lock.unlock() }
        if let opened, abs(opened.at.timeIntervalSinceNow) < 6 { return opened.host }
        opened = RustCore.extensionHost().map { ($0, Date()) }
        return opened?.host
    }

    /// Runs something that waits (the store, the network) away from Swift's own few threads.
    static func run<T: Sendable>(on queue: DispatchQueue = .global(qos: .userInitiated), _ work: @escaping @Sendable () -> T) async -> T {
        await withCheckedContinuation { done in
            queue.async { done.resume(returning: work()) }
        }
    }
}

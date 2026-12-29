import Ilov3uKit
import SwiftUI
import WidgetKit

// "latest from them": whatever the partner sent last of three things, a drawing, a little note or a photo, standing on the shelf
// with the birds. Small, medium and large. Which one it is, and what never comes here: Shared/LatestFromThem.swift.

struct LatestWidget: Widget {
    init() {
        SignalsWidgetFonts.loadIfNeeded()
    }

    var body: some WidgetConfiguration {
        // Something new wakes it with the widgets' push too (iOS 26, Notes/NotesWidgetPush.swift).
        if #available(iOS 26.0, *) {
            return base.pushHandler(NotesWidgetPushHandler.self)
        } else {
            return base
        }
    }

    private var base: some WidgetConfiguration {
        StaticConfiguration(kind: LatestFromThem.kind, provider: LatestProvider()) { entry in
            LatestView(entry: entry)
        }
        .configurationDisplayName("latest from them")
        .description("their last drawing, note or photo, right on your home screen.")
        .contentMarginsDisabled()
        .supportedFamilies([.systemSmall, .systemMedium, .systemLarge])
    }
}

struct LatestEntry: TimelineEntry {
    enum Shows: Hashable {
        case drawing, note, photo
        /// A photo whose small picture isn't here (no network yet, or iOS found it sensitive): only that there is one.
        case somePhoto
        /// Notifications or the chat's previews are locked: a closed envelope.
        case cover
        case empty, notSetUp
        /// The store can't be read just now.
        case resting
    }

    var date: Date
    var shows: Shows
    var id: String?
    var name: String?
    var face: UIImage?
    /// "2 h ago"
    var when = ""
    /// The drawing or the photo at the very size it's shown.
    var picture: UIImage?
    /// A photo's width for a height of 1.
    var wide: CGFloat = 1
    var caption: String?
    var note: LatestFromThem.Note?
    /// Where a tap goes.
    var link = "/world"
}

struct LatestProvider: TimelineProvider {
    func placeholder(in context: Context) -> LatestEntry {
        LatestEntry(date: Date(), shows: .empty)
    }

    func getSnapshot(in context: Context, completion: @escaping (LatestEntry) -> Void) {
        let family = context.family, size = context.displaySize
        if context.isPreview { return completion(Self.sample(family, size)) }
        DispatchQueue.global(qos: .userInitiated).async { completion(Self.entries(family, size)[0]) }
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<LatestEntry>) -> Void) {
        let family = context.family, size = context.displaySize
        LatestFromThem.isHere(isLarge: family != .systemSmall)
        // away from the caller's thread: a photo's small picture may still have to come
        DispatchQueue.global(qos: .userInitiated).async {
            var entries = Self.entries(family, size)
            // The app or a notification is writing in the store this moment: a little later it can be read (as the note jar does).
            for _ in 0..<3 where entries[0].shows == .resting {
                Thread.sleep(forTimeInterval: 0.4)
                entries = Self.entries(family, size)
            }
            // The app and every push reload it. This is for what came or was deleted without either.
            let shows = entries[0].shows, isWaiting = shows == .notSetUp || (shows == .somePhoto && !LatestFromThem.isChecked)
            let wait: TimeInterval = shows == .resting ? 60 : isWaiting ? 15 * 60 : 60 * 60
            completion(Timeline(entries: entries, policy: .after(Date().addingTimeInterval(wait))))
        }
    }

    /// Now, and each moment at which "2 h ago" says something else.
    static func entries(_ family: WidgetFamily, _ size: CGSize, now: Date = Date()) -> [LatestEntry] {
        var entry = LatestEntry(date: now, shows: .notSetUp)
        guard AppAPI.isSetUp else { return [entry] }
        entry.shows = .resting
        guard let host = WidgetStore.host(), let status = try? host.core.status() else { return [entry] }
        guard status.joined else {
            entry.shows = .notSetUp
            return [entry]
        }
        let isHidden = LatestFromThem.isHidden(host), found: LatestFromThem.Thing?
        do { found = try LatestFromThem.newest(host, now: now) } catch { return [entry] }
        LatestFromThem.tidy(keeping: isHidden ? nil : found)
        let name = RustCore.snapshot(host)?.partnerName?.trimmingCharacters(in: .whitespacesAndNewlines) ?? ""
        entry.name = name.isEmpty ? nil : name
        guard let thing = found else {
            entry.shows = .empty
            entry.link = "/world/chat"
            return [entry]
        }
        entry.link = Self.link(thing)
        if isHidden {
            entry.shows = .cover
            // the chat has a lock of its own, so nothing goes past it
            if ChatPreviews.hidden, entry.link.hasPrefix("/world/draw") { entry.link = "/world/chat" }
            return [entry]
        }

        entry.id = thing.id
        entry.face = (PartnerAvatarStore.shared?.picture() ?? PartnerAvatar.letterAvatar(entry.name)).flatMap { UIImage(data: $0) }
        switch thing.what {
        case .drawing(let drawing):
            entry.shows = .drawing
            entry.picture = LatestPainter.drawing(drawing, to: LatestPlaces(size, family, .sheet).at.size)
        case .note(let note):
            entry.shows = .note
            entry.note = note
        case .photo(let photo):
            entry.shows = .somePhoto
            if LatestFromThem.kept(thing) == nil, LatestFromThem.blurred != thing.id { _ = LatestFromThem.fetchSmall(thing, host: host, timeout: 8) }
            if let kept = LatestFromThem.kept(thing), let pixels = CoreHost.pictureSize(kept.url) {
                entry.wide = CGFloat(pixels.width) / CGFloat(max(pixels.height, 1))
                entry.caption = family == .systemLarge ? photo.caption : nil
                let window = LatestPlaces(size, family, .photo(entry.wide)).window(hasCaption: entry.caption != nil)
                entry.picture = LatestPainter.photo(kept.url, pixels: CGSize(width: pixels.width, height: pixels.height), middle: kept.middle, to: window.size)
                if entry.picture != nil { entry.shows = .photo }
            }
        }
        return ([now] + LatestTime.changes(thing.at, after: now)).map { date -> LatestEntry in
            var later = entry
            later.date = date
            later.when = LatestTime.words(thing.at, now: date)
            return later
        }
    }

    static func link(_ thing: LatestFromThem.Thing) -> String {
        let id = UUID(uuidString: thing.id) == nil ? "" : thing.id
        switch thing.what {
        case .drawing: return "/world/draw?item=\(id)"
        case .note: return "/world/mail?item=\(id)"
        // (an app that doesn't know `message` opens the chat)
        case .photo: return "/world/chat?message=\(id)"
        }
    }

    /// For the gallery: made up here, nobody's.
    static func sample(_ family: WidgetFamily, _ size: CGSize) -> LatestEntry {
        var entry = LatestEntry(date: Date(), shows: .drawing, id: "gallery", name: "your love", when: "just now")
        entry.face = PartnerAvatar.letterAvatar(nil).flatMap { UIImage(data: $0) }
        if family == .systemMedium {
            entry.shows = .note
            entry.note = LatestFromThem.Note(text: "good luck today. you’ve got this", font: "doodle")
        } else {
            entry.picture = LatestPainter.drawing(LoveNoteDrawing.sample, to: LatestPlaces(size, family, .sheet).at.size)
        }
        return entry
    }
}

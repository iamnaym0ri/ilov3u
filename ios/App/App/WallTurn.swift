import UIKit

// request 590: one run of the ready-made shortcut. It hands over what their lock screen looks like now (clock and widgets
// on it), and gets the picture to set, or nothing. The rule above all: a lock screen that isn't surely the one they said yes
// to is left alone. Pure but for the files, which stay in the App Group on this phone (never sent, never logged):
//   wallpaper-look.jpg       the newest look we didn't know: for the search (WallFinder.swift)
//   wallpaper-look-yes.jpg   the look they said "yes, that's it" about, with the photo of that moment (ScreenPhoto.file)
//   wallpaper-state.json     the filter over it, and which looks were asked about
enum WallTurn {
    enum Answer: Equatable {
        /// Nothing was said yes to yet: the look is kept.
        case first
        /// Another picture. `ask`: not one we asked about before.
        case other(ask: Bool)
        /// Nothing to go by (all black, one colour).
        case unclear
        /// Still theirs: the photo goes on, with their filter in it or plain.
        case theirs(styled: Bool)
    }

    struct State: Codable, Equatable {
        /// The filter iOS had over their photo when we last saw one.
        var style: WallStyle?
        /// iOS has one over it now.
        var filtered = false
        /// They'd like the filter in the photo and the ink in colour; and whether they were asked.
        var want = false
        var answered = false
        /// What we last gave had the filter in it.
        var styled = false
        /// The looks asked about, small.
        var asked: [Data] = []

        var offer: Bool { filtered && style != nil && !answered }
    }

    static func yesFile(in folder: URL? = LoveNotes.folder) -> URL? { folder?.appendingPathComponent("wallpaper-look-yes.jpg") }
    static func lookFile(in folder: URL? = LoveNotes.folder) -> URL? { folder?.appendingPathComponent("wallpaper-look.jpg") }
    private static func stateFile(_ folder: URL?) -> URL? { folder?.appendingPathComponent("wallpaper-state.json") }

    static func state(in folder: URL? = LoveNotes.folder) -> State {
        stateFile(folder).flatMap { try? Data(contentsOf: $0) }.flatMap { try? JSONDecoder().decode(State.self, from: $0) } ?? State()
    }
    static func save(_ state: State, in folder: URL? = LoveNotes.folder) {
        guard let to = stateFile(folder), let data = try? JSONEncoder().encode(state) else { return }
        try? data.write(to: to, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication])
    }
    static func there(_ url: URL?) -> Bool { url.map { FileManager.default.fileExists(atPath: $0.path) } ?? false }
    /// A photo they said yes to, with its look.
    static func ready(in folder: URL? = LoveNotes.folder) -> Bool { there(yesFile(in: folder)) && there(ScreenPhoto.file("lock", in: folder)) }

    private static func small(_ url: URL?, like look: CGImage) -> WallSmall? {
        url.flatMap { LoveNotes.image(at: $0, edge: 900) }?.cgImage.flatMap { WallSmall($0, w: WallMatch.wide, h: WallMatch.high(look)) }
    }

    static func take(_ picture: UIImage, in folder: URL? = LoveNotes.folder) -> Answer {
        guard let image = picture.cgImage, let look = WallSmall(image, w: WallMatch.wide, h: WallMatch.high(image)) else { return .unclear }
        guard ready(in: folder), let photo = small(ScreenPhoto.file("lock", in: folder), like: image) else {
            return keep(picture, in: folder) ? .first : .unclear
        }
        var state = state(in: folder)
        let clean = state.styled ? state.style.map { photo.with($0) } ?? photo : photo
        let inked = small(ScreenPhoto.inkedFile("lock", in: folder), like: image)
        let ink = inked.map { WallSmall.differ($0, clean) }
        let theirs = WallMatch.compare(look, clean, skip: ink).same
            || inked.map { WallMatch.compare(look, $0).same } == true
            || small(yesFile(in: folder), like: image).map { WallMatch.compare(look, $0).same } == true
        guard theirs else {
            guard keep(picture, in: folder) else { return .unclear }
            let known = state.asked.contains { data in UIImage(data: data)?.cgImage.flatMap { WallSmall($0, w: look.w, h: look.h) }.map { WallMatch.compare(look, $0).same } == true }
            return .other(ask: !known)
        }
        // Their filter, as this look has it: never touched, only followed. (Under a drawing that's everywhere there's nothing to see.)
        if (ink ?? []).filter({ $0 }).count < look.w * look.h / 2 {
            if WallStyle.apart(look, clean, skip: ink) <= WallStyle.none { state.filtered = false } else {
                state.filtered = true
                // Chosen again over the photo that has it already: from now on it's iOS's own once more.
                if state.styled { state.want = false } else { state.style = WallStyle.fitted(look: look, photo: photo, skip: ink) }
            }
        }
        state.styled = state.want && !state.filtered && state.style != nil
        save(state, in: folder)
        return .theirs(styled: state.styled)
    }

    /// The look for the search; false for one that has nothing in it.
    private static func keep(_ picture: UIImage, in folder: URL?) -> Bool {
        guard WallMatch.Wanted(picture)?.plain == false, let to = lookFile(in: folder), let data = picture.jpegData(compressionQuality: 0.95) else { return false }
        return (try? data.write(to: to, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication])) != nil
    }

    /// The question about the newest look was asked, or needn't be.
    static func asked(in folder: URL? = LoveNotes.folder) {
        guard let look = lookFile(in: folder).flatMap({ LoveNotes.image(at: $0, edge: 240) }), let data = look.jpegData(compressionQuality: 0.8) else { return }
        var state = state(in: folder)
        state.asked = (state.asked + [data]).suffix(8)
        save(state, in: folder)
    }

    /// "yes ♡": the photo that has just been kept is the one on the newest look.
    static func yes(in folder: URL? = LoveNotes.folder) -> Bool {
        guard let from = lookFile(in: folder), let to = yesFile(in: folder), there(from) else { return false }
        asked(in: folder)
        try? FileManager.default.removeItem(at: to)
        guard (try? FileManager.default.copyItem(at: from, to: to)) != nil else { return false }
        ScreenPhoto.inkedFile("lock", in: folder).map { try? FileManager.default.removeItem(at: $0) }
        save(State(asked: state(in: folder).asked), in: folder)
        return true
    }

    /// Another photo was given without a word about the lock screen: it's kept for the shortcut only if it's the one that's there.
    static func stillFits(in folder: URL? = LoveNotes.folder) -> Bool {
        guard let look = yesFile(in: folder).flatMap({ LoveNotes.image(at: $0, edge: 900) })?.cgImage, let a = WallSmall(look, w: WallMatch.wide, h: WallMatch.high(look)),
              let b = small(ScreenPhoto.file("lock", in: folder), like: look), WallMatch.compare(a, b).same else {
            yesFile(in: folder).map { try? FileManager.default.removeItem(at: $0) }
            return false
        }
        return true
    }

    static func forget(in folder: URL? = LoveNotes.folder) {
        for url in [yesFile(in: folder), lookFile(in: folder), stateFile(folder), ScreenPhoto.inkedFile("lock", in: folder)] { url.map { try? FileManager.default.removeItem(at: $0) } }
    }
}

extension WallSmall {
    func with(_ style: WallStyle) -> WallSmall {
        var (r, g, b) = (red, green, blue)
        for i in r.indices { (r[i], g[i], b[i]) = style.color(red[i], green[i], blue[i]) }
        return WallSmall(w: w, h: h, red: r, green: g, blue: b)
    }

    /// Where two pictures differ, and one step around it: the ink on one of them.
    static func differ(_ a: WallSmall, _ b: WallSmall) -> [Bool] {
        guard a.w == b.w, a.h == b.h else { return [] }
        let at = a.grey.indices.map { max(abs(a.red[$0] - b.red[$0]), abs(a.green[$0] - b.green[$0]), abs(a.blue[$0] - b.blue[$0])) > 0.04 }
        var out = at
        for y in 0..<a.h { for x in 0..<a.w where at[y * a.w + x] {
            for ny in max(0, y - 1)...min(a.h - 1, y + 1) { for nx in max(0, x - 1)...min(a.w - 1, x + 1) { out[ny * a.w + nx] = true } }
        } }
        return out
    }
}

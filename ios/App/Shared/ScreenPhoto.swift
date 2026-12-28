// This person's own wallpaper photos, one for the lock screen and one for the home screen (request 539),
// kept on this phone only: for the wallpaper Shortcut (App/WallpaperIntent.swift) and for the Love note
// widget "on my wallpaper", which shows the piece of the home photo that lies behind it.
import UIKit
import WidgetKit

enum ScreenPhoto {
    static let screens = ["lock", "home"]

    static func file(_ screen: String, in folder: URL? = LoveNotes.folder) -> URL? {
        screens.contains(screen) ? folder?.appendingPathComponent("wallpaper-\(screen).jpg") : nil
    }
    static func has(_ screen: String) -> Bool { file(screen).map { FileManager.default.fileExists(atPath: $0.path) } ?? false }

    /// `photo` filling a screen of `size` pixels as iOS lays a wallpaper (its middle), with a drawing's ink
    /// where it was drawn.
    static func picture(_ photo: UIImage, size: CGSize, drawing: LoveNoteDrawing? = nil) -> UIImage {
        let format = UIGraphicsImageRendererFormat()
        format.scale = 1
        format.opaque = true
        return UIGraphicsImageRenderer(size: size, format: format).image { r in
            let k = max(size.width / max(1, photo.size.width), size.height / max(1, photo.size.height))
            let w = photo.size.width * k, h = photo.size.height * k
            photo.draw(in: CGRect(x: (size.width - w) / 2, y: (size.height - h) / 2, width: w, height: h))
            drawing?.paint(in: r.cgContext, box: drawing!.sheet, rect: CGRect(origin: .zero, size: size))
        }
    }

    /// One piece of a photo (parts of it), filling a screen of `size` pixels.
    static func piece(of photo: CGImage, _ cut: CGRect, size: CGSize) -> UIImage {
        let format = UIGraphicsImageRendererFormat()
        format.scale = 1
        format.opaque = true
        return UIGraphicsImageRenderer(size: size, format: format).image { _ in
            let w = size.width / max(0.001, cut.width), h = size.height / max(0.001, cut.height)
            UIImage(cgImage: photo).draw(in: CGRect(x: -cut.minX * w, y: -cut.minY * h, width: w, height: h))
        }
    }

    /// The photo the wallpaper Shortcut paints for `screen`: its own, or the lock screen's, which stands for both
    /// until a second one is given (as src/world/draw/doors.js screensOf).
    static func source(_ screen: String, in folder: URL? = LoveNotes.folder) -> URL? {
        [screen, "lock"].compactMap { file($0, in: folder) }.first { FileManager.default.fileExists(atPath: $0.path) }
    }

    /// A small copy of the last picture with a drawing on it that we handed over: so our own ink is known again (App/WallTurn.swift).
    static func inkedFile(_ screen: String, in folder: URL? = LoveNotes.folder) -> URL? {
        screens.contains(screen) ? folder?.appendingPathComponent("wallpaper-inked-\(screen).png") : nil
    }
    static func handedOver(_ picture: UIImage, for screen: String, in folder: URL? = LoveNotes.folder) {
        guard let to = inkedFile(screen, in: folder) else { return }
        let small = Self.picture(picture, size: CGSize(width: 180, height: (180 * picture.size.height / max(1, picture.size.width)).rounded()))
        try? small.pngData()?.write(to: to, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication])
    }

    // ---------- the pieces behind the widgets ----------

    /// Cut once, when the photo is chosen: a widget has no memory to open a whole one.
    static func piece(_ size: LoveNoteGrid.Size, _ place: LoveNoteGrid.Place, in folder: URL? = LoveNotes.folder) -> URL? {
        folder?.appendingPathComponent("wallpaper-home-\(size.rawValue)-\(place.rawValue).jpg")
    }

    static func cut(_ photo: UIImage, screen: CGSize, in folder: URL? = LoveNotes.folder) {
        forgetPieces(in: folder)
        guard let phone = LoveNoteGrid.phone(height: screen.height) else { return }
        let whole = picture(photo, size: screen)
        for size in LoveNoteGrid.Size.allCases {
            for place in LoveNoteGrid.Place.allCases {
                guard let to = piece(size, place, in: folder), let cut = whole.cgImage?.cropping(to: phone.rect(size, place)),
                      let data = UIImage(cgImage: cut).jpegData(compressionQuality: 0.95) else { continue }
                try? data.write(to: to, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication])
            }
        }
    }

    /// The home photo's pieces for this phone, from the one kept now, and the widgets with them.
    @MainActor static func cutAgain() {
        if !LoveNoteGrid.zoomed, let url = file("home"), let photo = LoveNotes.image(at: url, edge: 3000) { cut(photo, screen: UIScreen.main.nativeBounds.size) } else { forgetPieces() }
        WidgetCenter.shared.reloadTimelines(ofKind: LoveNotes.kind)
    }

    static func forgetPieces(in folder: URL? = LoveNotes.folder) {
        for size in LoveNoteGrid.Size.allCases { for place in LoveNoteGrid.Place.allCases { piece(size, place, in: folder).map { try? FileManager.default.removeItem(at: $0) } } }
    }
}

/// Where iOS puts widgets on each iPhone's Home Screen, in its pixels. iOS 26 has a grid of its own:
/// measured to a pixel or so on its simulators (request 539; the first page's own widgets and icon rows).
/// Before it: Apple's published sizes (Human Interface Guidelines, Widgets, "iOS dimensions"), with places
/// Apple doesn't publish and nobody here has measured. A phone that isn't in the table has no pieces: its
/// widget keeps paper.
enum LoveNoteGrid {
    enum Size: String, CaseIterable { case small, medium, large }
    enum Place: String, CaseIterable { case topLeft, topRight, middleLeft, middleRight, bottomLeft, bottomRight }

    struct Phone {
        let height, small, medium, large, left, right, top, middle, bottom: CGFloat

        func rect(_ size: Size, _ place: Place) -> CGRect {
            let y: CGFloat
            switch place {
            case .topLeft, .topRight: y = top
            case .middleLeft, .middleRight: y = middle
            // A large one reaches over two rows: the middle and the bottom.
            case .bottomLeft, .bottomRight: y = size == .large ? middle : bottom
            }
            let onRight = size == .small && [.topRight, .middleRight, .bottomRight].contains(place)
            return CGRect(x: onRight ? right : left, y: y, width: size == .small ? small : medium, height: size == .large ? large : small)
        }

        func scaled(to newHeight: CGFloat) -> Phone {
            let k = newHeight / height
            return Phone(height: newHeight, small: small * k, medium: medium * k, large: large * k, left: left * k, right: right * k, top: top * k, middle: middle * k, bottom: bottom * k)
        }
    }

    static let before26: [Phone] = [
        Phone(height: 2868, small: 510, medium: 1092, large: 1146, left: 114, right: 696, top: 276, middle: 912, bottom: 1548),
        Phone(height: 2796, small: 510, medium: 1092, large: 1146, left: 99, right: 681, top: 282, middle: 918, bottom: 1554),
        Phone(height: 2778, small: 510, medium: 1092, large: 1146, left: 96, right: 678, top: 246, middle: 882, bottom: 1518),
        Phone(height: 2688, small: 507, medium: 1080, large: 1137, left: 81, right: 654, top: 228, middle: 858, bottom: 1488),
        Phone(height: 2622, small: 486, medium: 1032, large: 1098, left: 87, right: 633, top: 261, middle: 872, bottom: 1485),
        Phone(height: 2556, small: 474, medium: 1014, large: 1062, left: 81, right: 624, top: 240, middle: 828, bottom: 1416),
        Phone(height: 2532, small: 474, medium: 1014, large: 1062, left: 78, right: 618, top: 231, middle: 819, bottom: 1407),
        Phone(height: 2436, small: 465, medium: 987, large: 1035, left: 69, right: 591, top: 213, middle: 783, bottom: 1353),
        // The mini lays out 1125 x 2436 and shows it on 1080 x 2340.
        Phone(height: 2436, small: 465, medium: 987, large: 1035, left: 69, right: 591, top: 231, middle: 801, bottom: 1371).scaled(to: 2340),
        Phone(height: 1792, small: 338, medium: 720, large: 758, left: 54, right: 436, top: 160, middle: 580, bottom: 1000),
        Phone(height: 1334, small: 296, medium: 642, large: 648, left: 54, right: 400, top: 60, middle: 412, bottom: 764),
    ]

    /// From the first page: a small widget's box, and the distance between two rows of icons (a small widget
    /// is two rows high, a large one four). Both sides have the same margin.
    private static func measured(_ width: CGFloat, _ height: CGFloat, top: CGFloat, small: CGFloat, right: CGFloat, row: CGFloat) -> Phone {
        let left = width - right - small
        return Phone(height: height, small: small, medium: right + small - left, large: (2 * row + small).rounded(), left: left, right: right,
                     top: top, middle: (top + 2 * row).rounded(), bottom: (top + 4 * row).rounded())
    }
    static let from26: [Phone] = [
        measured(1320, 2868, top: 282, small: 530, right: 697, row: 326),
        measured(1290, 2796, top: 252, small: 524, right: 679, row: 320),
        measured(1284, 2778, top: 216, small: 523, right: 677, row: 319.5),
        measured(1260, 2736, top: 288, small: 518, right: 662, row: 314),
        measured(1242, 2688, top: 198, small: 514, right: 651, row: 310),
        measured(1206, 2622, top: 270, small: 493, right: 635, row: 301),
        measured(1179, 2556, top: 240, small: 488, right: 619, row: 296),
        measured(1170, 2532, top: 201, small: 486, right: 612, row: 294),
        measured(1125, 2436, top: 183, small: 477, right: 586, row: 285),
        measured(1080, 2340, top: 193, small: 458, right: 562, row: 274),
        measured(828, 1792, top: 140, small: 334, right: 437, row: 205),
        measured(750, 1334, top: 60, small: 292, right: 402, row: 172.5),
    ]

    static func phone(height: CGFloat, ios: Int = ProcessInfo.processInfo.operatingSystemVersion.majorVersion) -> Phone? {
        (ios >= 26 ? from26 : before26).first { $0.height == height }
    }

    /// Display Zoom lays the Home Screen out as another phone's (the mini always differs a little).
    @MainActor static var zoomed: Bool { UIScreen.main.nativeScale != UIScreen.main.scale && UIScreen.main.nativeBounds.height != 2340 }
}

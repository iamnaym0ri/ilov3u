import UIKit

/// The viewer's line icons, 24 x 24: the same lines as the page's own viewer (src/world/chat/viewerIcons.js; a test there
/// compares the two).
enum ViewerIcons {
    static let lines: [String: String] = [
        "close": "M6 6 L18 18 M18 6 L6 18",
        "more": "M5.5 12 L5.51 12 M12 12 L12.01 12 M18.5 12 L18.51 12",
        "heart": "M12 20 C12 20 3 14 3 8.5 C3 6 5 4 7.5 4 C9.5 4 11.2 5.2 12 7 C12.8 5.2 14.5 4 16.5 4 C19 4 21 6 21 8.5 C21 14 12 20 12 20 Z",
        "memories": "M7 3.5 H17 C17.6 3.5 18 3.9 18 4.5 V20.5 L12 16.5 L6 20.5 V4.5 C6 3.9 6.4 3.5 7 3.5 Z M12 12.4 C12 12.4 9.3 10.8 9.3 9.1 C9.3 8.2 9.9 7.6 10.7 7.6 C11.3 7.6 11.8 8 12 8.5 C12.2 8 12.7 7.6 13.3 7.6 C14.1 7.6 14.7 8.2 14.7 9.1 C14.7 10.8 12 12.4 12 12.4 Z",
        "ribbon": "M7 4 H17 V20 L12 16 L7 20 Z",
        "save": "M12 4 V15 M7.5 10.5 L12 15 L16.5 10.5 M5 19.5 H19",
        "reply": "M9.5 14.5 L4.5 9.5 L9.5 4.5 M4.5 9.5 H14 C17 9.5 19.5 12 19.5 15 C19.5 18 17 20.5 14 20.5 H11.5",
        "share": "M12 15 V4 M8 7.6 L12 3.6 L16 7.6 M8 10.5 H6.5 C5.7 10.5 5 11.2 5 12 V18.5 C5 19.3 5.7 20 6.5 20 H17.5 C18.3 20 19 19.3 19 18.5 V12 C19 11.2 18.3 10.5 17.5 10.5 H16",
        "chat": "M12 4.5 C7 4.5 3.5 7.6 3.5 11.5 C3.5 13.7 4.6 15.6 6.4 16.9 L5.6 20 L9.2 18.2 C10.1 18.4 11 18.5 12 18.5 C17 18.5 20.5 15.4 20.5 11.5 C20.5 7.6 17 4.5 12 4.5 Z",
        "trash": "M4.5 7 H19.5 M10 11 V17 M14 11 V17 M6.5 7 L7.4 19 C7.5 20.1 8.3 20.9 9.4 20.9 H14.6 C15.7 20.9 16.5 20.1 16.6 19 L17.5 7 M9.5 7 V4.5 H14.5 V7",
        "play": "M8.6 5.6 V18.4 C8.6 19.2 9.5 19.7 10.2 19.2 L19.4 12.8 C20 12.4 20 11.6 19.4 11.2 L10.2 4.8 C9.5 4.3 8.6 4.8 8.6 5.6 Z",
        "pause": "M8.5 5.5 V18.5 M15.5 5.5 V18.5",
        "sound": "M4 9.7 V14.3 H7.2 L11.5 18 V6 L7.2 9.7 Z M14.8 9.2 C16.4 10.8 16.4 13.2 14.8 14.8 M17.4 6.8 C20.3 9.7 20.3 14.3 17.4 17.2",
        "mute": "M4 9.7 V14.3 H7.2 L11.5 18 V6 L7.2 9.7 Z M15.2 9.6 L20 14.4 M20 9.6 L15.2 14.4",
    ]
    /// The ones that are filled when they're on.
    static let fills: Set<String> = ["heart", "memories", "play", "ribbon"]

    private static let made = NSCache<NSString, UIImage>()

    /// One as a picture that takes the colour of where it stands. An unknown name is the three dots. Main thread.
    static func image(_ name: String, size: CGFloat, filled: Bool = false, width: CGFloat = 1.9) -> UIImage? {
        let key = "\(name) \(size) \(filled) \(width)" as NSString
        if let had = made.object(forKey: key) { return had }
        guard let steps = ViewerLines.steps(lines[name] ?? lines["more"] ?? "") else { return nil }
        let path = UIBezierPath()
        for step in steps {
            switch step {
            case .move(let to): path.move(to: to)
            case .line(let to): path.addLine(to: to)
            case .curve(let a, let b, let to): path.addCurve(to: to, controlPoint1: a, controlPoint2: b)
            case .close: path.close()
            }
        }
        let isDots = lines[name] == nil || name == "more"
        path.lineWidth = isDots ? 3 : width
        path.lineCapStyle = .round
        path.lineJoinStyle = .round
        path.usesEvenOddFillRule = true
        let picture = UIGraphicsImageRenderer(size: CGSize(width: size, height: size)).image { context in
            context.cgContext.scaleBy(x: size / 24, y: size / 24)
            UIColor.black.set()
            if filled { path.fill() }
            path.stroke()
        }.withRenderingMode(.alwaysTemplate)
        made.setObject(picture, forKey: key)
        return picture
    }
}

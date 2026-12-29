import CoreText
import SwiftUI
import UIKit

// The widgets' type (SIL OFL, in Fonts/ beside this file): our rounded font for every label, Gaegu, the app's handwriting, for a note's words.
//
// WidgetKit draws a widget in another process from an archive of its views, and that process has to
// find each font again. The dependable way is the extension's Info.plist `UIAppFonts` plus
// `Font.custom(postScriptName)`; fonts only registered at run time can fail to decode there ("could not decode view …
// invalidFont", seen right after a reinstall moved the bundle). So: faces are looked up by name; they're also registered for this
// process from our own files (harmless if UIAppFonts already did), and if neither works the rounded system face stands in.
enum SignalsWidgetFonts {
    enum Face: String, CaseIterable {
        case hand = "SignalsWidget-Gaegu-Bold"
        case name = "SignalsWidget-Allura-Regular"
        case rounded = "SignalsWidget-Rounded-Bold"
    }

    private static let lock = NSLock()
    nonisolated(unsafe) private static var loaded = false
    nonisolated(unsafe) private static var descriptors: [Face: CTFontDescriptor] = [:]
    /// The PostScript name each face answers to in this process ("Gaegu-Bold", "FormalLetterAllura-Regular").
    nonisolated(unsafe) private static var names: [Face: String] = [:]

    static func loadIfNeeded() {
        lock.lock(); defer { lock.unlock() }
        guard !loaded else { return }
        loaded = true
        for face in Face.allCases {
            var urls: [URL] = []
            for bundle in [Bundle.main, Bundle(for: SignalsWidgetFontsToken.self)] {
                if let url = bundle.url(forResource: face.rawValue, withExtension: "ttf") { urls.append(url) }
                if let url = bundle.url(forResource: face.rawValue, withExtension: "ttf", subdirectory: "Fonts") { urls.append(url) }
            }
            for url in urls where FileManager.default.fileExists(atPath: url.path) {
                guard let found = CTFontManagerCreateFontDescriptorsFromURL(url as CFURL) as? [CTFontDescriptor],
                      let descriptor = found.first,
                      let name = CTFontDescriptorCopyAttribute(descriptor, kCTFontNameAttribute) as? String else { continue }
                descriptors[face] = descriptor
                // "Already registered" (by UIAppFonts) is fine.
                CTFontManagerRegisterFontsForURL(url as CFURL, .process, nil)
                // Use the name only if it really resolves to this face here.
                if (CTFontCopyPostScriptName(CTFontCreateWithName(name as CFString, 12, nil)) as String) == name {
                    names[face] = name
                }
                break
            }
        }
    }

    static func font(_ face: Face, size: CGFloat) -> Font {
        loadIfNeeded()
        lock.lock()
        let name = names[face]
        let descriptor = descriptors[face]
        lock.unlock()
        if let name { return .custom(name, fixedSize: size) }
        if let descriptor { return Font(CTFontCreateWithFontDescriptor(descriptor, size, nil)) }
        switch face {
        case .hand: return .system(size: size * 0.78, weight: .semibold, design: .rounded)
        case .name: return .system(size: size * 0.72, weight: .medium, design: .rounded)
        case .rounded: return .system(size: size, weight: .bold, design: .rounded)
        }
    }
}

extension SignalsWidgetFonts {
    /// The same face for measuring.
    static func measure(_ face: Face, size: CGFloat) -> UIFont {
        loadIfNeeded()
        lock.lock()
        let name = names[face]
        lock.unlock()
        return name.flatMap { UIFont(name: $0, size: size) } ?? .systemFont(ofSize: size, weight: .bold)
    }

    /// One size for several lines that take turns in one place: the largest up to `size` at which the longest of them fits, but no
    /// smaller than three quarters of it (what is longer still ends in "…").
    static func fitted(_ lines: [String], _ face: Face, size: CGFloat, width: CGFloat) -> CGFloat {
        let font = measure(face, size: size)
        let longest = lines.map { ($0 as NSString).size(withAttributes: [.font: font]).width }.max() ?? 0
        return size * max(0.75, min(1, width * 0.98 / max(longest, 1)))
    }
}

private final class SignalsWidgetFontsToken {}

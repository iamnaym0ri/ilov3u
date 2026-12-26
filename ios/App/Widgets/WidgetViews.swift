import AppIntents
import SwiftUI
import WidgetKit

// MARK: - Note jar: the app's own jar (brand/jar), with a red heart while new notes wait.

struct JarDrawing: View {
    @Environment(\.colorScheme) private var scheme
    let fresh: Int

    /// The widget knows how many are new, not how many lie in the jar: more new ones, a fuller jar.
    private var picture: UIImage {
        let name = "jar-\(fresh == 0 ? "some" : fresh < 3 ? "more" : "full")-\(scheme == .dark ? "dark" : "light")"
        return Bundle.main.path(forResource: name, ofType: "png").flatMap(UIImage.init(contentsOfFile:)) ?? UIImage()
    }
    private var jar: some View {
        Group {
            if #available(iOS 18.0, *) {
                Image(uiImage: picture).resizable().widgetAccentedRenderingMode(.fullColor)
            } else {
                Image(uiImage: picture).resizable()
            }
        }
        .aspectRatio(132 / 174, contentMode: .fit)
    }

    var body: some View {
        jar.overlay(alignment: .topTrailing) {
            if fresh > 0 {
                ZStack {
                    Image(systemName: "heart.fill")
                        .font(.system(size: 30))
                        .foregroundStyle(AppTheme.heart)
                    Text("\(min(fresh, 9))")
                        .font(AppTheme.rounded(13, .heavy))
                        .foregroundStyle(.white)
                        .offset(y: -1)
                }
                .offset(x: 16, y: -2)
            }
        }
    }
}

struct NoteJarView: View {
    @Environment(\.widgetFamily) private var family
    let entry: AppEntry

    /// New notes in this person's jar, from the core's store; with locked notifications, no count.
    private var fresh: Int { entry.locked ? 0 : (entry.jarFresh ?? 0) }
    private var line: String {
        guard fresh > 0 else { return "pull a little note" }
        return fresh == 1 ? "1 new note ♡" : "\(fresh) new notes ♡"
    }

    var body: some View {
        Group {
            if !entry.isSetUp {
                OpenTheAppFirst()
            } else {
                VStack(spacing: 6) {
                    JarDrawing(fresh: fresh)
                        .frame(maxHeight: .infinity)
                    Text(line)
                        .font(AppTheme.rounded(13, .semibold))
                        .foregroundStyle(AppTheme.plum)
                        .lineLimit(1)
                        .minimumScaleFactor(0.8)
                }
            }
        }
        .widgetURL(AppLink.url(nil, fallback: "/world/mail?jar=1"))
        .appContainer(family)
    }
}

// MARK: - Before the app has handed the widgets their key.

struct OpenTheAppFirst: View {
    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            Image(systemName: "heart.fill").foregroundStyle(AppTheme.heart)
            Text("open ilov3u once ♡")
                .font(AppTheme.rounded(14, .bold))
                .foregroundStyle(AppTheme.plum)
            Text("then this fills itself in.")
                .font(AppTheme.rounded(12))
                .foregroundStyle(AppTheme.soft)
            Spacer(minLength: 0)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    }
}

import AppIntents
import SwiftUI
import WidgetKit

// MARK: - Note jar: a jar with a red heart while new notes wait.

struct JarDrawing: View {
    let fresh: Int
    private static let tilts: [Double] = [-14, 9, -6, 12]

    var body: some View {
        ZStack(alignment: .topTrailing) {
            VStack(spacing: 0) {
                RoundedRectangle(cornerRadius: 4)
                    .fill(AppTheme.lid)
                    .overlay(RoundedRectangle(cornerRadius: 4).stroke(AppTheme.plum, lineWidth: 2))
                    .frame(width: 40, height: 10)
                RoundedRectangle(cornerRadius: 16)
                    .fill(Color.white.opacity(0.6))
                    .overlay(alignment: .bottom) {
                        HStack(spacing: -4) {
                            ForEach(0..<4, id: \.self) { index in
                                RoundedRectangle(cornerRadius: 3)
                                    .fill(AppTheme.noteColors[index])
                                    .overlay(RoundedRectangle(cornerRadius: 3).stroke(AppTheme.plum, lineWidth: 1))
                                    .frame(width: 18, height: 13)
                                    .rotationEffect(.degrees(Self.tilts[index]))
                            }
                        }
                        .padding(.bottom, 9)
                    }
                    .overlay(RoundedRectangle(cornerRadius: 16).stroke(AppTheme.plum, lineWidth: 2.5))
                    .frame(width: 66, height: 64)
            }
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
                .offset(x: 16, y: -8)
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
                VStack(spacing: 8) {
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

import AppIntents
import SwiftUI
import WidgetKit

// The large widget's row of named signals (SignalsWidgetNamed.swift): up to three lilac chips under
// the seven, each its emoji and name, sending through the core like the seven do. A press is
// remembered for a moment ("sent ♡", or "try again" for a while), as the seven's are.

/// A named signal's button press (widget only; Siri keeps the seven).
struct SignalsWidgetNamedIntent: AppIntent {
    static var title: LocalizedStringResource = "Send a signal you named"
    static var description = IntentDescription("Sends one of the signals the two of you named, from the Thinking of you widget.")
    static var isDiscoverable: Bool = false

    @Parameter(title: "Signal")
    var id: String

    init() {}

    init(id: String) {
        self.id = id
    }

    func perform() async throws -> some IntentResult {
        await SignalsWidgetNamedSender.send(id)
        return .result()
    }
}

/// The last named signal pressed, and how it went (the App Group, for the reloaded timeline).
struct SignalsWidgetNamedMoment: Codable, Hashable {
    var id: String
    var at: Date
    var sent: Bool

    var endsAt: Date { at.addingTimeInterval(sent ? SignalsWidgetMoment.sentFor : SignalsWidgetMoment.failedFor) }

    private static let key = "signalsWidget.namedMoment"

    static func remember(_ moment: SignalsWidgetNamedMoment) {
        guard let data = try? JSONEncoder().encode(moment) else { return }
        AppGroup.defaults?.set(data, forKey: key)
    }

    static func current(now: Date = Date()) -> SignalsWidgetNamedMoment? {
        guard let data = AppGroup.defaults?.data(forKey: key),
              let moment = try? JSONDecoder().decode(SignalsWidgetNamedMoment.self, from: data) else { return nil }
        return now >= moment.at.addingTimeInterval(-5) && now < moment.endsAt ? moment : nil
    }
}

enum SignalsWidgetNamedSender {
    /// Sends one named signal through the core in the widget's process; never throws.
    @discardableResult
    static func send(_ id: String, now: Date = Date()) async -> SignalsWidgetNamedMoment {
        var moment = SignalsWidgetNamedMoment(id: id, at: now, sent: false)
        #if canImport(Ilov3uKit)
        if !SignalsWidgetSender.isLab, let host = RustCore.extensionHost(), RustCore.joined(host),
           (try? RustCore.sendNamedSignal(id, host: host)) != nil {
            moment.sent = true
            moment.at = Date()
        }
        #endif
        SignalsWidgetNamedMoment.remember(moment)
        return moment
    }
}

/// The row itself: chips the width of the widget, shared between up to three.
struct SignalsWidgetNamedRow: View {
    let named: [SignalsWidgetNamed]
    let moment: SignalsWidgetNamedMoment?
    let otherName: String
    let isSetUp: Bool
    let look: SignalsWidgetLook
    let rect: CGRect

    private static let tint = SignalsWidgetSignal.eat.tint

    var body: some View {
        HStack(spacing: 8) {
            ForEach(named, id: \.id) { signal in
                Button(intent: SignalsWidgetNamedIntent(id: signal.id)) {
                    chip(signal)
                }
                .buttonStyle(.plain)
                .disabled(!isSetUp)
                .accessibilityLabel(signal.spoken(to: otherName))
            }
        }
        .frame(width: rect.width, height: rect.height)
        .position(x: rect.midX, y: rect.midY)
    }

    private func words(_ signal: SignalsWidgetNamed) -> String {
        guard let moment, moment.id == signal.id else { return signal.name }
        return moment.sent ? "sent ♡" : "try again"
    }

    private func chip(_ signal: SignalsWidgetNamed) -> some View {
        HStack(spacing: 4) {
            Text(signal.emoji).font(.system(size: 15))
            Text(words(signal))
                .font(SignalsWidgetFonts.font(.hand, size: 16))
                .lineLimit(1)
                .minimumScaleFactor(0.6)
                .foregroundStyle(look.label)
        }
        .padding(.horizontal, 8)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(
            Capsule().fill(look.isMono ? Color.white.opacity(0.18)
                : (look.dark ? SignalsWidgetPalette.rgb(Self.tint.nightTop) : Self.tint.baseColor))
        )
        .overlay(
            Capsule().strokeBorder(look.isMono ? Color.white.opacity(0.35)
                : (look.dark ? SignalsWidgetPalette.rgb(Self.tint.nightEdge) : Self.tint.edgeColor), lineWidth: 1)
        )
    }
}

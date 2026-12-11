import WidgetKit

// The widget's timeline. It needs nothing from the network: the seven are fixed, partner B's name and
// the space's named signals (phase 5a) come from the core's store on this phone, and the only thing
// that changes on its own is the moment after a tap.
// So a reload after a button press is instant, and the "sent ♡" moment appears as soon as the request
// has gone. After a send there are two entries: the moment now, and the plain widget once it's over.

struct SignalsWidgetEntry: TimelineEntry {
    var date: Date
    /// Partner A's picks, in order (always four, no repeats); the layouts take what they need.
    var signals: [SignalsWidgetSignal]
    var smallStyle: SignalsWidgetSmallStyle
    /// "partner B" on partner A's phone, "partner A" on partner B's.
    var otherName: String
    var isSetUp: Bool
    var moment: SignalsWidgetMoment?
    /// The partner's latest signal, opened by this phone's notification extension through the core
    /// (ENCRYPTION.md §6): the header shows it for a while when there's no moment of one's own.
    var received: SignalsWidgetReceived? = nil
    /// The space's named signals (phase 5a), newest few, from the store; none while locked.
    var named: [SignalsWidgetNamed] = []
    var namedMoment: SignalsWidgetNamedMoment? = nil

    static func sample(_ date: Date = Date(), smallStyle: SignalsWidgetSmallStyle = .four,
                       signals: [SignalsWidgetSignal] = SignalsWidgetSignal.defaults,
                       moment: SignalsWidgetMoment? = nil, isSetUp: Bool = true, otherName: String = "partner B") -> SignalsWidgetEntry {
        SignalsWidgetEntry(date: date, signals: signals.signalsWidgetUnique(4), smallStyle: smallStyle,
                           otherName: otherName, isSetUp: isSetUp, moment: moment)
    }
}

struct SignalsWidgetProvider: AppIntentTimelineProvider {
    func placeholder(in context: Context) -> SignalsWidgetEntry {
        .sample()
    }

    func snapshot(for configuration: SignalsWidgetConfigurationIntent, in context: Context) async -> SignalsWidgetEntry {
        // The gallery always shows the widget as partner A will see it once it's set up.
        if context.isPreview {
            return .sample(smallStyle: configuration.smallStyle, signals: configuration.signals, otherName: Self.otherName())
        }
        return entry(for: configuration, at: Date(), moment: SignalsWidgetMemory.moment())
    }

    func timeline(for configuration: SignalsWidgetConfigurationIntent, in context: Context) async -> Timeline<SignalsWidgetEntry> {
        let now = Date()
        var entries = [entry(for: configuration, at: now, moment: SignalsWidgetMemory.moment(now: now))]
        if let moment = entries[0].moment {
            entries.append(entry(for: configuration, at: max(now, moment.endsAt), moment: nil))
        }
        if let named = entries[0].namedMoment {
            var plain = entry(for: configuration, at: max(now, named.endsAt), moment: nil)
            plain.namedMoment = nil
            entries.append(plain)
            entries.sort { $0.date < $1.date }
        }
        // Nothing changes on its own. The app reloads every widget when it hands over the key, and a
        // button press always reloads; the daily refresh just keeps the name fresh.
        let next = AppAPI.isSetUp ? now.addingTimeInterval(24 * 3600) : now.addingTimeInterval(30 * 60)
        return Timeline(entries: entries, policy: .after(next))
    }

    private func entry(for configuration: SignalsWidgetConfigurationIntent, at date: Date, moment: SignalsWidgetMoment?) -> SignalsWidgetEntry {
        SignalsWidgetEntry(date: date, signals: configuration.signals, smallStyle: configuration.smallStyle,
                           otherName: Self.otherName(), isSetUp: AppAPI.isSetUp, moment: moment, received: Self.received(now: date),
                           named: Self.named(), namedMoment: SignalsWidgetNamedMoment.current(now: date))
    }

    /// The space's named signals from the store on this phone (the core's snapshot).
    static func named() -> [SignalsWidgetNamed] {
        #if canImport(Ilov3uKit)
        return SignalsWidgetNamed.shownOf(SignalsWidgetNamed.catalogue(RustCore.snapshot()))
        #else
        return []
        #endif
    }

    static func otherName() -> String {
        #if canImport(Ilov3uKit)
        if let name = RustCore.snapshot()?.partnerName, !name.isEmpty { return name }
        #endif
        return "your partner"
    }

    /// The partner's last signal from the core's snapshot, if it came in the last six hours (nothing
    /// when notifications are locked: the snapshot carries no kind then).
    static func received(now: Date) -> SignalsWidgetReceived? {
        #if canImport(Ilov3uKit)
        guard let latest = RustCore.snapshot()?.fromPartner, let key = latest.signal,
              let signal = SignalsWidgetSignal(key: key), let at = latest.at else { return nil }
        let date = Date(timeIntervalSince1970: at)
        guard now.timeIntervalSince(date) < SignalsWidgetReceived.shownFor else { return nil }
        return SignalsWidgetReceived(signal: signal, at: date)
        #else
        return nil
        #endif
    }
}

struct SignalsWidgetReceived: Hashable {
    var signal: SignalsWidgetSignal
    var at: Date

    static let shownFor: TimeInterval = 6 * 3600
}

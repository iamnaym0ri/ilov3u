import Foundation
import WidgetKit
#if canImport(Ilov3uKit)
import Ilov3uKit
#endif

// What happens when partner A taps a signal: the core in the widget's own process seals it and
// sends it with the phone's extension key (ENCRYPTION.md §6; its key message asks the server for the
// partner's content push), then the outcome is remembered in the App Group for the timeline the
// system reloads straight after. There is no plain route any more (phase 4b): a phone whose space
// isn't joined yet shows "open the app".

/// The last thing a tap did, as the widget shows it for a little while.
struct SignalsWidgetMoment: Codable, Hashable {
    enum Outcome: String, Codable { case sent, test, failed }
    enum Problem: String, Codable { case offline, notSetUp, locked, slowDown, server }

    var signal: SignalsWidgetSignal
    var at: Date
    var outcome: Outcome
    var problem: Problem?
    /// The server's own words, when it gave some (only shown for `slowDown`).
    var message: String?

    var isSent: Bool { outcome != .failed }

    /// How long the widget keeps showing it.
    var lasts: TimeInterval { isSent ? SignalsWidgetMoment.sentFor : SignalsWidgetMoment.failedFor }
    var endsAt: Date { at.addingTimeInterval(lasts) }

    static let sentFor: TimeInterval = 60
    static let failedFor: TimeInterval = 10 * 60
}

enum SignalsWidgetMemory {
    private static let key = "signalsWidget.moment"

    static func remember(_ moment: SignalsWidgetMoment) {
        guard let data = try? JSONEncoder().encode(moment) else { return }
        AppGroup.defaults?.set(data, forKey: key)
    }

    /// The moment to show now, if one is still showing. A tap sent from elsewhere (a notification's
    /// "Send one back", Siri, the old intent) counts too: LocalStore.markTapSent records those.
    static func moment(now: Date = Date()) -> SignalsWidgetMoment? {
        var latest: SignalsWidgetMoment?
        if let data = AppGroup.defaults?.data(forKey: key),
           let mine = try? JSONDecoder().decode(SignalsWidgetMoment.self, from: data) {
            latest = mine
        }
        if let at = LocalStore.lastTapDate(),
           let kind = AppGroup.defaults?.string(forKey: AppGroup.lastTapKind),
           let signal = SignalsWidgetSignal(key: kind),
           at > (latest?.at ?? .distantPast).addingTimeInterval(1) {
            latest = SignalsWidgetMoment(signal: signal, at: at, outcome: .sent)
        }
        guard let moment = latest else { return nil }
        let age = now.timeIntervalSince(moment.at)
        return age >= -5 && age < moment.lasts ? moment : nil
    }
}

enum SignalsWidgetSendError: Error {
    case problem(SignalsWidgetMoment.Problem, String?)
}

enum SignalsWidgetSender {
    struct Answer { var test = false }

    /// The network call. The lab swaps in a stub, so nothing it does can reach ilov3u.
    nonisolated(unsafe) static var transport: (SignalsWidgetSignal, String) async throws -> Answer = live

    static func live(_ signal: SignalsWidgetSignal, clientId: String) async throws -> Answer {
        #if canImport(Ilov3uKit)
        guard let host = RustCore.extensionHost(), RustCore.joined(host) else { throw SignalsWidgetSendError.problem(.notSetUp, nil) }
        do {
            try RustCore.sendSignal(signal.key, host: host)
            return Answer()
        } catch CoreHostError.answered(let status) {
            switch status {
            case 0: throw SignalsWidgetSendError.problem(.offline, nil)
            case 401, 403: throw SignalsWidgetSendError.problem(.locked, nil)
            case 429: throw SignalsWidgetSendError.problem(.slowDown, nil)
            default: throw SignalsWidgetSendError.problem(.server, nil)
            }
        } catch {
            throw SignalsWidgetSendError.problem(.server, nil)
        }
        #else
        throw SignalsWidgetSendError.problem(.notSetUp, nil)
        #endif
    }

    /// Sends one signal and remembers how it went. Never throws: the widget shows the outcome.
    @discardableResult
    static func send(_ signal: SignalsWidgetSignal, now: Date = Date()) async -> SignalsWidgetMoment {
        var moment = SignalsWidgetMoment(signal: signal, at: now, outcome: .failed)
        if !AppAPI.isSetUp && !isLab {
            moment.problem = .notSetUp
        } else {
            // A fresh id per press: each tap is its own little message (the server dedupes retries of one).
            let clientId = AppAPI.clientId("w", UUID().uuidString, signal.key)
            do {
                let answer = try await transport(signal, clientId)
                moment.outcome = answer.test ? .test : .sent
                moment.at = Date()
                LocalStore.markTapSent(signal.key, at: moment.at)
            } catch SignalsWidgetSendError.problem(let problem, let message) {
                moment.problem = problem
                moment.message = message.map { String($0.prefix(80)) }
            } catch {
                moment.problem = .server
            }
        }
        SignalsWidgetMemory.remember(moment)
        return moment
    }

    /// True in the render lab and the lab's own widget (stubbed network, no device key).
    nonisolated(unsafe) static var isLab = false
}

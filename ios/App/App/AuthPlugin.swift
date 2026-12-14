import AuthenticationServices
import Capacitor
#if canImport(DeclaredAgeRange)
import DeclaredAgeRange
#endif
import Foundation
import Ilov3uAuth
import Ilov3uKit
import LocalAuthentication
import UIKit
import os

/// Signing in, for the page (src/lib/auth.js; ACCOUNTS.md sections 1 and 2), registered in
/// MainViewController. Ours, not a third-party plugin: it runs AuthenticationServices with the
/// requests Ilov3uAuth builds (ios/Core/Sources/Ilov3uAuth) and keeps the session in the Keychain.
///
/// - appleSignIn({ nonce }): Sign in with Apple, the nonce hashed (SHA-256) into the request; the name
///   only, never the email. Answers { identityToken, authorizationCode } for POST /auth/apple, and
///   `appleName` (the given name Apple shares on a first sign-in) for the name step to prefill: the
///   page keeps it in memory and never sends it (phase 6b).
/// - ageRange(): Apple's Declared Age Range with one gate, 18 (iOS 26), as { decision: "adult" |
///   "minor" | "askBirthYear" }; the range Apple gave goes no further (Ilov3uAuth AgeCheck).
/// - passkeyRegister({ options }) / passkeyLogin({ options }): the server's WebAuthn options in, the
///   WebAuthn JSON for /auth/passkey/…/verify out. Relying party ilov3u.love only
///   (the `webcredentials:ilov3u.love` associated domain).
/// - confirmItsYou({ reason }): Face ID (or the passcode) before leaving or deleting. A phone with no
///   passcode has no owner check to ask for; the page's own confirm button is then the confirmation.
/// - appleButton({ width, height, style, type, radius }): Apple's own Sign in with Apple button,
///   drawn by iOS (ASAuthorizationAppleIDButton) into a picture the page shows inside its button, so
///   the button follows Apple's rules and the app bundles none of Apple's artwork.
/// - sessionRead / sessionWrite({ session }) / sessionClear: the session's tokens, in the app-only
///   Keychain item, this device only (Ilov3uKit AppKeychain).
/// - setExtensionKey({ key }) / clearExtensionKey: the widgets' and notification extension's key, in
///   the Keychain group they share with the app.
@objc(AuthPlugin)
public class AuthPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "AuthPlugin"
    public let jsName = "AppAuth"
    public let pluginMethods: [CAPPluginMethod] = [
        "appleSignIn", "ageRange", "passkeyRegister", "passkeyLogin", "confirmItsYou", "appleButton",
        "sessionRead", "sessionWrite", "sessionClear", "setExtensionKey", "clearExtensionKey",
    ].map { CAPPluginMethod(name: $0, returnType: CAPPluginReturnPromise) }

    /// The sign-in sheet running now (one at a time), kept alive until it answers.
    private var running: AuthorizationRun?

    // MARK: Sign in with Apple and passkeys

    @objc func appleSignIn(_ call: CAPPluginCall) {
        guard let nonce = call.getString("nonce"), nonce.count >= 16 else { return call.reject("A nonce from the server is needed", "bad_input") }
        perform(call, AppleSignIn.request(nonce: nonce)) { authorization in
            guard let credential = authorization.credential as? ASAuthorizationAppleIDCredential else { throw AuthRequestError.badOptions("credential") }
            return try AppleSignIn.answer(identityToken: credential.identityToken, authorizationCode: credential.authorizationCode, fullName: credential.fullName)
        }
    }

    @objc func ageRange(_ call: CAPPluginCall) {
        Task { @MainActor in
            let decision = await AgeCheck.run(askApple())
            call.resolve(["decision": decision.rawValue])
        }
    }

    /// Apple's Declared Age Range over the app's screen, or nil where the phone has none (before iOS 26).
    @MainActor private func askApple() -> (() async throws -> AgeCheck.Outcome)? {
        #if canImport(DeclaredAgeRange)
        if #available(iOS 26.0, *), let screen = bridge?.viewController {
            return {
                do {
                    switch try await AgeRangeService.shared.requestAgeRange(ageGates: AgeCheck.gate, in: screen) {
                    case .declinedSharing: return .declined
                    case let .sharing(range): return .range(lower: range.lowerBound, upper: range.upperBound)
                    @unknown default: return .unavailable
                    }
                } catch AgeRangeService.Error.notAvailable {
                    return .unavailable
                }
            }
        }
        #endif
        return nil
    }

    @objc func passkeyRegister(_ call: CAPPluginCall) {
        do {
            let options = try Passkeys.CreationOptions(json: call.getObject("options") ?? [:])
            perform(call, Passkeys.registrationRequest(options)) { authorization in
                guard let credential = authorization.credential as? ASAuthorizationPlatformPublicKeyCredentialRegistration,
                      let attestation = credential.rawAttestationObject else { throw AuthRequestError.badOptions("credential") }
                return ["response": Passkeys.registrationJSON(credentialID: credential.credentialID, clientDataJSON: credential.rawClientDataJSON, attestationObject: attestation)]
            }
        } catch {
            call.reject("Those passkey options aren't for this app", "bad_options")
        }
    }

    @objc func passkeyLogin(_ call: CAPPluginCall) {
        do {
            let options = try Passkeys.RequestOptions(json: call.getObject("options") ?? [:])
            perform(call, Passkeys.assertionRequest(options)) { authorization in
                guard let credential = authorization.credential as? ASAuthorizationPlatformPublicKeyCredentialAssertion else { throw AuthRequestError.badOptions("credential") }
                return ["response": Passkeys.assertionJSON(credentialID: credential.credentialID, clientDataJSON: credential.rawClientDataJSON, authenticatorData: credential.rawAuthenticatorData, signature: credential.signature, userID: credential.userID)]
            }
        } catch {
            call.reject("Those passkey options aren't for this app", "bad_options")
        }
    }

    /// Runs one AuthenticationServices request over the app's window and resolves with `answer`.
    private func perform(_ call: CAPPluginCall, _ request: ASAuthorizationRequest, answer: @escaping (ASAuthorization) throws -> [String: Any]) {
        DispatchQueue.main.async { [self] in
            guard running == nil else { return call.reject("Another sign-in is open", "busy") }
            let run = AuthorizationRun(window: bridge?.viewController?.view.window) { [weak self] result in
                self?.running = nil
                switch result {
                case let .success(authorization):
                    do { call.resolve(try answer(authorization)) } catch { call.reject("That sign-in didn't give what's needed", "bad_answer") }
                case let .failure(error):
                    let (code, message) = AuthPlugin.describe(error)
                    call.reject(message, code)
                }
            }
            running = run
            run.start(request)
        }
    }

    static func describe(_ error: Error) -> (String, String) {
        guard let error = error as? ASAuthorizationError else { return ("failed", error.localizedDescription) }
        switch error.code {
        case .canceled: return ("cancelled", "Cancelled")
        case .notHandled, .notInteractive: return ("unavailable", "Signing in isn't available right now")
        case .invalidResponse: return ("failed", "That sign-in didn't work")
        default: return ("failed", "That sign-in didn't work")
        }
    }

    // MARK: Face ID before leaving or deleting

    /// The app lock's own prompt is up (`overLock`): the app goes inactive under it, and the app
    /// switcher's cover (ChatPlugin) stays down, so the opening or the locked screen shows through
    /// (lists/123). Only the app lock asks this way; under it there's nothing private.
    /// Counted on the plugin's queue, read on the main thread as the app resigns: counted before the
    /// prompt is asked for, so it's up before iOS takes the app off the screen. A count, not a flag:
    /// a second ask cancels the first, whose answer must not take the cover's pass away.
    static var promptOverLock: Bool { promptsOverLock.withLock { $0 > 0 } }
    private static let promptsOverLock = OSAllocatedUnfairLock(initialState: 0)

    @objc func confirmItsYou(_ call: CAPPluginCall) {
        let reason = call.getString("reason") ?? "Confirm it's you"
        let overLock = call.getBool("overLock") ?? false
        let context = LAContext()
        var problem: NSError?
        guard context.canEvaluatePolicy(.deviceOwnerAuthentication, error: &problem) else {
            // No passcode on this phone: nothing to check against. Anything else stops here.
            if let problem, LAError.Code(rawValue: problem.code) == .passcodeNotSet {
                return call.resolve(["confirmed": true, "method": "none"])
            }
            return call.reject("Confirming it's you isn't available right now", "unavailable")
        }
        let method = context.biometryType == .none ? "passcode" : "biometry"
        if overLock { Self.promptsOverLock.withLock { $0 += 1 } }
        context.evaluatePolicy(.deviceOwnerAuthentication, localizedReason: reason) { ok, error in
            if overLock { Self.promptsOverLock.withLock { $0 = max(0, $0 - 1) } }
            if ok { return call.resolve(["confirmed": true, "method": method]) }
            let cancelled = [LAError.userCancel, .appCancel, .systemCancel].contains((error as? LAError)?.code ?? .authenticationFailed)
            call.reject(cancelled ? "Cancelled" : "That wasn't confirmed", cancelled ? "cancelled" : "not_confirmed")
        }
    }

    // MARK: Apple's button, drawn by iOS

    @objc func appleButton(_ call: CAPPluginCall) {
        let width = CGFloat(min(max(call.getDouble("width") ?? 280, 140), 375))
        let height = CGFloat(min(max(call.getDouble("height") ?? 50, 30), 64))
        let radius = CGFloat(min(max(call.getDouble("radius") ?? 12, 0), height / 2))
        let style: ASAuthorizationAppleIDButton.Style = switch call.getString("style") {
        case "white": .white
        case "whiteOutline": .whiteOutline
        default: .black
        }
        let type: ASAuthorizationAppleIDButton.ButtonType = call.getString("type") == "continue" ? .continue : .signIn
        DispatchQueue.main.async {
            let button = ASAuthorizationAppleIDButton(authorizationButtonType: type, authorizationButtonStyle: style)
            button.cornerRadius = radius
            button.frame = CGRect(x: 0, y: 0, width: width, height: height)
            button.setNeedsLayout()
            button.layoutIfNeeded()
            let format = UIGraphicsImageRendererFormat()
            format.scale = 3
            format.opaque = false
            let image = UIGraphicsImageRenderer(bounds: button.bounds, format: format).image { context in
                button.layer.render(in: context.cgContext)
            }
            guard let png = image.pngData() else { return call.reject("The button couldn't be drawn", "failed") }
            call.resolve(["image": "data:image/png;base64," + png.base64EncodedString(), "width": Double(width), "height": Double(height)])
        }
    }

    // MARK: the session and the extension key (Keychain)

    @objc func sessionRead(_ call: CAPPluginCall) {
        do {
            call.resolve(["session": try SessionVault().read() ?? NSNull()])
        } catch {
            call.reject("The session couldn't be read", "keychain")
        }
    }

    @objc func sessionWrite(_ call: CAPPluginCall) {
        guard let session = call.getObject("session") else { return call.reject("No session", "bad_input") }
        do {
            try SessionVault().write(session)
            call.resolve()
        } catch {
            call.reject("The session couldn't be kept", "keychain")
        }
    }

    @objc func sessionClear(_ call: CAPPluginCall) {
        SessionVault().clear()
        call.resolve()
    }

    @objc func setExtensionKey(_ call: CAPPluginCall) {
        guard let key = call.getString("key"), key.hasPrefix("ilu_"), key.count <= 100 else { return call.reject("That isn't an extension key", "bad_input") }
        do {
            try SystemKeychain().write(Data(key.utf8), to: AppKeychain.extensionKeyItem())
            call.resolve()
        } catch {
            call.reject("The key couldn't be kept", "keychain")
        }
    }

    @objc func clearExtensionKey(_ call: CAPPluginCall) {
        SystemKeychain().remove(AppKeychain.extensionKeyItem())
        call.resolve()
    }
}

/// One AuthenticationServices request: the controller, its delegate and the window it shows over.
private final class AuthorizationRun: NSObject, ASAuthorizationControllerDelegate, ASAuthorizationControllerPresentationContextProviding {
    private let window: UIWindow?
    private let done: (Result<ASAuthorization, Error>) -> Void
    private var controller: ASAuthorizationController?

    init(window: UIWindow?, done: @escaping (Result<ASAuthorization, Error>) -> Void) {
        self.window = window
        self.done = done
    }

    func start(_ request: ASAuthorizationRequest) {
        let controller = ASAuthorizationController(authorizationRequests: [request])
        controller.delegate = self
        controller.presentationContextProvider = self
        self.controller = controller
        controller.performRequests()
    }

    func presentationAnchor(for controller: ASAuthorizationController) -> ASPresentationAnchor {
        window ?? ASPresentationAnchor()
    }

    func authorizationController(controller: ASAuthorizationController, didCompleteWithAuthorization authorization: ASAuthorization) {
        done(.success(authorization))
    }

    func authorizationController(controller: ASAuthorizationController, didCompleteWithError error: Error) {
        done(.failure(error))
    }
}

// What the app's AuthPlugin asks AuthenticationServices for, and what it sends the server back
// (ACCOUNTS.md section 1). Kept apart from the plugin so the requests can be tested without a
// person tapping through Apple's sheets (Tests/Ilov3uAuthTests); the plugin only runs them.
//
// - Sign in with Apple: the request carries the SHA-256 (lowercase hex) of the nonce the server
//   issued (POST /auth/apple/nonce); Apple puts that hash into the identity token's `nonce` claim and
//   the server checks it against the nonce it stored (server/auth/apple.js). No name and no email
//   are asked for (ACCOUNTS.md decisions 1 and 2).
// - Passkeys: the server's WebAuthn options (@simplewebauthn/server's JSON) become platform
//   credential requests for the relying party `ilov3u.love` only, user verification required; the
//   answers go back as the WebAuthn JSON the server verifies (RegistrationResponseJSON and
//   AuthenticationResponseJSON), every binary field base64url without padding.
import AuthenticationServices
import CryptoKit
import Foundation

public enum AuthRequestError: Error, Equatable {
    /// The server's options were missing a field or held one that isn't base64url.
    case badOptions(String)
    /// The options name another relying party than the app's own.
    case wrongRelyingParty(String)
}

public enum Base64URL {
    public static func encode(_ data: Data) -> String {
        data.base64EncodedString().replacingOccurrences(of: "+", with: "-").replacingOccurrences(of: "/", with: "_").replacingOccurrences(of: "=", with: "")
    }

    public static func decode(_ text: String) -> Data? {
        let bare = text.trimmingCharacters(in: CharacterSet(charactersIn: "="))
        guard bare.allSatisfy({ $0.isASCII && ($0.isLetter || $0.isNumber || $0 == "-" || $0 == "_") }) else { return nil }
        var s = bare.replacingOccurrences(of: "-", with: "+").replacingOccurrences(of: "_", with: "/")
        while s.count % 4 != 0 { s += "=" }
        return Data(base64Encoded: s)
    }
}

// MARK: - Sign in with Apple

public enum AppleSignIn {
    /// The nonce as the request carries it: SHA-256, lowercase hex.
    public static func hashedNonce(_ nonce: String) -> String {
        SHA256.hash(data: Data(nonce.utf8)).map { String(format: "%02x", $0) }.joined()
    }

    /// The Apple ID request for the server's `nonce`: the name only (phase 6b: it prefills the name
    /// step, which can be skipped), never the email (ACCOUNTS.md decision A2).
    public static func request(nonce: String, provider: ASAuthorizationAppleIDProvider = ASAuthorizationAppleIDProvider()) -> ASAuthorizationAppleIDRequest {
        let request = provider.createRequest()
        request.requestedScopes = [.fullName]
        request.nonce = hashedNonce(nonce)
        return request
    }

    /// What goes to POST /auth/apple (and to deletion's fresh sign-in): the identity token and the
    /// one-time authorization code, as text. `appleName` is for the page only, never sent: the
    /// given name Apple shares on the first sign-in (later ones carry none), up to 40 characters.
    public static func answer(identityToken: Data?, authorizationCode: Data?, fullName: PersonNameComponents? = nil) throws -> [String: String] {
        guard let token = identityToken.flatMap({ String(data: $0, encoding: .utf8) }), !token.isEmpty else { throw AuthRequestError.badOptions("identityToken") }
        var out = ["identityToken": token]
        if let code = authorizationCode.flatMap({ String(data: $0, encoding: .utf8) }), !code.isEmpty { out["authorizationCode"] = code }
        if let name = displayName(fullName) { out["appleName"] = name }
        return out
    }

    /// The name to prefill: the given name, else the nickname, trimmed to 40 characters.
    public static func displayName(_ name: PersonNameComponents?) -> String? {
        let picked = [name?.givenName, name?.nickname].compactMap { $0?.trimmingCharacters(in: .whitespacesAndNewlines) }.first { !$0.isEmpty }
        return picked.map { String($0.prefix(40)) }
    }
}

// MARK: - Passkeys

public enum Passkeys {
    /// The app's relying party: the associated domain `webcredentials:ilov3u.love`.
    public static let relyingParty = "ilov3u.love"
    /// iCloud Keychain passkeys work on this phone and, through a QR code, from another one.
    public static let transports = ["internal", "hybrid"]

    /// The parts of the server's registration options (PublicKeyCredentialCreationOptionsJSON).
    public struct CreationOptions: Equatable {
        public let challenge: Data
        public let userId: Data
        public let userName: String
        public let excluded: [Data]

        public init(json: [String: Any], relyingParty: String = Passkeys.relyingParty) throws {
            let rp = (json["rp"] as? [String: Any])?["id"] as? String
            guard rp == relyingParty else { throw AuthRequestError.wrongRelyingParty(rp ?? "") }
            guard let challenge = (json["challenge"] as? String).flatMap(Base64URL.decode), !challenge.isEmpty else { throw AuthRequestError.badOptions("challenge") }
            let user = json["user"] as? [String: Any]
            guard let userId = (user?["id"] as? String).flatMap(Base64URL.decode), !userId.isEmpty else { throw AuthRequestError.badOptions("user.id") }
            guard let name = user?["name"] as? String, !name.isEmpty else { throw AuthRequestError.badOptions("user.name") }
            self.challenge = challenge
            self.userId = userId
            self.userName = name
            excluded = try Passkeys.descriptors(json["excludeCredentials"])
        }
    }

    /// The parts of the server's sign-in options (PublicKeyCredentialRequestOptionsJSON).
    public struct RequestOptions: Equatable {
        public let challenge: Data
        public let allowed: [Data]

        public init(json: [String: Any], relyingParty: String = Passkeys.relyingParty) throws {
            // The server always names its relying party; one that doesn't match isn't ours.
            let rp = json["rpId"] as? String
            guard rp == relyingParty else { throw AuthRequestError.wrongRelyingParty(rp ?? "") }
            guard let challenge = (json["challenge"] as? String).flatMap(Base64URL.decode), !challenge.isEmpty else { throw AuthRequestError.badOptions("challenge") }
            self.challenge = challenge
            allowed = try Passkeys.descriptors(json["allowCredentials"])
        }
    }

    static func descriptors(_ value: Any?) throws -> [Data] {
        guard let list = value as? [[String: Any]] else { return [] }
        return try list.map { entry in
            guard let id = (entry["id"] as? String).flatMap(Base64URL.decode) else { throw AuthRequestError.badOptions("credential id") }
            return id
        }
    }

    /// Making a passkey: user verification required, no attestation, the person's own passkeys
    /// excluded (iOS 17.4 and later) so the same phone doesn't make a second one.
    public static func registrationRequest(_ options: CreationOptions) -> ASAuthorizationPlatformPublicKeyCredentialRegistrationRequest {
        let provider = ASAuthorizationPlatformPublicKeyCredentialProvider(relyingPartyIdentifier: relyingParty)
        let request = provider.createCredentialRegistrationRequest(challenge: options.challenge, name: options.userName, userID: options.userId)
        request.userVerificationPreference = .required
        request.attestationPreference = .none
        if #available(iOS 17.4, *) {
            request.excludedCredentials = options.excluded.map { ASAuthorizationPlatformPublicKeyCredentialDescriptor(credentialID: $0) }
        }
        return request
    }

    /// Signing in with one: any of this relying party's passkeys on the phone, or only those named.
    public static func assertionRequest(_ options: RequestOptions) -> ASAuthorizationPlatformPublicKeyCredentialAssertionRequest {
        let provider = ASAuthorizationPlatformPublicKeyCredentialProvider(relyingPartyIdentifier: relyingParty)
        let request = provider.createCredentialAssertionRequest(challenge: options.challenge)
        request.userVerificationPreference = .required
        request.allowedCredentials = options.allowed.map { ASAuthorizationPlatformPublicKeyCredentialDescriptor(credentialID: $0) }
        return request
    }

    /// A new passkey as RegistrationResponseJSON (POST /auth/passkey/register/verify).
    public static func registrationJSON(credentialID: Data, clientDataJSON: Data, attestationObject: Data) -> [String: Any] {
        let id = Base64URL.encode(credentialID)
        return [
            "id": id,
            "rawId": id,
            "type": "public-key",
            "authenticatorAttachment": "platform",
            "clientExtensionResults": [String: Any](),
            "response": [
                "clientDataJSON": Base64URL.encode(clientDataJSON),
                "attestationObject": Base64URL.encode(attestationObject),
                "transports": transports,
            ] as [String: Any],
        ]
    }

    /// A passkey sign-in as AuthenticationResponseJSON (POST /auth/passkey/login/verify, and
    /// deletion's fresh sign-in).
    public static func assertionJSON(credentialID: Data, clientDataJSON: Data, authenticatorData: Data, signature: Data, userID: Data?) -> [String: Any] {
        let id = Base64URL.encode(credentialID)
        var response: [String: Any] = [
            "clientDataJSON": Base64URL.encode(clientDataJSON),
            "authenticatorData": Base64URL.encode(authenticatorData),
            "signature": Base64URL.encode(signature),
        ]
        if let userID, !userID.isEmpty { response["userHandle"] = Base64URL.encode(userID) }
        return [
            "id": id,
            "rawId": id,
            "type": "public-key",
            "authenticatorAttachment": "platform",
            "clientExtensionResults": [String: Any](),
            "response": response,
        ]
    }
}

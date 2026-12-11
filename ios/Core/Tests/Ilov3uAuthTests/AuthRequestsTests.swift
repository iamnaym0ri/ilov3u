import AuthenticationServices
import Foundation
import XCTest
@testable import Ilov3uAuth

/// The requests AuthPlugin hands AuthenticationServices, and the answers it sends the server.
/// Real Apple and passkey sign-ins need the owner's Apple and domain steps; until then these check
/// what can be checked without a person: the nonce, the relying party, user verification, and that
/// the JSON matches the software-authenticator fixtures the server's own tests verify
/// (scripts/test-support/webauthn-fixtures.json, read from the repo when the Simulator can see it).
final class AuthRequestsTests: XCTestCase {
    // MARK: Sign in with Apple

    func testAppleRequestCarriesTheHashedNonceAndAsksForTheNameOnly() throws {
        // SHA-256 of "abc", the FIPS 180-2 example.
        XCTAssertEqual(AppleSignIn.hashedNonce("abc"), "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad")
        let nonce = "server-nonce-0123456789abcdefghijklmnopqrstuv"
        let request = AppleSignIn.request(nonce: nonce)
        XCTAssertEqual(request.nonce, AppleSignIn.hashedNonce(nonce))
        XCTAssertEqual(request.nonce?.count, 64)
        // The name prefills the name step (phase 6b); the email is never asked for (decision A2).
        XCTAssertEqual(request.requestedScopes ?? [], [.fullName])
        XCTAssertFalse((request.requestedScopes ?? []).contains(.email))
    }

    func testAppleNamePrefillsTheGivenNameOnlyAndIsNeverRequired() throws {
        var name = PersonNameComponents()
        name.givenName = "  Robin "
        name.familyName = "Example"
        let answer = try AppleSignIn.answer(identityToken: Data("t.o.k".utf8), authorizationCode: nil, fullName: name)
        XCTAssertEqual(answer["appleName"], "Robin", "the given name, trimmed; the family name stays out")
        var nick = PersonNameComponents()
        nick.nickname = "Rob"
        XCTAssertEqual(AppleSignIn.displayName(nick), "Rob")
        XCTAssertNil(AppleSignIn.displayName(PersonNameComponents()), "a later sign-in carries no name")
        XCTAssertNil(AppleSignIn.displayName(nil))
        var long = PersonNameComponents()
        long.givenName = String(repeating: "a", count: 60)
        XCTAssertEqual(AppleSignIn.displayName(long)?.count, 40)
        XCTAssertNil(try AppleSignIn.answer(identityToken: Data("t.o.k".utf8), authorizationCode: nil, fullName: PersonNameComponents())["appleName"])
    }

    func testAppleAnswer() throws {
        let answer = try AppleSignIn.answer(identityToken: Data("header.payload.signature".utf8), authorizationCode: Data("c0de".utf8))
        XCTAssertEqual(answer, ["identityToken": "header.payload.signature", "authorizationCode": "c0de"])
        XCTAssertEqual(try AppleSignIn.answer(identityToken: Data("t.o.k".utf8), authorizationCode: nil), ["identityToken": "t.o.k"])
        XCTAssertThrowsError(try AppleSignIn.answer(identityToken: nil, authorizationCode: Data("c".utf8)))
    }

    // MARK: base64url

    func testBase64URL() {
        let bytes = Data([0xfb, 0xff, 0xbf, 0x00, 0x01])
        XCTAssertEqual(Base64URL.encode(bytes), "-_-_AAE")
        XCTAssertEqual(Base64URL.decode("-_-_AAE"), bytes)
        XCTAssertEqual(Base64URL.decode("-_-_AAE="), bytes)
        XCTAssertNil(Base64URL.decode("not base64!"))
        XCTAssertNil(Base64URL.decode("+/+/AAE"), "standard base64 isn't base64url")
    }

    // MARK: passkeys: the server's options

    private func creationOptions(rp: String = "ilov3u.love") -> [String: Any] {
        [
            "rp": ["name": "ilov3u", "id": rp],
            "user": ["id": Base64URL.encode(Data(repeating: 7, count: 16)), "name": "ilov3u", "displayName": "ilov3u"],
            "challenge": Base64URL.encode(Data(repeating: 9, count: 32)),
            "pubKeyCredParams": [["alg": -7, "type": "public-key"], ["alg": -257, "type": "public-key"]],
            "timeout": 60000,
            "attestation": "none",
            "excludeCredentials": [["id": Base64URL.encode(Data([1, 2, 3])), "type": "public-key", "transports": ["internal"]]],
            "authenticatorSelection": ["residentKey": "required", "userVerification": "required", "requireResidentKey": true],
        ]
    }

    func testRegistrationRequest() throws {
        let options = try Passkeys.CreationOptions(json: creationOptions())
        XCTAssertEqual(options.excluded, [Data([1, 2, 3])])
        let request = Passkeys.registrationRequest(options)
        XCTAssertEqual(request.challenge, Data(repeating: 9, count: 32))
        XCTAssertEqual(request.userID, Data(repeating: 7, count: 16))
        XCTAssertEqual(request.name, "ilov3u")
        XCTAssertEqual(request.relyingPartyIdentifier, "ilov3u.love")
        XCTAssertEqual(request.userVerificationPreference, .required)
        XCTAssertEqual(request.attestationPreference, .none)
        if #available(iOS 17.4, *) {
            XCTAssertEqual(request.excludedCredentials?.map(\.credentialID), [Data([1, 2, 3])])
        }
    }

    func testAssertionRequest() throws {
        let json: [String: Any] = [
            "rpId": "ilov3u.love",
            "challenge": Base64URL.encode(Data(repeating: 5, count: 32)),
            "allowCredentials": [["id": Base64URL.encode(Data([4, 5])), "type": "public-key"]],
            "userVerification": "required",
            "timeout": 60000,
        ]
        let request = Passkeys.assertionRequest(try Passkeys.RequestOptions(json: json))
        XCTAssertEqual(request.challenge, Data(repeating: 5, count: 32))
        XCTAssertEqual(request.relyingPartyIdentifier, "ilov3u.love")
        XCTAssertEqual(request.userVerificationPreference, .required)
        XCTAssertEqual(request.allowedCredentials.map(\.credentialID), [Data([4, 5])])
        // A discoverable sign-in names no passkey: any of this relying party's on the phone.
        var open = json
        open["allowCredentials"] = [[String: Any]]()
        XCTAssertEqual(Passkeys.assertionRequest(try Passkeys.RequestOptions(json: open)).allowedCredentials.count, 0)
    }

    func testOptionsForAnotherRelyingPartyAreRefused() {
        XCTAssertThrowsError(try Passkeys.CreationOptions(json: creationOptions(rp: "example.com"))) { error in
            XCTAssertEqual(error as? AuthRequestError, .wrongRelyingParty("example.com"))
        }
        XCTAssertThrowsError(try Passkeys.RequestOptions(json: ["rpId": "ilov3u.love.example.com", "challenge": "AAAA"]))
        XCTAssertThrowsError(try Passkeys.RequestOptions(json: ["challenge": "AAAA"]))
        var noChallenge = creationOptions()
        noChallenge["challenge"] = "***"
        XCTAssertThrowsError(try Passkeys.CreationOptions(json: noChallenge)) { error in
            XCTAssertEqual(error as? AuthRequestError, .badOptions("challenge"))
        }
    }

    // MARK: passkeys: the answers, against the server's fixtures

    private func fixtures() throws -> [String: Any] {
        let url = URL(fileURLWithPath: #filePath)
            .deletingLastPathComponent().deletingLastPathComponent().deletingLastPathComponent().deletingLastPathComponent().deletingLastPathComponent()
            .appendingPathComponent("scripts/test-support/webauthn-fixtures.json")
        guard let data = try? Data(contentsOf: url) else { throw XCTSkip("the repo's fixtures aren't readable from here") }
        return try XCTUnwrap(JSONSerialization.jsonObject(with: data) as? [String: Any])
    }

    private func bytes(_ value: Any?) throws -> Data { try XCTUnwrap((value as? String).flatMap(Base64URL.decode)) }

    private func same(_ a: [String: Any], _ b: [String: Any]) -> Bool { NSDictionary(dictionary: a).isEqual(to: b) }

    func testRegistrationJSONMatchesTheServersFixture() throws {
        let fixture = try XCTUnwrap((try fixtures()["signUp"] as? [String: Any])?["response"] as? [String: Any])
        let inner = try XCTUnwrap(fixture["response"] as? [String: Any])
        let made = Passkeys.registrationJSON(credentialID: try bytes(fixture["rawId"]), clientDataJSON: try bytes(inner["clientDataJSON"]), attestationObject: try bytes(inner["attestationObject"]))
        XCTAssertTrue(same(made, fixture), "\(made) vs \(fixture)")
    }

    func testAssertionJSONMatchesTheServersFixture() throws {
        let fixture = try XCTUnwrap((try fixtures()["signIn"] as? [String: Any])?["response"] as? [String: Any])
        let inner = try XCTUnwrap(fixture["response"] as? [String: Any])
        let made = Passkeys.assertionJSON(
            credentialID: try bytes(fixture["rawId"]),
            clientDataJSON: try bytes(inner["clientDataJSON"]),
            authenticatorData: try bytes(inner["authenticatorData"]),
            signature: try bytes(inner["signature"]),
            userID: try bytes(inner["userHandle"]),
        )
        XCTAssertTrue(same(made, fixture), "\(made) vs \(fixture)")
        // The client data names the app's origin and the server's challenge, as Apple fills it in.
        let client = try XCTUnwrap(JSONSerialization.jsonObject(with: try bytes(inner["clientDataJSON"])) as? [String: Any])
        XCTAssertEqual(client["type"] as? String, "webauthn.get")
        XCTAssertEqual(client["origin"] as? String, "https://ilov3u.love")
    }
}

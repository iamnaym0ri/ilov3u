import Foundation
import XCTest
@testable import Ilov3uKit

/// QC F7: a Release build's extensions take the App Group's API root only for a host in the build's
/// own list (Ilov3uApiHosts, from ILOV3U_API_HOSTS in Config/Base.xcconfig); a Debug build any
/// https host, or a local server on the simulator.
final class ApiHostTests: XCTestCase {
    func testReleaseTakesOnlyTheListedHostsOverHttps() {
        let hosts = ["ilov3u.love"]
        for good in ["https://ilov3u.love/api", "https://ILOV3U.love/api", "https://ilov3u.love"] {
            XCTAssertTrue(CoreHostConfig.allowedApiBase(URL(string: good)!, hosts: hosts), good)
        }
        for bad in [
            "https://evil.example/api", "http://ilov3u.love/api", "https://ilov3u.love.evil.example/api",
            "https://api.ilov3u.love/api", "https://user@ilov3u.love/api", "https://ilov3u.love:8443/api",
            "http://127.0.0.1:8787/api", "ftp://ilov3u.love/api",
        ] {
            XCTAssertFalse(CoreHostConfig.allowedApiBase(URL(string: bad)!, hosts: hosts), bad)
        }
        // A list that came out empty (the key missing) allows nothing.
        XCTAssertFalse(CoreHostConfig.allowedApiBase(URL(string: "https://ilov3u.love/api")!, hosts: []))
    }

    func testDebugTakesAnyHttpsHost() {
        XCTAssertTrue(CoreHostConfig.allowedApiBase(URL(string: "https://staging.example/api")!, hosts: nil))
        XCTAssertFalse(CoreHostConfig.allowedApiBase(URL(string: "http://evil.example/api")!, hosts: nil))
    }

    func testTheSharedRootIsCheckedWhenStoredAndWhenRead() {
        let group = "test.ilov3u.api-hosts.\(UUID().uuidString)"
        defer { UserDefaults().removePersistentDomain(forName: group) }
        CoreHostConfig.rememberApiBase(URL(string: "https://evil.example/api")!, appGroup: group, allowedHosts: ["ilov3u.love"])
        XCTAssertNil(CoreHostConfig.sharedApiBase(appGroup: group, allowedHosts: nil), "never stored")
        // Something else wrote another host there: a Release extension still refuses it.
        UserDefaults(suiteName: group)?.set("https://evil.example/api", forKey: CoreHostConfig.apiBaseKey)
        XCTAssertNil(CoreHostConfig.sharedApiBase(appGroup: group, allowedHosts: ["ilov3u.love"]))
        CoreHostConfig.rememberApiBase(URL(string: "https://ilov3u.love/api")!, appGroup: group, allowedHosts: ["ilov3u.love"])
        XCTAssertEqual(CoreHostConfig.sharedApiBase(appGroup: group, allowedHosts: ["ilov3u.love"])?.absoluteString, "https://ilov3u.love/api")
    }

    /// Phase 6a: a Release extension's root is the production host, pinned: never what the App Group
    /// says, and there before the app ever wrote one. A Debug extension takes the app's.
    func testReleaseExtensionsArePinnedToTheProductionRoot() {
        let group = "test.ilov3u.api-pinned.\(UUID().uuidString)"
        defer { UserDefaults().removePersistentDomain(forName: group) }
        XCTAssertEqual(CoreHostConfig.extensionApiBase(appGroup: group, allowedHosts: ["ilov3u.love"])?.absoluteString, "https://ilov3u.love/api", "before the app wrote anything")
        UserDefaults(suiteName: group)?.set("https://evil.example/api", forKey: CoreHostConfig.apiBaseKey)
        XCTAssertEqual(CoreHostConfig.extensionApiBase(appGroup: group, allowedHosts: ["ilov3u.love"])?.absoluteString, "https://ilov3u.love/api")
        XCTAssertNil(CoreHostConfig.extensionApiBase(appGroup: group, allowedHosts: []), "an empty list pins nothing")
        XCTAssertNil(CoreHostConfig.pinnedApiBase(hosts: ["evil.example/x?"]))
        CoreHostConfig.rememberApiBase(URL(string: "https://staging.example/api")!, appGroup: group, allowedHosts: nil)
        XCTAssertEqual(CoreHostConfig.extensionApiBase(appGroup: group, allowedHosts: nil)?.absoluteString, "https://staging.example/api", "Debug: the app's")
    }

    func testTheListIsReadFromTheInfoPlistValue() throws {
        // configuredApiHosts reads a bundle's Info.plist; this test bundle has no such key.
        XCTAssertEqual(CoreHostConfig.configuredApiHosts(Bundle(for: ApiHostTests.self)), [])
    }
}

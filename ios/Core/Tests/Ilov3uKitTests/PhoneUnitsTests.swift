import XCTest
@testable import Ilov3uKit

/// lists/125: distances and the clock follow the phone's own settings, not the app's one language.
final class PhoneUnitsTests: XCTestCase {
    private func locale(_ identifier: String, measurement: Locale.MeasurementSystem? = nil, hourCycle: Locale.HourCycle? = nil) -> Locale {
        var parts = Locale.Components(identifier: identifier)
        if let measurement { parts.measurementSystem = measurement }
        if let hourCycle { parts.hourCycle = hourCycle }
        return Locale(components: parts)
    }

    func testMilesWhereThePhoneMeasuresInMiles() {
        XCTAssertTrue(PhoneUnits.usesMiles(locale("en_US")))
        XCTAssertTrue(PhoneUnits.usesMiles(locale("en_GB")))
        XCTAssertFalse(PhoneUnits.usesMiles(locale("en_IE")))
        XCTAssertFalse(PhoneUnits.usesMiles(locale("de_DE")))
        XCTAssertFalse(PhoneUnits.usesMiles(locale("en_AU")))
    }

    func testTheMeasurementSettingWinsOverTheRegion() {
        XCTAssertFalse(PhoneUnits.usesMiles(locale("en_US", measurement: .metric)), "an American phone set to metric")
        XCTAssertTrue(PhoneUnits.usesMiles(locale("en_IE", measurement: .us)))
    }

    func testTheClockFollowsTheRegionAndThe24HourSwitch() {
        XCTAssertFalse(PhoneUnits.hour24(locale("en_US")))
        XCTAssertTrue(PhoneUnits.hour24(locale("en_GB")))
        XCTAssertTrue(PhoneUnits.hour24(locale("en_IE")))
        XCTAssertTrue(PhoneUnits.hour24(locale("en_US", hourCycle: .zeroToTwentyThree)), "24-Hour Time on, in the US")
        XCTAssertFalse(PhoneUnits.hour24(locale("en_GB", hourCycle: .oneToTwelve)), "24-Hour Time off, in the UK")
    }

    func testTheClockIsWrittenAsThePageWritesIt() {
        let utc = TimeZone(identifier: "UTC")!
        let evening = Date(timeIntervalSince1970: 1_765_741_260) // 2025-12-14 19:41:00 UTC
        let morning = Date(timeIntervalSince1970: 1_765_703_100) // 2025-12-14 09:05:00 UTC
        XCTAssertEqual(PhoneUnits.clock(evening, timeZone: utc, locale: locale("en_US")), "7:41 pm")
        XCTAssertEqual(PhoneUnits.clock(morning, timeZone: utc, locale: locale("en_US")), "9:05 am")
        XCTAssertEqual(PhoneUnits.clock(evening, timeZone: utc, locale: locale("en_IE")), "19:41")
        XCTAssertEqual(PhoneUnits.clock(morning, timeZone: utc, locale: locale("en_IE")), "09:05")
    }

    func testThePageGetsBothAnswers() {
        let answer = PhoneUnits.json(locale("en_IE"))
        XCTAssertEqual(answer["miles"] as? Bool, false)
        XCTAssertEqual(answer["hour24"] as? Bool, true)
        XCTAssertEqual(PhoneUnits.pageScript(locale("en_US")), #"window.__ILOV3U_PHONE_UNITS__ = {"miles":true,"hour24":false};"#)
    }
}

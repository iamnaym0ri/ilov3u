# Makes ios/FlowTests/FlowTests.xcodeproj: a UI-test bundle (FlowUITests) that drives the installed
# ilov3u app (love.ilov3u.app) on the Simulator, one step at a time, for the scripted two-phone run
# (scripts/ios-flow.mjs). It has no app target of its own: it attaches to the app by bundle id.
#
#   ruby ios/scripts/flow-tests.rb      (re-runnable: it rebuilds the project file each time)
#   npm run ios:flow                    (scripts/ios-flow.mjs builds and runs it)
#
# Signing: "Sign to Run Locally" for the Simulator only (CODE_SIGN_IDENTITY "-"), no Team ID.
require "fileutils"
require "xcodeproj"

ROOT = File.expand_path("../FlowTests", __dir__)
PATH = File.join(ROOT, "FlowTests.xcodeproj")
DEPLOYMENT = "17.0"
FileUtils.rm_rf(PATH)
project = Xcodeproj::Project.new(PATH)

tests = project.new_target(:ui_test_bundle, "FlowUITests", :ios, DEPLOYMENT, project.products_group, :swift)
group = project.main_group.new_group("Tests", "Tests")
tests.add_file_references([group.new_file("FlowUITests.swift")])

tests.build_configurations.each do |config|
  s = config.build_settings
  s["IPHONEOS_DEPLOYMENT_TARGET"] = DEPLOYMENT
  s["SWIFT_VERSION"] = "5.0"
  s["TARGETED_DEVICE_FAMILY"] = "1"
  s["CODE_SIGN_STYLE"] = "Manual"
  s["CODE_SIGN_IDENTITY"] = "-"
  s["CODE_SIGN_IDENTITY[sdk=iphoneos*]"] = ""
  s["DEVELOPMENT_TEAM"] = ""
  s["GENERATE_INFOPLIST_FILE"] = "YES"
  s["SUPPORTED_PLATFORMS"] = "iphonesimulator"
  s["PRODUCT_BUNDLE_IDENTIFIER"] = "love.ilov3u.app.flowtests"
end

project.save

# A shared scheme with the bundle as its only test, so xcodebuild finds it.
scheme = Xcodeproj::XCScheme.new
scheme.add_build_target(tests, false)
scheme.add_test_target(tests)
scheme.save_as(PATH, "FlowUITests", true)
puts "wrote #{PATH}"

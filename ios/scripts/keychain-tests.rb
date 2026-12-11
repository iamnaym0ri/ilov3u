# Makes ios/KeychainTests/KeychainTests.xcodeproj: a host app (KeychainHost) and a unit-test bundle
# hosted by it (KeychainHostTests), both linking Ilov3uKit from the local ios/Core package, so
# CoreHost and the app's Keychain items are tested against the Simulator's real Keychain with the
# real app's App Group (a package's own tests run without a host and get -34018 there).
#
#   ruby ios/scripts/keychain-tests.rb      (re-runnable: it rebuilds the project file each time)
#   npm run test:keychain-ios               (scripts/run-keychain-ios-tests.mjs runs it)
#
# Signing: "Sign to Run Locally" for the Simulator only (CODE_SIGN_IDENTITY "-"), no Team ID, so the
# entitlements (the App Group) are embedded and honoured there. It never builds for a device.
require "fileutils"
require "xcodeproj"

ROOT = File.expand_path("../KeychainTests", __dir__)
PATH = File.join(ROOT, "KeychainTests.xcodeproj")
DEPLOYMENT = "17.0"
FileUtils.rm_rf(PATH)
project = Xcodeproj::Project.new(PATH)

host = project.new_target(:application, "KeychainHost", :ios, DEPLOYMENT, project.products_group, :swift)
tests = project.new_target(:unit_test_bundle, "KeychainHostTests", :ios, DEPLOYMENT, project.products_group, :swift)
tests.add_dependency(host)

host_group = project.main_group.new_group("Host", "Host")
host.add_file_references([host_group.new_file("HostApp.swift")])
host_group.new_file("KeychainHost.entitlements")
tests_group = project.main_group.new_group("Tests", "Tests")
tests.add_file_references([tests_group.new_file("KeychainHostTests.swift")])

core = project.new(Xcodeproj::Project::Object::XCLocalSwiftPackageReference)
core.relative_path = "../Core"
project.root_object.package_references << core
[host, tests].each do |target|
  dependency = project.new(Xcodeproj::Project::Object::XCSwiftPackageProductDependency)
  dependency.package = core
  dependency.product_name = "Ilov3uKit"
  target.package_product_dependencies << dependency
  build_file = project.new(Xcodeproj::Project::Object::PBXBuildFile)
  build_file.product_ref = dependency
  target.frameworks_build_phase.files << build_file
end

project.targets.each do |target|
  target.build_configurations.each do |config|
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
  end
end
host.build_configurations.each do |config|
  s = config.build_settings
  s["PRODUCT_BUNDLE_IDENTIFIER"] = "love.ilov3u.app.keychaintests"
  s["CODE_SIGN_ENTITLEMENTS"] = "Host/KeychainHost.entitlements"
  s["INFOPLIST_KEY_UILaunchScreen_Generation"] = "YES"
end
tests.build_configurations.each do |config|
  s = config.build_settings
  s["PRODUCT_BUNDLE_IDENTIFIER"] = "love.ilov3u.app.keychaintests.tests"
  s["TEST_HOST"] = "$(BUILT_PRODUCTS_DIR)/KeychainHost.app/KeychainHost"
  s["BUNDLE_LOADER"] = "$(TEST_HOST)"
end

project.save

# A shared scheme, so xcodebuild finds the tests.
scheme = Xcodeproj::XCScheme.new
scheme.configure_with_targets(host, tests)
scheme.test_action.code_coverage_enabled = false
scheme.save_as(PATH, "KeychainHostTests", true)
puts "wrote #{PATH}"

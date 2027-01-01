# Makes ios/CardTests/CardTests.xcodeproj: a host app (CardHost) that compiles the notification
# cards exactly as the content extension does (NotificationContent: NoteCardView, Cards/ with its
# scenes, pictures and fonts, with Shared/Shared.swift, AppSignals.swift and Core.swift),
# plus Siri's intent (Shared/Intents.swift), the Con widget's model (Widgets/Con/ConWidgetModel.swift)
# and the Signals widget's named signals (Widgets/Signals/SignalsWidgetNamed.swift), the partner's
# picture for Communication Notifications (Shared/PartnerAvatar.swift, N1),
# and a unit-test bundle hosted by it (CardHostTests) that renders each card from store items,
# checks a locked card shows nothing of its item, sends Siri's signal through the core on the
# local server (scripts/run-card-ios-tests.mjs starts it), and feeds the Con widget from a core
# snapshot. Both link Ilov3uKit from the local ios/Core package (CardItem, CoreItem, CoreHost).
#
#   ruby ios/scripts/card-tests.rb      (re-runnable: it rebuilds the project file each time)
#   npm run test:cards-ios              (xcodebuild test on the Simulator)
#
# Simulator only, unsigned (CODE_SIGNING_ALLOWED=NO when run): the cards need no entitlements here.
require "fileutils"
require "xcodeproj"

IOS = File.expand_path("..", __dir__)
ROOT = File.join(IOS, "CardTests")
PATH = File.join(ROOT, "CardTests.xcodeproj")
CONTENT = File.join(IOS, "App", "NotificationContent")
SHARED = File.join(IOS, "App", "Shared")
DEPLOYMENT = "17.0"
FileUtils.rm_rf(PATH)
project = Xcodeproj::Project.new(PATH)

host = project.new_target(:application, "CardHost", :ios, DEPLOYMENT, project.products_group, :swift)
tests = project.new_target(:unit_test_bundle, "CardHostTests", :ios, DEPLOYMENT, project.products_group, :swift)
tests.add_dependency(host)

host_group = project.main_group.new_group("Host", "Host")
host.add_file_references([host_group.new_file("CardHostApp.swift")])
tests_group = project.main_group.new_group("Tests", "Tests")
tests.add_file_references([tests_group.new_file("CardRenderTests.swift"), tests_group.new_file("IntentAndWidgetTests.swift"), tests_group.new_file("PartnerAvatarTests.swift"), tests_group.new_file("WidgetSignalsTests.swift"), tests_group.new_file("LatestFromThemTests.swift"), tests_group.new_file("PetRemindersTests.swift"), tests_group.new_file("DrawnCardTests.swift"), tests_group.new_file("PhoneDoorsTests.swift"), tests_group.new_file("ViewerRulesTests.swift")])

# The cards, from the app's own folders (paths relative to this project).
cards = project.main_group.new_group("NotificationContent", "../App/NotificationContent")
%w[NoteCardView.swift NotificationViewController.swift].each { |name| host.add_file_references([cards.new_file(name)]) }
%w[Cards].each do |card|
  group = cards.new_group(card, card)
  dir = File.join(CONTENT, card)
  Dir.glob("**/*", base: dir).sort.each do |name|
    path = File.join(dir, name)
    next if File.directory?(path)
    if name.end_with?(".swift")
      host.add_file_references([group.new_file(name)])
    elsif name.end_with?(".ttf", ".otf", ".json", ".png", ".webp")
      host.resources_build_phase.add_file_reference(group.new_file(name), true)
    end
  end
end
shared = project.main_group.new_group("Shared", "../App/Shared")
%w[Shared.swift AppSignals.swift WidgetSignals.swift LatestFromThem.swift Core.swift Intents.swift PartnerAvatar.swift LoveNote.swift DrawnCard.swift DrawnActivity.swift ScreenPhoto.swift LiveStart.swift].each { |name| host.add_file_references([shared.new_file(name)]) }
con = project.main_group.new_group("Con", "../App/Widgets/Con")
host.add_file_references([con.new_file("ConWidgetModel.swift")])
# The Signals widget's named signals (phase 5a): the model only, fed from a core snapshot.
signals = project.main_group.new_group("Signals", "../App/Widgets/Signals")
host.add_file_references([signals.new_file("SignalsWidgetNamed.swift")])
# "latest from them": when its words about the time change.
host.add_file_references([project.main_group.new_group("Latest", "../App/Widgets/Latest").new_file("LatestTime.swift")])
# The drawings on the lock and home screen (request 539): the card, the widget and the extension's own work.
love_note = project.main_group.new_group("LoveNote", "../App/Widgets/LoveNote")
%w[LoveNoteActivity.swift LoveNoteViews.swift LoveNoteWidget.swift].each { |name| host.add_file_references([love_note.new_file(name)]) }
host.add_file_references([project.main_group.new_group("Widgets", "../App/Widgets").new_file("WidgetTheme.swift")])
host.add_file_references([project.main_group.new_group("NotificationService", "../App/NotificationService").new_file("NotificationService.swift")])
# The doors, the weather's words and the mornings (request 542): the pure halves.
app_files = project.main_group.new_group("AppFiles", "../App/App")
%w[DoorRules.swift Mornings.swift PetReminders.swift ViewerRules.swift].each { |name| host.add_file_references([app_files.new_file(name)]) }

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
host.add_system_framework("UserNotificationsUI")

project.targets.each do |target|
  target.build_configurations.each do |config|
    s = config.build_settings
    s["IPHONEOS_DEPLOYMENT_TARGET"] = DEPLOYMENT
    s["SWIFT_VERSION"] = "5.0"
    s["TARGETED_DEVICE_FAMILY"] = "1"
    s["CODE_SIGN_STYLE"] = "Manual"
    s["CODE_SIGN_IDENTITY"] = ""
    s["CODE_SIGNING_ALLOWED"] = "NO"
    s["DEVELOPMENT_TEAM"] = ""
    s["GENERATE_INFOPLIST_FILE"] = "YES"
    s["SUPPORTED_PLATFORMS"] = "iphonesimulator"
  end
end
host.build_configurations.each do |config|
  s = config.build_settings
  s["PRODUCT_BUNDLE_IDENTIFIER"] = "love.ilov3u.app.cardtests"
  s["INFOPLIST_KEY_UILaunchScreen_Generation"] = "YES"
  s["SWIFT_ACTIVE_COMPILATION_CONDITIONS"] = config.name == "Debug" ? "DEBUG" : ""
end
tests.build_configurations.each do |config|
  s = config.build_settings
  s["PRODUCT_BUNDLE_IDENTIFIER"] = "love.ilov3u.app.cardtests.tests"
  s["TEST_HOST"] = "$(BUILT_PRODUCTS_DIR)/CardHost.app/CardHost"
  s["BUNDLE_LOADER"] = "$(TEST_HOST)"
end

project.save

scheme = Xcodeproj::XCScheme.new
scheme.configure_with_targets(host, tests)
scheme.test_action.code_coverage_enabled = false
scheme.save_as(PATH, "CardHostTests", true)
puts "wrote #{PATH}"

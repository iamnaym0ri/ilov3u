# Wires the native pieces into ios/App/App.xcodeproj (the project `npx cap add ios` made), without
# clicking through Xcode. Re-runnable: anything already present is left alone, every build setting
# below is set again, so running it twice changes nothing; a file gone from a scanned folder (the
# widgets', the cards' and their Fonts/) loses its reference. A port of the source app's
# add-native-targets.rb with ilov3u's names and ids, and no Team ID anywhere.
#
#   gem install --user-install xcodeproj   (MIT, the CocoaPods project library)
#   ruby ios/scripts/targets.rb
#
# What it does:
#   App target      + MainViewController, Notifications, AppShortcuts, ChatPlugin, CorePlugin, MediaScheme, AuthPlugin,
#                     ToolsPlugin, MusicPlugin (MusicKit), ShrineSharePlugin, LocationPlugin (approximate,
#                     while in use), RegionPlugin (the App Store storefront), CheckInIntent (Shortcuts) (sources),
#                     PrivacyInfo.xcprivacy and Sounds/*.caf (bundle root resources), the entitlements,
#                     the alternate icons, iOS 17, iPhone only
#   Shared          group; compiles into App, Widgets and both notification extensions
#   Widgets         widget extension (love.ilov3u.app.widgets): Notes, Jar, Signals, Con, Stats
#   NotificationService   notification service extension (love.ilov3u.app.notifications)
#   NotificationContent   notification content extension (love.ilov3u.app.notecard):
#                         the note, letter, jar and signal cards (Cards/)
#   Core            the ios/Core Swift package (the Rust core: Ilov3uCore.xcframework + Ilov3uKit):
#                   App, Widgets and both notification extensions link Ilov3uKit and compile
#                   Shared/Core.swift; build the framework first (core/scripts/build-xcframework.sh).
#                   The app alone also links Ilov3uAuth (Sign in with Apple and passkeys)
#   App target      embeds the .appex files and depends on them
#   Signing         every configuration is based on Config/Base.xcconfig (or ../debug.xcconfig, which
#                   includes it), which includes the git-ignored Config/Signing.local.xcconfig;
#                   DEVELOPMENT_TEAM is never written into the project.
require "xcodeproj"

IOS = File.expand_path("..", __dir__)
APP_ID = "love.ilov3u.app"
DEPLOYMENT = "17.0"
project = Xcodeproj::Project.open(File.join(IOS, "App", "App.xcodeproj"))
app = project.targets.find { |t| t.name == "App" } or abort("no App target")
main_group = project.main_group

def file_in(group, name, source_tree: "<group>")
  group.files.find { |f| f.path == name } || group.new_reference(name, source_tree)
end

def add_source(target, ref)
  target.source_build_phase.add_file_reference(ref, true)
end

def add_resource(target, ref)
  target.resources_build_phase.add_file_reference(ref, true)
end

def subgroup(parent, name)
  parent.children.find { |g| g.isa == "PBXGroup" && g.display_name == name } || parent.new_group(name, name)
end

# Groups filled from a folder on disk (the widgets' folders, the cards' folders and their Fonts/):
# a file deleted or renamed on disk loses its reference and its build-phase entries on the next run.
SCANNED = []
def prune_missing(group)
  group.files.each do |ref|
    next if File.exist?(ref.real_path.to_s)
    ref.build_files.each(&:remove_from_project)
    ref.remove_from_project
  end
end

# --- Signing and shared settings -----------------------------------------------------------------
config_group = subgroup(main_group, "Config")
base_xcconfig = file_in(config_group, "Base.xcconfig")
file_in(config_group, "Signing.local.xcconfig.example")
debug_xcconfig = project.files.find { |f| f.path.to_s.end_with?("debug.xcconfig") }

project.build_configurations.each do |config|
  config.build_settings["IPHONEOS_DEPLOYMENT_TARGET"] = DEPLOYMENT
end

# --- App target -------------------------------------------------------------------------------
app_group = main_group.children.find { |g| g.display_name == "App" && g.isa == "PBXGroup" }
%w[MainViewController.swift Notifications.swift AppShortcuts.swift ChatPlugin.swift CorePlugin.swift MediaScheme.swift AuthPlugin.swift ToolsPlugin.swift MusicPlugin.swift ShrineSharePlugin.swift LocationPlugin.swift RegionPlugin.swift CheckInIntent.swift DrawnOnScreen.swift DoorRules.swift AskingPhone.swift Mornings.swift PetReminders.swift WeatherPlugin.swift LatestPhoto.swift ViewerRules.swift ViewerIcons.swift ViewerPictures.swift ViewerFilm.swift ViewerCalmFilm.swift ViewerParts.swift ViewerBars.swift ViewerPage.swift ViewerScreen.swift ViewerPlugin.swift PhotoPicker.swift FilmShrinker.swift StageFiles.swift SendJobs.swift SendPlugin.swift].each do |name|
  add_source(app, file_in(app_group, name))
end
add_resource(app, file_in(app_group, "PrivacyInfo.xcprivacy"))
file_in(app_group, "App.entitlements")
file_in(app_group, "App-Weather.entitlements")
app.build_configurations.each do |config|
  s = config.build_settings
  # With ILOV3U_WEATHERKIT = -Weather, App-Weather.entitlements (Config/Base.xcconfig).
  s["CODE_SIGN_ENTITLEMENTS"] = "App/App$(ILOV3U_WEATHERKIT).entitlements"
  s["IPHONEOS_DEPLOYMENT_TARGET"] = DEPLOYMENT
  s["TARGETED_DEVICE_FAMILY"] = "1"
  s["ASSETCATALOG_COMPILER_APPICON_NAME"] = "AppIcon"
  s["ASSETCATALOG_COMPILER_ALTERNATE_APPICON_NAMES"] = "Blush Ruby Sunset Sky Mint Paper Cookie Cosy Night Neon Gold"
end

sounds = subgroup(app_group, "Sounds")
# Each signal has its own sound (made by scripts/make-ios-assets.mjs, as are the four chimes).
signal_sounds = %w[thinking hug kiss morning night miss water].map { |key| "SignalsWidget-#{key}.caf" }
(%w[chat.caf tap.caf letter.caf jar.caf] + signal_sounds).each { |name| add_resource(app, file_in(sounds, name)) }

# --- Shared (App, widgets, both notification extensions) -------------------------------------------
shared = subgroup(main_group, "Shared")
shared_refs = %w[Shared.swift Intents.swift].map { |name| file_in(shared, name) }
shared_refs.each { |ref| add_source(app, ref) }
# The seven signals' words (generated from shared/taps.js): the app, the widgets and both
# notification extensions. Phase 5a: the passphrase keyring (ChatCrypto.swift) is gone; a file
# gone from Shared/ loses its reference.
prune_missing(shared)
app_signals = file_in(shared, "AppSignals.swift")
add_source(app, app_signals)
# Which signals the little signals widget shows: the app saves it, the widget reads it.
widget_signals = file_in(shared, "WidgetSignals.swift")
add_source(app, widget_signals)

# --- Extension targets ------------------------------------------------------------------------
def extension_target(project, name, bundle_id)
  target = project.targets.find { |t| t.name == name } ||
           project.new_target(:app_extension, name, :ios, DEPLOYMENT, project.products_group, :swift)
  target.build_configurations.each do |config|
    s = config.build_settings
    s["PRODUCT_NAME"] = "$(TARGET_NAME)"
    s["PRODUCT_BUNDLE_IDENTIFIER"] = bundle_id
    s["INFOPLIST_FILE"] = "#{name}/#{name}-Info.plist"
    s["GENERATE_INFOPLIST_FILE"] = "NO"
    s["CODE_SIGN_ENTITLEMENTS"] = "#{name}/#{name}.entitlements"
    s["CODE_SIGN_STYLE"] = "Automatic"
    s["IPHONEOS_DEPLOYMENT_TARGET"] = DEPLOYMENT
    s["SWIFT_VERSION"] = "5.0"
    # The app's version and build number (setup 2i): every upload needs a new build number, and an
    # extension's must equal the app's or App Store Connect refuses the build.
    app_settings = project.targets.find { |t| t.name == "App" }.build_configurations.find { |c| c.name == config.name }.build_settings
    s["MARKETING_VERSION"] = app_settings["MARKETING_VERSION"]
    s["CURRENT_PROJECT_VERSION"] = app_settings["CURRENT_PROJECT_VERSION"]
    s["TARGETED_DEVICE_FAMILY"] = "1"
    s["SKIP_INSTALL"] = "YES"
    s["APPLICATION_EXTENSION_API_ONLY"] = "YES"
    s["LD_RUNPATH_SEARCH_PATHS"] = ["$(inherited)", "@executable_path/Frameworks", "@executable_path/../../Frameworks"]
    s["SWIFT_ACTIVE_COMPILATION_CONDITIONS"] = config.name == "Debug" ? "DEBUG" : ""
    s.delete("SWIFT_OPTIMIZATION_LEVEL") if config.name == "Release"
  end
  target
end

widgets = extension_target(project, "Widgets", "#{APP_ID}.widgets")
widgets_group = subgroup(main_group, "Widgets")
SCANNED << widgets_group
%w[WidgetsMain.swift WidgetStore.swift WidgetViews.swift WidgetTheme.swift].each do |name|
  add_source(widgets, file_in(widgets_group, name))
end
add_resource(widgets, file_in(widgets_group, "PrivacyInfo.xcprivacy"))
# The widgets' pictures (wg-*.png, made from the web app's own drawings).
pictures_group = subgroup(widgets_group, "Pictures")
SCANNED << pictures_group
Dir.children(File.join(IOS, "App", "Widgets", "Pictures")).sort.grep(/\.png\z/).each { |file| add_resource(widgets, file_in(pictures_group, file)) }
file_in(widgets_group, "Widgets-Info.plist")
file_in(widgets_group, "Widgets.entitlements")
shared_refs.each { |ref| add_source(widgets, ref) }
add_source(widgets, app_signals)
add_source(widgets, widget_signals)

# Each widget lives in its own folder (Notes/ the little note, Con/ the next event, Signals/ thinking
# of you, Stats/ our stats, Jar/ the note jar, Latest/ latest from them): every top-level .swift file compiles into the widget
# extension, and its Fonts/ (OFL, with their licences) go in as resources.
widget_groups = {}
%w[Notes Con Signals Stats LoveNote Jar Latest].each do |name|
  dir = File.join(IOS, "App", "Widgets", name)
  next unless File.directory?(dir)
  group = widget_groups[name] = subgroup(widgets_group, name)
  SCANNED << group
  Dir.children(dir).sort.grep(/\.swift\z/).each { |file| add_source(widgets, file_in(group, file)) }
  fonts = File.join(dir, "Fonts")
  next unless File.directory?(fonts)
  fonts_group = subgroup(group, "Fonts")
  SCANNED << fonts_group
  Dir.children(fonts).sort.grep(/\.(ttf|otf|txt)\z/).each { |file| add_resource(widgets, file_in(fonts_group, file)) }
end
# Thinking of you's part in the App itself (Signals/ForTheApp): the heartbeat haptic that plays with a
# signal's sound while the app is open. Its widget intents stay in the widget extension only.
if widget_groups["Signals"]
  for_app = subgroup(widget_groups["Signals"], "ForTheApp")
  add_source(app, file_in(for_app, "SignalsWidgetHeartbeat.swift"))
  add_resource(app, file_in(for_app, "SignalsWidget-heartbeat.ahap"))
end

service = extension_target(project, "NotificationService", "#{APP_ID}.notifications")
service_group = subgroup(main_group, "NotificationService")
add_source(service, file_in(service_group, "NotificationService.swift"))
add_source(service, app_signals)
%w[envelope.png jar.png PrivacyInfo.xcprivacy].each { |name| add_resource(service, file_in(service_group, name)) }
# Each paper's own little envelope (the web app's lab/env-export.mjs).
envelopes = subgroup(service_group, "Envelopes")
SCANNED << envelopes
Dir.children(File.join(IOS, "App", "NotificationService", "Envelopes")).sort.grep(/\Aenvelope-.+\.jpg\z/).each { |file| add_resource(service, file_in(envelopes, file)) }
file_in(service_group, "NotificationService-Info.plist")
file_in(service_group, "NotificationService.entitlements")

# The note card: little notes and letters open, the jar gives one up, and a signal can be answered,
# right inside the notification.
content = extension_target(project, "NotificationContent", "#{APP_ID}.notecard")
content_group = subgroup(main_group, "NotificationContent")
%w[NotificationViewController.swift NoteCardView.swift].each { |name| add_source(content, file_in(content_group, name)) }
add_resource(content, file_in(content_group, "PrivacyInfo.xcprivacy"))
file_in(content_group, "NotificationContent-Info.plist")
file_in(content_group, "NotificationContent.entitlements")
add_source(content, shared_refs.find { |ref| ref.path == "Shared.swift" })
add_source(content, app_signals)
# Linked explicitly: the code only adopts UNNotificationContentExtension (an Objective-C protocol), so
# the linker would drop the auto-linked framework, and iOS then can't load the extension at all.
content.add_system_framework("UserNotificationsUI") unless content.frameworks_build_phase.files.any? { |f| f.display_name == "UserNotificationsUI.framework" }
# Point it at the current SDK, as Xcode itself does (the gem writes a fixed SDK version into the path).
project.files.select { |f| f.path.to_s.end_with?("UserNotificationsUI.framework") }.each do |ref|
  ref.source_tree = "SDKROOT"
  ref.path = "System/Library/Frameworks/UserNotificationsUI.framework"
end

# The cards (round 7): Cards/ has their code, their motion (scenes.json), their papers (papers.json), and in its folders
# the pictures (cd-*.png, the papers' envelopes cd-env-*.webp) and two fonts (OFL) with their licences. Every .swift file compiles into the extension;
# everything else goes in as a resource at the bundle root.
content_dir = File.join(IOS, "App", "NotificationContent")
%w[Cards].each do |card|
  dir = File.join(content_dir, card)
  next unless File.directory?(dir)
  group = subgroup(content_group, card)
  SCANNED << group
  Dir.children(dir).sort.each do |name|
    path = File.join(dir, name)
    if File.directory?(path)
      files = subgroup(group, name)
      SCANNED << files
      Dir.children(path).sort.grep(/\.(ttf|otf|txt|png|webp)\z/).each { |file| add_resource(content, file_in(files, file)) }
    elsif name.end_with?(".swift")
      add_source(content, file_in(group, name))
    elsif name.match?(/\.(ttf|otf|txt|json)\z/)
      add_resource(content, file_in(group, name))
    end
  end
end

# "latest from them" shows a little note on the cards' own papers, and their closed envelope: the same files, in the widgets too.
cards_group = subgroup(content_group, "Cards")
card_pictures = subgroup(cards_group, "Pictures")
add_resource(widgets, file_in(cards_group, "papers.json"))
Dir.children(File.join(content_dir, "Cards", "Pictures")).sort.grep(/\Acd-(note-(?!back|lining).+|sticker)\.png\z/).each { |file| add_resource(widgets, file_in(card_pictures, file)) }

# Until round 7 each card had a folder of its own: those files leave the project.
%w[Letter Jar FormalLetter].each do |old|
  group = content_group.children.find { |g| g.isa == "PBXGroup" && g.display_name == old }
  next if group.nil? || File.directory?(File.join(content_dir, old))
  group.recursive_children.select { |child| child.isa == "PBXFileReference" }.each do |ref|
    ref.build_files.each(&:remove_from_project)
    ref.remove_from_project
  end
  group.remove_from_project
end

# Files that left a target: the notes widget's mailbox is the widget's own since phase 4a (notes
# come from the core's store, so neither notification extension hands it anything).
{ service => %w[NotesWidgetMailbox.swift], content => %w[NotesWidgetMailbox.swift] }.each do |target, names|
  target.source_build_phase.files.select { |f| names.include?(f.file_ref&.path) }.each(&:remove_from_project)
end

# --- The Rust core ---------------------------------------------------------------------------
# The local ios/Core package: Ilov3uCore.xcframework (one dynamic framework, built by
# core/scripts/build-xcframework.sh) and the generated Ilov3uKit bindings. All four targets link
# Ilov3uKit; Xcode embeds the framework once, in the app, and the extensions load it through
# @executable_path/../../Frameworks.
core_package = project.root_object.package_references.find { |r| r.isa == "XCLocalSwiftPackageReference" && r.relative_path == "../Core" } ||
               project.new(Xcodeproj::Project::Object::XCLocalSwiftPackageReference).tap do |ref|
                 ref.relative_path = "../Core"
                 project.root_object.package_references << ref
               end
core_swift = file_in(shared, "Core.swift")
# request 491: the love note's store side (the newest drawing, its sealed picture): the app, the
# widgets and the notification service.
love_note = file_in(shared, "LoveNote.swift")
[app, widgets, service].each { |target| add_source(target, love_note) }
# request 503: the drawing on the lock screen (a Live Activity): the app ends it, the widgets draw it.
drawn_activity = file_in(shared, "DrawnActivity.swift")
[app, widgets].each { |target| add_source(target, drawn_activity) }
# request 539: the card's own small file (the extension writes it, the card reads only it), and this
# person's own wallpaper photos with the pieces behind the widgets.
drawn_card = file_in(shared, "DrawnCard.swift")
[app, widgets, service].each { |target| add_source(target, drawn_card) }
live_start = file_in(shared, "LiveStart.swift")
[app, service].each { |target| add_source(target, live_start) }
screen_photo = file_in(shared, "ScreenPhoto.swift")
[app, widgets].each { |target| add_source(target, screen_photo) }
# The partner's picture (N1): on their notifications, and small on the Love note widgets.
partner_avatar = file_in(shared, "PartnerAvatar.swift")
[app, widgets, service].each { |target| add_source(target, partner_avatar) }
# "latest from them": which thing it is, and a photo's one small copy (the app and the notification service make it, the widget shows it).
latest_from_them = file_in(shared, "LatestFromThem.swift")
[app, widgets, service].each { |target| add_source(target, latest_from_them) }
[app, widgets, service, content].each do |target|
  add_source(target, core_swift)
  next if target.package_product_dependencies.any? { |d| d.product_name == "Ilov3uKit" }
  dependency = project.new(Xcodeproj::Project::Object::XCSwiftPackageProductDependency)
  dependency.package = core_package
  dependency.product_name = "Ilov3uKit"
  target.package_product_dependencies << dependency
  build_file = project.new(Xcodeproj::Project::Object::PBXBuildFile)
  build_file.product_ref = dependency
  target.frameworks_build_phase.files << build_file
end

# Sign in with Apple and passkeys (the AuthPlugin's requests): the app only.
unless app.package_product_dependencies.any? { |d| d.product_name == "Ilov3uAuth" }
  dependency = project.new(Xcodeproj::Project::Object::XCSwiftPackageProductDependency)
  dependency.package = core_package
  dependency.product_name = "Ilov3uAuth"
  app.package_product_dependencies << dependency
  build_file = project.new(Xcodeproj::Project::Object::PBXBuildFile)
  build_file.product_ref = dependency
  app.frameworks_build_phase.files << build_file
end

# --- Embed the extensions in the app ----------------------------------------------------------
embed = app.copy_files_build_phases.find { |p| p.name == "Embed Foundation Extensions" } ||
        app.new_copy_files_build_phase("Embed Foundation Extensions").tap do |phase|
          phase.symbol_dst_subfolder_spec = :plug_ins
          phase.dst_path = ""
        end
[widgets, service, content].each do |ext|
  app.add_dependency(ext) unless app.dependencies.any? { |d| d.target == ext }
  next if embed.files_references.include?(ext.product_reference)
  build_file = embed.add_file_reference(ext.product_reference, true)
  build_file.settings = { "ATTRIBUTES" => ["RemoveHeadersOnCopy"] }
end

# --- Signing: one xcconfig chain, no Team ID in the project -----------------------------------------
project.targets.each do |target|
  target.build_configurations.each do |config|
    config.build_settings.delete("DEVELOPMENT_TEAM")
    config.build_settings["CODE_SIGN_STYLE"] = "Automatic"
    # App Debug keeps Capacitor's debug.xcconfig (CAPACITOR_DEBUG), which includes Base.xcconfig.
    config.base_configuration_reference = (target == app && config.name == "Debug" && debug_xcconfig) ? debug_xcconfig : base_xcconfig
  end
end
project.build_configurations.each { |config| config.build_settings.delete("DEVELOPMENT_TEAM") }

SCANNED.each { |group| prune_missing(group) }

project.save
puts "Saved #{project.path}"
project.targets.each do |t|
  puts "#{t.name} (#{t.build_configurations.first.build_settings['PRODUCT_BUNDLE_IDENTIFIER']}): " \
       "#{t.source_build_phase.files.count} sources, #{t.resources_build_phase.files.count} resources"
end

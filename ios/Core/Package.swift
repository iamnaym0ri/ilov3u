// swift-tools-version:5.9
// ilov3u's Rust core for Swift (ENCRYPTION.md §10): Ilov3uCore.xcframework (one dynamic framework,
// built by core/scripts/build-xcframework.sh, git-ignored) and the uniffi bindings over it.
// The App target and all three extensions link the Ilov3uKit product (ios/scripts/targets.rb).
import PackageDescription

let package = Package(
    name: "Core",
    platforms: [.iOS(.v17)],
    products: [
        .library(name: "Ilov3uKit", targets: ["Ilov3uKit"]),
        // Sign in with Apple and passkeys (the app's AuthPlugin): the app links it, the extensions don't.
        .library(name: "Ilov3uAuth", targets: ["Ilov3uAuth"]),
    ],
    targets: [
        .binaryTarget(name: "Ilov3uCore", path: "Ilov3uCore.xcframework"),
        .target(name: "Ilov3uKit", dependencies: ["Ilov3uCore"], path: "Sources/Ilov3uKit"),
        .testTarget(name: "Ilov3uKitTests", dependencies: ["Ilov3uKit"], path: "Tests/Ilov3uKitTests"),
        .target(name: "Ilov3uAuth", path: "Sources/Ilov3uAuth"),
        .testTarget(name: "Ilov3uAuthTests", dependencies: ["Ilov3uAuth"], path: "Tests/Ilov3uAuthTests"),
    ]
)

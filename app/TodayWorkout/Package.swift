// swift-tools-version: 6.0

import PackageDescription

let package = Package(
    name: "TodayWorkout",
    platforms: [
        .iOS(.v17),
        .macOS(.v14),
    ],
    products: [
        // xtool：一個 library product 代表主 App
        .library(name: "TodayWorkout", targets: ["TodayWorkout"]),
    ],
    targets: [
        .target(
            name: "TodayWorkout",
            swiftSettings: [.swiftLanguageMode(.v5)]
        ),
    ],
    swiftLanguageModes: [.v5]
)

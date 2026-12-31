// swift-tools-version: 6.0

import PackageDescription

let package = Package(
    name: "TodayWorkout",
    platforms: [.iOS(.v17)],
    products: [
        // xtool：主 App 和每個 extension 各是一個 library product（對應 xtool.yml）
        .library(name: "TodayWorkout", targets: ["TodayWorkout"]),
        .library(name: "RestWidget", targets: ["RestWidget"]),
    ],
    targets: [
        .target(name: "TodayWorkout", dependencies: ["RestShared"]),
        .target(
            name: "RestWidget",
            dependencies: ["RestShared"],
            // xtool 把 extension 的進入點設成 NSExtensionMain，沒有人引用這裡的 main，
            // 連結器會把整個 widget 丟掉（一啟動就當機、畫面空白），所以要強制保留。
            linkerSettings: [.unsafeFlags(["-Xlinker", "-u", "-Xlinker", "_main"])]
        ),
        .target(name: "RestShared"),
    ]
)

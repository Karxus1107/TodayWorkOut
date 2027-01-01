import Foundation

/// 主畫面小工具一天的內容。app.js 的 widgetDays() 算好文字，App 存檔，RestWidget 讀出來顯示。
public struct TodayMenu: Codable, Sendable {
    public struct Item: Codable, Sendable {
        public var name: String
        public var sets: Int
    }

    public static let widgetKind = "Today"

    /// 當天零點，毫秒
    public var t: Double
    public var kicker: String
    public var title: String
    public var sub: String
    public var foot: String
    public var done: Bool
    public var items: [Item]

    public var date: Date { Date(timeIntervalSince1970: t / 1000) }

    public init(date: Date, kicker: String, title: String, sub: String) {
        t = date.timeIntervalSince1970 * 1000
        self.kicker = kicker
        self.title = title
        self.sub = sub
        foot = ""
        done = false
        items = []
    }

    /// App 和小工具共用的檔案；沒有 App Groups 權限時是 nil。
    /// xtool 安裝時會在 bundle ID 和群組名稱加上同樣的前綴，所以群組要從 bundle ID 推算，不能寫死。
    public static var file: URL? {
        guard var id = Bundle.main.bundleIdentifier else { return nil }
        let widget = ".RestWidget"
        if id.hasSuffix(widget) { id.removeLast(widget.count) }
        return FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: "group.\(id)")?
            .appending(path: "today.json")
    }
}

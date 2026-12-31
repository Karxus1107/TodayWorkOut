import ActivityKit
import Foundation

/// 休息倒數的即時動態：App 送出資料，RestWidget 負責畫面。
public struct RestAttributes: ActivityAttributes {
    public struct ContentState: Codable, Hashable, Sendable {
        public var start: Date
        public var end: Date
        /// 接下來要做的，例如「槓鈴臥推 第 2 組」
        public var next: String

        public init(start: Date, end: Date, next: String) {
            self.start = start
            self.end = end
            self.next = next
        }
    }

    public init() {}
}

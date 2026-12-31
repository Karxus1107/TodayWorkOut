@preconcurrency import ActivityKit // Activity 沒有標成 Sendable
import Foundation
import RestShared

/// 鎖定畫面和靈動島上的休息倒數。
@MainActor
final class LiveRest {
    private typealias State = RestAttributes.ContentState

    private var activity = Activity<RestAttributes>.activities.first // App 被關掉重開時，接手上次留下的
    private var state: State?
    private var expiry: Task<Void, Never>?

    /// 每次網頁儲存都會呼叫，內容沒變就不動作。
    func sync(end: Date, total: Double, next: String) {
        guard end > .now else { stop(); return }
        let new = State(start: end.addingTimeInterval(-max(1, total)), end: end, next: next)
        guard new != state else { return }

        let content = ActivityContent(state: new, staleDate: end)
        if let activity, activity.activityState == .active {
            Task { await activity.update(content) }
        } else {
            stop()
            activity = try? Activity.request(attributes: RestAttributes(), content: content) // 使用者關掉即時動態時會失敗，還有通知可用
        }
        state = new

        // App 在前景時準時收掉；在背景被暫停時，會等回到 App 才執行，期間顯示「休息結束」
        expiry?.cancel()
        expiry = Task { [weak self] in
            try? await Task.sleep(for: .seconds(end.timeIntervalSinceNow))
            if !Task.isCancelled { self?.stop() }
        }
    }

    private func stop() {
        expiry?.cancel()
        state = nil
        guard let old = activity else { return }
        activity = nil
        Task { await old.end(nil, dismissalPolicy: .immediate) }
    }
}

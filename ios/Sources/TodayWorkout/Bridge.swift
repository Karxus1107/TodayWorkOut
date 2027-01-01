import RestShared
import UIKit
import UniformTypeIdentifiers
import UserNotifications
import WebKit
import WidgetKit

/// 載入打包在 App 裡的 web/，並替 app.js 做網頁做不到的事（見 app.js 的 NATIVE）。
final class Bridge: NSObject, WKScriptMessageHandler, WKNavigationDelegate, WKURLSchemeHandler {
    private static let scheme = "todayworkout"
    private static let restID = "rest"

    private let webRoot = Bundle.main.bundleURL.appending(path: "web")
    /// localStorage 可能被 iOS 清掉，所以每次儲存都另存一份在這裡
    private let backup = URL.applicationSupportDirectory.appending(path: "state.json")
    private weak var webView: WKWebView?
    private let liveRest = LiveRest()
    private lazy var health = Health { [weak self] json in
        self?.webView?.evaluateJavaScript("window.nativeHealth?.(\(json))")
    }
    private lazy var autoBackup = AutoBackup { [weak self] json in
        self?.webView?.evaluateJavaScript("window.nativeAutoBackup?.(\(json))")
    }
    private var restEnd = -1.0 // -1：啟動後第一次同步一定要處理

    func makeWebView() -> WKWebView {
        let config = WKWebViewConfiguration()
        config.allowsInlineMediaPlayback = true // 示範影片在頁面裡播，不跳全螢幕
        config.setURLSchemeHandler(self, forURLScheme: Self.scheme) // ES module 不能從 file:// 載入
        config.userContentController.add(self, name: "native")
        if let script = restoreScript() {
            config.userContentController.addUserScript(
                WKUserScript(source: script, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        }

        let view = WKWebView(frame: .zero, configuration: config)
        view.navigationDelegate = self
        view.allowsBackForwardNavigationGestures = true
        view.scrollView.contentInsetAdjustmentBehavior = .never // 安全區由 CSS 處理
        view.isOpaque = false
        view.backgroundColor = UIColor { // 與 styles.css 的 --bg 相同
            $0.userInterfaceStyle == .dark
                ? UIColor(red: 0x0E / 255, green: 0x0F / 255, blue: 0x12 / 255, alpha: 1)
                : UIColor(red: 0xF4 / 255, green: 0xF5 / 255, blue: 0xF7 / 255, alpha: 1)
        }
        view.load(URLRequest(url: URL(string: "\(Self.scheme)://localhost/")!))
        webView = view
        return view
    }

    /// 只在這次啟動的第一次載入還原；「清除所有資料」後的重新載入不能把資料救回來。
    private func restoreScript() -> String? {
        guard let state = try? String(contentsOf: backup, encoding: .utf8),
              let literal = try? JSONEncoder().encode(state) else { return nil }
        return """
        if (!sessionStorage.booted) {
          sessionStorage.booted = '1';
          if (!localStorage.getItem('todayWorkout.v1')) localStorage.setItem('todayWorkout.v1', \(String(decoding: literal, as: UTF8.self)));
        }
        """
    }

    // MARK: 網頁 → 原生

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let body = message.body as? [String: Any] else { return }
        switch body["type"] as? String {
        case "sync":
            if let state = body["state"] as? String {
                writeBackup(state)
                autoBackup.update(state: state, hasRecords: body["hasRecords"] as? Bool ?? false)
            }
            if let days = body["widget"] as? String { updateWidget(days) }
            UIApplication.shared.isIdleTimerDisabled = body["awake"] as? Bool ?? false
            webView?.window?.overrideUserInterfaceStyle =
                switch body["theme"] as? String { case "dark": .dark; case "light": .light; default: .unspecified }
            let rest = body["rest"] as? Double ?? 0
            scheduleRest(endMs: rest, sound: body["sound"] as? Bool ?? true)
            liveRest.sync(end: Date(timeIntervalSince1970: rest / 1000),
                          total: body["restTotal"] as? Double ?? 0, next: body["next"] as? String ?? "")
        case "health":
            health.handle(body)
        case "autoBackup":
            autoBackup.handle(body["op"] as? String ?? "", from: webView?.window?.rootViewController)
        case "haptic":
            UINotificationFeedbackGenerator().notificationOccurred(.success)
        case "share":
            if let name = body["name"] as? String, let text = body["text"] as? String { share(name: name, text: text) }
        default:
            break
        }
    }

    private func writeBackup(_ state: String) {
        do {
            try FileManager.default.createDirectory(at: .applicationSupportDirectory, withIntermediateDirectories: true)
            try Data(state.utf8).write(to: backup, options: .atomic)
        } catch { print("備份失敗：\(error)") }
    }

    /// 每次儲存都會呼叫，內容真的變了才重新整理小工具
    private func updateWidget(_ days: String) {
        guard let file = TodayMenu.file, (try? String(contentsOf: file, encoding: .utf8)) != days else { return }
        do {
            try Data(days.utf8).write(to: file, options: .atomic)
            WidgetCenter.shared.reloadTimelines(ofKind: TodayMenu.widgetKind)
        } catch { print("小工具更新失敗：\(error)") }
    }

    /// 鎖屏或切到別的 App 時網頁計時會停，所以休息結束改由系統通知。
    /// App 在前景時系統不會顯示這則通知，由網頁自己嗶聲。
    private func scheduleRest(endMs: Double, sound: Bool) {
        guard endMs != restEnd else { return }
        restEnd = endMs
        let center = UNUserNotificationCenter.current()
        center.removePendingNotificationRequests(withIdentifiers: [Self.restID])
        center.removeDeliveredNotifications(withIdentifiers: [Self.restID])
        guard endMs > 0 else { return }
        Task {
            let granted = (try? await center.requestAuthorization(options: [.alert, .sound])) ?? false
            let left = endMs / 1000 - Date.now.timeIntervalSince1970
            guard granted, left > 0, endMs == restEnd else { return } // 等待授權時可能已跳過休息
            let content = UNMutableNotificationContent()
            content.title = "休息結束"
            content.body = "準備下一組"
            content.sound = sound ? .default : nil
            try? await center.add(UNNotificationRequest(
                identifier: Self.restID, content: content,
                trigger: UNTimeIntervalNotificationTrigger(timeInterval: left, repeats: false)))
        }
    }

    private func share(name: String, text: String) {
        let file = URL.temporaryDirectory.appending(path: name)
        do { try Data(text.utf8).write(to: file, options: .atomic) } catch { print("匯出失敗：\(error)"); return }
        let sheet = UIActivityViewController(activityItems: [file], applicationActivities: nil)
        // 選了又取消也會呼叫，所以只回報真的完成的那次
        sheet.completionWithItemsHandler = { [weak self] _, completed, _, _ in
            if completed { self?.webView?.evaluateJavaScript("window.nativeShared?.()") }
        }
        sheet.popoverPresentationController?.sourceView = webView // iPad 沒設會閃退
        webView?.window?.rootViewController?.present(sheet, animated: true)
    }

    // MARK: 載入 web/

    func webView(_ webView: WKWebView, start task: any WKURLSchemeTask) {
        guard let url = task.request.url else { return }
        let file = webRoot.appending(path: url.path == "/" || url.path.isEmpty ? "index.html" : url.path)
        guard let data = try? Data(contentsOf: file) else {
            task.didFailWithError(URLError(.fileDoesNotExist))
            return
        }
        let mime = UTType(filenameExtension: file.pathExtension)?.preferredMIMEType ?? "application/octet-stream"
        task.didReceive(HTTPURLResponse(url: url, statusCode: 200, httpVersion: "HTTP/1.1", headerFields: [
            "Content-Type": mime, "Content-Length": "\(data.count)", "Cache-Control": "no-store",
        ])!)
        task.didReceive(data)
        task.didFinish()
    }

    func webView(_ webView: WKWebView, stop task: any WKURLSchemeTask) {}

    /// 記憶體不足時 iOS 會關掉網頁程序，不重新載入就會停在空白畫面
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { webView.reload() }
}

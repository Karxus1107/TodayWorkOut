import UIKit
import UniformTypeIdentifiers

/// 自動備份：使用者選一次資料夾（例如 iCloud 雲碟），之後每次離開 App 就把有變動的紀錄存過去。
/// 檔案格式和「備份全部資料」相同，可以直接從備份還原。
@MainActor
final class AutoBackup: NSObject, UIDocumentPickerDelegate {
    private struct Status: Encodable {
        var folder: String?
        var last = 0.0 // 毫秒
        var failed = false
    }
    private struct Job: Sendable {
        let json: String, bookmark: Data
    }

    private nonisolated static let prefix = "今天練什麼-自動備份-"
    private nonisolated static let keep = 14
    private let defaults = UserDefaults.standard
    private let reply: (String) -> Void // 傳 JSON 給 app.js 的 window.nativeAutoBackup
    private var state = ""
    private var written = ""
    private var hasRecords = false
    private var running = false

    init(reply: @escaping (String) -> Void) {
        self.reply = reply
        super.init()
        NotificationCenter.default.addObserver(
            self, selector: #selector(leavingApp), name: UIApplication.didEnterBackgroundNotification, object: nil)
    }

    /// 網頁每次儲存都會呼叫，這裡只先記住
    func update(state: String, hasRecords: Bool) {
        self.state = state
        self.hasRecords = hasRecords
    }

    func handle(_ op: String, from presenter: UIViewController?) {
        switch op {
        case "choose":
            let picker = UIDocumentPickerViewController(forOpeningContentTypes: [.folder])
            picker.delegate = self
            presenter?.present(picker, animated: true)
        case "now":
            run(force: true)
        case "off":
            for key in ["backupFolder", "backupFolderName", "backupLast", "backupFailed"] { defaults.removeObject(forKey: key) }
            report()
        default:
            report()
        }
    }

    func documentPicker(_ controller: UIDocumentPickerViewController, didPickDocumentsAt urls: [URL]) {
        guard let folder = urls.first else { return }
        let scoped = folder.startAccessingSecurityScopedResource()
        defer { if scoped { folder.stopAccessingSecurityScopedResource() } }
        do {
            defaults.set(try folder.bookmarkData(), forKey: "backupFolder")
            let name = try? folder.resourceValues(forKeys: [.localizedNameKey]).localizedName
            defaults.set(name ?? folder.lastPathComponent, forKey: "backupFolderName")
            defaults.removeObject(forKey: "backupLast")
            run(force: true)
        } catch {
            print("記不住備份資料夾：\(error)")
            defaults.set(true, forKey: "backupFailed")
            report()
        }
    }

    @objc private func leavingApp() { run(force: false) }

    private func run(force: Bool) {
        guard let bookmark = defaults.data(forKey: "backupFolder"), !running else { return }
        // 沒有紀錄就不存，清除所有資料後才不會用空的備份蓋掉舊的
        guard hasRecords, force || state != written else { return report() }
        let snapshot = state
        let exported = Date.now.formatted(.iso8601)
        let job = Job(json: #"{"app":"todayWorkout","exported":"\#(exported)","data":\#(snapshot)}"#, bookmark: bookmark)
        running = true
        // 離開 App 後系統只給幾秒，先要求把這次寫完
        let task = UIApplication.shared.beginBackgroundTask()
        Task {
            do {
                let renewed = try await Task.detached { try Self.write(job) }.value
                // 寫入途中可能關掉了自動備份或換了資料夾
                if defaults.data(forKey: "backupFolder") == bookmark {
                    if let renewed { defaults.set(renewed, forKey: "backupFolder") }
                    defaults.set(Date.now.timeIntervalSince1970 * 1000, forKey: "backupLast")
                    defaults.set(false, forKey: "backupFailed")
                    written = snapshot
                }
            } catch {
                print("自動備份失敗：\(error)")
                if defaults.data(forKey: "backupFolder") == bookmark { defaults.set(true, forKey: "backupFailed") }
            }
            running = false
            report()
            UIApplication.shared.endBackgroundTask(task)
        }
    }

    /// 一天一個檔案，只留最近 14 個。回傳更新過的書籤（沒過期就是 nil）。
    private nonisolated static func write(_ job: Job) throws -> Data? {
        var stale = false
        let folder = try URL(resolvingBookmarkData: job.bookmark, bookmarkDataIsStale: &stale)
        guard folder.startAccessingSecurityScopedResource() else { throw CocoaError(.fileWriteNoPermission) }
        defer { folder.stopAccessingSecurityScopedResource() }
        // 資料夾被刪掉時，書籤會跟著指到垃圾桶
        guard !folder.pathComponents.contains(".Trash") else { throw CocoaError(.fileNoSuchFile) }

        let day = Calendar.current.dateComponents([.year, .month, .day], from: .now)
        let name = prefix + String(format: "%04d%02d%02d", day.year ?? 0, day.month ?? 0, day.day ?? 0) + ".json"
        var coordination: NSError?
        var result = Result<Void, any Error>.success(())
        NSFileCoordinator().coordinate(
            writingItemAt: folder.appending(path: name), options: .forReplacing, error: &coordination
        ) { url in
            result = Result { try Data(job.json.utf8).write(to: url, options: .atomic) }
        }
        if let coordination { throw coordination }
        try result.get()

        // 只刪自己存的舊檔，資料夾裡的其他檔案不動
        let files = (try? FileManager.default.contentsOfDirectory(at: folder, includingPropertiesForKeys: nil)) ?? []
        let mine = files.filter { $0.lastPathComponent.hasPrefix(prefix) && $0.pathExtension == "json" }
            .sorted { $0.lastPathComponent < $1.lastPathComponent }
        for old in mine.dropLast(keep) { try? FileManager.default.removeItem(at: old) }
        return stale ? try? folder.bookmarkData() : nil
    }

    private func report() {
        let status = Status(
            folder: defaults.string(forKey: "backupFolderName"), last: defaults.double(forKey: "backupLast"),
            failed: defaults.bool(forKey: "backupFailed"))
        if let data = try? JSONEncoder().encode(status) { reply(String(decoding: data, as: UTF8.self)) }
    }
}

import Foundation
import Observation

/// 本機資料：整份存成 Application Support/store.json（取代 SwiftData，xtool 不支援 SwiftData）。
/// 介面刻意長得像 ModelContext（insert / delete / save），View 的呼叫幾乎不用改。
@Observable
final class Store {
    static let shared = Store()

    var exercises: [Exercise] = []
    var routines: [Routine] = []
    var sessions: [WorkoutSession] = []
    /// 沒有存檔 = 第一次開 App，需要 seed
    private(set) var isNew = true

    // ponytail: 上線後新增的欄位必須是 Optional；缺 key 的非 Optional 欄位會讓整份檔 decode 失敗（被當壞檔備份）。
    private struct Snapshot: Codable {
        var exercises: [Exercise]
        var routines: [Routine]
        var sessions: [WorkoutSession]
    }

    private static var fileURL: URL {
        let dir = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
        try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        return dir.appendingPathComponent("store.json")
    }

    // MARK: 讀寫

    func load() {
        let url = Self.fileURL
        guard FileManager.default.fileExists(atPath: url.path) else { return }
        do {
            let snap = try JSONDecoder().decode(Snapshot.self, from: Data(contentsOf: url))
            exercises = snap.exercises
            routines = snap.routines
            sessions = snap.sessions
            for r in routines { r.relink() }
            for s in sessions { s.relink() }
            isNew = false
        } catch {
            // 壞檔不覆寫：改名備份，之後當新使用者重建
            let backup = url.deletingLastPathComponent()
                .appendingPathComponent("store-corrupt-\(Int(Date().timeIntervalSince1970)).json")
            try? FileManager.default.moveItem(at: url, to: backup)
        }
    }

    func save() throws {
        let data = try JSONEncoder().encode(Snapshot(exercises: exercises, routines: routines, sessions: sessions))
        try data.write(to: Self.fileURL, options: .atomic)
        isNew = false
    }

    // MARK: 查詢（取代 @Query）

    var sessionsNewestFirst: [WorkoutSession] { sessions.sorted { $0.startedAt > $1.startedAt } }
    var sessionsOldestFirst: [WorkoutSession] { sessions.sorted { $0.startedAt < $1.startedAt } }

    // ponytail: 線性查找，動作約百個夠用；變大再建字典。
    func exercise(id: UUID) -> Exercise? { exercises.first { $0.id == id } }

    // MARK: 新增／刪除（子物件透過 add 掛到父物件；刪父物件即連帶刪除）

    func insert(_ e: Exercise) { exercises.append(e) }
    func insert(_ r: Routine) { routines.append(r) }
    func insert(_ s: WorkoutSession) { sessions.append(s) }

    /// 刪動作：菜單與紀錄用 id 找不到動作即視為空（等同原本的 nullify）
    func delete(_ e: Exercise) { exercises.removeAll { $0.id == e.id } }
    func delete(_ r: Routine) { routines.removeAll { $0.id == r.id } }
    func delete(_ s: WorkoutSession) { sessions.removeAll { $0.id == s.id } }
    func delete(_ d: DayPlan) { d.routine?.days.removeAll { $0.id == d.id } }
    func delete(_ i: PlanItem) { i.dayPlan?.items.removeAll { $0.id == i.id } }
}

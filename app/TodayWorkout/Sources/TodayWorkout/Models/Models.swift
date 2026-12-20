import Foundation
import Observation

/// 以 id 判斷相等，原本由 SwiftData 提供的 Identifiable / Hashable。
protocol Entity: AnyObject, Identifiable, Hashable where ID == UUID {}
extension Entity {
    static func == (a: Self, b: Self) -> Bool { a.id == b.id }
    func hash(into hasher: inout Hasher) { hasher.combine(id) }
}

/// 動作（內建或自訂）
@Observable
final class Exercise: Entity, Codable {
    var id: UUID
    var key: String
    var name: String
    var englishName: String
    var partRaw: String
    var secondary: String
    var equipmentRaw: String
    var steps: [String]
    var mistakes: [String]
    var isCustom: Bool
    var isFavorite: Bool
    var createdAt: Date

    // ponytail: 反向關係用掃描，動作約百個、課表很小；變大再建索引。
    var planItems: [PlanItem] { Store.shared.routines.flatMap(\.days).flatMap(\.items).filter { $0.exerciseID == id } }
    var setRecords: [SetRecord] { Store.shared.sessions.flatMap(\.sets).filter { $0.exerciseID == id } }

    enum CodingKeys: String, CodingKey {
        case _id = "id", _key = "key", _name = "name", _englishName = "englishName", _partRaw = "partRaw"
        case _secondary = "secondary", _equipmentRaw = "equipmentRaw", _steps = "steps", _mistakes = "mistakes"
        case _isCustom = "isCustom", _isFavorite = "isFavorite", _createdAt = "createdAt"
    }

    init(key: String, name: String, englishName: String, part: BodyPart, secondary: String,
         equipment: Equipment, steps: [String], mistakes: [String], isCustom: Bool = false) {
        self.id = UUID()
        self.key = key
        self.name = name
        self.englishName = englishName
        self.partRaw = part.rawValue
        self.secondary = secondary
        self.equipmentRaw = equipment.rawValue
        self.steps = steps
        self.mistakes = mistakes
        self.isCustom = isCustom
        self.isFavorite = false
        self.createdAt = .now
    }

    var part: BodyPart { BodyPart(rawValue: partRaw) ?? .core }
    /// 內建動作照動作庫順序，自訂動作排在後面
    var sortIndex: Int { ExerciseCatalog.order[key] ?? 100_000 }
    var equipment: Equipment { Equipment(rawValue: equipmentRaw) ?? .bodyweight }

    var tagLine: String {
        "\(equipment.rawValue)・\(part.rawValue)" + (secondary.isEmpty ? "" : "、\(secondary)")
    }

    var partsLine: String {
        secondary.isEmpty ? part.rawValue : "\(part.rawValue)・\(secondary)"
    }

    /// 動作圖解：第一版用 SF Symbols 示意，之後可換成真實圖片。
    var symbol: String {
        switch equipment {
        case .barbell: "figure.strengthtraining.traditional"
        case .dumbbell: "dumbbell.fill"
        case .machine, .cable: "figure.strengthtraining.functional"
        case .bodyweight: part == .core ? "figure.core.training" : "figure.cross.training"
        }
    }
}

/// 課表：包含多個菜單（Day 1、Day 2…）
@Observable
final class Routine: Entity, Codable {
    var id: UUID
    var name: String
    var subtitle: String
    var sourceRaw: String
    var isActive: Bool
    /// 輪替指標：下一次要練第幾天
    var nextDayIndex: Int
    var createdAt: Date
    /// 內建課表的一週練幾天（2–6）；0 代表使用者自己建立的課表
    var programDays: Int = 0
    /// 目前套用的推薦組合：builtin（內建菜單）或 auto（依目標安排）；空字串視為 builtin
    var comboKey: String = ""

    var days: [DayPlan] = []

    enum CodingKeys: String, CodingKey {
        case _id = "id", _name = "name", _subtitle = "subtitle", _sourceRaw = "sourceRaw", _isActive = "isActive"
        case _nextDayIndex = "nextDayIndex", _createdAt = "createdAt", _programDays = "programDays", _comboKey = "comboKey"
        case _days = "days"
    }

    func add(_ day: DayPlan) { day.routine = self; days.append(day) }
    func relink() { for d in days { d.routine = self; d.relink() } }

    init(name: String, subtitle: String, source: RoutineSource, isActive: Bool) {
        self.id = UUID()
        self.name = name
        self.subtitle = subtitle
        self.sourceRaw = source.rawValue
        self.isActive = isActive
        self.nextDayIndex = 0
        self.createdAt = .now
    }

    var source: RoutineSource { RoutineSource(rawValue: sourceRaw) ?? .mine }
    var sortedDays: [DayPlan] { days.sorted { $0.order < $1.order } }

    var nextDay: DayPlan? {
        let d = sortedDays
        guard !d.isEmpty else { return nil }
        return d[((nextDayIndex % d.count) + d.count) % d.count]
    }
}

/// 一天的菜單
@Observable
final class DayPlan: Entity, Codable {
    var id: UUID
    var name: String
    var parts: String
    var order: Int
    /// 排在星期幾（1 = 週一 … 7 = 週日）；空陣列代表依順序輪替
    var weekdays: [Int]
    @ObservationIgnored fileprivate(set) weak var routine: Routine?
    var items: [PlanItem] = []

    enum CodingKeys: String, CodingKey {
        case _id = "id", _name = "name", _parts = "parts", _order = "order", _weekdays = "weekdays", _items = "items"
    }

    func add(_ item: PlanItem) { item.dayPlan = self; items.append(item) }
    func relink() { for i in items { i.dayPlan = self } }

    init(name: String, parts: String, order: Int, weekdays: [Int] = []) {
        self.id = UUID()
        self.name = name
        self.parts = parts
        self.order = order
        self.weekdays = weekdays
    }

    var sortedItems: [PlanItem] { items.sorted { $0.order < $1.order } }
    var totalSets: Int { items.reduce(0) { $0 + $1.sets } }

    var countLine: String { "\(items.count) 個動作・\(totalSets) 組" }

    var preview: String {
        let names = sortedItems.compactMap { $0.exercise?.name }
        let head = names.prefix(3).joined(separator: "、")
        return names.count > 3 ? head + "…" : head
    }

    /// 預估時間：每組約 45 秒＋休息
    var estimatedMinutes: Int {
        let seconds = items.reduce(0) { $0 + $1.sets * (45 + $1.restSeconds) }
        return max(5, Int((Double(seconds) / 60 / 5).rounded()) * 5)
    }

    var weekdayText: String {
        guard !weekdays.isEmpty else { return "依順序輪替" }
        return "每週" + weekdays.sorted().map { Fmt.weekdayLabels[$0 - 1] }.joined(separator: "、")
    }
}

/// 菜單中的一個動作
@Observable
final class PlanItem: Entity, Codable {
    var id: UUID
    var order: Int
    var sets: Int
    var repMin: Int
    var repMax: Int
    var restSeconds: Int
    var exerciseID: UUID?
    @ObservationIgnored fileprivate(set) weak var dayPlan: DayPlan?

    enum CodingKeys: String, CodingKey {
        case _id = "id", _order = "order", _sets = "sets", _repMin = "repMin", _repMax = "repMax"
        case _restSeconds = "restSeconds", _exerciseID = "exerciseID"
    }

    /// 動作被刪除後查不到 → nil（等同原本的 nullify）
    var exercise: Exercise? {
        get { exerciseID.flatMap { Store.shared.exercise(id: $0) } }
        set { exerciseID = newValue?.id }
    }

    init(order: Int, sets: Int, repMin: Int, repMax: Int, restSeconds: Int) {
        self.id = UUID()
        self.order = order
        self.sets = sets
        self.repMin = repMin
        self.repMax = repMax
        self.restSeconds = restSeconds
    }

    var repText: String { repMin == repMax ? "\(repMin)" : "\(repMin)–\(repMax)" }
    var planText: String { "\(sets) 組 × \(repText) 下" }
}

/// 一次訓練紀錄
@Observable
final class WorkoutSession: Entity, Codable {
    var id: UUID
    var title: String
    var parts: String
    var routineName: String
    var dayPlanID: UUID?
    var startedAt: Date
    var endedAt: Date
    var note: String
    var feelingRaw: String?

    var sets: [SetRecord] = []

    enum CodingKeys: String, CodingKey {
        case _id = "id", _title = "title", _parts = "parts", _routineName = "routineName", _dayPlanID = "dayPlanID"
        case _startedAt = "startedAt", _endedAt = "endedAt", _note = "note", _feelingRaw = "feelingRaw", _sets = "sets"
    }

    func add(_ r: SetRecord) { r.session = self; sets.append(r) }
    func relink() { for r in sets { r.session = self } }

    init(title: String, parts: String, routineName: String, dayPlanID: UUID?, startedAt: Date, endedAt: Date) {
        self.id = UUID()
        self.title = title
        self.parts = parts
        self.routineName = routineName
        self.dayPlanID = dayPlanID
        self.startedAt = startedAt
        self.endedAt = endedAt
        self.note = ""
    }

    var duration: TimeInterval { endedAt.timeIntervalSince(startedAt) }
    var doneSets: [SetRecord] { sets.filter(\.isDone) }
    var volumeKg: Double { doneSets.reduce(0) { $0 + $1.weightKg * Double($1.reps) } }

    var feeling: Feeling? {
        get { feelingRaw.flatMap(Feeling.init(rawValue:)) }
        set { feelingRaw = newValue?.rawValue }
    }

    /// 依動作分組（照訓練順序）
    var groups: [(name: String, sets: [SetRecord])] {
        let sorted = sets.sorted { ($0.exerciseOrder, $0.setIndex) < ($1.exerciseOrder, $1.setIndex) }
        var result: [(name: String, sets: [SetRecord])] = []
        for s in sorted {
            if let last = result.last, last.sets.first?.exerciseOrder == s.exerciseOrder {
                result[result.count - 1].sets.append(s)
            } else {
                result.append((s.exerciseName, [s]))
            }
        }
        return result
    }
}

/// 一組的紀錄
@Observable
final class SetRecord: Entity, Codable {
    var id: UUID
    var exerciseName: String
    var exerciseOrder: Int
    var setIndex: Int
    var weightKg: Double
    var reps: Int
    var isDone: Bool
    var note: String
    var exerciseID: UUID?
    @ObservationIgnored fileprivate(set) weak var session: WorkoutSession?

    enum CodingKeys: String, CodingKey {
        case _id = "id", _exerciseName = "exerciseName", _exerciseOrder = "exerciseOrder", _setIndex = "setIndex"
        case _weightKg = "weightKg", _reps = "reps", _isDone = "isDone", _note = "note", _exerciseID = "exerciseID"
    }

    var exercise: Exercise? {
        get { exerciseID.flatMap { Store.shared.exercise(id: $0) } }
        set { exerciseID = newValue?.id }
    }

    init(exerciseName: String, exerciseOrder: Int, setIndex: Int, weightKg: Double, reps: Int, isDone: Bool, note: String) {
        self.id = UUID()
        self.exerciseName = exerciseName
        self.exerciseOrder = exerciseOrder
        self.setIndex = setIndex
        self.weightKg = weightKg
        self.reps = reps
        self.isDone = isDone
        self.note = note
    }
}

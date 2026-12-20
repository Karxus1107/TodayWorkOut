import Foundation
import SwiftData

/// App 自動安排課表：依目標、經驗、每週天數、每次時間與器材產生分化課表。
enum AutoPlanner {
    enum Slot { case chest, back, shoulders, quads, hams, calves, triceps, biceps, core }

    private struct DayTemplate {
        let name: String
        let parts: String
        let slots: [Slot]
        let variant: Int
    }

    private static let quads: Set<String> = ["hack_squat", "leg_press", "back_squat", "front_squat", "goblet_squat",
                                             "bulgarian_split_squat", "walking_lunge", "leg_extension", "bw_squat",
                                             "step_up", "smith_squat", "hip_abduction"]
    private static let hams: Set<String> = ["rdl", "db_rdl", "seated_leg_curl", "lying_leg_curl", "hip_thrust",
                                            "glute_bridge", "cable_kickback"]
    private static let calves: Set<String> = ["standing_calf_raise", "seated_calf_raise", "single_leg_calf_raise"]
    private static let tricepsExtra: Set<String> = ["close_grip_bench", "diamond_push_up", "bench_dip"]

    static func slot(of e: Exercise) -> Slot {
        switch e.part {
        case .chest: return .chest
        case .back: return .back
        case .shoulders: return .shoulders
        case .core: return .core
        case .arms:
            return (e.name.contains("三頭") || tricepsExtra.contains(e.key)) ? .triceps : .biceps
        case .legs:
            if calves.contains(e.key) { return .calves }
            if hams.contains(e.key) { return .hams }
            return .quads
        }
    }

    private static let fullA: [Slot] = [.quads, .chest, .back, .shoulders, .hams, .biceps, .triceps]
    private static let fullB: [Slot] = [.hams, .back, .chest, .shoulders, .quads, .triceps, .core]
    private static let fullC: [Slot] = [.quads, .chest, .back, .hams, .shoulders, .biceps, .core]
    private static let upper: [Slot] = [.chest, .back, .shoulders, .chest, .back, .biceps, .triceps]
    private static let lower: [Slot] = [.quads, .hams, .quads, .hams, .calves, .core, .quads]
    private static let push: [Slot] = [.chest, .chest, .shoulders, .shoulders, .chest, .triceps, .triceps]
    private static let pull: [Slot] = [.back, .back, .back, .shoulders, .back, .biceps, .biceps]
    private static let legDay: [Slot] = [.quads, .hams, .quads, .hams, .quads, .calves, .core]

    private static func templates(days: Int, level: Level) -> (split: String, days: [DayTemplate]) {
        let fA = DayTemplate(name: "全身 A", parts: "全身", slots: fullA, variant: 0)
        let fB = DayTemplate(name: "全身 B", parts: "全身", slots: fullB, variant: 1)
        let fC = DayTemplate(name: "全身 C", parts: "全身", slots: fullC, variant: 2)
        func up(_ v: Int, _ s: String) -> DayTemplate { DayTemplate(name: "上半身 \(s)", parts: "胸・背・肩・手臂", slots: upper, variant: v) }
        func low(_ v: Int, _ s: String) -> DayTemplate { DayTemplate(name: "下半身 \(s)", parts: "股四頭・腿後側・臀", slots: lower, variant: v) }
        func pu(_ v: Int, _ s: String) -> DayTemplate { DayTemplate(name: "推日\(s)", parts: "胸・肩・三頭", slots: push, variant: v) }
        func pl(_ v: Int, _ s: String) -> DayTemplate { DayTemplate(name: "拉日\(s)", parts: "背・二頭", slots: pull, variant: v) }
        func lg(_ v: Int, _ s: String) -> DayTemplate { DayTemplate(name: "腿日\(s)", parts: "腿・臀・小腿", slots: legDay, variant: v) }

        switch days {
        case ...2: return ("全身", [fA, fB])
        case 3: return level == .beginner ? ("全身", [fA, fB, fC]) : ("推拉腿", [pu(0, ""), pl(0, ""), lg(0, "")])
        case 4: return ("上下半身", [up(0, "A"), low(0, "A"), up(1, "B"), low(1, "B")])
        case 5: return ("推拉腿＋上下半身", [pu(0, ""), pl(0, ""), lg(0, ""), up(1, ""), low(1, "")])
        default: return ("推拉腿 ×2", [pu(0, " A"), pl(0, " A"), lg(0, " A"), pu(1, " B"), pl(1, " B"), lg(1, " B")])
        }
    }

    private static func weekdays(for days: Int) -> [[Int]] {
        switch days {
        case ...2: return [[1], [4]]
        case 3: return [[1], [3], [5]]
        case 4: return [[1], [2], [4], [5]]
        case 5: return [[1], [2], [3], [5], [6]]
        default: return [[1], [2], [3], [4], [5], [6]]
        }
    }

    private static func exerciseCount(minutes: Int) -> Int {
        switch minutes {
        case ..<40: return 4
        case ..<55: return 5
        default: return 7
        }
    }

    /// 依目標決定組數、次數、休息；index 0、1 視為主要複合動作。
    private static func prescription(goal: Goal, level: Level, index: Int) -> (sets: Int, min: Int, max: Int, rest: Int) {
        let main = index < 2
        var p: (sets: Int, min: Int, max: Int, rest: Int)
        switch goal {
        case .muscle: p = (3, 8, 12, main ? 120 : 90)
        case .cut: p = (3, 12, 15, 60)
        case .strength: p = main ? (4, 4, 6, 180) : (3, 6, 10, 120)
        case .fit: p = (2, 10, 15, 60)
        }
        if level == .beginner { p.sets = max(2, p.sets - 1) }
        if level == .advanced && main { p.sets += 1 }
        return p
    }

    /// 依目標、經驗、時間與器材安排一週 n 練（只產生內容，套用時才放進我的課表）
    static func combo(days n: Int, prefs: Prefs, context: ModelContext) -> Combo {
        let pool = ((try? context.fetch(FetchDescriptor<Exercise>())) ?? [])
            .filter { !$0.isCustom && prefs.equipment.allowed.contains($0.equipment) }
            .sorted { (ExerciseCatalog.order[$0.key] ?? 999) < (ExerciseCatalog.order[$1.key] ?? 999) }

        var bySlot: [Slot: [Exercise]] = [:]
        for e in pool { bySlot[slot(of: e), default: []].append(e) }

        let plan = templates(days: n, level: prefs.level)
        let wds = weekdays(for: n)
        let count = exerciseCount(minutes: prefs.minutes)

        var days: [ComboDay] = []
        for (i, t) in plan.days.enumerated() {
            var used = Set<String>()
            var items: [BuiltInPrograms.Item] = []
            for s in t.slots {
                guard items.count < count else { break }
                let candidates = bySlot[s] ?? []
                guard !candidates.isEmpty else { continue }
                var pick: Exercise?
                for k in 0..<candidates.count {
                    let c = candidates[(t.variant + k) % candidates.count]
                    if !used.contains(c.key) { pick = c; break }
                }
                guard let ex = pick else { continue }
                used.insert(ex.key)
                let p = prescription(goal: prefs.goal, level: prefs.level, index: items.count)
                items.append(BuiltInPrograms.Item(key: ex.key, sets: p.sets, min: p.min, max: p.max, rest: p.rest))
            }
            days.append(ComboDay(name: t.name, parts: t.parts, weekdays: wds[safe: i] ?? [], items: items))
        }

        return Combo(
            kind: .auto,
            daysPerWeek: min(max(n, BuiltInPrograms.range.lowerBound), BuiltInPrograms.range.upperBound),
            title: "依你的目標安排・\(plan.split)",
            name: "\(plan.split)・一週 \(plan.days.count) 練",
            subtitle: "依你的目標「\(prefs.goal.title)」、每次 \(prefs.minutes) 分鐘、\(prefs.equipment.title)安排",
            days: days
        )
    }
}

// MARK: - App 推薦的組合與菜單庫

/// 推薦組合裡的一天
struct ComboDay {
    let name: String
    let parts: String
    var weekdays: [Int] = []
    let items: [BuiltInPrograms.Item]
}

/// App 推薦的組合：一週 n 練的整份課表，套用後放進「我的課表」
struct Combo: Identifiable {
    enum Kind: String { case builtin, auto }

    let kind: Kind
    let daysPerWeek: Int
    let title: String
    let name: String
    let subtitle: String
    let days: [ComboDay]

    var id: String { "\(kind.rawValue)-\(daysPerWeek)" }
    /// 例如「推日、拉日、腿日、上半身」
    var summary: String { days.map { BuiltInPrograms.shortName($0.name) }.joined(separator: "、") }
}

/// 從菜單庫挑的一天：預設或自建
enum MenuChoice {
    case preset(BuiltInPrograms.Day)
    case custom(DayPlan)

    var name: String {
        switch self {
        case .preset(let d): d.name
        case .custom(let d): d.name
        }
    }
}

enum Combos {
    struct ItemSpec {
        let sets: Int
        let min: Int
        let max: Int
        let rest: Int
        let exercise: Exercise?
    }

    static func builtin(_ n: Int) -> Combo {
        let p = BuiltInPrograms.program(n)
        return Combo(kind: .builtin, daysPerWeek: p.daysPerWeek, title: "內建菜單・\(p.name)", name: p.name, subtitle: p.subtitle,
                     days: p.days.map { ComboDay(name: $0.name, parts: $0.parts, items: $0.items) })
    }

    static func make(_ kind: Combo.Kind, days n: Int, prefs: Prefs, context: ModelContext) -> Combo {
        kind == .auto ? AutoPlanner.combo(days: n, prefs: prefs, context: context) : builtin(n)
    }

    /// 一週 n 練可以挑的組合
    static func all(days n: Int, prefs: Prefs, context: ModelContext) -> [Combo] {
        [builtin(n), AutoPlanner.combo(days: n, prefs: prefs, context: context)]
    }

    static func builtinExercises(_ context: ModelContext) -> [String: Exercise] {
        var byKey: [String: Exercise] = [:]
        for e in (try? context.fetch(FetchDescriptor<Exercise>())) ?? [] where !e.isCustom { byKey[e.key] = e }
        return byKey
    }

    private static func routines(_ context: ModelContext) -> [Routine] {
        (try? context.fetch(FetchDescriptor<Routine>())) ?? []
    }

    /// 我的課表（沒有就建一份）
    static func mine(_ context: ModelContext) -> Routine {
        if let r = routines(context).first(where: { $0.source == .mine }) { return r }
        let r = Routine(name: "我的課表", subtitle: "依順序輪替，練完自動換下一天", source: .mine, isActive: false)
        context.insert(r)
        return r
    }

    /// 菜單庫：自建單日菜單存在一份 source 為 library 的課表裡，不會被拿來輪替
    static func library(_ context: ModelContext) -> Routine {
        if let r = routines(context).first(where: { $0.source == .library }) { return r }
        let r = Routine(name: "菜單庫", subtitle: "自建單日菜單", source: .library, isActive: false)
        context.insert(r)
        return r
    }

    /// 只讓這份課表成為使用中
    static func activate(_ routine: Routine, context: ModelContext) {
        for r in routines(context) { r.isActive = (r.id == routine.id) }
        routine.isActive = true
    }

    static func nextOrder(_ routine: Routine) -> Int { (routine.days.map(\.order).max() ?? -1) + 1 }

    @discardableResult
    static func insertDay(name: String, parts: String, weekdays: [Int] = [], order: Int,
                          into routine: Routine, items: [ItemSpec], context: ModelContext) -> DayPlan {
        let day = DayPlan(name: name, parts: parts, order: order, weekdays: weekdays)
        context.insert(day)
        day.routine = routine
        for (j, it) in items.enumerated() {
            let item = PlanItem(order: j, sets: it.sets, repMin: it.min, repMax: it.max, restSeconds: it.rest)
            context.insert(item)
            item.exercise = it.exercise
            item.dayPlan = day
        }
        return day
    }

    static func specs(_ items: [BuiltInPrograms.Item], _ byKey: [String: Exercise]) -> [ItemSpec] {
        items.map { ItemSpec(sets: $0.sets, min: $0.min, max: $0.max, rest: $0.rest, exercise: byKey[$0.key]) }
    }

    static func specs(_ day: DayPlan) -> [ItemSpec] {
        day.sortedItems.map { ItemSpec(sets: $0.sets, min: $0.repMin, max: $0.repMax, rest: $0.restSeconds, exercise: $0.exercise) }
    }

    /// 套用組合：課表每天的菜單換成這組，從第 1 天開始。訓練紀錄不受影響。
    static func apply(_ combo: Combo, to routine: Routine, context: ModelContext) {
        let byKey = builtinExercises(context)
        let old = routine.days
        routine.days.removeAll()
        for d in old { context.delete(d) }

        routine.name = combo.name
        routine.subtitle = combo.subtitle
        routine.programDays = combo.daysPerWeek
        routine.comboKey = combo.kind.rawValue
        routine.nextDayIndex = 0

        for (i, d) in combo.days.enumerated() {
            insertDay(name: d.name, parts: d.parts, weekdays: d.weekdays, order: i, into: routine,
                      items: specs(d.items, byKey), context: context)
        }
    }

    /// 把課表目前每天的菜單複製到菜單庫
    static func backup(_ routine: Routine, context: ModelContext) {
        let lib = library(context)
        var order = nextOrder(lib)
        for d in routine.sortedDays {
            insertDay(name: d.name, parts: d.parts, order: order, into: lib, items: specs(d), context: context)
            order += 1
        }
    }

    /// 把菜單庫的一天複製成我的課表的最後一天；回傳加入後我的課表共幾天
    @discardableResult
    static func addToMine(_ choice: MenuChoice, context: ModelContext) -> Int {
        let r = mine(context)
        let order = nextOrder(r)
        switch choice {
        case .preset(let d):
            insertDay(name: d.name, parts: d.parts, order: order, into: r, items: specs(d.items, builtinExercises(context)), context: context)
        case .custom(let d):
            insertDay(name: d.name, parts: d.parts, order: order, into: r, items: specs(d), context: context)
        }
        if !routines(context).contains(where: { $0.isActive && !$0.days.isEmpty }) { activate(r, context: context) }
        try? context.save()
        return order + 1
    }

    /// 在菜單庫新增一份自建單日菜單
    static func newLibraryMenu(context: ModelContext) -> DayPlan {
        let lib = library(context)
        let day = insertDay(name: "新菜單", parts: "", order: nextOrder(lib), into: lib, items: [], context: context)
        try? context.save()
        return day
    }

    /// 把預設菜單複製到菜單庫，之後可以自己改
    static func copyToLibrary(preset d: BuiltInPrograms.Day, context: ModelContext) -> DayPlan {
        let lib = library(context)
        let day = insertDay(name: d.name, parts: d.parts, order: nextOrder(lib), into: lib,
                            items: specs(d.items, builtinExercises(context)), context: context)
        try? context.save()
        return day
    }

    /// 把我的課表的一天存到菜單庫；replacing 有值時改成更新那一份
    static func saveToLibrary(_ day: DayPlan, replacing target: DayPlan? = nil, context: ModelContext) {
        if let target {
            let old = target.items
            target.items.removeAll()
            for it in old { context.delete(it) }
            target.parts = day.parts
            for (j, it) in specs(day).enumerated() {
                let item = PlanItem(order: j, sets: it.sets, repMin: it.min, repMax: it.max, restSeconds: it.rest)
                context.insert(item)
                item.exercise = it.exercise
                item.dayPlan = target
            }
        } else {
            let lib = library(context)
            insertDay(name: day.name, parts: day.parts, order: nextOrder(lib), into: lib, items: specs(day), context: context)
        }
        try? context.save()
    }
}

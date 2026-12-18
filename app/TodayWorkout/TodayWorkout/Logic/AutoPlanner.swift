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

    static func regenerate(context: ModelContext, prefs: Prefs = .current) {
        let routines = (try? context.fetch(FetchDescriptor<Routine>())) ?? []
        let old = routines.filter { $0.source == .auto }
        let wasActive = old.contains { $0.isActive }
        for r in old { context.delete(r) }

        let pool = ((try? context.fetch(FetchDescriptor<Exercise>())) ?? [])
            .filter { !$0.isCustom && prefs.equipment.allowed.contains($0.equipment) }
            .sorted { (ExerciseCatalog.order[$0.key] ?? 999) < (ExerciseCatalog.order[$1.key] ?? 999) }

        var bySlot: [Slot: [Exercise]] = [:]
        for e in pool { bySlot[slot(of: e), default: []].append(e) }

        let plan = templates(days: prefs.days, level: prefs.level)
        let wds = weekdays(for: prefs.days)
        let count = exerciseCount(minutes: prefs.minutes)

        let routine = Routine(
            name: "\(plan.split)・一週 \(plan.days.count) 練",
            subtitle: "依你的目標「\(prefs.goal.title)」、每次 \(prefs.minutes) 分鐘、\(prefs.equipment.title)安排",
            source: .auto,
            isActive: wasActive
        )
        context.insert(routine)

        for (i, t) in plan.days.enumerated() {
            let day = DayPlan(name: t.name, parts: t.parts, order: i, weekdays: wds[safe: i] ?? [])
            context.insert(day)
            day.routine = routine

            var used = Set<String>()
            var order = 0
            for s in t.slots {
                guard order < count else { break }
                let candidates = bySlot[s] ?? []
                guard !candidates.isEmpty else { continue }
                var pick: Exercise?
                for k in 0..<candidates.count {
                    let c = candidates[(t.variant + k) % candidates.count]
                    if !used.contains(c.key) { pick = c; break }
                }
                guard let ex = pick else { continue }
                used.insert(ex.key)
                let p = prescription(goal: prefs.goal, level: prefs.level, index: order)
                let item = PlanItem(order: order, sets: p.sets, repMin: p.min, repMax: p.max, restSeconds: p.rest)
                context.insert(item)
                item.exercise = ex
                item.dayPlan = day
                order += 1
            }
        }

        // 若沒有任何可用的「我的課表」，就改用推薦課表
        let hasMine = routines.contains { $0.source == .mine && $0.isActive && !$0.days.isEmpty }
        if !hasMine { routine.isActive = true }
        try? context.save()
    }
}

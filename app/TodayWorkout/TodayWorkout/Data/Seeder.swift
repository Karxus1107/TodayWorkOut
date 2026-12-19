import Foundation
import SwiftData

enum Seeder {
    private static let migrationKey = "builtinProgramsV1"

    /// 第一次開 App：建立動作庫、內建課表（依每週天數，預設一週 4 練）、以及 App 自動安排的推薦課表。
    static func seedIfNeeded(context: ModelContext) {
        let count = (try? context.fetchCount(FetchDescriptor<Exercise>())) ?? 0
        guard count == 0 else {
            migrateIfNeeded(context: context)
            return
        }

        for entry in ExerciseCatalog.all {
            context.insert(entry.make())
        }
        try? context.save()

        let routine = Routine(name: "", subtitle: "", source: .mine, isActive: true)
        context.insert(routine)
        applyProgram(Prefs.current.days, to: routine, context: context)
        try? context.save()
        UserDefaults.standard.set(true, forKey: migrationKey)

        AutoPlanner.regenerate(context: context)
    }

    /// 把內建課表改成一週 n 練：重排每天的菜單，從第 1 天開始。訓練紀錄不受影響。
    static func applyProgram(_ n: Int, to routine: Routine, context: ModelContext) {
        let program = BuiltInPrograms.program(n)
        let exercises = (try? context.fetch(FetchDescriptor<Exercise>())) ?? []
        var byKey: [String: Exercise] = [:]
        for e in exercises where !e.isCustom { byKey[e.key] = e }

        let old = routine.days
        routine.days.removeAll()
        for d in old { context.delete(d) }

        routine.name = program.name
        routine.subtitle = program.subtitle
        routine.programDays = program.daysPerWeek
        routine.nextDayIndex = 0

        for (i, d) in program.days.enumerated() {
            let day = DayPlan(name: d.name, parts: d.parts, order: i)
            context.insert(day)
            day.routine = routine
            for (j, it) in d.items.enumerated() {
                let item = PlanItem(order: j, sets: it.sets, repMin: it.min, repMax: it.max, restSeconds: it.rest)
                context.insert(item)
                item.exercise = byKey[it.key]
                item.dayPlan = day
            }
        }
    }

    /// 舊資料升級（只做一次）：原本的「一週 4 練」標成內建課表，並在拉日補上腹肌。
    static func migrateIfNeeded(context: ModelContext) {
        let defaults = UserDefaults.standard
        guard !defaults.bool(forKey: migrationKey) else { return }
        defer { defaults.set(true, forKey: migrationKey) }

        let routines = (try? context.fetch(FetchDescriptor<Routine>())) ?? []
        guard let routine = routines.first(where: { $0.source == .mine && $0.name == "一週 4 練" && $0.programDays == 0 }) else { return }
        routine.programDays = 4
        routine.subtitle = BuiltInPrograms.program(4).subtitle

        if let pull = routine.days.first(where: { $0.name == "拉日 Pull" }),
           !pull.items.contains(where: { $0.exercise?.key == "hanging_leg_raise" }) {
            let exercises = (try? context.fetch(FetchDescriptor<Exercise>())) ?? []
            if let abs = exercises.first(where: { $0.key == "hanging_leg_raise" && !$0.isCustom }) {
                let order = (pull.items.map(\.order).max() ?? -1) + 1
                let item = PlanItem(order: order, sets: 3, repMin: 10, repMax: 15, restSeconds: 60)
                context.insert(item)
                item.exercise = abs
                item.dayPlan = pull
                if pull.parts == "背・二頭" { pull.parts = "背・二頭・腹" }
            }
        }
        try? context.save()
    }
}

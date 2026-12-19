import Foundation
import SwiftData

enum Seeder {
    private static let migrationKey = "builtinProgramsV1"
    private static let menuLibraryKey = "menuLibraryV1"

    /// 第一次開 App：建立動作庫和我的課表（內建菜單，依每週天數，預設一週 4 練）。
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
        UserDefaults.standard.set(true, forKey: menuLibraryKey)
    }

    /// 把課表改成內建的一週 n 練：重排每天的菜單，從第 1 天開始。訓練紀錄不受影響。
    static func applyProgram(_ n: Int, to routine: Routine, context: ModelContext) {
        Combos.apply(Combos.builtin(n), to: routine, context: context)
    }

    /// 舊資料升級（各只做一次）
    static func migrateIfNeeded(context: ModelContext) {
        migrateBuiltinPrograms(context: context)
        migrateMenuLibrary(context: context)
    }

    /// 原本的「一週 4 練」標成內建課表，並在拉日補上腹肌。
    private static func migrateBuiltinPrograms(context: ModelContext) {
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

    /// 推薦組合改成直接放進我的課表：原本正在用的「App 推薦」課表搬進我的課表，
    /// 我的課表原本每天的菜單先備份到菜單庫。訓練紀錄不動。
    private static func migrateMenuLibrary(context: ModelContext) {
        let defaults = UserDefaults.standard
        guard !defaults.bool(forKey: menuLibraryKey) else { return }
        defer { defaults.set(true, forKey: menuLibraryKey) }

        let routines = (try? context.fetch(FetchDescriptor<Routine>())) ?? []
        guard let auto = routines.first(where: { $0.source == .auto && $0.isActive && !$0.days.isEmpty }) else { return }

        let mine = Combos.mine(context)
        if !mine.days.isEmpty {
            Combos.backup(mine, context: context)
            let old = mine.days
            mine.days.removeAll()
            for d in old { context.delete(d) }
        }

        // 直接沿用原本的每一天（id 不變），今天的調整還對得上
        let moved = auto.sortedDays
        for d in moved { d.routine = mine }

        mine.name = auto.name
        mine.subtitle = auto.subtitle
        mine.nextDayIndex = auto.nextDayIndex
        mine.programDays = min(max(moved.count, BuiltInPrograms.range.lowerBound), BuiltInPrograms.range.upperBound)
        mine.comboKey = Combo.Kind.auto.rawValue
        auto.isActive = false
        Combos.activate(mine, context: context)
        try? context.save()
    }
}

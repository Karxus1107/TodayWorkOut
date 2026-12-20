import Foundation

enum Seeder {
    /// 第一次開 App：建立動作庫和我的課表（內建菜單，依每週天數，預設一週 4 練）。
    static func seedIfNeeded(context: Store) {
        guard context.isNew else { return }

        for entry in ExerciseCatalog.all {
            context.insert(entry.make())
        }
        try? context.save()

        let routine = Routine(name: "", subtitle: "", source: .mine, isActive: true)
        context.insert(routine)
        applyProgram(Prefs.current.days, to: routine, context: context)
        try? context.save()
    }

    /// 把課表改成內建的一週 n 練：重排每天的菜單，從第 1 天開始。訓練紀錄不受影響。
    static func applyProgram(_ n: Int, to routine: Routine, context: Store) {
        Combos.apply(Combos.builtin(n), to: routine, context: context)
    }
}

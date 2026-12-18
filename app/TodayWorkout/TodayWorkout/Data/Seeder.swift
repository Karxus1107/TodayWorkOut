import Foundation
import SwiftData

enum Seeder {
    /// 第一次開 App：建立動作庫、Karxus 的一週 4 練課表、以及 App 自動安排的推薦課表。
    static func seedIfNeeded(context: ModelContext) {
        let count = (try? context.fetchCount(FetchDescriptor<Exercise>())) ?? 0
        guard count == 0 else { return }

        var byKey: [String: Exercise] = [:]
        for entry in ExerciseCatalog.all {
            let e = entry.make()
            context.insert(e)
            byKey[entry.key] = e
        }

        let routine = Routine(name: BuiltInRoutine.name, subtitle: BuiltInRoutine.subtitle, source: .mine, isActive: true)
        context.insert(routine)
        for (i, d) in BuiltInRoutine.days.enumerated() {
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
        try? context.save()

        AutoPlanner.regenerate(context: context)
    }
}

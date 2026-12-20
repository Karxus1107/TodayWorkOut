import Foundation
import Observation
import SwiftData

/// 訓練進行中的暫存資料；按「完成」時才寫進資料庫。
@Observable
final class WorkoutDraft: Identifiable {
    struct DraftSet: Identifiable {
        let id = UUID()
        var weight: Double      // 以使用者選的單位顯示
        var reps: Int
        var done = false
        var lastText: String
    }

    struct DraftExercise: Identifiable {
        let id = UUID()
        let exercise: Exercise
        let repMin: Int
        let repMax: Int
        let rest: Int
        var sets: [DraftSet]
        var note = ""
        /// 建議重量（顯示單位）；nil 代表不建議加重
        let suggestion: Double?
        let lastSetCount: Int

        var repText: String { repMin == repMax ? "\(repMin)" : "\(repMin)–\(repMax)" }
        var doneCount: Int { sets.filter(\.done).count }
        var isComplete: Bool { !sets.isEmpty && sets.allSatisfy(\.done) }
    }

    let id = UUID()
    let title: String
    let parts: String
    let routine: Routine?
    let dayPlan: DayPlan?
    let unit: WeightUnit
    let startedAt = Date()
    var exercises: [DraftExercise]
    var currentIndex = 0
    var restEnd: Date?
    var restTotal = 90

    init(title: String, parts: String, routine: Routine?, dayPlan: DayPlan?, unit: WeightUnit, exercises: [DraftExercise]) {
        self.title = title
        self.parts = parts
        self.routine = routine
        self.dayPlan = dayPlan
        self.unit = unit
        self.exercises = exercises
    }

    var totalSets: Int { exercises.reduce(0) { $0 + $1.sets.count } }
    var doneSets: Int { exercises.reduce(0) { $0 + $1.doneCount } }

    static func make(day: DayPlan, exerciseFor: (PlanItem) -> Exercise?, sessions: [WorkoutSession],
                     unit: WeightUnit, autoProgress: Bool) -> WorkoutDraft {
        var list: [DraftExercise] = []
        for item in day.sortedItems {
            guard let ex = exerciseFor(item) else { continue }
            let last = Progression.lastSets(for: ex, in: sessions)
            let suggestKg = autoProgress
                ? Progression.suggestion(exercise: ex, last: last, plannedSets: item.sets, repMax: item.repMax)
                : nil
            var sets: [DraftSet] = []
            for i in 0..<max(1, item.sets) {
                let prev = last[safe: i] ?? last.last
                let kg = suggestKg ?? prev?.weightKg ?? 0
                let reps = suggestKg != nil ? item.repMin : (prev?.reps ?? item.repMin)
                let lastText = last[safe: i].map { "\(Units.number(Units.display($0.weightKg, unit))) × \($0.reps)" } ?? "—"
                sets.append(DraftSet(weight: Units.display(kg, unit), reps: reps, lastText: lastText))
            }
            list.append(DraftExercise(
                exercise: ex, repMin: item.repMin, repMax: item.repMax, rest: item.restSeconds,
                sets: sets, suggestion: suggestKg.map { Units.display($0, unit) }, lastSetCount: last.count
            ))
        }
        return WorkoutDraft(title: day.name, parts: day.parts, routine: day.routine, dayPlan: day, unit: unit, exercises: list)
    }

    func addSet(to index: Int) {
        guard exercises.indices.contains(index) else { return }
        let base = exercises[index].sets.last
        exercises[index].sets.append(DraftSet(weight: base?.weight ?? 0, reps: base?.reps ?? exercises[index].repMin, lastText: "—"))
    }

    func removeSet(from index: Int) {
        guard exercises.indices.contains(index), exercises[index].sets.count > 1 else { return }
        exercises[index].sets.removeLast()
    }
}

import Foundation
import UserNotifications
import SwiftData

/// 只對「今天」有效的調整：換動作、跳過、改練別天。隔天自動清除。
struct TodayState: Codable, Equatable {
    var dayKey: String
    var overrideDayID: UUID?
    var skipped = false
    var forceTrain = false
    /// PlanItem.id → 換成的 Exercise.id
    var swaps: [String: UUID] = [:]

    static func key(_ date: Date = .now) -> String {
        let c = Calendar.current.dateComponents([.year, .month, .day], from: date)
        return "\(c.year ?? 0)-\(c.month ?? 0)-\(c.day ?? 0)"
    }

    static func load() -> TodayState {
        if let data = UserDefaults.standard.data(forKey: SettingsKey.todayState),
           let s = try? JSONDecoder().decode(TodayState.self, from: data),
           s.dayKey == key() {
            return s
        }
        return TodayState(dayKey: key())
    }

    func save() {
        if let data = try? JSONEncoder().encode(self) {
            UserDefaults.standard.set(data, forKey: SettingsKey.todayState)
        }
    }
}

enum PlanResolver {
    enum Resolution {
        case train(DayPlan)
        case rest(next: DayPlan?)
        case done(WorkoutSession, next: DayPlan?)
        case empty
    }

    /// 使用者自己的課表優先；沒有時用 App 自動安排的課表。
    static func activeRoutine(_ routines: [Routine]) -> Routine? {
        routines.first { $0.isActive && !$0.days.isEmpty }
            ?? routines.first { $0.source == .mine && !$0.days.isEmpty }
            ?? routines.first { $0.source == .auto && !$0.days.isEmpty }
    }

    static func resolve(routine: Routine?, state: TodayState, sessions: [WorkoutSession], now: Date = .now) -> Resolution {
        guard let routine, let rotation = routine.nextDay else { return .empty }
        let days = routine.sortedDays

        if !state.forceTrain, let s = sessions.first(where: { Calendar.current.isDate($0.startedAt, inSameDayAs: now) }) {
            return .done(s, next: rotation)
        }
        if let id = state.overrideDayID, let d = days.first(where: { $0.id == id }) {
            return .train(d)
        }
        if state.skipped { return .rest(next: rotation) }

        if days.contains(where: { !$0.weekdays.isEmpty }) {
            let wd = Weekday.of(now)
            if let d = days.first(where: { $0.weekdays.contains(wd) }) { return .train(d) }
            return state.forceTrain ? .train(rotation) : .rest(next: rotation)
        }
        return .train(rotation)
    }

    static func dayIndexText(_ day: DayPlan) -> String {
        guard let r = day.routine else { return "" }
        let days = r.sortedDays
        let i = (days.firstIndex { $0.id == day.id } ?? 0) + 1
        return "DAY \(i) / \(days.count)"
    }

    /// 連續有訓練的週數（本週還沒練時從上週開始算）
    static func streakWeeks(_ sessions: [WorkoutSession], now: Date = .now) -> Int {
        let weeks = Set(sessions.map { Weekday.startOfWeek($0.startedAt) })
        var cursor = Weekday.startOfWeek(now)
        if !weeks.contains(cursor) {
            cursor = Weekday.calendar.date(byAdding: .weekOfYear, value: -1, to: cursor) ?? cursor
        }
        var count = 0
        while weeks.contains(cursor) {
            count += 1
            cursor = Weekday.calendar.date(byAdding: .weekOfYear, value: -1, to: cursor) ?? cursor
        }
        return count
    }
}

enum Progression {
    /// 某動作最近一次訓練中「完成」的組
    static func lastSets(for exercise: Exercise, in sessions: [WorkoutSession], before date: Date = .distantFuture) -> [SetRecord] {
        for s in sessions where s.startedAt < date {   // sessions 由新到舊
            let sets = s.sets
                .filter { $0.isDone && ($0.exercise?.id == exercise.id || ($0.exercise == nil && $0.exerciseName == exercise.name)) }
                .sorted { $0.setIndex < $1.setIndex }
            if !sets.isEmpty { return sets }
        }
        return []
    }

    /// 上次全部組數都做到區間上限 → 建議加重（上半身 +2.5 kg，下半身 +5 kg）
    static func suggestion(exercise: Exercise, last: [SetRecord], plannedSets: Int, repMax: Int) -> Double? {
        guard !last.isEmpty, last.count >= plannedSets,
              last.allSatisfy({ $0.reps >= repMax }) else { return nil }
        let top = last.map(\.weightKg).max() ?? 0
        guard top > 0 else { return nil }
        return top + Units.increment(lower: exercise.part.isLower)
    }

    static func bestWeight(for exercise: Exercise, in sessions: [WorkoutSession], excluding: UUID? = nil) -> Double? {
        var best: Double?
        for s in sessions where s.id != excluding {
            for r in s.sets where r.isDone && r.exercise?.id == exercise.id {
                best = max(best ?? 0, r.weightKg)
            }
        }
        return best
    }
}

/// 組間休息結束的本機通知（App 在背景時也會提醒）
enum RestNotifier {
    static let id = "rest-timer"

    static func requestPermission() {
        UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound]) { _, _ in }
    }

    static func schedule(at date: Date, next: String) {
        cancel()
        let interval = date.timeIntervalSinceNow
        guard interval > 1 else { return }
        let content = UNMutableNotificationContent()
        content.title = "休息結束"
        content.body = "準備下一組：\(next)"
        content.sound = .default
        let trigger = UNTimeIntervalNotificationTrigger(timeInterval: interval, repeats: false)
        UNUserNotificationCenter.current().add(UNNotificationRequest(identifier: id, content: content, trigger: trigger))
    }

    static func cancel() {
        UNUserNotificationCenter.current().removePendingNotificationRequests(withIdentifiers: [id])
    }
}

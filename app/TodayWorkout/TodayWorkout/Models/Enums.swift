import Foundation
import SwiftUI

enum BodyPart: String, CaseIterable, Identifiable, Codable {
    case chest = "胸", back = "背", shoulders = "肩", legs = "腿", arms = "手臂", core = "核心"
    var id: String { rawValue }
    /// 下半身動作的加重幅度較大。
    var isLower: Bool { self == .legs }
}

enum Equipment: String, CaseIterable, Identifiable, Codable {
    case barbell = "槓鈴", dumbbell = "啞鈴", machine = "機械", cable = "繩索", bodyweight = "自體重"
    var id: String { rawValue }
}

enum Goal: String, CaseIterable, Identifiable {
    case muscle, cut, strength, fit
    var id: String { rawValue }
    var title: String {
        switch self {
        case .muscle: "增肌"
        case .cut: "減脂"
        case .strength: "增加力量"
        case .fit: "維持體能"
        }
    }
    var desc: String {
        switch self {
        case .muscle: "練大肌肉量"
        case .cut: "保留肌肉、降體脂"
        case .strength: "大重量、低次數"
        case .fit: "規律運動就好"
        }
    }
}

enum Level: String, CaseIterable, Identifiable {
    case beginner, intermediate, advanced
    var id: String { rawValue }
    var title: String {
        switch self {
        case .beginner: "新手（0–6 個月）"
        case .intermediate: "有經驗（6 個月–2 年）"
        case .advanced: "進階（2 年以上）"
        }
    }
    var short: String {
        switch self {
        case .beginner: "新手"
        case .intermediate: "有經驗"
        case .advanced: "進階"
        }
    }
}

enum EquipmentAccess: String, CaseIterable, Identifiable {
    case gym, dumbbell, bodyweight
    var id: String { rawValue }
    var title: String {
        switch self {
        case .gym: "健身房器材"
        case .dumbbell: "只有啞鈴"
        case .bodyweight: "徒手"
        }
    }
    var allowed: Set<Equipment> {
        switch self {
        case .gym: Set(Equipment.allCases)
        case .dumbbell: [.dumbbell, .bodyweight]
        case .bodyweight: [.bodyweight]
        }
    }
}

enum Appearance: String, CaseIterable, Identifiable {
    case dark, light, system
    var id: String { rawValue }
    var title: String {
        switch self {
        case .dark: "深色"
        case .light: "淺色"
        case .system: "跟隨系統"
        }
    }
    var colorScheme: ColorScheme? {
        switch self {
        case .dark: .dark
        case .light: .light
        case .system: nil
        }
    }
}

enum WeightUnit: String, CaseIterable, Identifiable {
    case kg, lb
    var id: String { rawValue }
}

enum Feeling: String, CaseIterable, Identifiable {
    case easy = "太輕鬆", right = "剛剛好", hard = "太吃力"
    var id: String { rawValue }
}

enum RoutineSource: String {
    /// mine：我的課表；auto：舊版的 App 推薦課表（已改成直接套用到我的課表）；library：菜單庫的自建單日菜單，不會被拿來輪替
    case mine, auto, library
}

// MARK: - 設定

enum SettingsKey {
    static let onboarded = "onboarded"
    static let goal = "goal"
    static let level = "level"
    static let daysPerWeek = "daysPerWeek"
    static let minutes = "minutes"
    static let equipment = "equipment"
    static let appearance = "appearance"
    static let unit = "unit"
    static let defaultRest = "defaultRest"
    static let vibrate = "vibrate"
    static let autoProgress = "autoProgress"
    static let todayState = "todayState"
    static let seeded = "seeded.v1"
}

/// 給非 View 的程式讀取設定（預設值與 @AppStorage 相同）。
struct Prefs {
    var goal: Goal
    var level: Level
    var days: Int
    var minutes: Int
    var equipment: EquipmentAccess
    var defaultRest: Int

    static var current: Prefs {
        let d = UserDefaults.standard
        return Prefs(
            goal: Goal(rawValue: d.string(forKey: SettingsKey.goal) ?? "") ?? .muscle,
            level: Level(rawValue: d.string(forKey: SettingsKey.level) ?? "") ?? .intermediate,
            days: d.object(forKey: SettingsKey.daysPerWeek) as? Int ?? 4,
            minutes: d.object(forKey: SettingsKey.minutes) as? Int ?? 60,
            equipment: EquipmentAccess(rawValue: d.string(forKey: SettingsKey.equipment) ?? "") ?? .gym,
            defaultRest: d.object(forKey: SettingsKey.defaultRest) as? Int ?? 90
        )
    }
}

// MARK: - 單位與格式

enum Units {
    static let lbPerKg = 2.20462

    static func display(_ kg: Double, _ unit: WeightUnit) -> Double {
        unit == .kg ? kg : (kg * lbPerKg * 10).rounded() / 10
    }

    static func toKg(_ value: Double, _ unit: WeightUnit) -> Double {
        unit == .kg ? value : value / lbPerKg
    }

    static func number(_ v: Double) -> String {
        if abs(v - v.rounded()) < 0.001 { return String(Int(v.rounded())) }
        return String(format: "%.1f", v)
    }

    static func text(_ kg: Double, _ unit: WeightUnit) -> String {
        "\(number(display(kg, unit))) \(unit.rawValue)"
    }

    /// 加重幅度：上半身 2.5 kg、下半身 5 kg（磅制換算成 5 / 10 lb）。
    static func increment(lower: Bool) -> Double { lower ? 5 : 2.5 }
}

enum Fmt {
    static let zhTW = Locale(identifier: "zh_Hant_TW")

    static func dayHeader(_ date: Date) -> String {
        let f = DateFormatter()
        f.locale = zhTW
        f.dateFormat = "M 月 d 日 EEEE"
        return f.string(from: date)
    }

    static func monthDay(_ date: Date) -> String {
        let f = DateFormatter()
        f.locale = zhTW
        f.dateFormat = "M 月 d 日"
        return f.string(from: date)
    }

    static func shortDate(_ date: Date) -> String {
        let f = DateFormatter()
        f.locale = zhTW
        f.dateFormat = "M/d"
        return f.string(from: date)
    }

    static func month(_ date: Date) -> String {
        let f = DateFormatter()
        f.locale = zhTW
        f.dateFormat = "yyyy 年 M 月"
        return f.string(from: date)
    }

    static func clock(_ seconds: Int) -> String {
        let s = max(0, seconds)
        if s >= 3600 { return String(format: "%d:%02d:%02d", s / 3600, (s % 3600) / 60, s % 60) }
        return String(format: "%02d:%02d", s / 60, s % 60)
    }

    static func minutes(_ seconds: TimeInterval) -> String {
        "\(max(1, Int((seconds / 60).rounded()))) 分"
    }

    static func grouped(_ v: Double) -> String {
        let f = NumberFormatter()
        f.numberStyle = .decimal
        f.maximumFractionDigits = 0
        return f.string(from: NSNumber(value: v.rounded())) ?? "\(Int(v))"
    }

    static let weekdayLabels = ["一", "二", "三", "四", "五", "六", "日"]
}

/// 週一 = 1 … 週日 = 7
enum Weekday {
    static func of(_ date: Date) -> Int {
        let w = Calendar.current.component(.weekday, from: date) // 1 = 週日
        return w == 1 ? 7 : w - 1
    }

    static var calendar: Calendar {
        var c = Calendar(identifier: .gregorian)
        c.firstWeekday = 2
        c.locale = Fmt.zhTW
        return c
    }

    static func startOfWeek(_ date: Date) -> Date {
        let c = calendar
        return c.dateInterval(of: .weekOfYear, for: date)?.start ?? c.startOfDay(for: date)
    }
}

extension Array {
    subscript(safe index: Int) -> Element? {
        indices.contains(index) ? self[index] : nil
    }
}

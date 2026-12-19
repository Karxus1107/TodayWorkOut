import SwiftUI
import SwiftData

/// 新手引導（3 步）；在「我的」分頁也用同一個畫面修改設定。
struct OnboardingView: View {
    enum Mode { case firstRun, edit }
    let mode: Mode

    @Environment(\.modelContext) private var context
    @Environment(\.dismiss) private var dismiss
    @Query(sort: \Routine.createdAt) private var routines: [Routine]

    @AppStorage(SettingsKey.onboarded) private var onboarded = false
    @AppStorage(SettingsKey.goal) private var savedGoal: Goal = .muscle
    @AppStorage(SettingsKey.level) private var savedLevel: Level = .intermediate
    @AppStorage(SettingsKey.daysPerWeek) private var savedDays = 4
    @AppStorage(SettingsKey.minutes) private var savedMinutes = 60
    @AppStorage(SettingsKey.equipment) private var savedEquipment: EquipmentAccess = .gym

    @State private var step = 0
    @State private var goal: Goal = .muscle
    @State private var level: Level = .intermediate
    @State private var days = 4
    @State private var minutes = 60
    @State private var equipment: EquipmentAccess = .gym
    @State private var useMine = true
    @State private var loaded = false

    private let minuteOptions = [30, 45, 60]

    var body: some View {
        VStack(spacing: 0) {
            HStack {
                if step > 0 {
                    Button { withAnimation { step -= 1 } } label: {
                        Image(systemName: "chevron.left").font(.system(size: 17, weight: .bold)).frame(width: 44, height: 44)
                    }
                    .accessibilityLabel("上一步")
                } else if mode == .edit {
                    Button("取消") { dismiss() }.frame(height: 44)
                }
                Spacer()
                Text("\(step + 1) / 3").font(.subheadline.bold()).foregroundStyle(Theme.sub)
            }
            .padding(.horizontal, 20)
            .readableWidth()

            ScrollView {
                VStack(alignment: .leading, spacing: 24) {
                    switch step {
                    case 0: stepGoal
                    case 1: stepLevel
                    default: stepRoutine
                    }
                }
                .padding(.horizontal, 20)
                .readableWidth()
                .padding(.vertical, 12)
            }

            VStack(spacing: 12) {
                Button(step < 2 ? "下一步" : (mode == .edit ? "儲存" : "開始使用")) {
                    if step < 2 { withAnimation { step += 1 } } else { finish() }
                }
                .buttonStyle(PrimaryButtonStyle())

                if step == 0 && mode == .firstRun {
                    Button("我有自己的課表，直接使用") {
                        useMine = true
                        finish()
                    }
                    .font(.subheadline.bold())
                    .foregroundStyle(Theme.accentText)
                    .frame(minHeight: 44)
                }
            }
            .padding(.horizontal, 20)
            .readableWidth()
            .padding(.bottom, 12)
        }
        .screenBackground()
        .onAppear(perform: load)
    }

    // MARK: 步驟

    private var stepGoal: some View {
        VStack(alignment: .leading, spacing: 22) {
            VStack(alignment: .leading, spacing: 8) {
                Text("先告訴我們\n你想練成什麼樣子").font(.system(size: 30, weight: .heavy)).foregroundStyle(Theme.text)
                Text("我們會依你的回答安排課表，之後可在「我的」修改。").font(.subheadline).foregroundStyle(Theme.sub)
            }
            group("目標") {
                LazyVGrid(columns: [GridItem(.flexible(), spacing: 10), GridItem(.flexible(), spacing: 10)], spacing: 10) {
                    ForEach(Goal.allCases) { g in
                        optionCard(title: g.title, desc: g.desc, selected: goal == g) { goal = g }
                    }
                }
            }
            group("每週可以練幾天") {
                HStack(spacing: 8) {
                    ForEach(2...6, id: \.self) { d in
                        Chip(title: "\(d)", selected: days == d) { days = d }.frame(maxWidth: .infinity)
                    }
                }
            }
            group("每次大約多久") {
                HStack(spacing: 8) {
                    ForEach(minuteOptions, id: \.self) { m in
                        Chip(title: "\(m) 分鐘", selected: minutes == m) { minutes = m }
                    }
                }
            }
        }
    }

    private var stepLevel: some View {
        VStack(alignment: .leading, spacing: 22) {
            Text("你的經驗與器材").font(.system(size: 30, weight: .heavy)).foregroundStyle(Theme.text)
            group("經驗等級") {
                VStack(spacing: 10) {
                    ForEach(Level.allCases) { l in
                        optionCard(title: l.title, desc: nil, selected: level == l) { level = l }
                    }
                }
            }
            group("可用器材") {
                VStack(spacing: 10) {
                    ForEach(EquipmentAccess.allCases) { e in
                        optionCard(title: e.title, desc: equipmentDesc(e), selected: equipment == e) { equipment = e }
                    }
                }
            }
        }
    }

    private var stepRoutine: some View {
        VStack(alignment: .leading, spacing: 22) {
            VStack(alignment: .leading, spacing: 8) {
                Text("今天練什麼，\n要照哪份課表？").font(.system(size: 30, weight: .heavy)).foregroundStyle(Theme.text)
                Text("兩份都會保留，之後可在「菜單」分頁切換。").font(.subheadline).foregroundStyle(Theme.sub)
            }
            optionCard(title: "我的課表（一週 \(days) 練）", desc: mineDesc, selected: useMine) { useMine = true }
            optionCard(title: "App 自動安排", desc: "依你剛剛選的目標、\(days) 天、\(minutes) 分鐘、\(equipment.title)產生", selected: !useMine) { useMine = false }
        }
    }

    private var mineDesc: String {
        let base = "\(BuiltInPrograms.summary(days))，依順序輪替"
        guard let mine = routines.first(where: { $0.source == .mine }) else { return base }
        guard mine.programDays > 0 else { return "照你自己建立的課表" }
        if mode == .edit && mine.programDays != days {
            return base + "。會改成一週 \(days) 練，你對這份課表的修改會被取代"
        }
        return base
    }

    // MARK: 元件

    private func group<Content: View>(_ title: String, @ViewBuilder content: () -> Content) -> some View {
        VStack(alignment: .leading, spacing: 10) {
            Text(title).font(.headline).foregroundStyle(Theme.text)
            content()
        }
    }

    private func optionCard(title: String, desc: String?, selected: Bool, action: @escaping () -> Void) -> some View {
        Button(action: action) {
            VStack(alignment: .leading, spacing: 4) {
                Text(title).font(.system(size: 17, weight: .bold)).foregroundStyle(Theme.text)
                if let desc {
                    Text(desc).font(.footnote).foregroundStyle(Theme.sub).multilineTextAlignment(.leading)
                }
            }
            .padding(14)
            .frame(maxWidth: .infinity, minHeight: 64, alignment: .leading)
            .background(selected ? Theme.soft : Theme.card, in: RoundedRectangle(cornerRadius: 14))
            .overlay(RoundedRectangle(cornerRadius: 14).strokeBorder(selected ? Theme.accent : Theme.line, lineWidth: selected ? 2 : 1))
        }
        .buttonStyle(.plain)
        .accessibilityAddTraits(selected ? .isSelected : [])
    }

    private func equipmentDesc(_ e: EquipmentAccess) -> String {
        switch e {
        case .gym: "槓鈴、啞鈴、機械、繩索都有"
        case .dumbbell: "在家用啞鈴與自體重訓練"
        case .bodyweight: "不需要任何器材"
        }
    }

    // MARK: 邏輯

    private func load() {
        guard !loaded else { return }
        loaded = true
        goal = savedGoal
        level = savedLevel
        days = savedDays
        minutes = minuteOptions.contains(savedMinutes) ? savedMinutes : 60
        equipment = savedEquipment
        if mode == .edit {
            useMine = routines.first { $0.isActive }?.source != .auto
        }
    }

    private func finish() {
        savedGoal = goal
        savedLevel = level
        savedDays = days
        savedMinutes = minutes
        savedEquipment = equipment

        AutoPlanner.regenerate(context: context, prefs: Prefs(
            goal: goal, level: level, days: days, minutes: minutes, equipment: equipment,
            defaultRest: Prefs.current.defaultRest
        ))

        let all = (try? context.fetch(FetchDescriptor<Routine>())) ?? []
        if useMine, let mine = all.first(where: { $0.source == .mine && $0.programDays > 0 }), mine.programDays != days {
            Seeder.applyProgram(days, to: mine, context: context)
        }
        let target = useMine
            ? all.first { $0.source == .mine && !$0.days.isEmpty }
            : all.first { $0.source == .auto }
        if let target {
            for r in all { r.isActive = (r.id == target.id) }
        }
        try? context.save()

        if mode == .edit { dismiss() } else { onboarded = true }
    }
}

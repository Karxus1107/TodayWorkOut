import SwiftUI
import SwiftData

struct TodayView: View {
    @Environment(\.modelContext) private var context
    @Query(sort: \Routine.createdAt) private var routines: [Routine]
    @Query(sort: \WorkoutSession.startedAt, order: .reverse) private var sessions: [WorkoutSession]
    @Query private var exercises: [Exercise]
    @AppStorage(SettingsKey.unit) private var unit: WeightUnit = .kg
    @AppStorage(SettingsKey.autoProgress) private var autoProgress = true

    @State private var today = TodayState.load()
    @State private var swapItem: PlanItem?
    @State private var showDayPicker = false
    @State private var draft: WorkoutDraft?
    @State private var detail: Exercise?

    private var routine: Routine? { PlanResolver.activeRoutine(routines) }
    private var resolution: PlanResolver.Resolution {
        PlanResolver.resolve(routine: routine, state: today, sessions: sessions)
    }

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 16) {
                    header
                    switch resolution {
                    case .train(let day):
                        trainCard(day)
                        weekStrip
                        movesList(day)
                    case .rest(let next):
                        restCard(next)
                        weekStrip
                    case .done(let session, let next):
                        doneCard(session, next: next)
                        weekStrip
                    case .empty:
                        emptyCard
                    }
                }
                .padding(.horizontal, 20)
                .readableWidth()
                .padding(.bottom, 24)
            }
            .screenBackground()
            .toolbar { ToolbarItem(placement: .topBarTrailing) { menu } }
            .sheet(item: $swapItem) { item in
                SwapExerciseSheet(item: item, current: exercise(for: item), excluded: excludedIDs) { picked in
                    today.swaps[item.id.uuidString] = picked.id
                }
            }
            .sheet(isPresented: $showDayPicker) {
                if let routine {
                    DayPickerSheet(routine: routine) { day in
                        today.overrideDayID = day.id
                        today.skipped = false
                        today.forceTrain = true
                        today.swaps = [:]
                    }
                }
            }
            .sheet(item: $detail) { ExerciseDetailView(exercise: $0).presentationDetents([.large]) }
            .fullScreenCover(item: $draft) { d in
                WorkoutFlowView(draft: d) {
                    today.overrideDayID = nil
                    today.forceTrain = false
                    today.swaps = [:]
                }
            }
        }
        .onAppear { today = TodayState.load() }
        .onChange(of: today) { today.save() }
    }

    // MARK: - 區塊

    private var header: some View {
        HStack(alignment: .center) {
            VStack(alignment: .leading, spacing: 4) {
                Text(Fmt.dayHeader(.now)).font(.subheadline).foregroundStyle(Theme.sub)
                Text("今天練什麼").font(.system(size: 30, weight: .heavy)).foregroundStyle(Theme.text)
            }
            Spacer()
            let streak = PlanResolver.streakWeeks(sessions)
            if streak > 0 {
                Label("連續 \(streak) 週", systemImage: "flame.fill")
                    .font(.system(size: 13, weight: .bold))
                    .padding(.horizontal, 10).padding(.vertical, 6)
                    .foregroundStyle(Theme.accentText)
                    .background(Theme.soft, in: Capsule())
            }
        }
        .padding(.top, 4)
    }

    private func trainCard(_ day: DayPlan) -> some View {
        Card(padding: 20, highlighted: true) {
            VStack(alignment: .leading, spacing: 10) {
                Text("今天練 · \(PlanResolver.dayIndexText(day)) · \(day.parts)")
                    .font(.system(size: 13, weight: .semibold)).foregroundStyle(Theme.accentText)
                Text(day.name).font(.system(size: 30, weight: .heavy)).foregroundStyle(Theme.text)
                Text("\(day.items.count) 個動作 · \(day.totalSets) 組 · 約 \(day.estimatedMinutes) 分鐘 · 來自「\(sourceName(day))」")
                    .font(.footnote).foregroundStyle(Theme.sub)
                Button {
                    startWorkout(day)
                } label: {
                    Label("開始訓練", systemImage: "play.fill")
                }
                .buttonStyle(PrimaryButtonStyle())
                .padding(.top, 6)
            }
        }
    }

    private func restCard(_ next: DayPlan?) -> some View {
        Card(padding: 20) {
            VStack(alignment: .leading, spacing: 10) {
                Text(today.skipped ? "今天跳過" : "今天是休息日").font(.system(size: 26, weight: .heavy)).foregroundStyle(Theme.text)
                if let next {
                    Text("下一次：\(next.name)（\(next.parts)）").font(.subheadline).foregroundStyle(Theme.sub)
                }
                Button("還是想練，開始下一天") {
                    today.skipped = false
                    today.forceTrain = true
                }
                .buttonStyle(PrimaryButtonStyle())
                .padding(.top, 4)
            }
        }
    }

    private func doneCard(_ session: WorkoutSession, next: DayPlan?) -> some View {
        Card(padding: 20) {
            VStack(alignment: .leading, spacing: 10) {
                Label("今天已完成", systemImage: "checkmark.seal.fill")
                    .font(.system(size: 13, weight: .bold)).foregroundStyle(Theme.accentText)
                Text(session.title).font(.system(size: 26, weight: .heavy)).foregroundStyle(Theme.text)
                Text("\(Fmt.minutes(session.duration)) · \(session.doneSets.count) 組 · 總量 \(Fmt.grouped(Units.display(session.volumeKg, unit))) \(unit.rawValue)")
                    .font(.footnote).foregroundStyle(Theme.sub)
                if let next {
                    Text("下一次：\(next.name)").font(.subheadline).foregroundStyle(Theme.sub)
                }
                Button("再加練一次") { today.forceTrain = true }
                    .buttonStyle(SecondaryButtonStyle())
                    .padding(.top, 4)
            }
        }
    }

    private var emptyCard: some View {
        Card(padding: 20) {
            VStack(alignment: .leading, spacing: 8) {
                Text("還沒有課表").font(.title3.bold()).foregroundStyle(Theme.text)
                Text("到「菜單」分頁建立自己的菜單，或在「App 推薦」挑一個組合。").font(.subheadline).foregroundStyle(Theme.sub)
                Button("幫我自動安排") {
                    let mine = Combos.mine(context)
                    Seeder.applyProgram(Prefs.current.days, to: mine, context: context)
                    Combos.activate(mine, context: context)
                    try? context.save()
                }
                    .buttonStyle(PrimaryButtonStyle())
            }
        }
    }

    private var weekStrip: some View {
        let start = Weekday.startOfWeek(.now)
        let cal = Weekday.calendar
        return HStack(spacing: 8) {
            ForEach(0..<7, id: \.self) { i in
                let date = cal.date(byAdding: .day, value: i, to: start) ?? start
                let trained = sessions.contains { cal.isDate($0.startedAt, inSameDayAs: date) }
                let isToday = cal.isDateInToday(date)
                let past = date < cal.startOfDay(for: .now)
                VStack(spacing: 6) {
                    Text(Fmt.weekdayLabels[i]).font(.caption).foregroundStyle(Theme.sub)
                    ZStack {
                        Circle().fill(trained ? Theme.accent : (isToday ? Color.clear : Theme.line))
                        if isToday && !trained { Circle().strokeBorder(Theme.accent, lineWidth: 2) }
                        Text(trained ? "✓" : (isToday ? "今" : (past ? "–" : "")))
                            .font(.system(size: 13, weight: .bold))
                            .foregroundStyle(trained ? Theme.onAccent : (isToday ? Theme.accentText : Theme.sub))
                    }
                    .frame(width: 36, height: 36)
                }
                .frame(maxWidth: .infinity)
                .accessibilityElement(children: .ignore)
                .accessibilityLabel("星期\(Fmt.weekdayLabels[i])\(trained ? "，有訓練" : "")")
            }
        }
        .padding(.vertical, 4)
    }

    private func movesList(_ day: DayPlan) -> some View {
        VStack(alignment: .leading, spacing: 10) {
            SectionTitle(title: "今日動作", trailing: "點右側可換動作")
            Card(padding: 0) {
                VStack(spacing: 0) {
                    ForEach(Array(day.sortedItems.enumerated()), id: \.element.id) { idx, item in
                        if idx > 0 { Divider().overlay(Theme.line) }
                        moveRow(idx + 1, item)
                    }
                }
            }
        }
    }

    private func moveRow(_ n: Int, _ item: PlanItem) -> some View {
        let ex = exercise(for: item)
        let last = ex.map { Progression.lastSets(for: $0, in: sessions) } ?? []
        let lastText = last.map(\.weightKg).max().map { Units.text($0, unit) } ?? "—"
        let swapped = today.swaps[item.id.uuidString] != nil
        return HStack(spacing: 12) {
            Text("\(n)")
                .font(.system(size: 14, weight: .bold))
                .frame(width: 28, height: 28)
                .foregroundStyle(Theme.accentText)
                .background(Theme.soft, in: Circle())
            Button {
                detail = ex
            } label: {
                VStack(alignment: .leading, spacing: 3) {
                    HStack(spacing: 6) {
                        Text(ex?.name ?? "（動作已刪除）").font(.system(size: 16, weight: .semibold)).foregroundStyle(Theme.text)
                        if swapped { Badge(text: "已換") }
                    }
                    Text("\(item.planText) · 上次 \(lastText)").font(.footnote).foregroundStyle(Theme.sub)
                }
                .frame(maxWidth: .infinity, alignment: .leading)
            }
            .buttonStyle(.plain)
            Button {
                swapItem = item
            } label: {
                Image(systemName: "arrow.triangle.2.circlepath")
                    .font(.system(size: 16, weight: .semibold))
                    .frame(width: 44, height: 44)
                    .foregroundStyle(Theme.sub)
            }
            .accessibilityLabel("換一個動作")
        }
        .padding(.horizontal, 14).padding(.vertical, 8)
    }

    private var menu: some View {
        Menu {
            Button { showDayPicker = true } label: { Label("改練別的部位", systemImage: "arrow.left.arrow.right") }
            if case .train = resolution {
                Button { today.skipped = true; today.overrideDayID = nil; today.forceTrain = false } label: {
                    Label("跳過今天", systemImage: "moon.zzz")
                }
            }
            if !today.swaps.isEmpty || today.overrideDayID != nil || today.skipped {
                Button(role: .destructive) { today = TodayState(dayKey: TodayState.key()) } label: {
                    Label("還原今天的調整", systemImage: "arrow.uturn.backward")
                }
            }
        } label: {
            Image(systemName: "ellipsis.circle").font(.system(size: 18, weight: .semibold))
        }
        .accessibilityLabel("今日選項")
    }

    // MARK: - 邏輯

    private var excludedIDs: Set<UUID> {
        guard case .train(let day) = resolution else { return [] }
        return Set(day.items.compactMap { exercise(for: $0)?.id })
    }

    private func exercise(for item: PlanItem) -> Exercise? {
        if let id = today.swaps[item.id.uuidString], let e = exercises.first(where: { $0.id == id }) { return e }
        return item.exercise
    }

    private func sourceName(_ day: DayPlan) -> String {
        day.routine?.source == .auto ? "App 推薦" : "我的課表"
    }

    private func startWorkout(_ day: DayPlan) {
        RestNotifier.requestPermission()
        draft = WorkoutDraft.make(
            day: day,
            exerciseFor: exercise(for:),
            sessions: sessions,
            unit: unit,
            autoProgress: autoProgress
        )
    }
}

// MARK: - 換動作

struct SwapExerciseSheet: View {
    let item: PlanItem
    let current: Exercise?
    let excluded: Set<UUID>
    var onPick: (Exercise) -> Void
    @Environment(\.dismiss) private var dismiss
    @Query private var all: [Exercise]

    private var options: [Exercise] {
        guard let current else { return all }
        let same = all.sorted { $0.sortIndex < $1.sortIndex }.filter { $0.part == current.part && !excluded.contains($0.id) && $0.id != current.id }
        let sameSlot = same.filter { AutoPlanner.slot(of: $0) == AutoPlanner.slot(of: current) }
        return sameSlot + same.filter { s in !sameSlot.contains { $0.id == s.id } }
    }

    var body: some View {
        NavigationStack {
            List {
                if let current {
                    Section("目前") {
                        Text(current.name).foregroundStyle(Theme.sub)
                    }
                }
                Section("同部位替代動作") {
                    ForEach(options) { e in
                        Button {
                            onPick(e)
                            dismiss()
                        } label: {
                            VStack(alignment: .leading, spacing: 2) {
                                Text(e.name).foregroundStyle(Theme.text)
                                Text(e.tagLine).font(.caption).foregroundStyle(Theme.sub)
                            }
                        }
                    }
                }
            }
            .themedList()
            .navigationTitle("換一個動作")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar { ToolbarItem(placement: .cancellationAction) { Button("取消") { dismiss() } } }
        }
        .presentationDetents([.medium, .large])
    }
}

struct DayPickerSheet: View {
    let routine: Routine
    var onPick: (DayPlan) -> Void
    @Environment(\.dismiss) private var dismiss

    var body: some View {
        NavigationStack {
            List(routine.sortedDays) { day in
                Button {
                    onPick(day)
                    dismiss()
                } label: {
                    VStack(alignment: .leading, spacing: 2) {
                        Text(day.name).font(.headline).foregroundStyle(Theme.text)
                        Text("\(day.parts) · \(day.countLine)").font(.caption).foregroundStyle(Theme.sub)
                    }
                }
            }
            .themedList()
            .navigationTitle("改練別的部位")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar { ToolbarItem(placement: .cancellationAction) { Button("取消") { dismiss() } } }
        }
        .presentationDetents([.medium])
    }
}

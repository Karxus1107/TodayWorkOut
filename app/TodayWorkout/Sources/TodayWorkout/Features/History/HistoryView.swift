import SwiftUI
import SwiftData
import Charts

struct HistoryView: View {
    @Query(sort: \WorkoutSession.startedAt, order: .reverse) private var sessions: [WorkoutSession]
    @Query private var exercises: [Exercise]
    @AppStorage(SettingsKey.unit) private var unit: WeightUnit = .kg
    @State private var month = Date()
    @State private var selectedDay: Date?
    @State private var chartExerciseID: UUID?

    private var cal: Calendar { Weekday.calendar }

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 16) {
                    Text("本月 \(sessionsInMonth(.now).count) 次・連續 \(PlanResolver.streakWeeks(sessions)) 週")
                        .font(.subheadline).foregroundStyle(Theme.sub)
                    calendarCard
                    if let day = selectedDay { daySessions(day) }
                    chartCard
                    prCard
                }
                .padding(.horizontal, 20)
                .readableWidth()
                .padding(.bottom, 24)
            }
            .screenBackground()
            .navigationTitle("紀錄")
            .navigationDestination(for: WorkoutSession.self) { SessionDetailView(session: $0) }
        }
    }

    // MARK: 月曆

    private func sessionsInMonth(_ date: Date) -> [WorkoutSession] {
        sessions.filter { cal.isDate($0.startedAt, equalTo: date, toGranularity: .month) }
    }

    private var calendarCard: some View {
        let start = cal.dateInterval(of: .month, for: month)?.start ?? month
        let daysInMonth = cal.range(of: .day, in: .month, for: month)?.count ?? 30
        let offset = Weekday.of(start) - 1
        let trainedDays = Set(sessionsInMonth(month).map { cal.component(.day, from: $0.startedAt) })
        let cells: [Int?] = Array(repeating: nil, count: offset) + (1...daysInMonth).map { Optional($0) }

        return Card {
            VStack(spacing: 12) {
                HStack {
                    Button { shiftMonth(-1) } label: { Image(systemName: "chevron.left").frame(width: 44, height: 44) }
                        .accessibilityLabel("上個月")
                    Spacer()
                    Text(Fmt.month(month)).font(.headline).foregroundStyle(Theme.text)
                    Spacer()
                    Button { shiftMonth(1) } label: { Image(systemName: "chevron.right").frame(width: 44, height: 44) }
                        .accessibilityLabel("下個月")
                }
                LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 6), count: 7), spacing: 6) {
                    ForEach(Fmt.weekdayLabels, id: \.self) { Text($0).font(.caption).foregroundStyle(Theme.sub) }
                    ForEach(Array(cells.enumerated()), id: \.offset) { _, d in
                        if let d {
                            dayCell(d, start: start, trained: trainedDays.contains(d))
                        } else {
                            Color.clear.frame(height: 36)
                        }
                    }
                }
            }
        }
    }

    private func dayCell(_ d: Int, start: Date, trained: Bool) -> some View {
        let date = cal.date(byAdding: .day, value: d - 1, to: start) ?? start
        let isToday = cal.isDateInToday(date)
        let isSelected = selectedDay.map { cal.isDate($0, inSameDayAs: date) } ?? false
        return Button {
            selectedDay = isSelected ? nil : date
        } label: {
            Text("\(d)")
                .font(.system(size: 14, weight: trained || isToday ? .heavy : .medium))
                .frame(maxWidth: .infinity, minHeight: 36)
                .foregroundStyle(trained ? Theme.onAccent : (isToday ? Theme.accentText : (date > .now ? Theme.sub : Theme.text)))
                .background(trained ? Theme.accent : Color.clear, in: Circle())
                .overlay(Circle().strokeBorder(isToday && !trained ? Theme.accent : (isSelected ? Theme.text : Color.clear), lineWidth: 2))
        }
        .buttonStyle(.plain)
        .accessibilityLabel("\(d) 日\(trained ? "，有訓練" : "")")
    }

    private func shiftMonth(_ delta: Int) {
        month = cal.date(byAdding: .month, value: delta, to: month) ?? month
        selectedDay = nil
    }

    private func daySessions(_ day: Date) -> some View {
        let list = sessions.filter { cal.isDate($0.startedAt, inSameDayAs: day) }
        return VStack(alignment: .leading, spacing: 8) {
            SectionTitle(title: Fmt.monthDay(day))
            if list.isEmpty {
                Text("這天沒有訓練紀錄").font(.subheadline).foregroundStyle(Theme.sub)
            }
            ForEach(list) { s in
                NavigationLink(value: s) {
                    Card {
                        HStack {
                            VStack(alignment: .leading, spacing: 2) {
                                Text(s.title).font(.headline).foregroundStyle(Theme.text)
                                Text("\(Fmt.minutes(s.duration)) · \(s.doneSets.count) 組 · \(Fmt.grouped(Units.display(s.volumeKg, unit))) \(unit.rawValue)")
                                    .font(.caption).foregroundStyle(Theme.sub)
                            }
                            Spacer()
                            Image(systemName: "chevron.right").foregroundStyle(Theme.sub)
                        }
                    }
                }
                .buttonStyle(.plain)
            }
        }
    }

    // MARK: 重量曲線

    private struct Point: Identifiable {
        let id = UUID()
        let date: Date
        let kg: Double
        let volume: Double
    }

    private var trainedExercises: [Exercise] {
        let ids = Set(sessions.flatMap { $0.sets.filter(\.isDone).compactMap { $0.exercise?.id } })
        return exercises.filter { ids.contains($0.id) }.sorted { $0.sortIndex < $1.sortIndex }
    }

    private var chartExercise: Exercise? {
        let list = trainedExercises
        if let id = chartExerciseID, let e = list.first(where: { $0.id == id }) { return e }
        return list.first
    }

    private func points(for e: Exercise) -> [Point] {
        sessions.reversed().compactMap { s in
            let sets = s.sets.filter { $0.isDone && $0.exercise?.id == e.id }
            guard let top = sets.map(\.weightKg).max() else { return nil }
            let vol = sets.reduce(0) { $0 + $1.weightKg * Double($1.reps) }
            return Point(date: s.startedAt, kg: Units.display(top, unit), volume: Units.display(vol, unit))
        }
    }

    @ViewBuilder
    private var chartCard: some View {
        if let e = chartExercise {
            let pts = points(for: e)
            Card {
                VStack(alignment: .leading, spacing: 10) {
                    HStack {
                        Menu {
                            ForEach(trainedExercises) { x in
                                Button(x.name) { chartExerciseID = x.id }
                            }
                        } label: {
                            HStack(spacing: 4) {
                                Text("\(e.name)・最重一組").font(.headline).foregroundStyle(Theme.text)
                                Image(systemName: "chevron.down").font(.caption.bold()).foregroundStyle(Theme.sub)
                            }
                        }
                        Spacer()
                        if let first = pts.first, let last = pts.last, pts.count > 1 {
                            let weeks = max(1, Int(last.date.timeIntervalSince(first.date) / 604_800))
                            let diff = last.kg - first.kg
                            Text("\(diff >= 0 ? "+" : "")\(Units.number(diff)) \(unit.rawValue) / \(weeks) 週")
                                .font(.caption.bold()).foregroundStyle(Theme.accentText)
                        }
                    }
                    Chart(pts) { p in
                        LineMark(x: .value("日期", p.date), y: .value("重量", p.kg))
                            .foregroundStyle(Theme.accent)
                            .interpolationMethod(.monotone)
                        PointMark(x: .value("日期", p.date), y: .value("重量", p.kg))
                            .foregroundStyle(Theme.accent)
                    }
                    .chartYScale(domain: .automatic(includesZero: false))
                    .frame(height: 160)
                    if let last = pts.last {
                        Text("最近一次：\(Fmt.shortDate(last.date))　\(Units.number(last.kg)) \(unit.rawValue)・訓練量 \(Fmt.grouped(last.volume)) \(unit.rawValue)")
                            .font(.caption).foregroundStyle(Theme.sub)
                    }
                }
            }
        } else {
            Card {
                VStack(alignment: .leading, spacing: 6) {
                    Text("還沒有訓練紀錄").font(.headline).foregroundStyle(Theme.text)
                    Text("完成第一次訓練後，這裡會顯示每個動作的重量曲線與個人最佳紀錄。")
                        .font(.subheadline).foregroundStyle(Theme.sub)
                }
            }
        }
    }

    // MARK: 個人最佳

    private var prList: [(exercise: Exercise, kg: Double)] {
        trainedExercises.compactMap { e in
            Progression.bestWeight(for: e, in: sessions).map { (exercise: e, kg: $0) }
        }
        .sorted { $0.kg > $1.kg }
    }

    @ViewBuilder
    private var prCard: some View {
        let list = prList
        if !list.isEmpty {
            VStack(alignment: .leading, spacing: 10) {
                HStack {
                    SectionTitle(title: "個人最佳紀錄")
                    if list.count > 5 {
                        NavigationLink("全部") { PRListView(items: list, unit: unit) }
                            .font(.subheadline.bold()).foregroundStyle(Theme.accentText)
                    }
                }
                Card(padding: 0) {
                    VStack(spacing: 0) {
                        ForEach(Array(list.prefix(5).enumerated()), id: \.offset) { i, item in
                            if i > 0 { Divider().overlay(Theme.line) }
                            prRow(item.exercise.name, item.kg)
                        }
                    }
                }
            }
        }
    }

    private func prRow(_ name: String, _ kg: Double) -> some View {
        HStack {
            Text(name).foregroundStyle(Theme.text)
            Spacer()
            Text(Units.text(kg, unit)).font(.headline.monospacedDigit()).foregroundStyle(Theme.text)
        }
        .padding(.horizontal, 16).padding(.vertical, 12)
    }
}

struct PRListView: View {
    let items: [(exercise: Exercise, kg: Double)]
    let unit: WeightUnit

    var body: some View {
        List(Array(items.enumerated()), id: \.offset) { _, item in
            HStack {
                Text(item.exercise.name).foregroundStyle(Theme.text)
                Spacer()
                Text(Units.text(item.kg, unit)).bold().foregroundStyle(Theme.text)
            }
            .listRowBackground(Theme.card)
        }
        .themedList()
        .navigationTitle("個人最佳紀錄")
    }
}

struct SessionDetailView: View {
    @Bindable var session: WorkoutSession
    @Environment(\.modelContext) private var context
    @Environment(\.dismiss) private var dismiss
    @AppStorage(SettingsKey.unit) private var unit: WeightUnit = .kg
    @State private var confirmDelete = false

    var body: some View {
        List {
            Section {
                LabeledContent("日期", value: Fmt.dayHeader(session.startedAt))
                LabeledContent("訓練時間", value: Fmt.minutes(session.duration))
                LabeledContent("總訓練量", value: "\(Fmt.grouped(Units.display(session.volumeKg, unit))) \(unit.rawValue)")
                LabeledContent("完成組數", value: "\(session.doneSets.count) / \(session.sets.count)")
                if let f = session.feeling { LabeledContent("感覺", value: f.rawValue) }
            }
            .listRowBackground(Theme.card)

            ForEach(Array(session.groups.enumerated()), id: \.offset) { _, g in
                Section(g.name) {
                    ForEach(g.sets) { s in
                        HStack {
                            Text("第 \(s.setIndex + 1) 組").foregroundStyle(Theme.sub)
                            Spacer()
                            Text("\(Units.text(s.weightKg, unit)) × \(s.reps)")
                                .monospacedDigit()
                                .foregroundStyle(s.isDone ? Theme.text : Theme.sub)
                            Image(systemName: s.isDone ? "checkmark.circle.fill" : "circle")
                                .foregroundStyle(s.isDone ? Theme.accent : Theme.sub)
                        }
                    }
                    if let note = g.sets.first?.note, !note.isEmpty {
                        Text("備註：\(note)").font(.footnote).foregroundStyle(Theme.sub)
                    }
                }
                .listRowBackground(Theme.card)
            }

            Section {
                Button("刪除這筆紀錄", role: .destructive) { confirmDelete = true }
            }
            .listRowBackground(Theme.card)
        }
        .themedList()
        .navigationTitle(session.title)
        .navigationBarTitleDisplayMode(.inline)
        .confirmationDialog("刪除這筆訓練紀錄？刪除後無法復原。", isPresented: $confirmDelete, titleVisibility: .visible) {
            Button("刪除", role: .destructive) {
                context.delete(session)
                try? context.save()
                dismiss()
            }
        }
    }
}

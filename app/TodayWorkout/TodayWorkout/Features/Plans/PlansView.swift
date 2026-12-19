import SwiftUI
import SwiftData

struct PlansView: View {
    enum Segment: String, CaseIterable { case mine = "我的課表", auto = "App 推薦" }

    @Environment(\.modelContext) private var context
    @Query(sort: \Routine.createdAt) private var routines: [Routine]
    @State private var segment: Segment = .mine
    @State private var pendingProgram: Int?
    @AppStorage(SettingsKey.daysPerWeek) private var savedDays = 4

    private var mine: Routine? { routines.first { $0.source == .mine } }
    private var auto: Routine? { routines.first { $0.source == .auto } }

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 16) {
                    Picker("課表", selection: $segment) {
                        ForEach(Segment.allCases, id: \.self) { Text($0.rawValue).tag($0) }
                    }
                    .pickerStyle(.segmented)

                    switch segment {
                    case .mine:
                        if let mine {
                            if mine.programDays > 0 { programPicker(mine) }
                            routineSection(mine, editable: true)
                        } else {
                            Button("建立我的課表") { createMine() }.buttonStyle(PrimaryButtonStyle())
                        }
                    case .auto:
                        if let auto {
                            routineSection(auto, editable: true)
                            Button {
                                AutoPlanner.regenerate(context: context)
                            } label: {
                                Label("依目前設定重新安排", systemImage: "wand.and.stars")
                            }
                            .buttonStyle(SecondaryButtonStyle())
                            Text("推薦課表依「我的」分頁中的目標、天數、時間與器材產生。重新安排會覆蓋你對推薦課表的修改。")
                                .font(.footnote).foregroundStyle(Theme.sub)
                        } else {
                            Button("幫我自動安排") { AutoPlanner.regenerate(context: context) }
                                .buttonStyle(PrimaryButtonStyle())
                        }
                    }
                }
                .padding(.horizontal, 20)
                .readableWidth()
                .padding(.bottom, 24)
            }
            .screenBackground()
            .navigationTitle("菜單")
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) {
                    NavigationLink {
                        LibraryView()
                    } label: {
                        Label("動作庫", systemImage: "books.vertical")
                    }
                }
            }
            .navigationDestination(for: DayPlan.self) { DayPlanEditorView(day: $0) }
            .confirmationDialog(programConfirmTitle, isPresented: programConfirmShown, titleVisibility: .visible) {
                if let n = pendingProgram {
                    Button("改成一週 \(n) 練") { changeProgram(to: n) }
                }
                Button("取消", role: .cancel) { pendingProgram = nil }
            }
        }
    }

    // MARK: 一週練幾天

    private func programPicker(_ routine: Routine) -> some View {
        Card {
            VStack(alignment: .leading, spacing: 10) {
                Text("一週練幾天").font(.headline).foregroundStyle(Theme.text)
                HStack(spacing: 8) {
                    ForEach(Array(BuiltInPrograms.range), id: \.self) { n in
                        Chip(title: "\(n)", selected: routine.programDays == n) {
                            if routine.programDays != n { pendingProgram = n }
                        }
                        .frame(maxWidth: .infinity)
                    }
                }
                Text("選好天數，App 會照內建菜單排好每天練什麼：\(BuiltInPrograms.summary(routine.programDays))。")
                    .font(.footnote).foregroundStyle(Theme.sub)
            }
        }
    }

    private var programConfirmShown: Binding<Bool> {
        Binding(get: { pendingProgram != nil }, set: { if !$0 { pendingProgram = nil } })
    }

    private var programConfirmTitle: String {
        guard let n = pendingProgram else { return "" }
        return "改成一週 \(n) 練？每天的菜單會照內建課表重排（\(BuiltInPrograms.summary(n))），你對這份課表的修改會被取代，訓練紀錄不受影響。"
    }

    private func changeProgram(to n: Int) {
        guard let mine, mine.programDays > 0 else { return }
        Seeder.applyProgram(n, to: mine, context: context)
        savedDays = n
        pendingProgram = nil
        try? context.save()
    }

    @ViewBuilder
    private func routineSection(_ routine: Routine, editable: Bool) -> some View {
        Card {
            VStack(alignment: .leading, spacing: 6) {
                HStack {
                    Text(routine.name).font(.system(size: 22, weight: .heavy)).foregroundStyle(Theme.text)
                    Spacer()
                    if routine.isActive { Badge(text: "使用中") }
                }
                Text(routine.subtitle).font(.subheadline).foregroundStyle(Theme.sub)
                if !routine.isActive {
                    Button("改用這份課表") { activate(routine) }
                        .buttonStyle(PrimaryButtonStyle())
                        .padding(.top, 6)
                }
            }
        }

        ForEach(Array(routine.sortedDays.enumerated()), id: \.element.id) { i, day in
            NavigationLink(value: day) {
                dayCard(i, day, isNext: routine.isActive && routine.nextDay?.id == day.id && day.weekdays.isEmpty)
            }
            .buttonStyle(.plain)
            .contextMenu {
                if routine.isActive && day.weekdays.isEmpty {
                    Button { routine.nextDayIndex = i } label: { Label("設為下一次", systemImage: "forward") }
                }
                Button(role: .destructive) { delete(day, from: routine) } label: { Label("刪除這天", systemImage: "trash") }
            }
        }

        if editable {
            Button {
                addDay(to: routine)
            } label: {
                Label("新增一天菜單", systemImage: "plus")
            }
            .buttonStyle(SecondaryButtonStyle())
        }
    }

    private func dayCard(_ i: Int, _ day: DayPlan, isNext: Bool) -> some View {
        Card(highlighted: isNext) {
            VStack(alignment: .leading, spacing: 6) {
                HStack {
                    Text("DAY \(i + 1)").font(.system(size: 12, weight: .heavy)).foregroundStyle(Theme.accentText)
                    if isNext { Badge(text: "下一次") }
                    Spacer()
                    Text(day.weekdayText).font(.caption).foregroundStyle(Theme.sub)
                    Image(systemName: "chevron.right").font(.caption.bold()).foregroundStyle(Theme.sub)
                }
                Text(day.name).font(.system(size: 20, weight: .bold)).foregroundStyle(Theme.text)
                Text("\(day.parts) · \(day.countLine)").font(.subheadline).foregroundStyle(Theme.sub)
                if !day.preview.isEmpty {
                    Text(day.preview).font(.footnote).foregroundStyle(Theme.sub).lineLimit(1)
                }
            }
        }
    }

    private func activate(_ routine: Routine) {
        for r in routines { r.isActive = (r.id == routine.id) }
        try? context.save()
    }

    private func addDay(to routine: Routine) {
        let order = (routine.days.map(\.order).max() ?? -1) + 1
        let day = DayPlan(name: "新菜單", parts: "", order: order)
        context.insert(day)
        day.routine = routine
        try? context.save()
    }

    private func delete(_ day: DayPlan, from routine: Routine) {
        context.delete(day)
        let remaining = routine.sortedDays.filter { $0.id != day.id }
        for (i, d) in remaining.enumerated() { d.order = i }
        if routine.nextDayIndex >= remaining.count { routine.nextDayIndex = 0 }
        try? context.save()
    }

    private func createMine() {
        let r = Routine(name: "我的課表", subtitle: "依順序輪替，練完自動換下一天", source: .mine, isActive: false)
        context.insert(r)
        addDay(to: r)
    }
}

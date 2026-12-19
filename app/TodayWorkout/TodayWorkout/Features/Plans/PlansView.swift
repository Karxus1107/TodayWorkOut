import SwiftUI
import SwiftData

struct PlansView: View {
    enum Segment: String, CaseIterable { case mine = "我的課表", recommend = "App 推薦" }

    @Environment(\.modelContext) private var context
    @Query(sort: \Routine.createdAt) private var routines: [Routine]
    @State private var segment: Segment = .mine
    @State private var recDays: Int?
    @State private var pendingCombo: Combo?
    @State private var showMenuPicker = false
    @State private var newMenu: DayPlan?
    @State private var message: String?
    @AppStorage(SettingsKey.daysPerWeek) private var savedDays = 4

    private var mine: Routine? { routines.first { $0.source == .mine } }
    private var library: Routine? { routines.first { $0.source == .library } }
    private var days: Int {
        min(max(recDays ?? savedDays, BuiltInPrograms.range.lowerBound), BuiltInPrograms.range.upperBound)
    }

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 16) {
                    Picker("課表", selection: $segment) {
                        ForEach(Segment.allCases, id: \.self) { Text($0.rawValue).tag($0) }
                    }
                    .pickerStyle(.segmented)

                    switch segment {
                    case .mine: mineSection
                    case .recommend: recommendSection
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
            .navigationDestination(item: $newMenu) { DayPlanEditorView(day: $0) }
            .confirmationDialog(comboConfirmTitle, isPresented: comboConfirmShown, titleVisibility: .visible) {
                if let c = pendingCombo {
                    Button("套用到我的課表") { use(c, backup: false) }
                    if !(mine?.days.isEmpty ?? true) {
                        Button("先把目前每天的菜單存到菜單庫，再套用") { use(c, backup: true) }
                    }
                }
                Button("取消", role: .cancel) { pendingCombo = nil }
            }
            .sheet(isPresented: $showMenuPicker) {
                NavigationStack {
                    MenuLibraryView { choice in
                        let n = Combos.addToMine(choice, context: context)
                        message = "已加到我的課表：\(BuiltInPrograms.shortName(choice.name))（第 \(n) 天）"
                    }
                }
            }
            .alert(message ?? "", isPresented: messageShown) { Button("好", role: .cancel) {} }
        }
    }

    // MARK: 我的課表

    @ViewBuilder
    private var mineSection: some View {
        if let mine {
            routineSection(mine)

            Button {
                addDay(to: mine)
            } label: {
                Label("新增空白的一天", systemImage: "plus")
            }
            .buttonStyle(SecondaryButtonStyle())

            Button {
                showMenuPicker = true
            } label: {
                Label("從菜單庫加入一天", systemImage: "books.vertical")
            }
            .buttonStyle(SecondaryButtonStyle())

            VStack(alignment: .leading, spacing: 2) {
                Text("想換一週練幾天或整組課表，到「App 推薦」挑一個組合。")
                    .font(.footnote).foregroundStyle(Theme.sub)
                Button("前往 App 推薦") { segment = .recommend }
                    .font(.footnote.bold())
                    .foregroundStyle(Theme.accentText)
                    .frame(minHeight: 44)
            }
        } else {
            Button("建立我的課表") { createMine() }.buttonStyle(PrimaryButtonStyle())
        }
    }

    @ViewBuilder
    private func routineSection(_ routine: Routine) -> some View {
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
                Button {
                    Combos.saveToLibrary(day, context: context)
                    message = "已存到菜單庫：\(day.name)"
                } label: { Label("存到菜單庫", systemImage: "books.vertical") }
                Button(role: .destructive) { delete(day, from: routine) } label: { Label("刪除這天", systemImage: "trash") }
            }
        }

        if routine.days.isEmpty {
            Text("還沒有任何一天。新增空白的一天，或從菜單庫加入。")
                .font(.subheadline).foregroundStyle(Theme.sub)
                .frame(maxWidth: .infinity)
                .padding(.vertical, 12)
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

    // MARK: App 推薦：先選一週練幾天，再挑組合

    @ViewBuilder
    private var recommendSection: some View {
        Card {
            VStack(alignment: .leading, spacing: 10) {
                Text("一週想練幾天？").font(.headline).foregroundStyle(Theme.text)
                HStack(spacing: 8) {
                    ForEach(Array(BuiltInPrograms.range), id: \.self) { n in
                        Chip(title: "\(n)", selected: days == n) { recDays = n }
                            .frame(maxWidth: .infinity)
                    }
                }
                Text("先選天數，再從下面挑一個組合，套用後「我的課表」就會換成這組。")
                    .font(.footnote).foregroundStyle(Theme.sub)
            }
        }

        SectionTitle(title: "一週 \(days) 練的組合")
        ForEach(Combos.all(days: days, prefs: .current, context: context)) { c in
            comboCard(c)
        }

        SectionTitle(title: "菜單庫", trailing: "單日菜單")
        NavigationLink {
            MenuLibraryView()
        } label: {
            Card {
                HStack(spacing: 12) {
                    Image(systemName: "books.vertical.fill")
                        .font(.title2)
                        .foregroundStyle(Theme.accentText)
                        .frame(width: 44, height: 44)
                        .background(Theme.soft, in: RoundedRectangle(cornerRadius: 12))
                    VStack(alignment: .leading, spacing: 2) {
                        Text("打開菜單庫").font(.headline).foregroundStyle(Theme.text)
                        Text("\(BuiltInPrograms.presets.count) 組預設・\(library?.days.count ?? 0) 組自建，例如腿日、推日、全身")
                            .font(.footnote).foregroundStyle(Theme.sub)
                    }
                    Spacer()
                    Image(systemName: "chevron.right").font(.caption.bold()).foregroundStyle(Theme.sub)
                }
            }
        }
        .buttonStyle(.plain)

        Button {
            newMenu = Combos.newLibraryMenu(context: context)
        } label: {
            Label("自建單日菜單", systemImage: "plus")
        }
        .buttonStyle(SecondaryButtonStyle())
    }

    private func isInUse(_ c: Combo) -> Bool {
        guard let mine else { return false }
        let key = mine.comboKey.isEmpty ? Combo.Kind.builtin.rawValue : mine.comboKey
        return mine.programDays == c.daysPerWeek && key == c.kind.rawValue
    }

    private func comboCard(_ c: Combo) -> some View {
        let inUse = isInUse(c)
        return Card(highlighted: inUse) {
            VStack(alignment: .leading, spacing: 8) {
                HStack {
                    Text(c.title).font(.headline).foregroundStyle(Theme.text)
                    Spacer()
                    if inUse { Badge(text: "使用中") }
                }
                Text(c.subtitle).font(.footnote).foregroundStyle(Theme.sub)
                VStack(alignment: .leading, spacing: 4) {
                    ForEach(Array(c.days.enumerated()), id: \.offset) { i, d in
                        HStack(alignment: .firstTextBaseline, spacing: 6) {
                            Text("DAY \(i + 1)").font(.caption.weight(.heavy)).foregroundStyle(Theme.accentText)
                            Text(BuiltInPrograms.shortName(d.name)).font(.subheadline.bold()).foregroundStyle(Theme.text)
                            Text("\(d.parts)・\(d.items.count) 個動作\(weekdayText(d.weekdays))")
                                .font(.caption).foregroundStyle(Theme.sub).lineLimit(1)
                        }
                    }
                }
                if inUse {
                    Button("重新套用到我的課表") { pendingCombo = c }
                        .buttonStyle(SecondaryButtonStyle())
                } else {
                    Button("套用到我的課表") { pendingCombo = c }
                        .buttonStyle(PrimaryButtonStyle())
                }
            }
        }
    }

    private func weekdayText(_ wds: [Int]) -> String {
        wds.isEmpty ? "" : "・週" + wds.sorted().map { Fmt.weekdayLabels[$0 - 1] }.joined(separator: "、")
    }

    private var comboConfirmShown: Binding<Bool> {
        Binding(get: { pendingCombo != nil }, set: { if !$0 { pendingCombo = nil } })
    }

    private var comboConfirmTitle: String {
        guard let c = pendingCombo else { return "" }
        return "把我的課表換成「\(c.title)」？每天的菜單會換成：\(c.summary)。你對我的課表的修改會被取代，訓練紀錄不受影響。"
    }

    private var messageShown: Binding<Bool> {
        Binding(get: { message != nil }, set: { if !$0 { message = nil } })
    }

    private func use(_ c: Combo, backup: Bool) {
        let r = Combos.mine(context)
        if backup { Combos.backup(r, context: context) }
        Combos.apply(c, to: r, context: context)
        Combos.activate(r, context: context)
        savedDays = c.daysPerWeek
        pendingCombo = nil
        try? context.save()
        segment = .mine
    }

    // MARK: 動作

    private func activate(_ routine: Routine) {
        Combos.activate(routine, context: context)
        try? context.save()
    }

    private func addDay(to routine: Routine) {
        let day = DayPlan(name: "新菜單", parts: "", order: Combos.nextOrder(routine))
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
        let r = Combos.mine(context)
        addDay(to: r)
    }
}

// MARK: - 菜單庫

/// 菜單庫：預設單日菜單＋自建單日菜單。onPick 有值時是「從菜單庫加入一天」的挑選模式（放在 sheet 裡）。
struct MenuLibraryView: View {
    var onPick: ((MenuChoice) -> Void)? = nil

    @Environment(\.modelContext) private var context
    @Environment(\.dismiss) private var dismiss
    @Query(sort: \Routine.createdAt) private var routines: [Routine]
    @State private var filter = "全部"
    @State private var newMenu: DayPlan?
    @State private var message: String?

    private static let filters = ["全部"] + MenuType.allCases.filter { $0 != .other }.map(\.rawValue) + ["自建", "預設"]

    private var customs: [DayPlan] { routines.first { $0.source == .library }?.sortedDays ?? [] }

    private func matches(_ name: String, _ parts: String) -> Bool {
        filter == "全部" || MenuType.of(name, parts: parts).rawValue == filter
    }

    private var shownCustoms: [DayPlan] {
        filter == "預設" ? [] : customs.filter { filter == "自建" || matches($0.name, $0.parts) }
    }

    private var shownPresets: [BuiltInPrograms.Day] {
        filter == "自建" ? [] : BuiltInPrograms.presets.filter { filter == "預設" || matches($0.name, $0.parts) }
    }

    var body: some View {
        List {
            Section {
                ScrollView(.horizontal, showsIndicators: false) {
                    HStack(spacing: 8) {
                        ForEach(Self.filters, id: \.self) { f in
                            Chip(title: f, selected: filter == f) { filter = f }
                        }
                    }
                    .padding(.vertical, 4)
                }
                .listRowBackground(Color.clear)
                .listRowInsets(EdgeInsets())
            } footer: {
                Text(onPick == nil
                     ? "單日菜單可以加到我的課表（向左滑或長按）。想自己組合就按右上「自建」，用動作庫挑動作。"
                     : "點一份菜單，就會複製成我的課表的最後一天。")
            }

            if filter == "全部" || filter == "自建" || !shownCustoms.isEmpty {
                Section("自建（\(shownCustoms.count)）") {
                    if shownCustoms.isEmpty {
                        Text("還沒有自建的單日菜單。在菜單庫按「自建」用動作庫組一份，或在我的課表某一天按「存到菜單庫」。")
                            .font(.footnote).foregroundStyle(Theme.sub)
                    }
                    ForEach(shownCustoms) { d in customRow(d) }
                }
            }

            if !shownPresets.isEmpty {
                Section("預設（\(shownPresets.count)）") {
                    ForEach(shownPresets, id: \.name) { p in presetRow(p) }
                }
            }
        }
        .themedList()
        .navigationTitle(onPick == nil ? "菜單庫" : "從菜單庫加入一天")
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            if onPick != nil {
                ToolbarItem(placement: .cancellationAction) { Button("取消") { dismiss() } }
            } else {
                ToolbarItem(placement: .topBarTrailing) {
                    Button {
                        newMenu = Combos.newLibraryMenu(context: context)
                    } label: {
                        Label("自建", systemImage: "plus")
                    }
                }
            }
        }
        .navigationDestination(item: $newMenu) { DayPlanEditorView(day: $0) }
        .alert(message ?? "", isPresented: Binding(get: { message != nil }, set: { if !$0 { message = nil } })) {
            Button("好", role: .cancel) {}
        }
    }

    @ViewBuilder
    private func customRow(_ d: DayPlan) -> some View {
        let label = rowLabel(name: d.name, meta: "\(d.parts.isEmpty ? "—" : d.parts) · \(d.countLine) · 約 \(d.estimatedMinutes) 分鐘",
                             preview: d.preview, custom: true)
        if let onPick {
            Button {
                onPick(.custom(d))
                dismiss()
            } label: { label }
        } else {
            NavigationLink(value: d) { label }
                .swipeActions(edge: .trailing) {
                    Button { add(.custom(d)) } label: { Label("加到我的課表", systemImage: "plus") }
                        .tint(Theme.accent)
                }
                .contextMenu {
                    Button { add(.custom(d)) } label: { Label("加到我的課表", systemImage: "plus") }
                }
        }
    }

    @ViewBuilder
    private func presetRow(_ p: BuiltInPrograms.Day) -> some View {
        let label = rowLabel(name: p.name, meta: "\(p.parts) · \(p.countLine) · 約 \(p.estimatedMinutes) 分鐘",
                             preview: p.preview, custom: false)
        if let onPick {
            Button {
                onPick(.preset(p))
                dismiss()
            } label: { label }
        } else {
            NavigationLink {
                PresetMenuView(day: p)
            } label: { label }
                .swipeActions(edge: .trailing) {
                    Button { add(.preset(p)) } label: { Label("加到我的課表", systemImage: "plus") }
                        .tint(Theme.accent)
                }
                .contextMenu {
                    Button { add(.preset(p)) } label: { Label("加到我的課表", systemImage: "plus") }
                }
        }
    }

    private func rowLabel(name: String, meta: String, preview: String, custom: Bool) -> some View {
        HStack {
            VStack(alignment: .leading, spacing: 3) {
                HStack(spacing: 6) {
                    Text(name).font(.body.bold()).foregroundStyle(Theme.text)
                    if custom { Badge(text: "自建") }
                }
                Text(meta).font(.caption).foregroundStyle(Theme.sub)
                if !preview.isEmpty {
                    Text(preview).font(.caption).foregroundStyle(Theme.sub).lineLimit(1)
                }
            }
            if onPick != nil {
                Spacer()
                Text("加入").font(.subheadline.bold()).foregroundStyle(Theme.accentText)
            }
        }
    }

    private func add(_ choice: MenuChoice) {
        let n = Combos.addToMine(choice, context: context)
        message = "已加到我的課表：\(BuiltInPrograms.shortName(choice.name))（第 \(n) 天）"
    }
}

/// 預設單日菜單的內容：可以加到我的課表，或複製到菜單庫再修改
struct PresetMenuView: View {
    let day: BuiltInPrograms.Day

    @Environment(\.modelContext) private var context
    @Query private var exercises: [Exercise]
    @State private var detail: Exercise?
    @State private var copied: DayPlan?
    @State private var message: String?

    private func exercise(_ key: String) -> Exercise? {
        exercises.first { $0.key == key && !$0.isCustom }
    }

    private var typeLine: String {
        let type = MenuType.of(day.name, parts: day.parts)
        return "預設單日菜單" + (type == .other ? "" : " · \(type.rawValue)")
    }

    var body: some View {
        List {
            Section {
                VStack(alignment: .leading, spacing: 4) {
                    Text(typeLine).font(.footnote.bold()).foregroundStyle(Theme.accentText)
                    Text(day.name).font(.system(size: 26, weight: .heavy)).foregroundStyle(Theme.text)
                    Text("\(day.parts) · \(day.countLine) · 約 \(day.estimatedMinutes) 分鐘")
                        .font(.subheadline).foregroundStyle(Theme.sub)
                }
                .listRowBackground(Color.clear)
            }

            Section("動作") {
                ForEach(Array(day.items.enumerated()), id: \.offset) { i, it in
                    Button {
                        detail = exercise(it.key)
                    } label: {
                        HStack(spacing: 12) {
                            Text("\(i + 1)").font(.subheadline.bold()).foregroundStyle(Theme.sub).frame(width: 22)
                            VStack(alignment: .leading, spacing: 2) {
                                Text(ExerciseCatalog.names[it.key] ?? it.key).foregroundStyle(Theme.text)
                                Text("\(it.sets) 組 × \(repText(it)) 下 · 休息 \(it.rest) 秒")
                                    .font(.caption).foregroundStyle(Theme.sub)
                            }
                        }
                    }
                }
            }

            Section {
                Button {
                    let n = Combos.addToMine(.preset(day), context: context)
                    message = "已加到我的課表：\(BuiltInPrograms.shortName(day.name))（第 \(n) 天）"
                } label: {
                    Label("加到我的課表", systemImage: "plus.circle.fill")
                }
                Button {
                    copied = Combos.copyToLibrary(preset: day, context: context)
                } label: {
                    Label("複製成自建菜單再修改", systemImage: "doc.on.doc")
                }
            }
        }
        .themedList()
        .navigationTitle(BuiltInPrograms.shortName(day.name))
        .navigationBarTitleDisplayMode(.inline)
        .navigationDestination(item: $copied) { DayPlanEditorView(day: $0) }
        .sheet(item: $detail) { ExerciseDetailView(exercise: $0).presentationDetents([.large]) }
        .alert(message ?? "", isPresented: Binding(get: { message != nil }, set: { if !$0 { message = nil } })) {
            Button("好", role: .cancel) {}
        }
    }

    private func repText(_ it: BuiltInPrograms.Item) -> String {
        it.min == it.max ? "\(it.min)" : "\(it.min)–\(it.max)"
    }
}

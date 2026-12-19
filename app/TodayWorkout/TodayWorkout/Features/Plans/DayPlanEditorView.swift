import SwiftUI
import SwiftData

/// 編輯一天的菜單：名稱、部位、排在星期幾、動作與組數次數休息。
/// 也用來編輯菜單庫裡的自建單日菜單（不排星期幾，可以加到我的課表）。
struct DayPlanEditorView: View {
    @Bindable var day: DayPlan
    @Environment(\.modelContext) private var context
    @Environment(\.dismiss) private var dismiss
    @AppStorage(SettingsKey.defaultRest) private var defaultRest = 90
    @Query(sort: \Routine.createdAt) private var routines: [Routine]
    @State private var showPicker = false
    @State private var sameNameInLibrary: DayPlan?
    @State private var confirmDelete = false
    @State private var message: String?

    private var isLibrary: Bool { day.routine?.source == .library }

    var body: some View {
        Form {
            Section {
                TextField("菜單名稱，例如：腿日", text: $day.name)
                TextField("訓練部位（例如：胸・肩・三頭）", text: $day.parts)
            } header: {
                Text(isLibrary ? "菜單庫・自建單日菜單" : "基本資料")
            }

            if !isLibrary {
                Section {
                    HStack(spacing: 6) {
                        ForEach(1...7, id: \.self) { wd in
                            let on = day.weekdays.contains(wd)
                            Button {
                                if on { day.weekdays.removeAll { $0 == wd } } else { day.weekdays.append(wd) }
                            } label: {
                                Text(Fmt.weekdayLabels[wd - 1])
                                    .font(.system(size: 14, weight: .bold))
                                    .frame(maxWidth: .infinity, minHeight: 36)
                                    .foregroundStyle(on ? Theme.onAccent : Theme.text)
                                    .background(on ? Theme.accent : Theme.bg, in: Circle())
                            }
                            .buttonStyle(.plain)
                            .accessibilityLabel("星期\(Fmt.weekdayLabels[wd - 1])")
                            .accessibilityAddTraits(on ? .isSelected : [])
                        }
                    }
                } header: {
                    Text("排在星期幾")
                } footer: {
                    Text("不選代表依順序輪替；有選的話，當天就會練這份菜單。")
                }
            }

            Section {
                ForEach(day.sortedItems) { item in
                    NavigationLink {
                        PlanItemEditorView(item: item)
                    } label: {
                        VStack(alignment: .leading, spacing: 2) {
                            Text(item.exercise?.name ?? "（動作已刪除）").foregroundStyle(Theme.text)
                            Text("\(item.planText) · 休息 \(item.restSeconds) 秒").font(.caption).foregroundStyle(Theme.sub)
                        }
                    }
                }
                .onDelete(perform: deleteItems)
                .onMove(perform: moveItems)

                Button {
                    showPicker = true
                } label: {
                    Label("從動作庫加入動作", systemImage: "plus.circle.fill")
                }
            } header: {
                Text("動作（\(day.items.count) 個・\(day.totalSets) 組・約 \(day.estimatedMinutes) 分鐘）")
            }

            if isLibrary {
                Section {
                    Button {
                        try? context.save()
                        let n = Combos.addToMine(.custom(day), context: context)
                        message = "已加到我的課表：\(day.name)（第 \(n) 天）"
                    } label: {
                        Label("加到我的課表", systemImage: "plus.square.on.square")
                    }
                    Button(role: .destructive) {
                        confirmDelete = true
                    } label: {
                        Label("刪除這份菜單", systemImage: "trash")
                    }
                } footer: {
                    Text("這份菜單存在菜單庫，修改會自動儲存。加到我的課表時會複製一份過去。")
                }
            } else {
                Section {
                    Button {
                        saveToLibrary()
                    } label: {
                        Label("存到菜單庫", systemImage: "books.vertical")
                    }
                } footer: {
                    Text("存到菜單庫之後，可以在「App 推薦 → 菜單庫」找到，再加回任何一天。")
                }
            }
        }
        .themedList()
        .navigationTitle(day.name.isEmpty ? "菜單" : day.name)
        .navigationBarTitleDisplayMode(.inline)
        .toolbar { EditButton() }
        .sheet(isPresented: $showPicker) {
            ExercisePickerView { picked in
                for ex in picked { append(ex) }
            }
        }
        .onDisappear { try? context.save() }
        .confirmationDialog("菜單庫已經有「\(day.name)」了", isPresented: sameNameShown, titleVisibility: .visible) {
            if let target = sameNameInLibrary {
                Button("用這天的內容更新它") {
                    Combos.saveToLibrary(day, replacing: target, context: context)
                    message = "已更新菜單庫裡的「\(target.name)」"
                }
                Button("另存一份新的") {
                    Combos.saveToLibrary(day, context: context)
                    message = "已存到菜單庫：\(day.name)"
                }
            }
            Button("取消", role: .cancel) {}
        }
        .confirmationDialog("刪除「\(day.name)」？", isPresented: $confirmDelete, titleVisibility: .visible) {
            Button("刪除", role: .destructive) { deleteLibraryMenu() }
        }
        .alert(message ?? "", isPresented: Binding(get: { message != nil }, set: { if !$0 { message = nil } })) {
            Button("好", role: .cancel) {}
        }
    }

    private var sameNameShown: Binding<Bool> {
        Binding(get: { sameNameInLibrary != nil }, set: { if !$0 { sameNameInLibrary = nil } })
    }

    private func saveToLibrary() {
        try? context.save()
        let name = day.name.trimmingCharacters(in: .whitespaces)
        let library = routines.first { $0.source == .library }
        if let same = library?.days.first(where: { $0.name.trimmingCharacters(in: .whitespaces) == name }) {
            sameNameInLibrary = same
        } else {
            Combos.saveToLibrary(day, context: context)
            message = "已存到菜單庫：\(day.name)"
        }
    }

    /// 先關掉這個畫面再刪除，避免畫面還在讀已刪除的資料
    private func deleteLibraryMenu() {
        guard let lib = day.routine else { return }
        let target = day
        let remaining = lib.sortedDays.filter { $0.id != target.id }
        dismiss()
        Task { @MainActor in
            try? await Task.sleep(for: .milliseconds(450))
            context.delete(target)
            for (i, d) in remaining.enumerated() { d.order = i }
            try? context.save()
        }
    }

    private func append(_ ex: Exercise) {
        let order = (day.items.map(\.order).max() ?? -1) + 1
        let item = PlanItem(order: order, sets: 3, repMin: 8, repMax: 12, restSeconds: defaultRest)
        context.insert(item)
        item.exercise = ex
        item.dayPlan = day
    }

    private func deleteItems(_ offsets: IndexSet) {
        let items = day.sortedItems
        for i in offsets { context.delete(items[i]) }
        renumber(items.enumerated().filter { !offsets.contains($0.offset) }.map(\.element))
    }

    private func moveItems(_ source: IndexSet, _ destination: Int) {
        var items = day.sortedItems
        items.move(fromOffsets: source, toOffset: destination)
        renumber(items)
    }

    private func renumber(_ items: [PlanItem]) {
        for (i, it) in items.enumerated() { it.order = i }
    }
}

struct PlanItemEditorView: View {
    @Bindable var item: PlanItem
    @State private var showReplace = false

    var body: some View {
        Form {
            Section("動作") {
                HStack {
                    Text(item.exercise?.name ?? "（動作已刪除）")
                    Spacer()
                    Button("更換") { showReplace = true }
                }
                if let ex = item.exercise {
                    Text(ex.tagLine).font(.footnote).foregroundStyle(Theme.sub)
                }
            }
            Section("組數與次數") {
                Stepper("組數：\(item.sets)", value: $item.sets, in: 1...10)
                Stepper("最少次數：\(item.repMin)", value: $item.repMin, in: 1...50)
                    .onChange(of: item.repMin) { if item.repMax < item.repMin { item.repMax = item.repMin } }
                Stepper("最多次數：\(item.repMax)", value: $item.repMax, in: 1...50)
                    .onChange(of: item.repMax) { if item.repMin > item.repMax { item.repMin = item.repMax } }
            }
            Section {
                Stepper("組間休息：\(item.restSeconds) 秒", value: $item.restSeconds, in: 30...180, step: 15)
            } footer: {
                Text("上次每組都做到最多次數時，App 會建議下次加重。")
            }
        }
        .themedList()
        .navigationTitle("設定動作")
        .navigationBarTitleDisplayMode(.inline)
        .sheet(isPresented: $showReplace) {
            ExercisePickerView(single: true) { picked in
                if let ex = picked.first { item.exercise = ex }
            }
        }
    }
}

/// 從動作庫挑動作（可多選）
struct ExercisePickerView: View {
    var single = false
    var onDone: ([Exercise]) -> Void
    @Environment(\.dismiss) private var dismiss
    @Query(sort: \Exercise.createdAt) private var all: [Exercise]
    @State private var search = ""
    @State private var part: BodyPart?
    @State private var selected: [Exercise] = []

    private var shown: [Exercise] {
        all.sorted { $0.sortIndex < $1.sortIndex }.filter { e in
            (part == nil || e.part == part)
                && (search.isEmpty || e.name.localizedCaseInsensitiveContains(search) || e.englishName.localizedCaseInsensitiveContains(search))
        }
    }

    var body: some View {
        NavigationStack {
            List {
                Section {
                    ScrollView(.horizontal, showsIndicators: false) {
                        HStack(spacing: 8) {
                            Chip(title: "全部", selected: part == nil) { part = nil }
                            ForEach(BodyPart.allCases) { p in Chip(title: p.rawValue, selected: part == p) { part = p } }
                        }
                    }
                    .listRowBackground(Color.clear)
                    .listRowInsets(EdgeInsets())
                }
                ForEach(shown) { e in
                    let isOn = selected.contains { $0.id == e.id }
                    Button {
                        if single {
                            onDone([e])
                            dismiss()
                        } else if isOn {
                            selected.removeAll { $0.id == e.id }
                        } else {
                            selected.append(e)
                        }
                    } label: {
                        HStack {
                            VStack(alignment: .leading, spacing: 2) {
                                Text(e.name).foregroundStyle(Theme.text)
                                Text(e.tagLine).font(.caption).foregroundStyle(Theme.sub)
                            }
                            Spacer()
                            if isOn { Image(systemName: "checkmark.circle.fill").foregroundStyle(Theme.accent) }
                        }
                    }
                }
            }
            .themedList()
            .searchable(text: $search, prompt: "搜尋動作")
            .navigationTitle(single ? "選擇動作" : "新增動作")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) { Button("取消") { dismiss() } }
                if !single {
                    ToolbarItem(placement: .confirmationAction) {
                        Button("加入（\(selected.count)）") {
                            onDone(selected)
                            dismiss()
                        }
                        .disabled(selected.isEmpty)
                    }
                }
            }
        }
    }
}

import SwiftUI
import SwiftData

/// 編輯一天的菜單：名稱、部位、排在星期幾、動作與組數次數休息
struct DayPlanEditorView: View {
    @Bindable var day: DayPlan
    @Environment(\.modelContext) private var context
    @AppStorage(SettingsKey.defaultRest) private var defaultRest = 90
    @State private var showPicker = false

    var body: some View {
        Form {
            Section("基本資料") {
                TextField("菜單名稱", text: $day.name)
                TextField("訓練部位（例如：胸・肩・三頭）", text: $day.parts)
            }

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
                    Label("新增動作", systemImage: "plus.circle.fill")
                }
            } header: {
                Text("動作（\(day.items.count) 個・\(day.totalSets) 組・約 \(day.estimatedMinutes) 分鐘）")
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

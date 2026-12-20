import SwiftUI
import SwiftData

struct LibraryView: View {
    @Query private var all: [Exercise]
    @State private var search = ""
    @State private var filter = "全部"
    @State private var showCustom = false

    private let filters = ["全部", "收藏"] + BodyPart.allCases.map(\.rawValue) + ["自訂"]

    private var shown: [Exercise] {
        all.sorted { $0.sortIndex < $1.sortIndex }.filter { e in
            let matchFilter: Bool
            switch filter {
            case "全部": matchFilter = true
            case "收藏": matchFilter = e.isFavorite
            case "自訂": matchFilter = e.isCustom
            default: matchFilter = e.part.rawValue == filter
            }
            let matchSearch = search.isEmpty
                || e.name.localizedCaseInsensitiveContains(search)
                || e.englishName.localizedCaseInsensitiveContains(search)
            return matchFilter && matchSearch
        }
    }

    var body: some View {
        List {
            Section {
                ScrollView(.horizontal, showsIndicators: false) {
                    HStack(spacing: 8) {
                        ForEach(filters, id: \.self) { f in
                            Chip(title: f, selected: filter == f) { filter = f }
                        }
                    }
                    .padding(.vertical, 4)
                }
                .listRowBackground(Color.clear)
                .listRowInsets(EdgeInsets())
            } footer: {
                Text("\(filter) · 顯示 \(shown.count) 個動作")
            }

            ForEach(shown) { e in
                NavigationLink {
                    ExerciseDetailView(exercise: e, showsClose: false)
                } label: {
                    ExerciseRow(exercise: e)
                }
                .listRowBackground(Theme.card)
            }
        }
        .themedList()
        .searchable(text: $search, prompt: "搜尋動作（中文或英文）")
        .navigationTitle("動作庫")
        .toolbar {
            ToolbarItem(placement: .topBarTrailing) {
                Button { showCustom = true } label: { Label("自訂動作", systemImage: "plus") }
            }
        }
        .sheet(isPresented: $showCustom) { CustomExerciseForm() }
    }
}

struct ExerciseRow: View {
    @Bindable var exercise: Exercise

    var body: some View {
        HStack(spacing: 12) {
            Image(systemName: exercise.symbol)
                .font(.system(size: 18))
                .frame(width: 40, height: 40)
                .foregroundStyle(Theme.accentText)
                .background(Theme.soft, in: RoundedRectangle(cornerRadius: 10))
            VStack(alignment: .leading, spacing: 2) {
                Text(exercise.name).font(.system(size: 16, weight: .semibold)).foregroundStyle(Theme.text)
                Text(exercise.englishName).font(.caption).foregroundStyle(Theme.sub)
                Text(exercise.tagLine).font(.caption2).foregroundStyle(Theme.sub)
            }
            Spacer()
            Button {
                exercise.isFavorite.toggle()
            } label: {
                Image(systemName: exercise.isFavorite ? "star.fill" : "star")
                    .foregroundStyle(exercise.isFavorite ? Theme.accent : Theme.sub)
                    .frame(width: 44, height: 44)
            }
            .buttonStyle(.plain)
            .accessibilityLabel(exercise.isFavorite ? "取消收藏" : "收藏")
        }
    }
}

struct ExerciseDetailView: View {
    @Bindable var exercise: Exercise
    var showsClose = true
    @Environment(\.dismiss) private var dismiss
    @Environment(\.modelContext) private var context
    @Query(sort: \WorkoutSession.startedAt, order: .reverse) private var sessions: [WorkoutSession]
    @AppStorage(SettingsKey.unit) private var unit: WeightUnit = .kg
    @State private var confirmDelete = false

    var body: some View {
        if showsClose {
            NavigationStack { content }
        } else {
            content
        }
    }

    private var content: some View {
            ScrollView {
                VStack(alignment: .leading, spacing: 16) {
                    ZStack {
                        RoundedRectangle(cornerRadius: 20).fill(Theme.soft)
                        Image(systemName: exercise.symbol)
                            .font(.system(size: 72))
                            .foregroundStyle(Theme.accent)
                    }
                    .frame(height: 180)
                    .accessibilityHidden(true)

                    VStack(alignment: .leading, spacing: 4) {
                        Text(exercise.name).font(.system(size: 28, weight: .heavy)).foregroundStyle(Theme.text)
                        Text(exercise.englishName).font(.subheadline).foregroundStyle(Theme.sub)
                    }

                    HStack(spacing: 8) {
                        Badge(text: exercise.part.rawValue)
                        Badge(text: exercise.equipment.rawValue)
                        if !exercise.secondary.isEmpty { Badge(text: exercise.secondary) }
                        if exercise.isCustom { Badge(text: "自訂") }
                    }

                    if let best = Progression.bestWeight(for: exercise, in: sessions) {
                        Card {
                            HStack {
                                Label("個人最佳", systemImage: "trophy.fill").foregroundStyle(Theme.accentText)
                                Spacer()
                                Text(Units.text(best, unit)).font(.headline).foregroundStyle(Theme.text)
                            }
                        }
                    }

                    if !exercise.steps.isEmpty {
                        textList(title: "動作步驟", items: exercise.steps, numbered: true)
                    }
                    if !exercise.mistakes.isEmpty {
                        textList(title: "常見錯誤", items: exercise.mistakes, numbered: false)
                    }

                    if exercise.isCustom {
                        Button("刪除這個自訂動作", role: .destructive) { confirmDelete = true }
                            .buttonStyle(SecondaryButtonStyle())
                    }
                }
                .padding(20)
            }
            .screenBackground()
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) {
                    Button {
                        exercise.isFavorite.toggle()
                    } label: {
                        Image(systemName: exercise.isFavorite ? "star.fill" : "star")
                    }
                    .accessibilityLabel(exercise.isFavorite ? "取消收藏" : "收藏")
                }
                if showsClose {
                    ToolbarItem(placement: .cancellationAction) { Button("關閉") { dismiss() } }
                }
            }
            .confirmationDialog("刪除「\(exercise.name)」？菜單中用到它的地方會一起移除，過去紀錄會保留名稱。", isPresented: $confirmDelete, titleVisibility: .visible) {
                Button("刪除", role: .destructive) {
                    for item in exercise.planItems { context.delete(item) }
                    context.delete(exercise)
                    try? context.save()
                    dismiss()
                }
            }
    }

    private func textList(title: String, items: [String], numbered: Bool) -> some View {
        VStack(alignment: .leading, spacing: 10) {
            Text(title).font(.headline).foregroundStyle(Theme.text)
            ForEach(Array(items.enumerated()), id: \.offset) { i, t in
                HStack(alignment: .firstTextBaseline, spacing: 10) {
                    Text(numbered ? "\(i + 1)" : "•")
                        .font(.system(size: 13, weight: .bold))
                        .foregroundStyle(Theme.accentText)
                        .frame(width: 18)
                    Text(t).foregroundStyle(Theme.text)
                }
            }
        }
    }
}

struct CustomExerciseForm: View {
    @Environment(\.dismiss) private var dismiss
    @Environment(\.modelContext) private var context
    @State private var name = ""
    @State private var english = ""
    @State private var part: BodyPart = .chest
    @State private var secondary = ""
    @State private var equipment: Equipment = .machine
    @State private var steps = ""
    @State private var mistakes = ""

    var body: some View {
        NavigationStack {
            Form {
                Section("名稱") {
                    TextField("中文名稱（必填）", text: $name)
                    TextField("英文名稱（選填）", text: $english)
                }
                Section("分類") {
                    Picker("主要部位", selection: $part) {
                        ForEach(BodyPart.allCases) { Text($0.rawValue).tag($0) }
                    }
                    TextField("次要部位（例如：三頭）", text: $secondary)
                    Picker("器材", selection: $equipment) {
                        ForEach(Equipment.allCases) { Text($0.rawValue).tag($0) }
                    }
                }
                Section {
                    TextField("一行一個步驟", text: $steps, axis: .vertical).lineLimit(3...8)
                } header: { Text("動作步驟") }
                Section {
                    TextField("一行一個", text: $mistakes, axis: .vertical).lineLimit(2...6)
                } header: { Text("常見錯誤") }
            }
            .themedList()
            .navigationTitle("自訂動作")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) { Button("取消") { dismiss() } }
                ToolbarItem(placement: .confirmationAction) {
                    Button("儲存") { save() }
                        .disabled(name.trimmingCharacters(in: .whitespaces).isEmpty)
                }
            }
        }
    }

    private func lines(_ s: String) -> [String] {
        s.split(whereSeparator: \.isNewline).map { $0.trimmingCharacters(in: .whitespaces) }.filter { !$0.isEmpty }
    }

    private func save() {
        let e = Exercise(
            key: "custom-\(UUID().uuidString)",
            name: name.trimmingCharacters(in: .whitespaces),
            englishName: english.trimmingCharacters(in: .whitespaces),
            part: part, secondary: secondary, equipment: equipment,
            steps: lines(steps), mistakes: lines(mistakes), isCustom: true
        )
        context.insert(e)
        try? context.save()
        dismiss()
    }
}

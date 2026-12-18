import SwiftUI
import SwiftData

struct SettingsView: View {
    @Environment(\.modelContext) private var context
    @Query(sort: \WorkoutSession.startedAt) private var sessions: [WorkoutSession]
    @Query private var allExercises: [Exercise]
    private var customExercises: [Exercise] { allExercises.filter(\.isCustom) }

    @AppStorage(SettingsKey.goal) private var goal: Goal = .muscle
    @AppStorage(SettingsKey.level) private var level: Level = .intermediate
    @AppStorage(SettingsKey.daysPerWeek) private var days = 4
    @AppStorage(SettingsKey.minutes) private var minutes = 60
    @AppStorage(SettingsKey.equipment) private var equipment: EquipmentAccess = .gym
    @AppStorage(SettingsKey.appearance) private var appearance: Appearance = .system
    @AppStorage(SettingsKey.unit) private var unit: WeightUnit = .kg
    @AppStorage(SettingsKey.defaultRest) private var defaultRest = 90
    @AppStorage(SettingsKey.vibrate) private var vibrate = true
    @AppStorage(SettingsKey.autoProgress) private var autoProgress = true

    @State private var editProfile = false
    @State private var csvURL: URL?

    var body: some View {
        NavigationStack {
            Form {
                Section {
                    Button { editProfile = true } label: {
                        HStack(spacing: 14) {
                            Image(systemName: "figure.strengthtraining.traditional")
                                .font(.system(size: 22))
                                .frame(width: 52, height: 52)
                                .foregroundStyle(Theme.onAccent)
                                .background(Theme.accent, in: Circle())
                            VStack(alignment: .leading, spacing: 3) {
                                Text("目標：\(goal.title)").font(.headline).foregroundStyle(Theme.text)
                                Text("每週 \(days) 天・每次 \(minutes) 分鐘・\(equipment.title)・\(level.short)")
                                    .font(.footnote).foregroundStyle(Theme.sub)
                            }
                            Spacer()
                            Image(systemName: "chevron.right").font(.caption.bold()).foregroundStyle(Theme.sub)
                        }
                    }
                }
                .listRowBackground(Theme.card)

                Section("外觀") {
                    Picker("外觀", selection: $appearance) {
                        ForEach(Appearance.allCases) { Text($0.title).tag($0) }
                    }
                    .pickerStyle(.segmented)
                    .listRowInsets(EdgeInsets(top: 10, leading: 12, bottom: 10, trailing: 12))
                }
                .listRowBackground(Theme.card)

                Section("訓練") {
                    Picker("重量單位", selection: $unit) {
                        ForEach(WeightUnit.allCases) { Text($0.rawValue).tag($0) }
                    }
                    .pickerStyle(.segmented)
                    Stepper("預設組間休息：\(defaultRest) 秒", value: $defaultRest, in: 30...180, step: 15)
                    Toggle("休息結束時震動", isOn: $vibrate)
                    Toggle("自動建議加重", isOn: $autoProgress)
                }
                .listRowBackground(Theme.card)

                Section("其他") {
                    NavigationLink {
                        CustomExercisesView()
                    } label: {
                        LabeledContent("自訂動作管理", value: "\(customExercises.count) 個")
                    }
                    if let csvURL {
                        ShareLink(item: csvURL) {
                            Label("匯出訓練紀錄（CSV）", systemImage: "square.and.arrow.up")
                        }
                    } else {
                        Label("匯出訓練紀錄（CSV）", systemImage: "square.and.arrow.up").foregroundStyle(Theme.sub)
                    }
                }
                .listRowBackground(Theme.card)

                Section {
                    LabeledContent("版本", value: Bundle.main.infoDictionary?["CFBundleShortVersionString"] as? String ?? "1.0")
                } footer: {
                    Text("所有資料只存在這支手機上，不需要註冊帳號。")
                }
                .listRowBackground(Theme.card)
            }
            .themedList()
            .navigationTitle("我的")
            .tint(Theme.accent)
            .sheet(isPresented: $editProfile) { OnboardingView(mode: .edit) }
            .task(id: sessions.count) { csvURL = CSVExporter.write(sessions: sessions) }
        }
    }
}

struct CustomExercisesView: View {
    @Environment(\.modelContext) private var context
    @Query(sort: \Exercise.createdAt) private var allExercises: [Exercise]
    private var items: [Exercise] { allExercises.filter(\.isCustom) }
    @State private var showNew = false

    var body: some View {
        List {
            if items.isEmpty {
                Text("還沒有自訂動作。").foregroundStyle(Theme.sub)
            }
            ForEach(items) { e in
                NavigationLink {
                    ExerciseDetailView(exercise: e, showsClose: false)
                } label: {
                    ExerciseRow(exercise: e)
                }
            }
            .onDelete { offsets in
                for i in offsets {
                    for p in items[i].planItems { context.delete(p) }
                    context.delete(items[i])
                }
                try? context.save()
            }
            .listRowBackground(Theme.card)
        }
        .themedList()
        .navigationTitle("自訂動作")
        .toolbar {
            ToolbarItem(placement: .topBarTrailing) {
                Button { showNew = true } label: { Label("新增", systemImage: "plus") }
            }
        }
        .sheet(isPresented: $showNew) { CustomExerciseForm() }
    }
}

enum CSVExporter {
    static func write(sessions: [WorkoutSession]) -> URL? {
        let f = DateFormatter()
        f.locale = Locale(identifier: "en_US_POSIX")
        f.dateFormat = "yyyy-MM-dd HH:mm"
        var lines = ["日期,菜單,動作,第幾組,重量(kg),次數,完成,備註"]
        for s in sessions {
            for r in s.sets.sorted(by: { ($0.exerciseOrder, $0.setIndex) < ($1.exerciseOrder, $1.setIndex) }) {
                let row = [
                    f.string(from: s.startedAt), s.title, r.exerciseName, "\(r.setIndex + 1)",
                    Units.number(r.weightKg), "\(r.reps)", r.isDone ? "是" : "否", r.note
                ].map(escape)
                lines.append(row.joined(separator: ","))
            }
        }
        let url = FileManager.default.temporaryDirectory.appendingPathComponent("今天練什麼-訓練紀錄.csv")
        // 加上 BOM，讓 Excel 正確顯示中文
        let text = "\u{FEFF}" + lines.joined(separator: "\n")
        do {
            try text.write(to: url, atomically: true, encoding: .utf8)
            return url
        } catch {
            return nil
        }
    }

    private static func escape(_ s: String) -> String {
        if s.contains(",") || s.contains("\"") || s.contains("\n") {
            return "\"" + s.replacingOccurrences(of: "\"", with: "\"\"") + "\""
        }
        return s
    }
}

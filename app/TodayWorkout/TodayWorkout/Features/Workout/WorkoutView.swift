import SwiftUI
import SwiftData
import AudioToolbox
import UIKit

struct PRItem: Identifiable {
    let id = UUID()
    let name: String
    let weightKg: Double
    let reps: Int
}

/// 訓練流程：進行中 → 完成摘要
struct WorkoutFlowView: View {
    @Bindable var draft: WorkoutDraft
    var onFinished: () -> Void
    @Environment(\.dismiss) private var dismiss
    @State private var saved: (session: WorkoutSession, prs: [PRItem])?

    var body: some View {
        if let saved {
            SummaryView(session: saved.session, prs: saved.prs, unit: draft.unit) {
                onFinished()
                dismiss()
            }
        } else {
            WorkoutView(draft: draft, onSaved: { s, prs in
                withAnimation { saved = (s, prs) }
            }, onDiscard: {
                RestNotifier.cancel()
                dismiss()
            })
        }
    }
}

struct WorkoutView: View {
    @Bindable var draft: WorkoutDraft
    var onSaved: (WorkoutSession, [PRItem]) -> Void
    var onDiscard: () -> Void

    @Environment(\.modelContext) private var context
    @Query(sort: \WorkoutSession.startedAt, order: .reverse) private var sessions: [WorkoutSession]
    @AppStorage(SettingsKey.vibrate) private var vibrate = true
    @AppStorage(SettingsKey.defaultRest) private var defaultRest = 90

    @State private var now = Date()
    @State private var showFinishConfirm = false
    @State private var showDiscardConfirm = false
    @State private var showNote = false
    @State private var detail: Exercise?
    @FocusState private var focused: Bool

    private let ticker = Timer.publish(every: 0.5, on: .main, in: .common).autoconnect()

    private var idx: Int { min(draft.currentIndex, max(0, draft.exercises.count - 1)) }

    var body: some View {
        NavigationStack {
            Group {
                if draft.exercises.isEmpty {
                    ContentUnavailableView("這天的菜單沒有動作", systemImage: "list.bullet", description: Text("請到「菜單」分頁加入動作。"))
                } else {
                    ScrollView {
                        VStack(alignment: .leading, spacing: 16) {
                            exerciseHeader
                            if draft.restEnd != nil { restCard }
                            setsTable
                            if let s = draft.exercises[idx].suggestion { suggestionCard(s) }
                            nextCard
                        }
                        .padding(.horizontal, 20)
                        .readableWidth()
                        .padding(.bottom, 32)
                    }
                    .scrollDismissesKeyboard(.interactively)
                }
            }
            .screenBackground()
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .topBarLeading) {
                    Menu {
                        Button(role: .destructive) { showDiscardConfirm = true } label: { Label("放棄這次訓練", systemImage: "trash") }
                    } label: {
                        Image(systemName: "xmark").font(.system(size: 16, weight: .bold))
                    }
                    .accessibilityLabel("離開訓練")
                }
                ToolbarItem(placement: .principal) {
                    VStack(spacing: 0) {
                        Text(draft.title).font(.system(size: 15, weight: .bold)).foregroundStyle(Theme.text)
                        Text(Fmt.clock(Int(now.timeIntervalSince(draft.startedAt))))
                            .font(.system(size: 12, weight: .semibold).monospacedDigit()).foregroundStyle(Theme.sub)
                    }
                }
                ToolbarItem(placement: .topBarTrailing) {
                    Button("完成") { attemptFinish() }
                        .font(.system(size: 16, weight: .bold))
                        .foregroundStyle(Theme.accentText)
                }
                ToolbarItemGroup(placement: .keyboard) {
                    Spacer()
                    Button("完成") { focused = false }
                }
            }
            .confirmationDialog("還有 \(draft.totalSets - draft.doneSets) 組沒有打勾，要結束訓練嗎？", isPresented: $showFinishConfirm, titleVisibility: .visible) {
                Button("結束並儲存") { finish() }
                Button("繼續訓練", role: .cancel) {}
            }
            .confirmationDialog("放棄這次訓練？紀錄不會儲存。", isPresented: $showDiscardConfirm, titleVisibility: .visible) {
                Button("放棄", role: .destructive) { onDiscard() }
                Button("繼續訓練", role: .cancel) {}
            }
            .alert("備註", isPresented: $showNote) {
                TextField("例如：握距加寬、肩膀有點緊", text: $draft.exercises[idx].note)
                Button("完成") {}
            }
            .sheet(item: $detail) { ExerciseDetailView(exercise: $0) }
        }
        .onReceive(ticker) { t in
            now = t
            checkRest()
        }
    }

    // MARK: - 區塊

    private var exerciseHeader: some View {
        let ex = draft.exercises[idx]
        return VStack(alignment: .leading, spacing: 6) {
            Menu {
                ForEach(Array(draft.exercises.enumerated()), id: \.element.id) { i, e in
                    Button {
                        draft.currentIndex = i
                    } label: {
                        if e.isComplete {
                            Label("\(i + 1). \(e.exercise.name)", systemImage: "checkmark")
                        } else {
                            Text("\(i + 1). \(e.exercise.name)（\(e.doneCount)/\(e.sets.count)）")
                        }
                    }
                }
            } label: {
                HStack(spacing: 4) {
                    Text("動作 \(idx + 1) / \(draft.exercises.count) · \(ex.sets.count) 組 × \(ex.repText) 下")
                    Image(systemName: "chevron.down").font(.caption2.bold())
                }
                .font(.system(size: 13, weight: .semibold))
                .foregroundStyle(Theme.accentText)
            }
            Text(ex.exercise.name).font(.system(size: 30, weight: .heavy)).foregroundStyle(Theme.text)
            HStack(spacing: 6) {
                Text(ex.exercise.partsLine).foregroundStyle(Theme.sub)
                Text("·").foregroundStyle(Theme.sub)
                Button("看動作說明") { detail = ex.exercise }
                    .foregroundStyle(Theme.accentText)
            }
            .font(.subheadline)
        }
        .padding(.top, 8)
    }

    private var restCard: some View {
        let remaining = Int(ceil((draft.restEnd ?? now).timeIntervalSince(now)))
        let progress = draft.restTotal > 0 ? Double(max(0, remaining)) / Double(draft.restTotal) : 0
        return Card(padding: 16, highlighted: true) {
            HStack(spacing: 14) {
                ZStack {
                    Circle().stroke(Theme.line, lineWidth: 6)
                    Circle().trim(from: 0, to: progress)
                        .stroke(Theme.accent, style: StrokeStyle(lineWidth: 6, lineCap: .round))
                        .rotationEffect(.degrees(-90))
                }
                .frame(width: 54, height: 54)
                VStack(alignment: .leading, spacing: 2) {
                    Text("組間休息").font(.caption).foregroundStyle(Theme.sub)
                    Text(Fmt.clock(remaining)).font(.system(size: 32, weight: .heavy).monospacedDigit()).foregroundStyle(Theme.text)
                }
                Spacer()
                HStack(spacing: 8) {
                    restButton("−15") { adjustRest(-15) }
                    restButton("+15") { adjustRest(15) }
                    restButton("跳過") { stopRest() }
                }
            }
        }
    }

    private func restButton(_ title: String, action: @escaping () -> Void) -> some View {
        Button(action: action) {
            Text(title)
                .font(.system(size: 14, weight: .bold))
                .frame(minWidth: 44, minHeight: 44)
                .foregroundStyle(Theme.text)
                .background(Theme.bg, in: RoundedRectangle(cornerRadius: 10))
        }
        .buttonStyle(.plain)
    }

    private var setsTable: some View {
        let ex = draft.exercises[idx]
        return Card(padding: 12) {
            VStack(spacing: 8) {
                HStack {
                    Text("組").frame(width: 28)
                    Text("上次").frame(maxWidth: .infinity, alignment: .leading)
                    Text("重量 \(draft.unit.rawValue)").frame(width: 84)
                    Text("次數").frame(width: 60)
                    Text("完成").frame(width: 44)
                }
                .font(.caption.weight(.semibold))
                .foregroundStyle(Theme.sub)

                ForEach(Array(ex.sets.indices), id: \.self) { j in
                    setRow(j)
                }

                HStack(spacing: 8) {
                    Button { draft.addSet(to: idx) } label: { Label("新增一組", systemImage: "plus") }
                    Button { draft.removeSet(from: idx) } label: { Label("減少一組", systemImage: "minus") }
                        .disabled(ex.sets.count <= 1)
                    Button { showNote = true } label: { Label(ex.note.isEmpty ? "加備註" : "改備註", systemImage: "square.and.pencil") }
                }
                .buttonStyle(SecondaryButtonStyle())
                .font(.system(size: 13, weight: .semibold))
                .padding(.top, 4)

                if !ex.note.isEmpty {
                    Text("備註：\(ex.note)").font(.footnote).foregroundStyle(Theme.sub)
                        .frame(maxWidth: .infinity, alignment: .leading)
                }
            }
        }
    }

    private func setRow(_ j: Int) -> some View {
        let set = draft.exercises[idx].sets[j]
        return HStack {
            Text("\(j + 1)").font(.system(size: 15, weight: .bold)).frame(width: 28).foregroundStyle(Theme.text)
            Text(set.lastText).font(.system(size: 14).monospacedDigit()).foregroundStyle(Theme.sub)
                .frame(maxWidth: .infinity, alignment: .leading)
            TextField("0", value: $draft.exercises[idx].sets[j].weight, format: .number)
                .keyboardType(.decimalPad)
                .focused($focused)
                .multilineTextAlignment(.center)
                .font(.system(size: 17, weight: .semibold).monospacedDigit())
                .frame(width: 76, height: 44)
                .background(Theme.bg, in: RoundedRectangle(cornerRadius: 10))
                .frame(width: 84)
                .accessibilityLabel("第 \(j + 1) 組重量")
            TextField("0", value: $draft.exercises[idx].sets[j].reps, format: .number)
                .keyboardType(.numberPad)
                .focused($focused)
                .multilineTextAlignment(.center)
                .font(.system(size: 17, weight: .semibold).monospacedDigit())
                .frame(width: 52, height: 44)
                .background(Theme.bg, in: RoundedRectangle(cornerRadius: 10))
                .frame(width: 60)
                .accessibilityLabel("第 \(j + 1) 組次數")
            Button {
                toggle(j)
            } label: {
                Image(systemName: "checkmark")
                    .font(.system(size: 16, weight: .heavy))
                    .frame(width: 44, height: 44)
                    .foregroundStyle(set.done ? Theme.onAccent : Theme.sub)
                    .background(set.done ? Theme.accent : Color.clear, in: RoundedRectangle(cornerRadius: 10))
                    .overlay(RoundedRectangle(cornerRadius: 10).strokeBorder(set.done ? Color.clear : Theme.line, lineWidth: 1.5))
            }
            .buttonStyle(.plain)
            .accessibilityLabel(set.done ? "第 \(j + 1) 組已完成" : "完成第 \(j + 1) 組")
        }
        .opacity(set.done ? 0.75 : 1)
    }

    private func suggestionCard(_ kg: Double) -> some View {
        let ex = draft.exercises[idx]
        return HStack(alignment: .top, spacing: 10) {
            Image(systemName: "arrow.up.right.circle.fill").foregroundStyle(Theme.accent).font(.title3)
            (Text("上次 \(ex.lastSetCount) 組都做到 \(ex.repMax) 下（區間上限），這次建議加重到 ")
             + Text("\(Units.number(kg)) \(draft.unit.rawValue)").bold().foregroundColor(Theme.accentText)
             + Text("。"))
                .font(.subheadline)
                .foregroundStyle(Theme.text)
        }
        .padding(14)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(Theme.soft, in: RoundedRectangle(cornerRadius: 14))
    }

    @ViewBuilder
    private var nextCard: some View {
        if idx + 1 < draft.exercises.count {
            let next = draft.exercises[idx + 1]
            Card {
                HStack {
                    VStack(alignment: .leading, spacing: 2) {
                        Text("下一個動作").font(.caption).foregroundStyle(Theme.sub)
                        Text("\(next.exercise.name) · \(next.sets.count) 組").font(.headline).foregroundStyle(Theme.text)
                    }
                    Spacer()
                    if idx > 0 {
                        Button("上一個") { go(idx - 1) }.buttonStyle(.bordered)
                    }
                    Button("下一個") { go(idx + 1) }
                        .buttonStyle(.borderedProminent)
                        .foregroundStyle(Theme.onAccent)
                }
            }
        } else {
            VStack(spacing: 10) {
                if idx > 0 {
                    Button("回到上一個動作") { go(idx - 1) }.buttonStyle(SecondaryButtonStyle())
                }
                Button("完成訓練") { attemptFinish() }.buttonStyle(PrimaryButtonStyle())
            }
        }
    }

    // MARK: - 動作

    private func go(_ i: Int) {
        focused = false
        withAnimation(.easeInOut(duration: 0.2)) { draft.currentIndex = i }
    }

    private func toggle(_ j: Int) {
        focused = false
        draft.exercises[idx].sets[j].done.toggle()
        if draft.exercises[idx].sets[j].done {
            startRest(seconds: draft.exercises[idx].rest > 0 ? draft.exercises[idx].rest : defaultRest)
            // 這個動作做完了，自動跳到下一個
            if draft.exercises[idx].isComplete, idx + 1 < draft.exercises.count {
                let target = idx + 1
                DispatchQueue.main.asyncAfter(deadline: .now() + 0.6) { go(target) }
            }
        } else {
            stopRest()
        }
    }

    private func startRest(seconds: Int) {
        draft.restTotal = seconds
        let end = Date().addingTimeInterval(TimeInterval(seconds))
        draft.restEnd = end
        RestNotifier.schedule(at: end, next: nextSetName())
    }

    private func adjustRest(_ delta: Int) {
        guard let end = draft.restEnd else { return }
        let newEnd = end.addingTimeInterval(TimeInterval(delta))
        if newEnd <= Date() { stopRest(); return }
        draft.restEnd = newEnd
        draft.restTotal = max(1, draft.restTotal + delta)
        RestNotifier.schedule(at: newEnd, next: nextSetName())
    }

    private func stopRest() {
        draft.restEnd = nil
        RestNotifier.cancel()
    }

    private func checkRest() {
        guard let end = draft.restEnd, now >= end else { return }
        draft.restEnd = nil
        if vibrate {
            UINotificationFeedbackGenerator().notificationOccurred(.success)
            AudioServicesPlaySystemSound(kSystemSoundID_Vibrate)
        }
    }

    private func nextSetName() -> String {
        let ex = draft.exercises[idx]
        if !ex.isComplete { return ex.exercise.name }
        return draft.exercises[safe: idx + 1]?.exercise.name ?? ex.exercise.name
    }

    private func attemptFinish() {
        focused = false
        if draft.doneSets == 0 {
            showDiscardConfirm = true
        } else if draft.doneSets < draft.totalSets {
            showFinishConfirm = true
        } else {
            finish()
        }
    }

    private func finish() {
        RestNotifier.cancel()
        draft.restEnd = nil

        // 先算個人最佳紀錄（和以前的紀錄比）
        var prs: [PRItem] = []
        for ex in draft.exercises {
            let done = ex.sets.filter(\.done)
            guard let best = done.max(by: { $0.weight < $1.weight }), best.weight > 0 else { continue }
            let bestKg = Units.toKg(best.weight, draft.unit)
            if let prior = Progression.bestWeight(for: ex.exercise, in: sessions), bestKg > prior + 0.01 {
                prs.append(PRItem(name: ex.exercise.name, weightKg: bestKg, reps: best.reps))
            }
        }

        let session = WorkoutSession(
            title: draft.title, parts: draft.parts, routineName: draft.routine?.name ?? "",
            dayPlanID: draft.dayPlan?.id, startedAt: draft.startedAt, endedAt: .now
        )
        context.insert(session)
        for (ei, ex) in draft.exercises.enumerated() {
            for (si, s) in ex.sets.enumerated() {
                let r = SetRecord(exerciseName: ex.exercise.name, exerciseOrder: ei, setIndex: si,
                                  weightKg: Units.toKg(s.weight, draft.unit), reps: s.reps, isDone: s.done, note: ex.note)
                context.insert(r)
                r.exercise = ex.exercise
                r.session = session
            }
        }

        // 輪替：練完自動換下一天
        if let routine = draft.routine, let day = draft.dayPlan {
            let days = routine.sortedDays
            if let i = days.firstIndex(where: { $0.id == day.id }) {
                routine.nextDayIndex = (i + 1) % max(1, days.count)
            }
        }
        try? context.save()
        onSaved(session, prs)
    }
}

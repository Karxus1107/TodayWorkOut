import SwiftUI
import SwiftData

struct SummaryView: View {
    @Bindable var session: WorkoutSession
    let prs: [PRItem]
    let unit: WeightUnit
    var onClose: () -> Void
    @Environment(\.modelContext) private var context

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 18) {
                VStack(alignment: .leading, spacing: 6) {
                    Image(systemName: "checkmark.seal.fill")
                        .font(.system(size: 44)).foregroundStyle(Theme.accent)
                    Text("訓練完成！").font(.system(size: 32, weight: .heavy)).foregroundStyle(Theme.text)
                    Text("\(session.title) · \(Fmt.monthDay(session.startedAt))").font(.subheadline).foregroundStyle(Theme.sub)
                }
                .padding(.top, 24)

                HStack(spacing: 10) {
                    stat("訓練時間", Fmt.minutes(session.duration))
                    stat("總訓練量", "\(Fmt.grouped(Units.display(session.volumeKg, unit))) \(unit.rawValue)")
                    stat("完成組數", "\(session.doneSets.count) / \(session.sets.count)")
                }

                if !prs.isEmpty {
                    Card(highlighted: true) {
                        VStack(alignment: .leading, spacing: 8) {
                            Label("新的個人最佳紀錄", systemImage: "trophy.fill")
                                .font(.system(size: 14, weight: .bold)).foregroundStyle(Theme.accentText)
                            ForEach(prs) { pr in
                                Text("\(pr.name) \(Units.text(pr.weightKg, unit)) × \(pr.reps) 下")
                                    .font(.headline).foregroundStyle(Theme.text)
                            }
                        }
                    }
                }

                Card(padding: 0) {
                    VStack(spacing: 0) {
                        ForEach(Array(session.groups.enumerated()), id: \.offset) { i, g in
                            if i > 0 { Divider().overlay(Theme.line) }
                            HStack {
                                Text(g.name).foregroundStyle(Theme.text)
                                Spacer()
                                Text(bestText(g.sets)).font(.subheadline.monospacedDigit()).foregroundStyle(Theme.sub)
                            }
                            .padding(.horizontal, 16).padding(.vertical, 12)
                        }
                    }
                }

                VStack(alignment: .leading, spacing: 10) {
                    Text("今天感覺如何？").font(.headline).foregroundStyle(Theme.text)
                    HStack(spacing: 8) {
                        ForEach(Feeling.allCases) { f in
                            Chip(title: f.rawValue, selected: session.feeling == f) { session.feeling = f }
                        }
                    }
                }

                Button("儲存並回到首頁") {
                    try? context.save()
                    onClose()
                }
                .buttonStyle(PrimaryButtonStyle())
                .padding(.top, 8)
            }
            .padding(.horizontal, 20)
            .readableWidth()
            .padding(.bottom, 32)
        }
        .screenBackground()
    }

    private func stat(_ title: String, _ value: String) -> some View {
        VStack(alignment: .leading, spacing: 4) {
            Text(title).font(.caption).foregroundStyle(Theme.sub)
            Text(value).font(.system(size: 18, weight: .heavy).monospacedDigit()).foregroundStyle(Theme.text)
                .minimumScaleFactor(0.7).lineLimit(1)
        }
        .padding(14)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(Theme.card, in: RoundedRectangle(cornerRadius: 14))
        .overlay(RoundedRectangle(cornerRadius: 14).strokeBorder(Theme.line))
    }

    private func bestText(_ sets: [SetRecord]) -> String {
        guard let best = sets.filter(\.isDone).max(by: { ($0.weightKg, $0.reps) < ($1.weightKg, $1.reps) }) else { return "未完成" }
        return "\(Units.text(best.weightKg, unit)) × \(best.reps)"
    }
}

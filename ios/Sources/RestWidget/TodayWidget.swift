import RestShared
import SwiftUI
import WidgetKit

// 與 styles.css 的 --accent-text、--ok-text 相同
private func adaptive(_ light: UInt32, _ dark: UInt32) -> Color {
    Color(uiColor: UIColor { traits in
        let hex = traits.userInterfaceStyle == .dark ? dark : light
        return UIColor(red: CGFloat(hex >> 16 & 0xFF) / 255, green: CGFloat(hex >> 8 & 0xFF) / 255,
                       blue: CGFloat(hex & 0xFF) / 255, alpha: 1)
    })
}
private let accentText = adaptive(0xB93E0B, 0xFF8A57)
private let okText = adaptive(0x136B34, 0x4ADE80)

/// 主畫面小工具：今天練什麼
struct TodayWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: TodayMenu.widgetKind, provider: TodayProvider()) { entry in
            TodayView(menu: entry.menu).containerBackground(.background, for: .widget)
        }
        .configurationDisplayName("今天練什麼")
        .description("看今天的菜單，練完會自動更新。")
        .supportedFamilies([.systemSmall, .systemMedium])
    }
}

private struct TodayEntry: TimelineEntry {
    let date: Date
    let menu: TodayMenu
}

private struct TodayProvider: TimelineProvider {
    func placeholder(in context: Context) -> TodayEntry {
        entry(TodayMenu(date: .now, kicker: "今天練", title: "推日 Push", sub: "胸・肩・三頭"))
    }

    func getSnapshot(in context: Context, completion: @escaping (TodayEntry) -> Void) {
        completion(load()[0])
    }

    /// 一天一筆，過了午夜自動換到隔天；資料有變時 App 會要求重新整理
    func getTimeline(in context: Context, completion: @escaping (Timeline<TodayEntry>) -> Void) {
        completion(Timeline(entries: load(), policy: .never))
    }

    private func entry(_ menu: TodayMenu) -> TodayEntry { TodayEntry(date: menu.date, menu: menu) }

    private func load() -> [TodayEntry] {
        guard let file = TodayMenu.file else {
            return [entry(TodayMenu(date: .now, kicker: "今天練什麼", title: "讀不到資料", sub: "小工具沒有共用資料的權限"))]
        }
        let days = (try? JSONDecoder().decode([TodayMenu].self, from: Data(contentsOf: file))) ?? []
        let today = Calendar.current.startOfDay(for: .now)
        var entries = days.filter { $0.date >= today }.map(entry)
        // 太久沒打開 App，後面的菜單就不準了
        let end = entries.last.flatMap { Calendar.current.date(byAdding: .day, value: 1, to: $0.date) } ?? .now
        entries.append(entry(TodayMenu(date: end, kicker: "今天練什麼", title: "打開 App", sub: "看今天的菜單")))
        return entries
    }
}

private struct TodayView: View {
    @Environment(\.widgetFamily) private var family
    let menu: TodayMenu

    var body: some View {
        HStack(alignment: .top, spacing: 16) {
            VStack(alignment: .leading, spacing: 4) {
                Text(menu.kicker).font(.caption.bold()).foregroundStyle(menu.done ? okText : accentText).widgetAccentable()
                Text(menu.title).font(.title2.bold()).lineLimit(2).minimumScaleFactor(0.7)
                Text(menu.sub).font(.subheadline).foregroundStyle(.secondary).lineLimit(2).minimumScaleFactor(0.8)
                Spacer(minLength: 0)
                Text(menu.foot).font(.caption).foregroundStyle(.secondary).lineLimit(1).minimumScaleFactor(0.8)
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
            if family == .systemMedium, !menu.items.isEmpty { list }
        }
    }

    /// 放得下 5 行；超過就顯示前 4 個加上剩下幾個
    private var list: some View {
        VStack(alignment: .leading, spacing: 5) {
            ForEach(Array(menu.items.prefix(menu.items.count > 5 ? 4 : 5).enumerated()), id: \.offset) { _, item in
                HStack(spacing: 6) {
                    Text(item.name).lineLimit(1)
                    Spacer(minLength: 0)
                    Text("\(item.sets) 組").foregroundStyle(.secondary).fixedSize()
                }
            }
            if menu.items.count > 5 { Text("還有 \(menu.items.count - 4) 個動作").foregroundStyle(.secondary) }
        }
        .font(.footnote)
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
    }
}

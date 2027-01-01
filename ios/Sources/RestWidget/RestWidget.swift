import ActivityKit
import RestShared
import SwiftUI
import WidgetKit

// 與 styles.css 深色主題相同
private let accent = Color(red: 1, green: 0x6B / 255, blue: 0x2C / 255)
private let background = Color(red: 0x0E / 255, green: 0x0F / 255, blue: 0x12 / 255)
private let secondary = Color(red: 0xA3 / 255, green: 0xA9 / 255, blue: 0xB4 / 255)

@main
struct RestWidgets: WidgetBundle {
    var body: some Widget {
        RestLiveActivity()
        TodayWidget()
    }
}

// 倒數由系統更新，App 在背景被暫停也會繼續走；時間到之後 isStale 變成 true，圓圈改成打勾。
struct RestLiveActivity: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: RestAttributes.self) { context in
            let rest = context.state, isOver = context.isStale
            HStack(spacing: 16) {
                VStack(alignment: .leading, spacing: 0) {
                    Text("組間休息").font(.subheadline).foregroundStyle(secondary)
                    Countdown(rest: rest, isOver: isOver, size: 48, alignment: .leading)
                    Text(rest.next).font(.headline).foregroundStyle(.white).lineLimit(1).minimumScaleFactor(0.75)
                }
                .frame(maxWidth: .infinity, alignment: .leading)
                Ring(rest: rest, isOver: isOver, size: 72) {
                    Image(systemName: "dumbbell.fill").font(.system(size: 24)).foregroundStyle(accent)
                }
            }
            .padding(16)
            .activityBackgroundTint(background) // 固定深色，橘色數字在任何桌布上都清楚
            .activitySystemActionForegroundColor(.white)
        } dynamicIsland: { context in
            let rest = context.state, isOver = context.isStale
            return DynamicIsland {
                DynamicIslandExpandedRegion(.leading) {
                    Ring(rest: rest, isOver: isOver, size: 52) {
                        Image(systemName: "dumbbell.fill").font(.system(size: 17)).foregroundStyle(accent)
                    }
                    .padding(.leading, 4)
                }
                DynamicIslandExpandedRegion(.trailing) {
                    Countdown(rest: rest, isOver: isOver, size: 44, alignment: .trailing)
                        .frame(width: 136, height: 52, alignment: .trailing)
                        .padding(.trailing, 4)
                }
                DynamicIslandExpandedRegion(.bottom) {
                    HStack(spacing: 8) {
                        Text("組間休息").foregroundStyle(secondary)
                        Text(rest.next).fontWeight(.semibold).foregroundStyle(.white)
                            .lineLimit(1).minimumScaleFactor(0.75)
                        Spacer(minLength: 0)
                    }
                    .font(.subheadline)
                    .padding(.horizontal, 4)
                    .padding(.top, 8)
                }
            } compactLeading: {
                Ring(rest: rest, isOver: isOver, size: 22) { EmptyView() }
            } compactTrailing: {
                Countdown(rest: rest, isOver: isOver, size: 15, alignment: .trailing, color: .white)
                    .frame(width: 46, alignment: .trailing) // 倒數文字預設會撐滿，不限制寬度靈動島會變很長
            } minimal: {
                // 同時有別的即時動態（例如個人熱點）時，系統只給鏡頭左邊這一小格，圓圈加秒數會太擠，只放秒數
                Group {
                    if isOver {
                        Image(systemName: "checkmark").font(.system(size: 15, weight: .bold)).foregroundStyle(accent)
                            .accessibilityLabel("休息結束")
                    } else {
                        Countdown(rest: rest, isOver: false, size: 15, alignment: .center, color: accent)
                    }
                }
                .frame(width: 34)
            }
            .keylineTint(accent)
            .contentMargins(.horizontal, 5, for: .minimal) // 這一格最寬 45pt，預設邊距會壓縮到秒數
        }
    }
}

/// 隨時間減少的圓圈；時間到變成實心打勾。
private struct Ring<Center: View>: View {
    let rest: RestAttributes.ContentState
    let isOver: Bool
    let size: CGFloat
    @ViewBuilder let center: Center

    var body: some View {
        ZStack {
            if isOver {
                Circle().fill(accent)
                Image(systemName: "checkmark").font(.system(size: size * 0.45, weight: .bold)).foregroundStyle(.black)
                    .accessibilityLabel("休息結束")
            } else {
                ProgressView(timerInterval: rest.start...rest.end, countsDown: true, label: {}, currentValueLabel: {})
                    .progressViewStyle(.circular)
                    .tint(accent)
                    .accessibilityHidden(true) // 旁邊已經有倒數文字
                center
            }
        }
        .frame(width: size, height: size)
    }
}

private struct Countdown: View {
    let rest: RestAttributes.ContentState
    let isOver: Bool
    let size: CGFloat
    let alignment: TextAlignment
    var color = accent

    var body: some View {
        Group {
            if isOver {
                Text("時間到")
            } else {
                Text(timerInterval: rest.start...rest.end, countsDown: true, showsHours: false).monospacedDigit()
            }
        }
        .font(.system(size: size, weight: .semibold, design: .rounded))
        .multilineTextAlignment(alignment)
        .lineLimit(1)
        .minimumScaleFactor(0.7)
        .foregroundStyle(color)
    }
}

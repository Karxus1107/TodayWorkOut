import SwiftUI
import UIKit

extension UIColor {
    convenience init(hex: UInt32, alpha: CGFloat = 1) {
        self.init(
            red: CGFloat((hex >> 16) & 0xFF) / 255,
            green: CGFloat((hex >> 8) & 0xFF) / 255,
            blue: CGFloat(hex & 0xFF) / 255,
            alpha: alpha
        )
    }
}

extension Color {
    /// 依目前的深色／淺色模式自動切換的顏色。
    init(light: UInt32, dark: UInt32, lightAlpha: CGFloat = 1, darkAlpha: CGFloat = 1) {
        self.init(uiColor: UIColor { traits in
            traits.userInterfaceStyle == .dark
                ? UIColor(hex: dark, alpha: darkAlpha)
                : UIColor(hex: light, alpha: lightAlpha)
        })
    }
}

/// 色彩取自畫面設計稿（深色為主、橘色強調）。
enum Theme {
    static let bg = Color(light: 0xF4F5F7, dark: 0x0E0F12)
    static let card = Color(light: 0xFFFFFF, dark: 0x1A1C21)
    static let line = Color(light: 0xE2E4E9, dark: 0x2A2D34)
    static let text = Color(light: 0x111318, dark: 0xF4F5F7)
    static let sub = Color(light: 0x5B616D, dark: 0xA3A9B4)
    static let accent = Color(light: 0xF26322, dark: 0xFF6B2C)
    static let accentText = Color(light: 0xB93E0B, dark: 0xFF8A57)
    static let onAccent = Color(light: 0x140A05, dark: 0x140A05)
    static let soft = Color(light: 0xF26322, dark: 0xFF6B2C, lightAlpha: 0.12, darkAlpha: 0.16)
}

// MARK: - 共用元件

struct Card<Content: View>: View {
    var padding: CGFloat = 16
    var highlighted = false
    @ViewBuilder var content: Content

    var body: some View {
        content
            .padding(padding)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(Theme.card, in: RoundedRectangle(cornerRadius: 18, style: .continuous))
            .overlay(
                RoundedRectangle(cornerRadius: 18, style: .continuous)
                    .strokeBorder(highlighted ? Theme.accent : Theme.line, lineWidth: highlighted ? 2 : 1)
            )
    }
}

struct PrimaryButtonStyle: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(.system(size: 17, weight: .bold))
            .foregroundStyle(Theme.onAccent)
            .frame(maxWidth: .infinity, minHeight: 52)
            .background(Theme.accent, in: RoundedRectangle(cornerRadius: 14, style: .continuous))
            .opacity(configuration.isPressed ? 0.85 : 1)
    }
}

struct SecondaryButtonStyle: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(.system(size: 15, weight: .semibold))
            .foregroundStyle(Theme.text)
            .frame(maxWidth: .infinity, minHeight: 44)
            .background(Theme.card, in: RoundedRectangle(cornerRadius: 12, style: .continuous))
            .overlay(RoundedRectangle(cornerRadius: 12, style: .continuous).strokeBorder(Theme.line))
            .opacity(configuration.isPressed ? 0.8 : 1)
    }
}

struct Chip: View {
    let title: String
    let selected: Bool
    var action: () -> Void

    var body: some View {
        Button(action: action) {
            Text(title)
                .font(.system(size: 15, weight: selected ? .bold : .semibold))
                .padding(.horizontal, 14)
                .frame(minHeight: 36)
                .foregroundStyle(selected ? Theme.onAccent : Theme.text)
                .background(selected ? Theme.accent : Theme.card, in: Capsule())
                .overlay(Capsule().strokeBorder(selected ? Color.clear : Theme.line))
        }
        .buttonStyle(.plain)
        .accessibilityAddTraits(selected ? .isSelected : [])
    }
}

struct SectionTitle: View {
    let title: String
    var trailing: String? = nil

    var body: some View {
        HStack(alignment: .firstTextBaseline) {
            Text(title).font(.system(size: 20, weight: .bold)).foregroundStyle(Theme.text)
            Spacer()
            if let trailing {
                Text(trailing).font(.footnote).foregroundStyle(Theme.sub)
            }
        }
    }
}

struct Badge: View {
    let text: String
    var body: some View {
        Text(text)
            .font(.system(size: 12, weight: .bold))
            .padding(.horizontal, 8).padding(.vertical, 3)
            .foregroundStyle(Theme.accentText)
            .background(Theme.soft, in: Capsule())
    }
}

extension View {
    func screenBackground() -> some View {
        background(Theme.bg.ignoresSafeArea())
    }

    /// 給 Form / List 用：隱藏系統底色、改用 App 底色。
    func themedList() -> some View {
        scrollContentBackground(.hidden).background(Theme.bg.ignoresSafeArea())
    }
}

extension View {
    /// iPad 上把內容限制在易讀寬度並置中；iPhone 不受影響。
    func readableWidth() -> some View {
        frame(maxWidth: 640).frame(maxWidth: .infinity)
    }
}

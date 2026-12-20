import SwiftUI

@main
struct TodayWorkoutApp: App {
    var body: some Scene {
        WindowGroup {
            RootView()
        }
    }
}

/// 最外層：決定顯示新手引導或主分頁，並套用深色／淺色／跟隨系統。
struct RootView: View {
    private let context = Store.shared
    @AppStorage(SettingsKey.appearance) private var appearance: Appearance = .system
    @AppStorage(SettingsKey.onboarded) private var onboarded = false
    @Environment(\.scenePhase) private var scenePhase
    @State private var seeded = false

    var body: some View {
        Group {
            if !seeded {
                Theme.bg.ignoresSafeArea()
            } else if onboarded {
                MainTabView()
            } else {
                OnboardingView(mode: .firstRun)
            }
        }
        .tint(Theme.accent)
        .preferredColorScheme(appearance.colorScheme)
        .task {
            context.load()
            Seeder.seedIfNeeded(context: context)
            seeded = true
        }
        // 直接改 @Bindable 欄位（例如收藏）沒有明確儲存點，離開前景時一併存檔
        .onChange(of: scenePhase) {
            if seeded && scenePhase != .active { try? context.save() }
        }
    }
}

enum AppTab: Hashable { case today, plans, history, me }

struct MainTabView: View {
    @State private var tab: AppTab = .today

    var body: some View {
        TabView(selection: $tab) {
            TodayView()
                .tabItem { Label("今日", systemImage: "flame.fill") }
                .tag(AppTab.today)
            PlansView()
                .tabItem { Label("菜單", systemImage: "list.bullet.rectangle.portrait") }
                .tag(AppTab.plans)
            HistoryView()
                .tabItem { Label("紀錄", systemImage: "calendar") }
                .tag(AppTab.history)
            SettingsView()
                .tabItem { Label("我的", systemImage: "person.crop.circle") }
                .tag(AppTab.me)
        }
    }
}

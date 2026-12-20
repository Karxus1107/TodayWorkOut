import SwiftUI
import SwiftData

@main
struct TodayWorkoutApp: App {
    let container: ModelContainer = {
        let schema = Schema([
            Exercise.self, Routine.self, DayPlan.self, PlanItem.self,
            WorkoutSession.self, SetRecord.self
        ])
        do {
            return try ModelContainer(for: schema)
        } catch {
            fatalError("無法建立本機資料庫：\(error)")
        }
    }()

    var body: some Scene {
        WindowGroup {
            RootView()
        }
        .modelContainer(container)
    }
}

/// 最外層：決定顯示新手引導或主分頁，並套用深色／淺色／跟隨系統。
struct RootView: View {
    @Environment(\.modelContext) private var context
    @AppStorage(SettingsKey.appearance) private var appearance: Appearance = .system
    @AppStorage(SettingsKey.onboarded) private var onboarded = false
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
            Seeder.seedIfNeeded(context: context)
            seeded = true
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

# 今天練什麼（iOS App）

SwiftUI + SwiftData，iOS 17 以上，iPhone。資料全部存在手機本機，不需要帳號。

## 怎麼打開與執行

1. 需要 Mac 與 **Xcode 16 以上**。
2. 雙擊 `TodayWorkout.xcodeproj` 打開。
3. 左側點專案 `TodayWorkout` → Target `TodayWorkout` → **Signing & Capabilities**：
   - Team 選你的 Apple ID（免費帳號也可以裝到自己的 iPhone）。
   - Bundle Identifier 改成你自己的，例如 `com.你的名字.TodayWorkout`。
4. 上方選模擬器（例如 iPhone 16）或接上你的 iPhone，按 ⌘R 執行。

> 如果專案檔打不開，可安裝 XcodeGen（`brew install xcodegen`），在這個資料夾執行 `xcodegen`，會依 `project.yml` 重新產生專案。

## 功能對照（MVP 6 項）

| 功能 | 位置 | 檔案 |
| --- | --- | --- |
| 1. 新手引導與個人設定 | 第一次開啟、「我的」→ 點個人資料 | `Features/Onboarding/OnboardingView.swift` |
| 2. 今日菜單 | 「今日」分頁：換動作、跳過今天、改練別的部位 | `Features/Today/TodayView.swift` |
| 3. 訓練進行模式 | 今日 →「開始訓練」：帶入上次數據、打勾開始休息倒數（±15 秒、跳過）、震動與通知、增減組數、備註 | `Features/Workout/` |
| 4. 動作庫 | 「菜單」→ 右上「動作庫」：97 個內建動作、搜尋、收藏、自訂動作 | `Features/Library/LibraryView.swift`、`Data/ExerciseCatalog.swift` |
| 5. 自訂菜單 | 「菜單」分頁：編輯每天的動作、組數、次數、休息秒數、排在星期幾 | `Features/Plans/` |
| 6. 訓練紀錄與進度 | 「紀錄」分頁：月曆、連續週數、重量曲線、個人最佳紀錄；自動漸進加重 | `Features/History/HistoryView.swift`、`Logic/TodayPlan.swift` |

## 課表邏輯

- **我的課表**：內建課表可選一週 2–6 練（「菜單」→ 我的課表 →「一週練幾天」，或新手引導選的天數）。以一週 4 練（推日、拉日、腿日、上半身）為基底，依「每個部位一週練兩次」排，依順序輪替，練完自動換下一天。內容見 `plan/programs.md`，程式在 `Data/ExerciseCatalog.swift` 的 `BuiltInPrograms`。
- **App 推薦**：依目標、經驗、每週天數、每次時間、器材自動產生（全身／上下半身／推拉腿），排在固定星期幾。
- 今日菜單先用「使用中」的課表；沒有可用的我的課表時，改用 App 推薦。
- 自動加重：上次每組都做到次數上限 → 下次建議上半身 +2.5 kg、下半身 +5 kg（可在「我的」關閉）。

## 外觀

「我的」→ 外觀：深色／淺色／跟隨系統（預設跟隨系統）。顏色取自畫面設計稿，定義在 `Design/Theme.swift`。

## 已知限制（第一版）

- 動作圖解目前用 SF Symbols 圖示示意，之後可換成真實圖片或動畫。
- 訓練進行中如果把 App 從背景完全關掉，這次尚未完成的訓練不會保留。
- 這份程式碼是在沒有 Mac 的環境寫的，尚未經過 Xcode 實際編譯；第一次編譯若有錯誤，把錯誤訊息貼回來即可修正。

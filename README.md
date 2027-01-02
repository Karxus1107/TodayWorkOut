# 今日練什麼（TodayWorkOut）

個人健身紀錄工具：每天打開就知道今天練什麼、怎麼練，並記錄訓練與進度。

## 專案結構

| 資料夾 | 內容 |
| --- | --- |
| `web/` | 網頁版 PWA，免 Mac，可部署到 Cloudflare Pages 後加到 iPhone 主畫面 |
| `ios/` | iOS App：把 `web/` 包成 App 的原生外殼，用 xtool 建置 |
| `plan/` | `app-development.md`（App 開發計畫書）；訓練菜單：`programs.md`（內建課表一週 2–6 練）、`four-day-menu.md`（原本的四天分化基底） |

## 主要功能

- 首次引導與個人設定
- 今日：顯示今天的訓練內容
- 訓練模式：逐組記錄、休息計時；每個動作可各自用 kg 或 lb，點「重量」切換後會記住
- 跑步紀錄：重訓後（或任何一天）記錄跑步機／戶外跑步的時間、距離、坡度，自動算配速，可補登與修改；可設每週跑步次數目標並看本週進度
- 卡路里：顯示每次與每月消耗的動態大卡。跑步優先用器材或「健康」的數字，沒有就用 ACSM 公式估算；重訓以 3.5 MET 和體重估算（`web/app.js` 的 `kcalOf`）
- 動作庫：內建動作，可自行新增
- App 推薦：先選一週練幾天（2–6 天），再挑推薦組合（內建菜單或依目標自動安排），套用後直接換成「我的課表」
- 菜單庫：12 組預設單日菜單（推日、拉日、腿日、上半身、全身、肩＋核心…），也能用動作庫自建單日菜單；我的課表按「加一天」就能多練一天：App 會建議補強哪些部位，並自動排到跟前後天重複最少的位置，也能復原；課表的順序和菜單裡的動作都可以按住 ≡ 上下拖曳調整
- 肌群圖：每份菜單用正面和背面人體圖標出主要與次要肌群（`web/muscles.js`）
- 動作示範影片：`web/video/<動作 id>.mp4`，字幕時間在 `web/app.js` 的 `VIDEOS`；目前有啞鈴肩推、槓鈴臥推、上斜啞鈴臥推、側平舉、羅馬尼亞硬舉、滑輪下拉、坐姿繩索划船（繩索划船共用）、腿推、胸靠式划船、肩推、繩索夾胸、靠背三頭下壓、交叉繩索三頭下壓、單手繩索三頭下壓、過頭三頭伸展、上斜啞鈴彎舉、斜板單手彎舉、高位繩索彎舉、繩索二頭彎舉、背後繩索彎舉、錘式彎舉、繩索錘式彎舉、阿諾肩推、機械側平舉、反向飛鳥機、坐姿啞鈴側平舉，其他動作仍用 2D 動畫
- 自訂計畫：編輯每天的動作與組數
- 歷史紀錄與進度追蹤
- 自動建議漸進加重
- 身體數據：記錄體重、體脂和圍度，看變化曲線
- 備份提醒：14 天沒備份、而且有新紀錄時，今日頁會提醒

## 網頁版部署

不需要 Mac。把 `web/` 資料夾內容壓成 zip，上傳到 Cloudflare Pages（Direct Upload），再用 iPhone Safari 開啟並「加入主畫面」。詳見 [部署到Cloudflare.md](部署到Cloudflare.md)。

更新網頁版時，記得調高 `web/sw.js` 內的 `VERSION`，已安裝的 App 才會拿到新版。

## iOS App

`ios/` 是一層很薄的原生外殼，直接載入打包在 App 裡的 `web/`，離線可用，功能和網頁版相同。外殼另外負責：鎖定畫面和靈動島上的休息倒數（即時動態，畫面在 `Sources/RestWidget/`）、主畫面小工具（`TodayWidget.swift`，內容由 `app.js` 的 `widgetDays()` 提供）、Apple 健康同步（`Sources/TodayWorkout/Health.swift`）、自動備份到自選資料夾（`AutoBackup.swift`）、休息結束通知、震動、訓練中螢幕常亮、原生分享選單，以及每次儲存時另存一份資料備份。功能只需要改 `web/`，再重新安裝 App。

不需要 Mac，在 WSL 用 [xtool](https://github.com/xtool-org/xtool) 建置（iOS 17 以上）。手機由 Windows 的「Apple 裝置」App 連線，WSL 再透過它連到手機：

1. 第一次設定：`%USERPROFILE%\.wslconfig` 的 `[wsl2]` 加上 `networkingMode=mirrored`，Ubuntu 的 `~/.bashrc` 加上 `export USBMUXD_SOCKET_ADDRESS=127.0.0.1:27015`，再執行 `wsl --shutdown` 重開 WSL。
2. 開著「Apple 裝置」，iPhone 用傳輸線接上電腦並解鎖。
3. 在 Ubuntu 終端機進到 `ios/` 執行：

```bash
xtool dev
```

- 不要用 `usbipd attach`：傳大量資料會卡在 Connecting 並出現 `opTimeout`（[xtool-org/xtool#19](https://github.com/xtool-org/xtool/issues/19)），也會讓手機離開 Windows、中斷上面的連線。

- 免費 Apple ID 簽的 App 7 天後會過期，再執行一次 `xtool dev` 即可，資料會保留（不要先刪除 App）。
- App 和主畫面網頁版的資料是分開的。要搬資料：網頁版「我的 → 備份全部資料」，再到 App「我的 → 從備份還原」。
- 舊的 SwiftUI 版在 commit `5415c86` 的 `app/TodayWorkout/`。

## 資料

資料只存在使用者自己的裝置上，不會上傳到任何伺服器。

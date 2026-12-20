# 今日練什麼（TodayWorkOut）

個人健身紀錄工具：每天打開就知道今天練什麼、怎麼練，並記錄訓練與進度。

## 專案結構

| 資料夾 | 內容 |
| --- | --- |
| `web/` | 網頁版 PWA，免 Mac，可部署到 Cloudflare Pages 後加到 iPhone 主畫面 |
| `plan/` | 訓練菜單：`programs.md`（內建課表一週 2–6 練）、`four-day-menu.md`（原本的四天分化基底） |

## 主要功能

- 首次引導與個人設定
- 今日：顯示今天的訓練內容
- 訓練模式：逐組記錄、休息計時
- 動作庫：內建動作，可自行新增
- App 推薦：先選一週練幾天（2–6 天），再挑推薦組合（內建菜單或依目標自動安排），套用後直接換成「我的課表」
- 菜單庫：11 組預設單日菜單（推日、拉日、腿日、上半身、全身…），也能用動作庫自建單日菜單；我的課表可以新增空白的一天，或從菜單庫加入一天
- 自訂計畫：編輯每天的動作與組數
- 歷史紀錄與進度追蹤
- 自動建議漸進加重

## 網頁版部署

不需要 Mac。把 `web/` 資料夾內容壓成 zip，上傳到 Cloudflare Pages（Direct Upload），再用 iPhone Safari 開啟並「加入主畫面」。詳見 [web/部署到Cloudflare.md](web/部署到Cloudflare.md)。

更新網頁版時，記得調高 `web/sw.js` 內的 `VERSION`，已安裝的 App 才會拿到新版。

## iOS App

原生 iOS App（SwiftUI）已從目前的程式碼移除，待有 Mac 和付費開發者帳號後再重新開發。舊版程式碼留在 git 歷史中（例如 commit `5415c86` 的 `app/TodayWorkout/`），可用 `git show 5415c86:app/TodayWorkout/README.md` 查看，或 `git checkout 5415c86 -- app` 還原。

## 資料

資料只存在使用者自己的裝置上，不會上傳到任何伺服器。

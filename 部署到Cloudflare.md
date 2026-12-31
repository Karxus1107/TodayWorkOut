# 把「今天練什麼」放到 Cloudflare，在 iPhone 上使用

不需要 Mac，也不需要寫程式。用 Windows 電腦最順手（手機也能做，見最後）。費用：Cloudflare Pages 免費方案就夠用。

## 一、接上 GitHub 自動部署（約 5 分鐘，只要做一次）

網站檔案放在這個 repo 的 `web/` 資料夾。接上之後，每次推送到 `main` 就會自動更新網站。

1. 打開 <https://dash.cloudflare.com>，註冊或登入（免費帳號即可）。
2. 左側選單點「**Workers & Pages**」→ 右上「**Create**」（建立）。
3. 切到「**Pages**」分頁 → 選「**Connect to Git**」（連接 Git）。
4. 授權 GitHub，選這個 repo（`Karxus1107/TodayWorkOut`），分支選 `main`。
5. 建置設定：
   - Framework preset：**None**
   - Build command：**留空**
   - Build output directory：**`web`**
6. 按「**Save and Deploy**」，完成後會給你一個網址，例如 `https://todayworkout.pages.dev`。

> Build output directory 一定要填 `web`。填錯或留空，網址打開會是 404。

## 二、在 iPhone 加到主畫面

1. 用 **Safari** 打開剛剛的網址。
2. 點下方的「分享」按鈕 →「**加入主畫面**」→「新增」。
3. 之後都從主畫面的「今天練什麼」圖示打開：全螢幕、可離線、像一般 App。

> 從主畫面打開的版本和 Safari 分頁的資料是**分開存的**。請在主畫面版本開始記錄。

## 三、之後要更新網站

把修改推送到 `main`，Cloudflare 會自動部署，到專案的「Deployments」可以看進度。
手機上重新打開 App 一兩次就會換成新版。`sw.js` 裡的 `VERSION` 每次更新都要改一下（例如最後的 `-10` 改 `-11`），不改的話手機可能一直用舊的離線快取。

> 如果是從舊的「直接上傳 zip」專案搬過來：網址會變，而紀錄是綁網址存的。搬之前先到「我的 → **備份全部資料**」存一份檔案，在新網址的 App 用「從備份還原」。

## 只有手機的話

Cloudflare 的網頁在 iPhone Safari 上也能操作，第一部分的設定步驟一樣能做；之後更新網站要在電腦或 GitHub 上推送修改。

## 資料與限制（請先知道）

- **資料只存在這支 iPhone 上**（瀏覽器的本機儲存），Cloudflare 上沒有你的任何紀錄，也不需要登入。
- 刪掉主畫面圖示、或在「設定 → Safari → 清除瀏覽紀錄與網站資料」會把資料一起清掉。換手機前請到「我的 →**備份全部資料**」存一份檔案，新手機用「從備份還原」。
- 休息倒數結束會嗶一聲並跳出提示，但 **App 在背景或螢幕關著時不會通知**（iPhone 網頁版做不到本機通知）。訓練中 App 會盡量讓螢幕保持亮著。
- iPhone 網頁不支援震動，所以改用嗶聲；手機轉靜音時可能聽不到。
- 想要自己的網址（例如 `workout.你的網域.com`）：專案 →「Custom domains」新增即可。

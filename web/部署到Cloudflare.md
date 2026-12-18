# 把「今天練什麼」放到 Cloudflare，在 iPhone 上使用

不需要 Mac，也不需要寫程式。用 Windows 電腦最順手（手機也能做，見最後）。費用：Cloudflare Pages 免費方案就夠用。

## 一、上傳網站（約 5 分鐘，只要做一次）

1. 下載 `今天練什麼-web.zip`。可以直接上傳 zip；想拖資料夾的話，先解壓縮到一個新資料夾（裡面直接就是 `index.html`、`app.js`、`icons` 等檔案）。
2. 打開 <https://dash.cloudflare.com>，註冊或登入（免費帳號即可）。
3. 左側選單點「**Workers & Pages**」→ 右上「**Create**」（建立）。
4. 切到「**Pages**」分頁 → 選「**Upload assets**／**Use direct upload**」（直接上傳，不要選連接 Git）。
5. Project name（專案名稱）填英文小寫，例如 `todayworkout`，按「Create project」。
6. 把 **zip 檔**（或解壓後的資料夾）**拖進上傳區**，等上傳完按「**Deploy site**」。
7. 完成後會給你一個網址，例如 `https://todayworkout.pages.dev`。

> 拖進去的要是「裡面直接有 index.html 的那一層」資料夾。如果網址打開是 404，多半是多包了一層資料夾。

## 二、在 iPhone 加到主畫面

1. 用 **Safari** 打開剛剛的網址。
2. 點下方的「分享」按鈕 →「**加入主畫面**」→「新增」。
3. 之後都從主畫面的「今天練什麼」圖示打開：全螢幕、可離線、像一般 App。

> 從主畫面打開的版本和 Safari 分頁的資料是**分開存的**。請在主畫面版本開始記錄。

## 三、之後要更新網站

Cloudflare →「Workers & Pages」→ 點你的專案 →「**Create deployment**／**Create new deployment**」→ 再把新的 zip 拖進去 → Deploy。
手機上重新打開 App 一兩次就會換成新版（`sw.js` 裡的 `VERSION` 每次更新改一下，例如最後的 `-1` 改 `-2`）。

## 只有手機的話

Cloudflare 的網頁在 iPhone Safari 上也能操作。第 6 步改成點上傳區選檔案，從「檔案」App 選 `今天練什麼-web.zip`（zip 可以直接上傳，不必解壓）。

## 資料與限制（請先知道）

- **資料只存在這支 iPhone 上**（瀏覽器的本機儲存），Cloudflare 上沒有你的任何紀錄，也不需要登入。
- 刪掉主畫面圖示、或在「設定 → Safari → 清除瀏覽紀錄與網站資料」會把資料一起清掉。換手機前請到「我的 →**備份全部資料**」存一份檔案，新手機用「從備份還原」。
- 休息倒數結束會嗶一聲並跳出提示，但 **App 在背景或螢幕關著時不會通知**（iPhone 網頁版做不到本機通知）。訓練中 App 會盡量讓螢幕保持亮著。
- iPhone 網頁不支援震動，所以改用嗶聲；手機轉靜音時可能聽不到。
- 想要自己的網址（例如 `workout.你的網域.com`）：專案 →「Custom domains」新增即可。

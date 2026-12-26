# 3D 互動電子書閱讀器

以 React、TypeScript 與 Vite 建置的 PDF 電子書閱讀器，支援安裝為手機或桌面上的 PWA。

## 本機開發

需求：Node.js 20.19+ 或 22.12+，建議使用 Node.js 22。首次安裝依賴：

```bash
npm ci
npm run dev
```

Vite 會顯示本機網址。常用檢查與建置指令：

```bash
npm run lint
npm run build
npm run preview
npm run clean
```

正式建置輸出在 `dist/`。PWA 的 manifest 與 service worker 會在 production build 產生；用 `npm run preview` 可在 localhost 測試安裝與離線 app shell。

## 安裝至手機或桌面

部署至 HTTPS 網址後即可安裝：

- Android / Chrome：開啟網站，使用瀏覽器選單中的「安裝應用程式」或「加入主畫面」。
- iPhone / iPad：用 Safari 開啟網站，點「分享」再選「加入主畫面」。
- 桌面 Chrome / Edge：使用網址列的安裝圖示，或瀏覽器選單中的「安裝」。

首次開啟時需連線載入應用程式；之後 service worker 會快取 app shell，讓閱讀器介面可離線開啟。上傳的 PDF 會保存在此瀏覽器的 IndexedDB 書庫，重開網站後可直接從書庫再次閱讀，不必重新選檔；書籤與閱讀筆記也會依書籍保存。這些資料只存在目前瀏覽器與裝置上；清除網站資料或改用其他瀏覽器/裝置時，請重新上傳原始 PDF。

## 部署到 GitHub Pages

1. 將專案推送至 GitHub repository 的 `main` 或 `master` 分支，或在 **Actions** 手動執行 **Deploy to GitHub Pages**。
2. 在 repository 的 **Settings > Pages > Build and deployment**，將 **Source** 設為 **GitHub Actions**。
3. 等待 workflow 完成，再從 workflow 的 `github-pages` deployment 或 **Settings > Pages** 開啟網站。

Workflow 會用 `npm ci` 安裝 lockfile 指定的依賴、執行 TypeScript 檢查與 production build，再部署 `dist/`。建置時會依 `GITHUB_REPOSITORY` 設定 repository 子路徑；manifest、圖示與 service worker 會使用相同部署路徑。若預設分支不是 `main` 或 `master`，請同步調整 `.github/workflows/deploy.yml`。

## 隱私與忽略檔

`.gitignore` 排除依賴、建置與測試輸出、工具快取、暫存檔及 `.env*` 環境檔；不含機密的 `.env.example` 可作為設定範本。不要把秘密放進前端環境變數，因為打包後的前端內容可被公開讀取。

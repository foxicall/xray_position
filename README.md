# 投照筆記

繁體中文放射攝影擺位圖譜。胸部 PA 和膝關節 AP 是免費核心教材。Pro 索引涵蓋頭顱、顏面、鼻竇、頸椎、胸廓、胸椎、腹部、骨盆、腰薦椎、上下肢及肩帶。每個投照都有姿勢、中心射線、照野、影像判準、常見錯誤和一題含解析的測驗。

索引支援部位、投照、解剖定位點與常見錯誤搜尋。收藏、近期查閱、測驗結果及標示偏好存於本機。按 `/` 聚焦搜尋。投照重點可用方向鍵切換。3D 模型可拖曳或用方向鍵旋轉。放大實片後可拖曳、用方向鍵平移，或以 `+`、`−` 和 `0` 控制縮放。

## 開發與驗證

需要 Node.js 22.18 以上及 npm。安裝依賴後執行以下命令。

```bash
npm ci
npm run dev -- --host 0.0.0.0
npm run typecheck
npm run test:billing
npm run build
npm start
```

`npm run catalog` 由正式教材產生公用索引，並驗證教材、商用授權與本機素材檔案。正式前端輸出至 `dist/`，`npm start` 以同一來源提供網頁與 API。可用 `#chest-pa`、`#knee-ap` 等連結直接開啟投照。

開發模式可在會員視窗展開「開發測試控制」，切換免費、使用中與已到期權限。若要以 Service Worker 測試離線 Pro，可以編譯獨立 QA 版。

```bash
VITE_BILLING_QA=1 npm run build -- --outDir /tmp/xray-position-qa
npm run preview -- --outDir /tmp/xray-position-qa
```

正式環境使用預設建置。服務端驗證 Pro 教材存取權；部署用的前端建置只包含公開索引與免費教材。QA 測試權限只改變本機介面與 QA 教材的可見度。

## 安裝、離線與訂閱

PWA 安裝與 Service Worker 需 HTTPS 或本機 localhost。首次連線完成安裝後可離線使用免費核心。有效 Pro 會員可按解剖區域儲存教材與素材，離線權限依最近驗證時間與方案期限判定。帳戶、付款及權限 API 會連線取得狀態。

月繳、年繳與終身方案從 Stripe 讀取實際費用。Stripe Checkout 負責結帳，Customer Portal 管理付款及方案，Resend 寄送一次性登入連結以恢復既有權限。正式收費所需設定、Webhook 事件、SQLite 儲存與部署步驟見 [付款服務文件](server/README.md)。

## 教材與影像

教材為成人常規定位的繁中教學內容，放射師針對投照、照野、射線、影像判準及解剖標示的逐項審閱仍待完成。模型呈現解剖結構與投照方向的示意，臨床操作依院內規範。3D 不可用時會使用含設備圖層的靜態圖。47 案皆有實際攝得的 X 光片與解剖標示。薦骨 AP 軸位使用實體骨盆模體的投照影像，供定位與照野練習。影像例的病變、偏斜或涵蓋限制會註記於該案例。

- 胸部 PA 參考 iRadTech 公開示範，膝關節 AP 及多項常規定位參考 CE4RT 可查閱教材。部分其他投照仍待逐項核對。[iRadTech](https://iradtech.com/iradtech-mobile-web-images/) · [CE4RT](https://ce4rt.com/rad-tech-talk/resources/radiographic-positioning-of-the-knee-in-ap-views/)
- ASRT 已查閱公開課程大綱，個別單元須教材存取權。Radiopaedia 在查核時拒絕存取，條目連結保留於引用欄位。[ASRT](https://www.asrt.org/main/continuing-education/earn-ce/featured-ce/radiography-positioning-guide-institutional) · [Radiopaedia](https://radiopaedia.org/)
- BodyParts3D 骨骼與 2D 轉繪、Servier Medical Art 插圖，以及 Commons／開放授權期刊實片的作者、來源、授權、修改及查核日，可在 App 的「來源與授權」查閱。原有影像以 2026 年 12 月 1 日為查核基準，六張新增影像於 2026 年 12 月 2 日查核。程式的資料表位於 [anatomy.ts](src/data/anatomy.ts) 及 [radiographs.ts](src/data/radiographs.ts)。
- IBM Plex Sans 採 SIL Open Font License 1.1，授權全文隨字型提供。Three.js 採 MIT 授權。 [IBM Plex](https://github.com/IBM/plex) · [Three.js](https://github.com/mrdoob/three.js/blob/dev/LICENSE)

## 公開 PWA 部署

公開站目前開放全部 47 案試閱，並可下載分區離線包。 [投照筆記](https://foxicall.github.io/xray_position/)

GitHub Pages 使用 [部署工作流程](.github/workflows/pages.yml)。儲存庫管理員在 **Settings → Pages → Build and deployment → Source** 選擇 **GitHub Actions** 後，可從 **Actions → Deploy PWA to GitHub Pages** 執行工作流程。之後推送到 `main` 會更新站點。

工作流程使用站點的實際 base path，並驗證 manifest、Service Worker 預快取及公開建置內容。本機重現 GitHub 專案頁面 base path 的方式如下。

```bash
npm ci
npm run typecheck
VITE_READONLY_DEPLOY=1 VITE_READONLY_PUBLIC_PREVIEW=1 npm run build -- --base=/xray_position/
node scripts/verify-pages.mjs /xray_position/ 1
npm run preview -- --base=/xray_position/
```

靜態站以 `VITE_READONLY_DEPLOY=1` 運作，省略帳戶與付款連線。`VITE_READONLY_PUBLIC_PREVIEW=1` 使全部教材及分區離線包暫時開放。日後將工作流程的試閱旗標設為 `0` 並重新部署，即恢復兩個免費案例與 47 案索引。站名及授權日期取自專案資料，快取版本由建置內容雜湊產生。

如需本機檢查全部案例與離線素材，可將 `VITE_READONLY_DEPLOY=1` 與 `VITE_READONLY_FIXTURE=1` 合用，輸出到單獨的測試目錄。該建置包含 Pro 正文，僅供本機驗證。

[手機與桌機安裝方式](docs/mobile-install.md) · [六案影像與臨床參考查核](docs/imaging-audit.md) · [收費上架檢核](docs/pre-launch.md)

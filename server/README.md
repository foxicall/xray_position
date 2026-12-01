# 會員與付款部署

投照筆記使用 Stripe Checkout 收款、Stripe Customer Portal 管理帳務，以及 Resend 傳送一次性登入連結。會員帳戶與登入工作階段存於 SQLite。Pro 教材由同源 API 提供，每次存取均需有效的帳戶工作階段與 Pro 權限。

## 服務設定

1. 在 Stripe 建立三個使用相同產品名稱的可用方案。月繳與年繳分別建立每月與每年的週期價格，終身方案建立一次性價格。啟用 Customer Portal，設定允許的付款管理與週期方案變更。
2. 在 Resend 驗證寄件網域。設定寄件地址與 API 金鑰。登入連結會在 20 分鐘後失效，開啟連結後需在瀏覽器確認登入。
3. 依 [.env.example](.env.example) 設定服務端環境變數，使用環境的秘密管理機制存放金鑰。設定 `APP_ORIGIN` 為實際 HTTPS 網站來源，例如 `https://study.example.com`。部署在 HTTPS 反向代理後方時，讓付款、登入與教材 API 使用相同來源。
4. 將 Stripe webhook 終點設為 `https://你的網域/api/billing/webhook`，訂閱 `checkout.session.completed`、`checkout.session.async_payment_succeeded`、`customer.subscription.created`、`customer.subscription.updated`、`customer.subscription.deleted`、`invoice.paid`、`invoice.payment_failed`、`charge.refunded`。服務會驗證 Stripe 簽章並重新同步權限。
5. 將 `BILLING_DB_PATH` 指向網站目錄外的持久磁碟並備份。單一 Node 服務進程即可運行。設定反向代理的請求大小和登入端點速率限制，開啟健康檢查及服務錯誤監控。

使用 Node.js 22.18 以上版本。部署需保留 `dist/`、`server/` 和服務讀取的 `src/data/`，以及正式依賴項。

```bash
npm ci
npm run build
node server/index.mjs
```

如果在本機使用環境變數檔案，可採用 `node --env-file=server/.env server/index.mjs`。服務預設在 3000 埠啟動。缺少完整的付款設定時，免費教材仍可使用。

## 權限與恢復購買

結帳使用由 Stripe 提供的現行價格。開啟付款頁、返回網站、或切換本機 QA 狀態都不會發放帳戶權限。服務查詢 Stripe 的訂閱及支付紀錄以驗證購買，並在訂閱到期、終身方案全額退款或爭議時更新權限。使用相同購買電子郵件登入，即可在新的裝置恢復購買。

本機可在開發模式或明確以 `VITE_BILLING_QA=1` 建置時測試免費、有效和到期介面。正式銷售建置使用預設設定。QA 模式的前端展示權限和測試資料與服務帳戶分離；服務僅承認 Stripe 驗證的權限。已下載離線資料存於使用者瀏覽器，允許在有時限的離線期間使用。

## 驗證

```bash
node --test server/billing.test.mjs
```

自動測試會以隔離的 Stripe 與 Resend 回應驗證登入、結帳、安全限制、恢復、方案管理、到期與退款撤銷。上線環境還需用自己的 Stripe 測試模式金鑰、測試方案與驗證過的寄件網域，實際跑一次付款、取消、後續恢復及續約失敗流程。

[Stripe Checkout 文件](https://docs.stripe.com/payments/checkout) · [Customer Portal 設定](https://docs.stripe.com/customer-management) · [Stripe Webhook](https://docs.stripe.com/webhooks) · [Resend 寄件網域](https://resend.com/docs/dashboard/domains/introduction)

# science-sel-lab
讓SEL自然發生——自然科課程研發室

## 開啟網站

在此資料夾執行 `python -m http.server 8765 --bind 127.0.0.1`，開啟 `http://127.0.0.1:8765/`。網站沒有套件安裝與建置步驟；也可直接開啟 `index.html`。

- `index.html` 保存原首頁內容並新增教材庫與研發進度。
- `biology.html`、`physics-chemistry.html`、`earth-science.html` 是三科分頁，使用相同的教材資料與搜尋程式。`site.css` 集中管理首頁與分頁共用樣式。
- `catalog.js`、`catalog.css` 管理目錄介面、篩選及列印。
- `data.js` 是結構化教材資料。首批由交接稿轉錄，包含教師教案、學習單、案例、評量與原始總表。候選的來源編碼保留在 `code`，網站 ID 加上學科和 `PLAN` 前綴。
- `materials/` 保存原始 Word。僅有實際檔案才可設定 `attachment`。
- `scripts/import-handoff.mjs` 是首批交接稿轉錄工具。重跑會重新產生 `data.js`，執行前先保留並比對後續人工修訂。一般新增教材直接依欄位格式編修資料即可。

## 教材與共編

每一筆填寫 `id`、`title`、`subject`、`status`、`source`、`blocks`。可依需要加 `grade`、`unit`、`track`、`casel`、`worksheet`、`related`、`attachment`。內容區塊可用段落、節標題，或以 `headers` 和 `rows` 表示的表格。教師教案與學生學習單分開。研發狀態及隱私規範見 AGENTS.md。

用 `node --check catalog.js` 檢查程式語法，再實際操作搜尋、分類和狀態交集、下載、鍵盤、窄螢幕與學習單列印。盤點表中的重疊候選可保留來源，定稿前再由課程團隊比對與合併。

## GitHub Pages

目前線上版發布自 GitHub Pages 的 `main` 根目錄。教材擴充版經審閱並確認可公開後，把首頁、程式、資料與附件一起提交至同一個發布來源。Pages 自動發布，並可在 GitHub Actions 查看建置狀態。部署後開啟 https://ntujj-lab.github.io/science-sel-lab/ ，以教材庫、三份教案、下載與列印功能驗收該版本。

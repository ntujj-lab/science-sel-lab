# science-sel-lab
讓SEL自然發生——自然科課程研發室

## 開啟網站

在此資料夾執行 `python -m http.server 8765 --bind 127.0.0.1`，開啟 `http://127.0.0.1:8765/`。網站沒有套件安裝與建置步驟；也可直接開啟 `index.html`。

- `index.html` 保留首頁介紹、課例及備課檢核。
- `lessons.html` 集中呈現生物、理化與地球科學教材。原三科網址保留轉址及教案定位。`site.css` 是共用樣式。
- `catalog.js`、`catalog.css` 管理學科與教材下拉選單、關鍵字查詢、展開閱讀及學習單列印。
- `data.js` 是結構化教材資料。首批由交接稿轉錄，包含教師教案、學習單、案例、評量與原始總表。候選的來源編碼保留在 `code`，網站 ID 加上學科和 `PLAN` 前綴。
- `materials/` 保存原始 Word，GitHub Pages 的 `_config.yml` 排除這個目錄。`word-lessons.js` 保存由 Word 原稿轉出的教師教案與學習單，可執行 `./scripts/import-word-lessons.ps1` 更新。
- `scripts/import-handoff.mjs` 是首批交接稿轉錄工具。重跑會重新產生 `data.js`，執行前先保留並比對後續人工修訂。一般新增教材直接依欄位格式編修資料即可。
- `curriculum.js` 由《國小國中自然科SEL課程研發總表》的 220 模組、24 個優先對照和 20 核心策略產生。更新總表後執行 `node scripts/import-curriculum.mjs <總表.xlsx> <bundled node_modules>`，以原盤點編號作為穩定識別碼。有現成教案可在總表的「既有教案編號」欄連到同 ID 的網站教材。
- 本站初擬教案與學習單以總表盤點編號收錄。`subject-lesson-drafts.js` 定義登錄函式並保存首批教案，後續資料依學階、學科放在 `grade-*.js` 或 `primary-school-*.js`，並在 `lessons.html` 依序載入。教材頁的查找區以總表和本站學習單計算整體進度，七年級區另可展開主題明細。
- `curriculum-activities.js` 以盤點編號保存建議任務。教師教案原有活動流程與 EAR09 備課分析優先顯示。`ntpc-activity-steps.js` 以手冊課例編號保存流程摘要。
- `reading.html` 與 `reading-data.js` 是學生閱讀、測驗和 SEL 反思的入口。`insights.html` 是教師參考的出版品、報導與研究索引。
- `sel-resources-data.js` 保存外部教材的分類、來源、適用階段與授權。外部教材併入 `lessons.html#external-resources`，以 AI × SEL 與其他教材分類。只有確認可公開再散布的原檔才放入 `external-sel/`，並在教材頁保留署名、原始檔案連結與授權說明。
- 每日精選位於 `index.html#daily-feature` 小視窗，集中當日新知、閱讀測驗及活動。以臺北日期的 ISO 格式作日期錨點，歷期內容收在小視窗較後的位置，保留既有日期與連結。`daily.html` 導向首頁。

- `skills/sel-curriculum-integration/` 收錄跨領域「SEL 課程融入生成技能」（含 `SKILL.md`、108 課綱已核實核心素養編碼、各領域天然切入點、適齡矩陣、三級評量規準、10 條護欄檢核、情境案例庫、模板與 `output_schema.json`），供後續共編與教材產製使用。

## 教材與共編

每一筆填寫 `id`、`title`、`subject`、`status`、`source`、`blocks`。可依需要加 `grade`、`unit`、`track`、`casel`、`worksheet`、`related`、`attachment`。內容區塊可用段落、節標題，或以 `headers` 和 `rows` 表示的表格。教師教案與學生學習單分開。研發狀態及隱私規範見 AGENTS.md。

用 `node --check catalog.js` 檢查程式語法，再實際操作搜尋、兩層下拉選單、初擬與候選標示、鍵盤、窄螢幕與學習單列印。盤點表中的重疊候選可保留來源，定稿前再由課程團隊比對與合併。

## GitHub Pages

目前線上版發布自 GitHub Pages 的 `main` 根目錄。審閱並確認可公開後，把核准的網頁與教材資料提交至發布來源。Pages 自動發布，並可在 GitHub Actions 查看建置。部署後開啟 https://ntujj-lab.github.io/science-sel-lab/lessons.html ，驗收三科下拉選單、搜尋與線上教案。


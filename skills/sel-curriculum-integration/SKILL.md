---
name: sel-curriculum-integration
description: >
  Designs, reviews, and generates cross-domain, Taiwan 108-curriculum-aligned
  Social and Emotional Learning (SEL) integrated lesson plans, teacher guides,
  student worksheets, and 3-level observable rubrics. Built on CASEL 5
  competencies, the project's Four-Method Dual-Track framework, MOE 114-118 SEL
  plan, and verified 108 curriculum guidelines.
---

# SEL 課程融入生成技能（SEL Curriculum Integration Skill）

本技能用於產出「**以學科知識為本、生活情境為橋梁、SEL 能力為延伸**」的台灣 108 課綱跨領域 SEL 融入教案與學生學習單。

## 核心設計原則

1. **不為融入而融入**：先確認單元是否有天然的 SEL 切入點。純知識／構造介紹若無自然連結，維持一般學科教學。
2. **四法雙軌架構**（本專案整理架構，非 CASEL 官方分類）：
   - 課程法（顯性教學）
   - 融入法：**學科內容導向** ／ **課程活動導向**
   - 關係法（師生與同儕互動）
   - 情境法（教室氛圍與環境設計）
3. **短模組、獨立、不綁教科書版本**：預設 5–15 分鐘即可獨立嵌入既有課堂；必要時可擴展為 45–90 分鐘完整課／專題。
4. **教師教案與學生學習單嚴格分離**。
5. **評量可觀察的學習證據**：不以情緒正負評分、不強迫揭露私人感受、明確區分「未觀察到 ≠ 能力不足」。
6. **誠實標示狀態**：AI 產出的新教案一律標示為「初擬」或「候選」，絕不宣稱為已試教或已驗證成效。

## 執行流程

### Step 1｜確認輸入參數
向使用者確認（若已提供則直接沿用）：
- 領域／科目（自然科學、國語文、數學、社會、綜合活動、健康與體育、科技、藝術、生活課程、資優教育）
- 學習階段／年級（E1 國小低、E2 國小中、E3 國小高、J 國中、U 高中）
- 單元主題與核心學科概念
- 建議時間（微模組 5–10 分／單元嵌入 15–20 分／完整課或專題 45–90 分）
- 融入模式（四法雙軌其一，預設「融入法－學科內容導向」或「課程活動導向」）
- 輸出格式（Markdown 預設；亦可指定 JSON 對齊 `science-sel-lab`、Word `.docx` 或列印版學習單）

### Step 2｜載入對應參考檔
依任務讀取以下參考檔：
- [core_competencies_108.md](references/core_competencies_108.md)：總綱三面九項核心素養與自然科編碼（其他領域請再查閱 `../108課綱_總綱與領綱/` 對應領綱 PDF，**嚴禁憑記憶捏造課綱編碼**）
- [domain_sel_mapping.md](references/domain_sel_mapping.md)：各學科「天然 SEL 切入點」與避免誤區
- [grade_band_rules.md](references/grade_band_rules.md)：各學習階段認知負荷、情緒詞彙與活動規範
- [case_bank.md](references/case_bank.md)：臺灣生活情境案例庫（每次挑選 1–3 例即可）
- [templates.md](references/templates.md)：微／中／長三種教案＋學習單分離模板
- [rubric_bank.md](references/rubric_bank.md)：三級評量規準（1 待發展／2 發展中／3 已達成）
- [guardrails.md](references/guardrails.md)：生成後強制執行的倫理、心理安全與科學正確性檢核

### Step 3｜設計與撰寫產出
依 `templates.md` 產出完整教案（含基本資料、學習目標、學科×SEL 連結、分階段時間流程與關鍵融入時機、CASEL 五能對應、生活案例庫、安全與教師提醒、三級評量規準、單元銜接）＋獨立的學生學習單。

### Step 4｜執行護欄自檢（強制）
逐項核對 `guardrails.md`：
- 是否有任何說教感或硬湊 SEL 的段落？
- 是否保護學生隱私與心理安全（保留「可不公開」選項）？
- 科學／學科概念是否正確，無誇大宣稱（如不把短期練習寫成神經結構改變）？
- 課綱編碼是否來自真實 PDF，而非猜測？
- 狀態是否正確標示為 `初擬`／`候選`？

### Step 5｜結構化匯出（選用）
若要匯入課程網站（如 `science-sel-lab`），同步依 [output_schema.json](references/output_schema.json) 產出結構化欄位。

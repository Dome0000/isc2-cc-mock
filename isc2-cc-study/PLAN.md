# PLAN.md — แผนการสร้างเว็บ "ISC2 CC Study" (เอกสารเตรียมสอบ ISC2 Certified in Cybersecurity)

อ้างอิง: `PROMPT.md` (สเปกเต็ม) · `OUTLINE.md` (outline ตรวจสอบแล้ว 2026-11-20) · สร้างเมื่อ 2026-11-20
**หยุดรอยืนยันจากผู้ใช้ก่อนเขียนโค้ด/เนื้อหา ตามขั้นที่ 1 ของ PROMPT.md**

## 1. เป้าหมายและผู้อ่าน
เว็บ static ภาษาไทย (vanilla HTML/CSS/JS) สำหรับผู้เริ่มต้นที่ไม่มีพื้นฐาน security ต้องการสอบผ่าน CC ในการสอบครั้งแรก โครงสร้างเนื้อหายึด **CC Exam Outline v01/2026 (Effective 2026-09-01) เท่านั้น** — รายละเอียดและความต่างจาก outline เดิมอยู่ใน `OUTLINE.md` แล้ว

## 2. โครงสร้างหน้า (multi-page, file://-safe, ไม่มี build step)
```
isc2-cc-study/
  index.html                    # หน้าแรก: ภาพรวมข้อสอบ, SVG doughnut น้ำหนัก 5 โดเมน, แผนอ่าน 4 สัปดาห์,
                                #   progress รวม, สถานะการสอบ (เวลา/ข้อ/คะแนนผ่าน/วันที่ตรวจสอบ 2026-11-20),
                                #   แผง AI-in-CC, ลิงก์ไปเครื่องมือ/โดเมนทั้งหมด
  domains/domain1.html … domain5.html   # 1 ไฟล์ต่อโดเมน — section ตาม sub-objective (data-section-id)
  tools/
    flashcards.html             # พลิก/สุ่ม/กรองโดเมน/mark known-unsure/โหมดทบทวนเฉพาะที่ไม่แน่ใจ
    quiz.html                   # quiz รายโดเมน (เลือกโดเมน + โหมดผสม), เฉลยไทยทันทีทุกตัวเลือก
    mock-exam.html              # 2 ชม., 100 ข้อสุ่มตามน้ำหนัก (largest remainder), ธงทบทวน,
                                #   auto-save/resume, สรุปคะแนนรายโดเมน (สเกล ≈ x/1000 + หมายเหตุค่าประมาณ), review missed
    glossary.html               # A–Z + ค้นหา + แสดงโดเมนที่เกี่ยวข้อง
    cheatsheet.html             # 1–2 หน้า พิมพ์ได้ (@media print)
  reference/
    CC_Exam_Outline_2026-09-01.pdf   # สำเนา outline ทางการ (คัดลอกแล้ว)
    references.html             # หน้ารายการแหล่งอ้างอิง + วันที่ตรวจสอบ + [ต้องตรวจสอบ] items
  assets/css/style.css          # design system ทั้งหมด + dark/light + print
  assets/js/app.js              # theme, scroll-spy, sidebar TOC, search overlay, progress, tooltips
  assets/js/quiz.js             # CCQuiz.init(el, opts) engine ร่วม
  assets/js/search-index.js     # build ด้วย qa/build_search_index.py (commit เข้า repo)
  data/questions.js             # CC_QUESTIONS (จาก set-001 + ข้อเขียนใหม่ ~140 ข้อ)
  data/flashcards.js            # CC_FLASHCARDS ≥200 ใบ
  data/glossary.js              # CC_GLOSSARY ≥150 คำ
  qa/                           # convert_set001.py + สคริปต์ตรวจทั้งหมด (stdlib only)
  OUTLINE.md PLAN.md README.md
```
ทุกหน้า: skip link → top bar (ชื่อ, theme toggle, ค้นหา Ctrl+K) → breadcrumb → content + sticky sidebar TOC → disclaimer footer

## 3. Design system
- **CSS custom properties** สำหรับสี/spacing/radius/shadow; `[data-theme="dark"]` override + `prefers-color-scheme`; ปุ่มสลับใน top bar; inline script ใน `<head>` set `data-theme` ก่อน paint (กัน FOUC)
- **ฟอนต์**: system stack — `"Sarabun","Noto Sans Thai",system-ui,-apple-system,"Segoe UI",Roboto,...` (ไม่โหลด webfont จากภายนอก)
- **สีหลัก**: ISC2-inspired green (#448334 family) + neutral grays; contrast ≥ 4.5:1 (WCAG AA) ทั้งสองโหมด
- **Callout boxes**: `.def` (Definition) · `.ex` (Example) · `.warn` (Warning/Trap) · `.tip` (Tip) · `.remember` (Remember) — มีไอคอน inline SVG + สีขอบซ้าย
- **Tables** ลาย zebra + responsive (เลื่อนแนวนอนบนมือถือ); **inline SVG** สำหรับแผนภูมิ (domain weights, OSI stack, CIA triad, IR lifecycle, cloud models ฯลฯ) — ห้ามใช้รูปภายนอก
- **print stylesheet**: ซ่อน nav/sidebar/top bar/ปุ่ม; cheatsheet จัดเป็น 1–2 หน้า A4; tooltip ศัพท์แสดงเป็นข้อความปกติในโหมดพิมพ์
- Breakpoints: mobile-first — 375 / 768 / 1280 px; ≥768px sidebar sticky; <768px sidebar เป็น hamburger drawer

## 4. รายการฟีเจอร์ (ตาม PROMPT.md §ฟีเจอร์ที่ต้องมี 1–9)
1. **หน้าแรก** — การ์ดภาพรวมข้อสอบ (CAT · 2 ชม. · 100–125 ข้อ · ผ่าน 700/1000 · ค่าสอบ [ต้องตรวจสอบ] · One Million Pledge ถึง 2026-12-31 · ตรวจสอบเมื่อ 2026-11-20), SVG doughnut น้ำหนัก 5 โดเมน, แผนอ่าน 4 สัปดาห์ (D1+D2 สัปดาห์ 1, D3 สัปดาห์ 2, D4 สัปดาห์ 3, D5 + ทบทวน/mock exam สัปดาห์ 4), progress รวม, ลิงก์เครื่องมือทั้งหมด, แผง AI-in-CC
2. **Navigation** — sidebar TOC sticky (scroll-spy ด้วย IntersectionObserver), breadcrumb, ปุ่ม ← ก่อนหน้า / ถัดไป → ท้ายหน้า; prev/next ลิงก์ระหว่าง section ในโดเมนเดียวกันและข้ามโดเมน
3. **ค้นหาทั้งเว็บ** — client-side overlay (Ctrl+K หรือ `/`), ค้นจาก `search-index.js` (heading + เนื้อหา + ชื่อ term glossary), คีย์บอร์ด ↑↓/Enter/Esc, ลิงก์ไป `page#anchor`, highlight คำที่ค้น
4. **Progress tracker** — checkbox "อ่านจบแล้ว" ต่อ section (`isc2cc.v1.progress.<sectionKey>`), progress bar ต่อโดเมน (sidebar) และรวม (หน้าแรก), ทุก localStorage ห่อ try/catch + in-memory fallback
5. **Flashcards** — flip การ์ด (CSS 3D), Fisher–Yates shuffle (crypto.getRandomValues), กรองตามโดเมน, ปุ่ม "จำได้ / ยังไม่แน่ใจ" (`isc2cc.v1.fc.<id>`), โหมด "ทบทวนเฉพาะที่ไม่แน่ใจ"
6. **Quiz รายโดเมน** — เลือกโดเมนหรือผสม; ตอบแล้วเห็นเฉลยทันที + คำอธิบายไทยว่าทำไมถูกและทำไมตัวเลือกอื่นผิด; แสดงสัดส่วนถูก/ผิดต่อโดเมน; ข้อผิดบ่อย (Weak) เน้นให้ผู้ใช้ทบทวน
7. **Mock Exam** — adapt จาก `exam-simulator/index.html`: จับเวลา 2 ชม. (absolute time + visibilitychange), 100 ข้อสุ่มตามน้ำหนัก 24/17.3/20/21.3/17.3 (largest remainder), ธง/unflag ทบทวน, auto-save/resume, สรุปคะแนนรายโดเมนเป็นสเกล ≈ x/1000 **(หมายเหตุ: ค่าประมาณ ไม่ใช่คะแนนทางการ)**, ดูเฉลยเฉพาะข้อที่ตอบผิด + rationale ทุกตัวเลือก
8. **Glossary A–Z** — ≥150 คำ, filter ตามตัวอักษร + ช่องค้นหา + แท็กโดเมน; tooltip ศัพท์ในเนื้อหาโดเมน (`.term[data-term]` → นิยามสั้น ไทย+อังกฤษ), keyboard-focusable
9. **Cheat Sheet** — 1–2 หน้า A4: ตัวเลขสำคัญ (ports, weights, RTO/RPO, คะแนนผ่าน), ตารางเปรียบเทียบ (controls, DAC/MAC/RBAC/ABAC, symmetric/asymmetric, IaaS/PaaS/SaaS, BC/DR), mnemonics, แถว AI risks; print-ready

## 5. เนื้อหาและปริมาณ (~300–600 คำ/หัวข้อย่อย)
19 sub-objectives ขยายเป็น **26 sections** ตาม outline ใหม่:
- **Domain 1 (6 sections)**: 1.1a CIA Triad · 1.1b AAA / Non-repudiation / Privacy · 1.2 Risk Management (lifecycle, threat/vulnerability/likelihood/impact, treatment, appetite/tolerance) · 1.3 Governance (laws/regulations, ISO/CIS/NIST frameworks, policy→standard→procedure→guideline) · 1.4 Controls (technical/administrative/physical × preventive/detective/corrective/deterrent/compensating + Defense in Depth) · 1.5 Ethics (ISC2 Code of Ethics, due care, due diligence, professional conduct)
- **Domain 2 (5)**: 2.1 GRC (purpose/importance/frameworks & tools) · 2.2 BC + BIA (RTO/RPO/MTD) · 2.2 DR (DRP, backups, alternate sites) · 2.3 Security Awareness & Organizational Culture (social engineering, phishing, password protection) · 2.4 Metrics (KPI, KRI, dashboards/score cards)
- **Domain 3 (3)**: 3.1 Identity Lifecycle (roles, provision/review/deprovision, frameworks) · 3.2 PoLP, SoD, access control models (DAC/MAC/RBAC/ABAC) · 3.2 Authentication & Access (factors, MFA, SSO, privileged access, physical access)
- **Domain 4 (6)**: 4.1 OSI/TCP-IP + IPv4/IPv6 · 4.1 Ports/Protocols + Firewalls · 4.1 VPN / Wireless (Wi-Fi/Bluetooth) / ICS/IoT · 4.2 Segmentation (firewall zones, VLAN, micro-segmentation) + Defense in Depth + Zero Trust · 4.3 Cloud (5 characteristics, IaaS/PaaS/SaaS, deployment models, shared responsibility) · 4.1 Network attacks & malware (map ใต้ 4.1)
- **Domain 5 (6)**: 5.1 Data handling (classification/labeling/masking/sanitization/retention/destruction) · 5.1 Cryptography (symmetric/asymmetric/hashing/signature/PKI/quantum-resistant) · 5.2 Logging/monitoring/SIEM/triage · 5.2 Threat actors / CTI / frameworks · 5.3 Incident Response (IRP, data handling policy, exercises/tabletop) · 5.4+5.5 Asset lifecycle / change management + Security testing (blue/purple/red, vuln scan, static/dynamic, threat modeling, physical pen test)
- แต่ละ section ครบ 9 องค์ประกอบ: learning objectives → เนื้อหา (ภาพรวม→รายละเอียด) → analogy → ตาราง/SVG เปรียบเทียบ → Common traps → Mnemonic → Exam tips (BEST/FIRST/MOST, life-safety first) → Quick check 3–5 ข้อ (เฉลยท้ายหัวข้อ) → Key takeaways ≤5 บรรทัด + callout ทั้ง 5 ประเภท
- AI callout ในทุกโดเมน + แผงสรุป AI หน้าแรก + แถวใน cheat sheet
- ปริมาณรวม ≈ 12–18k คำไทย

## 6. ข้อมูล (data/*.js)
- **questions.js** — แปลง set-001.json ด้วย `qa/convert_set001.py` (map `question→stem`, `is_scenario→scenario`, `explanation_th→explain_th`; id คงเดิม CC-S001-*); **6 ข้อ multiple-select เขียนใหม่เป็น single-answer 4 ตัวเลือก**; เพิ่มข้อใหม่ ~140 ข้อ (CC-NEW-D<x>-xxx) ให้ได้ **~240 ข้อ** — สัดส่วนโดเมน ≈ 58/41/48/51/42 (±2%), scenario ≥40%, ทุกข้อใหม่ single-answer 4 ตัวเลือก, เฉลยอธิบายทุกตัวเลือก (ไทย), stem ภาษาอังกฤษ, กันซ้ำด้วย concept_key จาก registry.json/topic_catalog.json
- **flashcards.js** — ≥200 ใบ (EN front/back + คำอธิบายไทย, กระจายตามน้ำหนักโดเมน)
- **glossary.js** — ≥150 คำ A–Z (term EN, นิยามไทย, โดเมน) ครอบคลุมตัวอักษร A–Z
- ไฟล์ data เป็น global vars (`const CC_QUESTIONS = [...]`) โหลดผ่าน `<script src>` — **ไม่ใช้ fetch()**

## 7. ลำดับการทำงาน
1. **Phase 2** — โครงสร้าง + design system + nav + หน้าตัวอย่าง 1 section (1.1a CIA Triad) ให้ผู้ใช้รีวิวสไตล์
2. **Phase 3** — เนื้อหาทีละโดเมน D1→D5; `git init` แล้ว `git commit` ทุกโดเมน (เช่น `content(domain1): ...`)
3. **Phase 4** — แปลง/เขียน questions, flashcards, glossary; สร้าง tools ทั้ง 5 หน้า; search index; references page
4. **Phase 5** — QA (ดูข้อ 8) → สรุปผล

## 8. เกณฑ์ตรวจรับ (Phase 5)
รันด้วย `"C:\Users\Windows\AppData\Local\Programs\Python\Python312\python.exe" -I qa/<script>.py`
- `check_links.py` — href/src ภายในมีไฟล์จริง, anchor ตรง id, ไม่มี external resource นอกหน้า references
- `check_outline_coverage.py` — sub-objective id ทุกข้อใน OUTLINE.md มี `<section data-section-id="...">` ใน domains/*.html
- `check_questions.py` — id ไม่ซ้ำ, answer ⊆ options, ทุก option มีคำอธิบาย, ≥200 ข้อ, สัดส่วนโดเมน ±2%, scenario ≥40%
- `check_counts.py` — flashcards ≥200, glossary ≥150 + ครอบคลุม A–Z
- `check_search_index.py` — search-index.js ตรงกับเนื้อหาล่าสุด
- manual: เปิด file:// ทดสอบทุกฟีเจอร์ + console ว่าง; responsive 375/768/1280; print cheatsheet; Lighthouse a11y ≥90 ถ้ารันได้; คีย์บอร์ดนำทางครบ

## 9. ข้อตกลงการเขียน
- ภาษาไทยอ่านง่าย, ศัพท์เทคนิค EN + คำอธิบายไทย (เช่น "Confidentiality (การรักษาความลับ)"); ข้อสอบ/flashcard เป็น EN, เฉลยเป็นไทย
- เขียนด้วยคำของตัวเอง ห้ามคัดลอก courseware/ข้อสอบจริง/เว็บอื่น; ห้ามอ้างว่าเป็นข้อสอบจริงหรือ brain dump
- ข้อเท็จจริงที่ยืนยันไม่ได้ → ติดป้าย **[ต้องตรวจสอบ]** (ค่าสอบ USD, CPE/AMF) — ห้ามเดา
- ทุกหน้ามี disclaimer: ไม่ใช่เอกสารทางการของ ISC2, ไม่รับประกันผลสอบ; หน้า references มีลิงก์ทางการทั้งหมด
- localStorage ทุกครั้งห่อ try/catch และต้องทำงานได้ถ้า storage ว่าง/ถูกปิดกั้น
- ไม่มี placeholder/"Lorem ipsum"/"เนื้อหาจะเพิ่มภายหลัง" ในงานส่งมอบ

## 10. สิ่งที่ต้องการจากผู้ใช้ (gates)
1. **ยืนยัน PLAN.md นี้** → จากนั้นเริ่ม Phase 2 (skeleton + หน้าตัวอย่าง)
2. รีวิวสไตล์หน้าตัวอย่าง (Phase 2) ก่อนเขียนเนื้อหาเต็ม
3. (ทางเลือก) ถ้าทราบค่าสอบ USD / CPE-AMF ของ CC รบกวนแจ้ง จะได้ใส่ข้อมูลจริงแทนป้าย [ต้องตรวจสอบ]

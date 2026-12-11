# ISC2 CC Study & Mock Exam Platform (ภาษาไทย)

แพลตฟอร์มเตรียมสอบ **ISC2 Certified in Cybersecurity (CC)** ภาษาไทยแบบครบวงจร (บทเรียน 5 Domains + สื่อภาพประกอบ + Interactive Widgets + Flashcards + Glossary + Mock Exam Simulator) อ้างอิงตามกรอบข้อสอบ **ISC2 CC Exam Outline v01/2026 (Effective 2026-09-01)** รวมถึงหัวข้อ AI Security ที่แทรกอยู่ในทุกโดเมน

> **หมายเหตุ:** โปรเจกต์นี้สร้างขึ้นเพื่อการศึกษาและฝึกซ้อมด้วยตนเอง ไม่ใช่เอกสารทางการของ ISC2 และไม่รับประกันผลสอบ — ISC2 CC® เป็นเครื่องหมายการค้าของ ISC2, Inc.

---

## โครงสร้างข้อสอบที่รองรับ (Outline v01/2026)

| Domain | หัวข้อ | น้ำหนักสอบ | Sections | แผนภาพ SVG | ภาพ WebP |
|---|---|---:|---:|---:|---:|
| **Domain 1** | Security Principles | 24.0% | 6 (`1.1a`–`1.5`) | 4 | 1 |
| **Domain 2** | Security Governance | 17.3% | 5 (`2.1`–`2.4`) | 4 | 1 |
| **Domain 3** | Identity and Access Management (IAM) Concepts | 20.0% | 3 (`3.1`–`3.2b`) | 3 | — |
| **Domain 4** | Networking and Cloud Security Concepts | 21.3% | 6 (`4.1a`–`4.3`) | 4 | 1 |
| **Domain 5** | Security Operations and Incident Response | 17.3% | 7 (`5.1a`–`5.5`) | 4 | 1 |
| **รวม** | | **100%** | **27 Sections** | **19 SVGs** | **4 WebPs** |

---

## ฟีเจอร์หลัก

### 1. เนื้อหาบทเรียนระดับ Production (`web/` + `isc2-cc-study/`)
- **19 Theme-Aware Standalone SVGs** (`isc2-cc-study/assets/diagrams/`) ปรับสีตาม Light / Dark Mode อัตโนมัติ พร้อมระบบคลิกขยาย **Lightbox Zoom** (100% / 150% / 200%)
- **4 ภาพประกอบ Editorial WebP** (`isc2-cc-study/assets/images/`) สำหรับฉาก Physical Security Perimeter, Social Engineering, Enterprise Network Topology และ SOC Incident Response
- **6 Semantic Callouts**: นิยาม (`def`), อุปมา (`analogy`), สถานการณ์จริง (`scenario`), กับดักข้อสอบ (`trap`), เทียบ X vs Y (`compare`), และสรุปจำก่อนสอบ (`takeaway`)
- **Inline Glossary Popover**: คลิกคำศัพท์ที่ขีดเส้นใต้ได้ **258 จุด** ทั่วทุกบทเรียน จากคลังคำศัพท์ **183 คำ** (`glossary.js`)
- **Reader UX**: รองรับ Dark / Light Mode (WCAG AA), Sticky Mobile TOC, Cumulative Scroll-Spy, ลิงก์ข้าม Domain บน `HashRouter`, บันทึกความคืบหน้าการอ่าน, และประเมินเวลาอ่านต่อบท

### 2. Interactive Teaching Widgets (`web/src/components/widgets/`)
- **Risk Matrix & SLE/ALE Simulator** (`#1-2`) — ทดลองคำนวณความเสี่ยงและวิเคราะห์ความคุ้มค่ามาตรการ
- **RPO / RTO / WRT / MTD Timeline Simulator** (`#2-2-bc`) — ปรับสไลเดอร์เทียบช่วงเวลาฟื้นตัวและ Hot/Warm/Cold Site
- **IAM Access Control Model Matcher** (`#3-2a`) — ฝึกแยกสถานการณ์ DAC / MAC / RBAC / ABAC / RuBAC
- **OSI 7-Layer & TCP/IP Explorer** (`#4-1a`) — กดสำรวจ PDU, พอร์ต, อุปกรณ์ และการโจมตีรายชั้น
- **Cloud Shared Responsibility Matrix** (`#4-3`) — สลับเทียบ On-Premises / IaaS / PaaS / SaaS
- **Crypto Key-Flow Visualizer** (`#5-1b`) — จำลองการใช้กุญแจใน Symmetric, Asymmetric, Digital Signature และ Hashing
- **Inline Micro-Check MCQ** (ครบทั้ง **27 Sections**) — แบบฝึกหัด 4 ตัวเลือกพร้อมไฮไลต์คีย์เวิร์ดสอบ (`FIRST` / `BEST` / `MOST`) และคำอธิบายภาษาไทย

### 3. เครื่องมือฝึกสอบครบชุด
- **Mock Exam Simulator** (`#/mock-exam`) & **Topic Quiz** (`#/quiz`): คลังข้อสอบรวม **400 ข้อ** (4 ชุด จาก `question_bank/sets/set-001..003.json` และชุดพื้นฐาน)
- **Flashcards** (`#/flashcards`): การ์ดทบทวน **230 ใบ** (ครอบคลุมแนวคิดหลักและ AI Security)
- **Glossary** (`#/glossary`) & **Cheat Sheet** (`#/cheatsheet`): พจนานุกรมคำศัพท์ **183 คำ** และชีตสรุปสูตร/พอร์ต/คำสั่งสำคัญ 13 หมวด
- **Global Search**: ค้นหาเนื้อหา, คำศัพท์ และแฟลชการ์ดได้ทันทีจากทุกหน้า

---

## โครงสร้างโปรเจกต์

```text
isc2-cc-mock/
├── isc2-cc-study/              # Single Source of Truth (เนื้อหาต้นฉบับ + Static Site ออฟไลน์)
│   ├── domains/domain1..5.html # บทเรียน 5 Domains (27 sections)
│   ├── assets/diagrams/        # แผนภาพ SVG (19 ไฟล์)
│   ├── assets/images/          # ภาพประกอบ WebP (4 ไฟล์)
│   ├── data/                   # glossary.js (183), flashcards.js (230), questions.js (200)
│   ├── tools/cheatsheet.html   # ชีตสรุปก่อนสอบ
│   └── qa/                     # สคริปต์ตรวจสอบคุณภาพเนื้อหาและดัชนีค้นหา
├── question_bank/              # คลังข้อสอบ Mock Exam (set-001..003.json, 300 ข้อ) + validate_set.py
├── exam-simulator/             # ตัวจำลองข้อสอบแบบ Standalone HTML
├── scripts/
│   ├── sync_content.py         # ซิงก์เนื้อหา + inline SVG + copy WebP + split JSON เข้า web/
│   └── qa_content.py           # ตรวจสอบความสอดคล้องของ SVG, รูปภาพ, glossary, widgets และ manifest
├── web/                        # React 19 + TypeScript + Vite 6 + Tailwind CSS v4 SPA
│   ├── public/images/          # ภาพ WebP ที่ซิงก์จาก isc2-cc-study/assets/images/
│   └── src/
│       ├── components/widgets/ # Interactive Teaching Widgets (7 ตัว)
│       ├── generated/          # JSON ที่สร้างอัตโนมัติ (domainsMeta.json, domains/domain-1..5.json ฯลฯ)
│       └── pages/              # Home, DomainReader, MockExam, Quiz, Flashcards, Glossary, CheatSheet, References
└── .github/workflows/deploy.yml # GitHub Actions build & deploy ไปยัง GitHub Pages
```

---

## การติดตั้งและรันใช้งาน

### ข้อกำหนดเบื้องต้น
- **Node.js** 20+ (แนะนำ Node 22 ตาม CI workflow)
- **Python** 3.12+ (ใช้เฉพาะ Python standard library ไม่ต้องติดตั้ง pip package เพิ่ม)

### 1. รันเว็บแอป (React + Vite)

```powershell
# ติดตั้ง dependencies ครั้งแรก
cd web
npm install

# เปิดโหมดพัฒนา (http://localhost:5173/)
npm run dev

# Build สำหรับ Production (output ที่ web/dist/)
npm run build
```

### 2. เปิดใช้งาน Static Site แบบออฟไลน์
เปิดไฟล์ `isc2-cc-study/index.html` ในเบราว์เซอร์ได้โดยตรง (ไม่ต้องรันเซิร์ฟเวอร์)

---

## Workflow เมื่อแก้ไขเนื้อหา (สำคัญ)

ไฟล์ต้นฉบับอยู่ที่ `isc2-cc-study/` (อย่าแก้ไขไฟล์ใน `web/src/generated/` หรือ `web/public/images/` โดยตรง เพราะจะถูกเขียนทับเมื่อซิงก์) หลังแก้ไขเนื้อหาใน `isc2-cc-study/` ให้รันตามลำดับนี้จาก **Root ของโปรเจกต์**:

```powershell
# 1. สร้างดัชนีค้นหาสำหรับ Static Site
python isc2-cc-study/qa/build_search_index.py

# 2. ซิงก์เนื้อหา, inline SVG, คัดลอก WebP และแตกไฟล์ JSON เข้า web/
python scripts/sync_content.py

# 3. รัน QA Gates ทั้งหมด
python isc2-cc-study/qa/check_outline_coverage.py
python isc2-cc-study/qa/check_counts.py
python isc2-cc-study/qa/check_links.py
python isc2-cc-study/qa/check_questions.py
python isc2-cc-study/qa/check_search_index.py
python scripts/qa_content.py
python scripts/sync_content.py --check

# 4. ทดสอบ Production Build
cd web
npm run build
```

สำหรับตรวจสอบไฟล์ชุดข้อสอบใน `question_bank/`:

```powershell
python question_bank/tools/validate_set.py question_bank/sets/set-001.json
```

---

## Deployment

โปรเจกต์ตั้งค่า GitHub Actions ไว้ที่ [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) เมื่อมีการ `push` ขึ้น branch `main` ระบบจะตรวจสอบชุดข้อสอบ ซิงก์เนื้อหา Build เว็บแอป และ Deploy ขึ้น **GitHub Pages** ให้อัตโนมัติ

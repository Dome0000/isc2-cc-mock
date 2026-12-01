# ISC2 CC Study — เอกสารเตรียมสอบ ISC2 Certified in Cybersecurity (CC)

เว็บ static (vanilla HTML/CSS/JS, ไม่มี build step, ไม่ใช้ framework) สำหรับผู้เริ่มต้นที่ไม่มีพื้นฐาน security ต้องการสอบผ่าน CC ในการสอบครั้งแรก — **ภาษาไทย** · อ้างอิง **CC Exam Outline v01/2026 (Effective 2026-09-01)** · เปิดใช้งานออฟไลน์ (`file://`) ได้ 100%

> ⚠️ ไม่ใช่เอกสารทางการของ ISC2 และไม่รับประกันผลสอบ — ISC2 CC® เป็นเครื่องหมายการค้าของ ISC2, Inc.

## วิธีเปิดใช้งาน
ดับเบิลคลิก `index.html` — ไม่ต้องติดตั้งอะไร ไม่ต้องมีเซิร์ฟเวอร์

## โครงสร้าง
```
index.html            # ภาพรวมข้อสอบ + น้ำหนักโดเมน + แผน 4 สัปดาห์ + progress รวม
domains/domain1..5.html  # เนื้อหาครบทุก sub-objective (26 sections, inline SVG diagrams, glossary tooltips)
tools/                # quiz, mock-exam, flashcards, glossary, cheatsheet
data/                 # questions.js (200 ข้อ), flashcards.js (208), glossary.js (156)
reference/            # references.html + CC_Exam_Outline_2026-09-01.pdf
qa/                   # สคริปต์ตรวจ + ตัวแปลง (Python stdlib)
OUTLINE.md, PLAN.md   # outline ตรวจสอบแล้ว (root)
```

## ข้อมูลสอบ (ตรวจสอบ 2026-11-20)
CAT · 2 ชม. · 100–125 ข้อ · ผ่าน 700/1000 · ANAB ISO/IEC 17024 · Pearson VUE · retake 30/60/90 วัน (สูงสุด 4 ครั้ง/12 เดือน)
ค่าสอบ $199 USD (APAC/MEA/Americas) · €191.04 EMEA · £161.19 UK · CPE 45 (Group A)/3 ปี · AMF $50/ปี (CC-only) — ตรวจสอบ 2026-11-20 ที่ isc2.org

## QA
```powershell
$py = "C:\Users\Windows\AppData\Local\Programs\Python\Python312\python.exe"
& $py -I qa/check_links.py
& $py -I qa/check_outline_coverage.py
& $py -I qa/check_questions.py
& $py -I qa/check_counts.py
& $py -I qa/build_search_index.py   # re-run after editing html content
& $py -I qa/check_search_index.py
```
หมายเหตุ: `qa/convert_set001.py` + `qa/merge_new_questions.py` ใช้สร้าง `data/questions.js`

# ISC2 CC Mock Exam Simulator

เว็บแอปพลิเคชันจำลองการสอบ **ISC2 Certified in Cybersecurity (CC)** จากไฟล์ข้อสอบ JSON สำหรับการฝึกฝนและเตรียมสอบจริง

---

## 🚀 คุณสมบัติเด่น (Key Features)

1. **Standalone & Offline 100%**: รวมทุกอย่างไว้ในไฟล์เดียว (`index.html`) ไม่ต้องต่อเน็ต ไม่ใช้ CDN ไม่ต้องใช้ Web Server ดับเบิลคลิกเปิดบนเบราว์เซอร์ (`file://`) ได้ทันที
2. **ความปลอดภัยสูง (XSS-Safe)**: ใช้ `textContent` และ `document.createElement` เสมอในการแสดงผลข้อมูลข้อสอบ ไม่มีการใช้ `innerHTML` กับข้อมูลจากไฟล์ JSON
3. **ระบบนำเข้าหลากหลาย**:
   - ลากและวางไฟล์ (Drag & Drop)
   - เลือกไฟล์พร้อมกันหลายไฟล์ (`<input type="file" multiple>`)
   - วางข้อความ JSON โดยตรง (Paste JSON)
   - ปุ่มโหลดชุดตัวอย่าง 15 ข้อในตัว (Embedded Sample)
4. **โหมดการทำข้อสอบ 2 รูปแบบ**:
   - **Exam Mode**: จำลองการสอบจริง จับเวลานับถอยหลัง ไม่แสดงเฉลยระหว่างทำข้อสอบ สรุปผลและเฉลยละเอียดหลังส่งข้อสอบ
   - **Practice Mode**: ฝึกฝนรายข้อ มีปุ่ม "ตรวจคำตอบ" เพื่อดูถูก/ผิด และคำอธิบายภาษาไทยทันทีรายข้อ
5. **ระบบสุ่มและถ่วงน้ำหนัก**:
   - สุ่มลำดับคำถาม (Shuffle Questions) ด้วย Fisher–Yates (`crypto.getRandomValues`)
   - สุ่มลำดับตัวเลือก (Shuffle Options) โดยยังคงเคารพ `lock_option_order: true`
   - ตรวจคำตอบด้วย `id` ประจำตัวของตัวเลือก (`o1`, `o2`, ...) ไม่พึ่งพาตำแหน่งหรือตัวอักษร A/B/C/D
   - สุ่มข้อตามสัดส่วนน้ำหนักข้อสอบจริง ISC2 CC (Domain 1: 24%, Domain 2: 17.3%, Domain 3: 20%, Domain 4: 21.3%, Domain 5: 17.3%)
6. **การควบคุมเวลาและบันทึกสถานะ**:
   - ตัวจับเวลาใช้ Absolute Time (`Date.now()`) พร้อมอัปเดตเมื่อสลับแท็บ (`visibilitychange`)
   - เตือนเวลาเมื่อเหลือ 10 นาที, 5 นาที และ 1 นาที (พร้อม `aria-live` สำหรับ Screen Reader)
   - ส่งข้อสอบอัตโนมัติเมื่อหมดเวลา
   - บันทึกสถานะอัตโนมัติ (Auto-save) ใน `localStorage` (มี in-memory fallback) หากเผลอปิดแท็บหรือรีเฟรชจะมีหน้าต่างถามให้ "ทำต่อ" หรือ "ทิ้ง"
7. **รายงานผลและการวิเคราะห์**:
   - แสดงคะแนนรวม เปอร์เซ็นต์ สถานะผ่าน/ไม่ผ่าน (เทียบเกณฑ์ที่ตั้งไว้ เช่น 70%)
   - กติกาการให้คะแนนแบบ All-or-Nothing สำหรับข้อ multiple-select (ต้องตอบถูกครบจึงได้คะแนน)
   - กราฟแท่งผลคะแนนแยกตาม 5 โดเมน (สร้างด้วย CSS ไม่ใช้ไลบรารีภายนอก)
   - วิเคราะห์หัวข้อย่อยที่ตอบผิดบ่อย (Weak Subtopics)
   - ปุ่ม **"ทำเฉพาะข้อที่ผิด" (Retake Missed)** สำหรับสอบซ้ำเฉพาะข้อที่ทำผิดทันที
   - ส่งออกผลสอบเป็น **JSON** และ **CSV** (รองรับภาษาไทยสำหรับ Excel ด้วย UTF-8 BOM)
   - รองรับการพิมพ์รายงานผล (Print-ready CSS)
8. **Dark / Light Mode & Accessibility**:
   - สลับธีมมืด/สว่างได้ตามต้องการ (หรือตรวจจับตาม OS `prefers-color-scheme`)
   - อัตราส่วนคอนทราสต์สูง (Contrast ≥ 4.5:1)
   - คีย์ลัดเต็มรูปแบบ: `1-5` หรือ `A-E` เลือกตัวเลือก, `←` `→` เปลี่ยนข้อ, `F` ปักธงทบทวน

---

## 💻 วิธีการเปิดใช้งาน (Quick Start)

1. ไปที่โฟลเดอร์ `exam-simulator/`
2. ดับเบิลคลิกที่ไฟล์ **`index.html`** เพื่อเปิดในเว็บเบราว์เซอร์ใดก็ได้ (Chrome, Edge, Firefox, Safari)
3. ระบบจะโหลดชุดข้อสอบตัวอย่าง 15 ข้อให้อัตโนมัติ หรือคลิกปุ่ม **"📁 เลือกไฟล์ JSON..."** เพื่อนำเข้าไฟล์ข้อสอบเพิ่มเติม
4. คลิกปุ่ม **"ไปตั้งค่าการสอบ ➔"** เพื่อเลือกโหมดและเงื่อนไข แล้วกด **"🚀 เริ่มทำข้อสอบ"**

---

## 📋 รูปแบบโครงสร้าง JSON ที่รองรับ

ระบบรองรับทั้ง Object `{ "meta": {...}, "questions": [...] }` หรือ Array ของคำถามตรง ๆ `[...]`

```json
{
  "meta": {
    "schema_version": "1.0",
    "set_id": "set-001",
    "title": "ISC2 CC Mock Exam",
    "question_count": 100
  },
  "questions": [
    {
      "id": "CC-S001-D1-001",
      "domain_id": 1,
      "domain_name": "Security Principles",
      "subtopic": "CIA Triad",
      "concept_key": "cia-confidentiality",
      "difficulty": "easy",
      "question_type": "single",
      "is_scenario": true,
      "question": "Which core principle of the CIA triad...",
      "options": [
        { "id": "o1", "text": "Confidentiality" },
        { "id": "o2", "text": "Integrity" },
        { "id": "o3", "text": "Availability" },
        { "id": "o4", "text": "Accountability" }
      ],
      "correct_answers": ["o1"],
      "lock_option_order": false,
      "explanation_th": {
        "correct_reason": "คำอธิบายเหตุผลของคำตอบที่ถูกต้องภาษาไทย",
        "option_explanations": {
          "o1": "เหตุผลของตัวเลือก o1",
          "o2": "เหตุผลของตัวเลือก o2",
          "o3": "เหตุผลของตัวเลือก o3",
          "o4": "เหตุผลของตัวเลือก o4"
        },
        "key_takeaway": "ประเด็นสำคัญที่ต้องจำ",
        "exam_tip": "เทคนิคการทำข้อสอบ (ถ้ามี)"
      },
      "tags": ["cia-triad"]
    }
  ]
}
```

---

## ⌨️ คีย์ลัดระหว่างทำข้อสอบ (Keyboard Shortcuts)

| คีย์ | การทำงาน |
|---|---|
| `1` ถึง `5` หรือ `A` ถึง `E` | เลือกตัวเลือกคำตอบตามลำดับที่แสดง |
| `←` (ลูกศรซ้าย) | ย้อนกลับไปข้อก่อนหน้า |
| `→` (ลูกศรขวา) | ไปยังข้อถัดไป |
| `F` หรือ `f` | สลับสถานะปักธงทบทวน (Flag) |

---

## 🔒 ความเป็นส่วนตัวและความปลอดภัย

- ประมวลผลและเก็บข้อมูลทั้งหมดในเบราว์เซอร์ของคุณ (Local Storage)
- ไม่มีการส่งข้อมูลหรือคำตอบใด ๆ ออกไปยังเซิร์ฟเวอร์ภายนอก
- ทำงานแบบออฟไลน์ได้สมบูรณ์

---

## ⚠️ ข้อจำกัดความรับผิดชอบ (Disclaimer)

*Unofficial practice exam. Not affiliated with or endorsed by ISC2.*  
ISC2 CC® เป็นเครื่องหมายการค้าจดทะเบียนของ International Information System Security Certification Consortium, Inc. (ISC2)

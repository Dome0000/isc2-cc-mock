# ISC2 Certified in Cybersecurity (CC) Question Bank

คลังข้อสอบจำลอง (Mock Exam) สำหรับเตรียมสอบ ISC2 CC ตามกรอบเนื้อหา Exam Outline ฉบับมีผล 1 กันยายน 2026

## โครงสร้างไดเรกทอรี
```
question_bank/
  sets/                 # ไฟล์ชุดข้อสอบ JSON (set-001.json, set-002.json, ...)
  registry.json         # ดัชนีทุกข้อที่เคยออกเพื่อป้องกันการออกข้อสอบซ้ำ
  topic_catalog.json    # รายการหัวข้อย่อยและสถิติการใช้งาน
  tools/validate_set.py # สคริปต์ตรวจสอบความถูกต้องตาม Schema และเกณฑ์คุณภาพ (Python stdlib)
  README.md             # เอกสารแนะนำการใช้งาน
```

## สัดส่วนเนื้อหาข้อสอบ (Domain Weights)
1. **Domain 1: Security Principles** (24%) — 24 ข้อ
2. **Domain 2: Security Governance** (17.3%) — 17 ข้อ
3. **Domain 3: Identity and Access Management (IAM) Concepts** (20%) — 20 ข้อ
4. **Domain 4: Networking and Cloud Security Concepts** (21.3%) — 22 ข้อ
5. **Domain 5: Security Operations and Incident Response** (17.3%) — 17 ข้อ

**รวม 100 ข้อต่อชุด** (Easy ~25%, Medium ~50%, Hard ~25%, Scenario >= 40%, Multiple Select <= 8%, AI Topic 5–8%)

## การตรวจสอบคุณภาพ (Validation)
ตรวจสอบไฟล์ชุดข้อสอบโดยใช้คำสั่ง:
```bash
python question_bank/tools/validate_set.py question_bank/sets/set-001.json
```

เมื่อผ่านการตรวจสอบและต้องการนำเข้าดัชนีคลังข้อสอบ (Registry & Topic Catalog):
```bash
python question_bank/tools/validate_set.py question_bank/sets/set-001.json --commit
```

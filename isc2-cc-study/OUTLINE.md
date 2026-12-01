# OUTLINE.md — ISC2 Certified in Cybersecurity (CC) Exam Outline (ฉบับตรวจสอบแล้ว)

**ตรวจสอบเมื่อ:** 2026-11-20
**แหล่งหลัก:** ISC2 ทางการ — PDF "CC Certification Exam Outline" v01/2026, Effective Date **September 1, 2026**
ไฟล์ต้นฉบับ: `EXAMS-CC_Exam_Outline-English-Revised-01-2026-Final.pdf` (เก็บสำเนาไว้ที่ `reference/CC_Exam_Outline_2026-09-01.pdf`)
**หน้าเว็บทางการที่ใช้ตรวจสอบ:** https://www.isc2.org/certifications/cc/cc-certification-exam-outline · https://www.isc2.org/certifications/cc · https://www.isc2.org/Register-for-Exam · https://www.isc2.org/exams/after-your-exam · https://www.isc2.org/exams/schedule-exam

> ⚠️ outline ฉบับนี้มีผลตั้งแต่ **1 กันยายน 2026** ห้ามใช้โครงสร้างฉบับเก่าในการเขียนเนื้อหาเว็บ

---

## 1. Domains และน้ำหนักคะแนน (Effective 2026-09-01)

| # | Domain (ชื่อทางการ) | น้ำหนักเฉลี่ย | สัดส่วนข้อสอบ 100 ข้อ |
|---|---|---|---|
| 1 | Security Principles | 24% | 24 ข้อ |
| 2 | Security Governance | 17.3% | 17 ข้อ |
| 3 | Identity And Access Management (IAM) Concepts | 20% | 20 ข้อ |
| 4 | Networking and Cloud Security Concepts | 21.3% | 22 ข้อ |
| 5 | Security Operations and Incident Response | 17.3% | 17 ข้อ |
| | **รวม** | **100%** | **100 ข้อ** |

**AI ถูกฝังอยู่ในทั้ง 5 โดเมน** (ไม่ใช่โดเมนแยก) — เนื้อหาเว็บต้องสะท้อนประเด็น AI ในทุกโดเมน เช่น AI's effect on CIA/non-repudiation, AI-threat detection & model drift, AI bots/service accounts กับ least privilege + impossible-travel detection, AI-aware network monitoring/segmentation ของ AI dev environment, AI ใน SIEM/triage, data handling สำหรับ public AI services, AI assets ใน asset lifecycle, red/blue/purple team validation ของ AI controls

---

## 2. Sub-objectives ทุกข้อ (verbatim จาก PDF ทางการ)

### Domain 1: Security Principles (24%)
- **1.1 Understand cybersecurity concepts**
  - Confidentiality
  - Integrity
  - Availability
  - Authentication, Authorization, Accounting (AAA)
  - Non-repudiation
  - Privacy
- **1.2 Understand risk management concepts**
  - Risk management lifecycle
  - Risk management processes
- **1.3 Understand governance concepts**
  - Regulations and laws
  - Frameworks and guidelines
  - Policies, standards (e.g., International Organization for Standardization (ISO), Center for Internet Security), procedures
- **1.4 Understand cybersecurity controls**
  - Technical controls
  - Administrative controls
  - Physical controls
- **1.5 Maintain professional and ethical conduct**
  - Professional code of conduct
  - Due care and due diligence
  - ISC2 Code of Ethics

### Domain 2: Security Governance (17.3%)
- **2.1 Plan Governance, Risk, and Compliance (GRC)**
  - Purpose
  - Importance
  - Frameworks and tools
- **2.2 Understand redundancy**
  - Business Continuity (BC)
  - Disaster Recovery (DR)
- **2.3 Understand security awareness**
  - Organizational culture (e.g., importance of security, security leadership)
  - Concepts (e.g., social engineering, password protection, phishing)
- **2.4 Measure cybersecurity effectiveness**
  - Key metrics, Key Risk Indicators (KRI)
  - Dashboards, score cards, reports

### Domain 3: Identity And Access Management (IAM) Concepts (20%)
- **3.1 Understand identity life cycle management**
  - Roles definition
  - Provision
  - Review
  - Deprovision
  - Frameworks and tools
- **3.2 Understand logical access controls**
  - Principle of Least Privilege (PoLP)
  - Separation of Duties (SoD)
  - Access control models

### Domain 4: Networking and Cloud Security Concepts (21.3%)
- **4.1 Understand network security**
  - Concepts (e.g., Open Systems Interconnection (OSI) model, Transmission Control Protocol/Internet Protocol (TCP/IP) model, Internet Protocol version 4 (IPv4), Internet Protocol version 6 (IPv6), Virtual Private Network (VPN))
  - Firewalls (e.g., ports, applications)
  - Wireless (e.g., Wi-Fi, Bluetooth)
  - Embedded systems (e.g., Industrial Control System (ICS)), Internet Of Things (IoT)
- **4.2 Understand network security architecture**
  - Comprehending network segmentation (e.g., Firewall zones, Virtual Local Area Network (VLAN), micro-segmentation)
  - Defense in Depth
  - Zero Trust (ZT)
- **4.3 Understand cloud security**
  - Characteristics (e.g., Broad network access, rapid elasticity, measured service, on-demand self-service, resource pooling)
  - Service models
  - Deployment models
  - Shared security model (e.g., roles and responsibilities)

### Domain 5: Security Operations and Incident Response (17.3%)
- **5.1 Understand data security**
  - Data handling (e.g., classification, labeling, masking, and sanitization)
  - Encryption (e.g., symmetric, asymmetric, hashing, quantum resistant cryptography)
- **5.2 Understand security operations**
  - Logging and monitoring security events
  - Security event triage (e.g., incident use cases, prioritization, correlation)
  - Threat actors (e.g., types, motivations)
  - Cyber threat intelligence
  - Threat frameworks
- **5.3 Understand Incident Response (IR)**
  - Data handling policy implementing Incident Response Plan (IRP)
  - Incident Response (IR) exercises (e.g., testing, tabletop)
- **5.4 Understand asset protection**
  - Asset lifecycle management (e.g., End Of Life (EOL) software and devices)
  - Configuration and change management
- **5.5 Understand security testing**
  - Security readiness testing (e.g., blue teaming, purple teaming, red teaming)
  - Application testing (e.g., vulnerability scanning, static analysis, dynamic analysis, threat modeling)
  - Physical penetration testing (e.g., phishing, tailgating, impersonation)

---

## 3. รูปแบบการสอบและข้อมูลทางการ (ตรวจสอบ 2026-11-20)

| รายการ | รายละเอียด (แหล่ง: PDF outline v01/2026 + หน้า ISC2) |
|---|---|
| ประเภทข้อสอบ | Computerized Adaptive Testing (CAT) |
| ความยาว | 2 ชั่วโมง |
| จำนวนข้อ | 100–125 ข้อ |
| รูปแบบ item | Multiple choice และ advanced item types |
| คะแนนผ่าน | 700 จาก 1000 คะแนน |
| ภาษา | English, Simplified Chinese, Japanese, German, Spanish (Modern) |
| สถานที่สอบ | Pearson VUE Testing Center |
| Accreditation | ANAB (ANSI National Accreditation Board) ISO/IEC Standard 17024 · DoD approved (U.S. DoDM 8140.03 ตามหน้าซื้อ) |
| ประสบการณ์ | ไม่มี prerequisite — แนะนำมีพื้นฐาน IT เบื้องต้น (ไม่ต้องมีประสบการณ์ cybersecurity หรือวุฒิการศึกษา) |
| ตัวเลือกการซื้อ | exam-only (1 ครั้ง, ช่วงสอบ 365 วัน) · Peace of Mind (2 ครั้ง, 180 วันจากวันซื้อ) · training bundles (90/180 วัน + exam window) |
| Retake policy (ทุก ISC2 cert รวม CC) | ครั้งที่ 1 → รอ 30 วัน · ครั้งที่ 2 → 60 วัน · ครั้งที่ 3+ → 90 วัน · สูงสุด 4 ครั้งต่อ 12 เดือน |
| Reschedule/Cancel | reschedule fee 50 USD · cancellation fee 100 USD (Pearson) · ภายใน 24 ชม.ก่อนสอบเปลี่ยนไม่ได้ · พ้น 365 วัน ไม่คืนเงิน |
| One Million Pledge | โครงการปิดรับสมัครใหม่ 2026-05-20 · voucher เดิมใช้สอบได้ถึง 2026-12-31 |
| ค่าสอบ | **$199 USD** (Americas/APAC/MEA) · €191.04 EMEA · £161.19 UK — ตรวจสอบ 2026-11-20 ที่ isc2.org/register-for-exam/isc2-exam-pricing |
| CPE/AMF | **45 CPE (Group A) / 3 ปี** · AMF **$50/ปี** (CC-only) — isc2.org/frequently-asked-questions + amfs-overview, 2026-11-20 |

> หมายเหตุ: คะแนน mock exam ภายในเว็บนี้แสดงเป็นสเกล ≈ (ถูก/ทั้งหมด × 1000) **เท่านั้น เป็นค่าประมาณ ไม่ใช่คะแนนทางการ** และไม่ใช่การจำลอง adaptive CAT จริง

---

## 4. ความต่างระหว่าง baseline (outline เดิม) กับ outline ใหม่ v01/2026

| Baseline เดิม (ใน PROMPT.md) | Outline ใหม่ 2026-09-01 | การจัดการในเว็บ |
|---|---|---|
| Domain 2 Security Governance 17.3% ✓ | คงเดิม แต่เนื้อหาเปลี่ยนเป็น GRC / BC-DR (redundancy) / security awareness / metrics | เขียนตามใหม่ |
| BC/DR เป็นหัวข้อแยก | ย้ายเข้า Domain 2 — 2.2 Understand redundancy (BC, DR) | เนื้อหา BCP, BIA, RTO/RPO/MTD, DRP, backup, alternate sites อยู่ใน domains/domain2.html §2.2 |
| Incident Response เป็นหัวข้อแยก | ย้ายเข้า Domain 5 — 5.3 Understand Incident Response (IRP, IR exercises) + 5.2 triage | เนื้อหา IR อยู่ใน domains/domain5.html §5.3 |
| Cryptography เป็นหัวข้อแยก | ย้ายเข้า Domain 5 — 5.1 data security → Encryption (symmetric/asymmetric/hashing/quantum resistant) | เนื้อหา crypto อยู่ใน domains/domain5.html §5.1 |
| Access Control เป็นหัวข้อแยก | ย้ายเข้า Domain 3 — IAM (identity lifecycle, PoLP, SoD, access control models) | เนื้อหา access control อยู่ใน domains/domain3.html |
| Network Security เป็นหัวข้อแยก | Domain 4 — Networking **and Cloud** Security (เพิ่ม cloud ในโดเมนเดียวกัน) | เนื้อหาเครือข่าย + cloud อยู่ใน domains/domain4.html |
| Security Operations (crypto/logging/training) รวมกัน | แยกเป็น 5.1 data security, 5.2 security operations (logging, triage, threat actors, CTI, frameworks), 5.4 asset protection, 5.5 security testing | เนื้อหา operations อยู่ใน domains/domain5.html |
| Social engineering / awareness | อยู่ใต้ 2.3 Understand security awareness (Domain 2) | เนื้อหา awareness อยู่ใน domains/domain2.html §2.3 (ลิงก์ข้ามจาก D4 ที่พูดถึงการโจมตี) |
| หัวข้อ "security event triage, CTI, security testing, asset lifecycle, AI" (baseline ใหม่ที่ควรมี) | มีครบใน outline ใหม่แล้ว (5.2, 5.5, 5.4) + AI ฝังใน 5 โดเมน | ครอบคลุมใน domains/domain1–5 |
| ไม่มี "Zero Trust / segmentation" ชัดเจน | 4.2 network security architecture (segmentation, Defense in Depth, ZT) | เนื้อหาใน domains/domain4.html §4.2 |
| ไม่มี "metrics / KRI" ชัดเจน | 2.4 Measure cybersecurity effectiveness | เนื้อหาใน domains/domain2.html §2.4 |

**สรุป:** ทุก sub-domain ของ outline ใหม่มีเนื้อหาของตัวเองในเว็บ (domains/domain1–5.html) และเนื้อหา baseline เดิมที่ไม่มีอยู่ใน outline ใหม่ถูกยุบรวมเข้า sub-objective ที่ใกล้เคียงตามตารางข้างบน

---

## 5. Supplementary references (จาก PDF ทางการ)
- ดูรายการเต็มที่ ISC2.org/certifications/References
- Examination policies: ISC2.org/Register-for-Exam
- CAT เพิ่มเติม: ISC2.org/certifications/computerized-adaptive-testing

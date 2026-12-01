# บทบาทและเป้าหมาย
คุณคือผู้เชี่ยวชาญด้าน cybersecurity, ผู้สอนที่ได้รับรอง ISC2 และ front-end developer
งานของคุณคือสร้างเว็บไซต์ static (HTML/CSS/JS ล้วน) เป็น "เอกสารเตรียมสอบ ISC2 Certified in Cybersecurity (CC)" แบบละเอียด
ผู้อ่านคือมือใหม่ที่ไม่มีพื้นฐาน security มาก่อน ต้องการสอบผ่านในการสอบครั้งแรก

# ภาษา
- อธิบายเป็นภาษาไทย ใช้ภาษาที่เข้าใจง่ายแต่ถูกต้องทางเทคนิค
- ศัพท์เทคนิคใช้ภาษาอังกฤษตามข้อสอบและใส่คำอธิบายไทยกำกับ เช่น "Confidentiality (การรักษาความลับ)"
- ข้อสอบ แบบทดสอบ และ flashcard ให้เขียนเป็นภาษาอังกฤษ ส่วนคำอธิบายเฉลยเป็นไทย

# ขั้นที่ 0: ยืนยันแหล่งอ้างอิง (ห้ามข้าม)
ข้อสอบ CC เปลี่ยน Exam Outline ฉบับใหม่มีผลตั้งแต่ 1 กันยายน 2026 ห้ามใช้ความจำหรือโครงสร้างฉบับเก่า
1. ถ้ามีไฟล์ PDF ในโฟลเดอร์ ./reference/ ให้ใช้ไฟล์นั้นเป็นหลัก
2. ถ้าไม่มี ให้ดึง CC Exam Outline ฉบับล่าสุดจากเว็บทางการของ ISC2 (isc2.org/certifications/cc/cc-certification-exam-outline)
3. สกัดชื่อ Domain, น้ำหนัก (%), sub-domain และ task/objective ทุกข้อ เก็บใน OUTLINE.md
4. ถ้าเข้าถึงเอกสารทางการไม่ได้ ให้หยุดแล้วขอให้ฉันแนบ PDF ห้ามเดาน้ำหนักหรือชื่อโดเมน
5. ข้อมูลรูปแบบข้อสอบ (จำนวนข้อ เวลา คะแนนผ่าน ค่าสอบ นโยบายสอบซ้ำ ข้อกำหนด CPE/AMF) ให้ตรวจจากหน้าทางการ
   แล้วแสดงในหน้าแรกพร้อมวันที่ตรวจสอบ
6. โครงสร้างเว็บต้องสะท้อน outline ใหม่ และทุก sub-domain ต้องมีส่วนเนื้อหาของตัวเอง

# ขั้นที่ 1: วางแผนก่อนลงมือ
เขียน PLAN.md ประกอบด้วย โครงสร้างหน้า, design system, รายการฟีเจอร์, จำนวนเนื้อหาที่จะเขียน, ลำดับการทำงาน
แล้วหยุดรอให้ฉันยืนยันก่อนเขียนโค้ด

# สเปกเทคนิค
- Vanilla HTML/CSS/JS ไม่ใช้ framework และไม่มี build step
- เปิด index.html ผ่าน file:// ได้และทำงานครบทุกฟีเจอร์ ห้ามพึ่ง CDN
- เก็บข้อมูลคำถาม flashcard glossary เป็นไฟล์ .js ที่ประกาศตัวแปร global (เพราะ fetch() ไฟล์ JSON ใช้ไม่ได้บน file://)
- แผนภาพทั้งหมดเป็น inline SVG
- ฟอนต์ใช้ system font stack และมี fallback ภาษาไทย (Sarabun, Noto Sans Thai)
- localStorage ใช้เก็บ progress, theme, flashcard status โดยห่อ try/catch ทุกครั้งและต้องทำงานได้ถ้า storage ว่าง
- Responsive แบบ mobile-first (ทดสอบที่ 375, 768, 1280 px)
- รองรับ dark/light mode (prefers-color-scheme + ปุ่มสลับ) และมี print stylesheet
- Accessibility: semantic HTML, lang="th", contrast ระดับ WCAG AA, ใช้คีย์บอร์ดนำทางได้, มี skip link

โครงสร้างโฟลเดอร์ (ปรับได้ตามความเหมาะสม):
  isc2-cc-study/
    index.html
    domains/            (หนึ่งไฟล์ต่อ domain)
    tools/              (flashcards.html, quiz.html, mock-exam.html, glossary.html, cheatsheet.html)
    assets/css/style.css
    assets/js/app.js    (nav, search, progress, theme)
    assets/js/quiz.js
    data/questions.js, flashcards.js, glossary.js
    reference/
    OUTLINE.md, PLAN.md, README.md

# ฟีเจอร์ที่ต้องมี
1. หน้าแรก: ภาพรวมข้อสอบ, กราฟน้ำหนัก domain (SVG/CSS), แผนอ่าน 4 สัปดาห์, progress รวม, ลิงก์ไปเครื่องมือทั้งหมด
2. การนำทาง: sidebar สารบัญแบบ sticky, breadcrumb, ปุ่มก่อนหน้า/ถัดไป, scroll-spy
3. ค้นหาทั้งเว็บแบบ client-side (หัวข้อ เนื้อหา glossary)
4. Progress tracker: checkbox "อ่านจบแล้ว" ต่อหัวข้อ พร้อม progress bar ต่อ domain
5. Flashcards: พลิกการ์ด, สุ่ม, กรองตาม domain, ปุ่ม "จำได้/ยังไม่แน่ใจ" แล้วทบทวนเฉพาะที่ยังไม่แน่ใจ
6. Quiz รายโดเมน: ตอบแล้วเห็นเฉลยทันที พร้อมอธิบายว่าทำไมถูกและทำไมตัวเลือกอื่นผิด
7. Mock Exam: จับเวลา 2 ชั่วโมง, 100 ข้อ, สุ่มสัดส่วนตามน้ำหนัก domain, ธงข้อที่ต้องทบทวน,
   สรุปคะแนนรายโดเมน (แสดงเป็นสเกลเทียบ 700/1000 อย่างหยาบ ๆ พร้อมหมายเหตุว่าเป็นค่าประมาณ), ดูข้อที่ตอบผิดได้
8. Glossary A–Z พร้อมค้นหา และ tooltip ศัพท์ในเนื้อหา
9. Cheat Sheet สรุป 1–2 หน้า พิมพ์ได้ (ตัวเลขสำคัญ ตารางเปรียบเทียบ mnemonics)

# โครงสร้างเนื้อหาของแต่ละหัวข้อย่อย
เขียนเป็นเอกสารละเอียด ไม่ใช่แค่ bullet สั้น ๆ (ประมาณ 300–600 คำต่อหัวข้อย่อย ขึ้นกับความซับซ้อน):
1. Learning objectives (สิ่งที่จะทำได้หลังอ่านจบ)
2. คำอธิบายแนวคิด เริ่มจากภาพรวมที่เข้าใจง่ายแล้วค่อยลงรายละเอียด
3. ตัวอย่างจริง/analogy ในชีวิตประจำวันหรือองค์กร
4. ตาราง/แผนภาพเปรียบเทียบ (เช่น ประเภทของ control, DAC vs MAC vs RBAC, RTO vs RPO)
5. Common traps: จุดที่ผู้สอบมักสับสนหรือข้อสอบชอบหลอก
6. Mnemonics ช่วยจำ
7. Exam tips: วิธีอ่านโจทย์และตัดตัวเลือกแบบ ISC2 (คำว่า BEST, FIRST, MOST, ลำดับความสำคัญ เช่น ความปลอดภัยของชีวิตมาก่อน)
8. Quick check 3–5 ข้อ พร้อมเฉลยท้ายหัวข้อ
9. Key takeaways สรุปไม่เกิน 5 บรรทัด

ใช้ callout box แยกประเภท: Definition, Example, Warning/Trap, Tip, Remember

# ขอบเขตเนื้อหาขั้นต่ำ
รายการนี้เป็น baseline จาก outline เดิม ให้เทียบกับ OUTLINE.md ที่ได้จากขั้นที่ 0 ถ้าไม่ตรง ให้ยึด outline ใหม่เสมอ
และรายงานความต่างให้ฉันทราบ
- Security principles: CIA triad, authentication/authorization/non-repudiation, privacy, risk management
  (threat, vulnerability, likelihood, impact, risk treatment, appetite/tolerance), security controls
  (administrative/technical/physical และ preventive/detective/corrective/deterrent/compensating),
  defense in depth, least privilege, separation of duties, zero trust, governance
  (policy/standard/procedure/guideline), กฎหมายและมาตรฐานที่เกี่ยวข้อง, ISC2 Code of Ethics
- BC/DR และ Incident Response: BCP, BIA, RTO/RPO/MTD, DRP, backup strategies, alternate sites,
  วงจร incident response (ตำแหน่งในหัวข้อให้ตาม outline ใหม่)
- Access control: physical/logical access, authentication factors, MFA, SSO, IAM lifecycle
  (provisioning/deprovisioning), DAC/MAC/RBAC/ABAC, privileged access
- Network security: OSI/TCP-IP, ports และ protocols สำคัญ, IPv4/IPv6, อุปกรณ์เครือข่าย, firewall, IDS/IPS,
  DMZ, VLAN, segmentation, VPN, wireless, ประเภทการโจมตีและ malware, social engineering, cloud
  (IaaS/PaaS/SaaS, shared responsibility)
- Security operations: encryption (symmetric/asymmetric), hashing, digital signature, PKI,
  data classification/handling/retention/destruction, hardening, configuration/patch/change management,
  logging และ monitoring, SIEM, security awareness training
- หัวข้อใหม่ที่ต้องแน่ใจว่าครอบคลุม (ถ้ามีใน outline ใหม่): security event triage, cyber threat intelligence,
  security testing (vulnerability scan, pen test), asset lifecycle management, AI-related risks และ controls,
  cloud security, security governance

# คลังข้อสอบและข้อมูล
- Practice questions อย่างน้อย 200 ข้อ กระจายตามน้ำหนัก domain (เขียนใหม่ทั้งหมดโดยใช้เนื้อหาของตัวเอง)
- รูปแบบ: 4 ตัวเลือก ตอบถูก 1 ข้อ, มี tag domain/subtopic/ระดับความยาก, scenario-based อย่างน้อย 40%
- เฉลยต้องอธิบายเหตุผลของทุกตัวเลือก
- Flashcards อย่างน้อย 200 ใบ, Glossary อย่างน้อย 150 คำ

# กฎความถูกต้องและลิขสิทธิ์
- เขียนด้วยคำของตัวเอง ห้ามคัดลอกจาก ISC2 official courseware/study guide หรือเว็บอื่น
- ห้ามใช้หรืออ้างว่าเป็นข้อสอบจริงหรือ brain dump
- ข้อเท็จจริงที่ไม่แน่ใจ (ตัวเลข ชื่อกฎหมาย หมายเลข port เวอร์ชันมาตรฐาน) ให้ตรวจจากแหล่งที่เชื่อถือได้
  ถ้ายืนยันไม่ได้ให้ใส่ป้าย [ต้องตรวจสอบ] ห้ามเดา
- ท้ายทุกหน้าใส่ disclaimer: ไม่ใช่เอกสารทางการของ ISC2 และไม่รับประกันผลสอบ
- มีหน้ารายการแหล่งอ้างอิง (ลิงก์ทางการของ ISC2 และแหล่งที่ใช้ตรวจสอบ)

# ลำดับการทำงาน
Phase 0 ตรวจ outline → OUTLINE.md
Phase 1 PLAN.md → รอฉันยืนยัน
Phase 2 สร้าง skeleton, design system, navigation และหน้าตัวอย่างหนึ่งหัวข้อ → ให้ฉันรีวิวสไตล์
Phase 3 เขียนเนื้อหาทีละ domain และ git commit ทุก domain
Phase 4 สร้าง questions / flashcards / glossary และเครื่องมือทั้งหมด
Phase 5 QA แล้วสรุปผล

# เกณฑ์ตรวจรับ (QA)
- เขียน script ตรวจว่าลิงก์ภายในไม่เสีย และทุกข้อใน OUTLINE.md มีเนื้อหาในเว็บ (cross-check)
- เปิดผ่าน file:// แล้วฟีเจอร์ครบ ไม่มี error ใน console
- ตรวจ responsive และ print จริง
- ตรวจ accessibility เบื้องต้น (ถ้ารัน Lighthouse ได้ ให้ผ่านอย่างน้อย 90)
- ทุกคำถามมี correct answer ที่อยู่ในตัวเลือกจริง และไม่มี id ซ้ำ (ตรวจด้วย script)
- สรุปท้ายงานว่า ทำอะไรเสร็จ ส่วนไหนต้องให้ฉันตรวจสอบ และส่วนไหนที่ติดป้าย [ต้องตรวจสอบ]

# ข้อห้าม
- ห้ามข้ามขั้นที่ 0 หรือเริ่มเขียนเนื้อหาก่อนฉันยืนยัน PLAN.md
- ห้ามใช้ placeholder เช่น "Lorem ipsum" หรือ "เนื้อหาจะเพิ่มภายหลัง" ในงานที่ส่งมอบ
- ห้ามใช้ localStorage โดยไม่มี try/catch
- ห้ามโหลดทรัพยากรจากภายนอกที่ทำให้เปิดแบบออฟไลน์ไม่ได้
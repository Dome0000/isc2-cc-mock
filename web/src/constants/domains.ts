export interface DomainMeta {
  id: number;
  code: string;
  name: string;
  shortName: string;
  thaiSubtitle: string;
  weight: string;
  weightNum: number;
  targetQuestions100: number;
  summary: string;
  colorVar: string;
  badgeClass: string;
  accentBgClass: string;
  accentTextClass: string;
  accentBorderClass: string;
  barColor: string;
}

export const DOMAINS_META: DomainMeta[] = [
  {
    id: 1,
    code: 'D1',
    name: 'Security Principles',
    shortName: 'Security Principles',
    thaiSubtitle: 'หลักการความมั่นคงปลอดภัย',
    weight: '24%',
    weightNum: 24,
    targetQuestions100: 24,
    summary: 'CIA Triad, AAA, Non-repudiation, Privacy, Risk Management, Governance, Controls & ISC2 Ethics',
    colorVar: 'var(--d1)',
    badgeClass: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
    accentBgClass: 'bg-emerald-500/10',
    accentTextClass: 'text-emerald-600 dark:text-emerald-400',
    accentBorderClass: 'border-emerald-500/30',
    barColor: '#059669',
  },
  {
    id: 2,
    code: 'D2',
    name: 'Security Governance',
    shortName: 'Security Governance',
    thaiSubtitle: 'การกำกับดูแลและความต่อเนื่อง',
    weight: '17.3%',
    weightNum: 17.3,
    targetQuestions100: 17,
    summary: 'GRC Frameworks, Business Continuity (BC), Disaster Recovery (DR), Security Awareness & Metrics',
    colorVar: 'var(--d2)',
    badgeClass: 'bg-blue-500/12 text-blue-700 dark:text-blue-300 border-blue-500/30',
    accentBgClass: 'bg-blue-500/10',
    accentTextClass: 'text-blue-600 dark:text-blue-400',
    accentBorderClass: 'border-blue-500/30',
    barColor: '#2563eb',
  },
  {
    id: 3,
    code: 'D3',
    name: 'Identity And Access Management (IAM) Concepts',
    shortName: 'IAM Concepts',
    thaiSubtitle: 'การจัดการตัวตนและสิทธิ์',
    weight: '20%',
    weightNum: 20,
    targetQuestions100: 20,
    summary: 'Identity Lifecycle, Authentication & MFA, Least Privilege, SoD, DAC / MAC / RBAC / ABAC',
    colorVar: 'var(--d3)',
    badgeClass: 'bg-violet-500/12 text-violet-700 dark:text-violet-300 border-violet-500/30',
    accentBgClass: 'bg-violet-500/10',
    accentTextClass: 'text-violet-600 dark:text-violet-400',
    accentBorderClass: 'border-violet-500/30',
    barColor: '#7c3aed',
  },
  {
    id: 4,
    code: 'D4',
    name: 'Networking and Cloud Security Concepts',
    shortName: 'Networking & Cloud',
    thaiSubtitle: 'เครือข่ายและคลาวด์',
    weight: '21.3%',
    weightNum: 21.3,
    targetQuestions100: 22,
    summary: 'OSI & TCP/IP, Common Ports & Protocols, Network Threats, Firewalls, Segmentation, Cloud & Shared Responsibility',
    colorVar: 'var(--d4)',
    badgeClass: 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/30',
    accentBgClass: 'bg-amber-500/10',
    accentTextClass: 'text-amber-600 dark:text-amber-400',
    accentBorderClass: 'border-amber-500/30',
    barColor: '#d97706',
  },
  {
    id: 5,
    code: 'D5',
    name: 'Security Operations and Incident Response',
    shortName: 'Security Ops & IR',
    thaiSubtitle: 'ปฏิบัติการและการรับมือเหตุการณ์',
    weight: '17.3%',
    weightNum: 17.3,
    targetQuestions100: 17,
    summary: 'Cryptography & Data Security, SIEM & Logging, Asset Lifecycle, Patching, Incident Response & Testing',
    colorVar: 'var(--d5)',
    badgeClass: 'bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/30',
    accentBgClass: 'bg-rose-500/10',
    accentTextClass: 'text-rose-600 dark:text-rose-400',
    accentBorderClass: 'border-rose-500/30',
    barColor: '#e11d48',
  },
];

export function getDomainMeta(domainId: number): DomainMeta {
  return DOMAINS_META.find((d) => d.id === domainId) ?? DOMAINS_META[0];
}

export interface ExamFact {
  label: string;
  value: string;
  detail: string;
}

export const OFFICIAL_EXAM_FACTS: ExamFact[] = [
  {
    label: 'รูปแบบข้อสอบ',
    value: 'CAT (Adaptive)',
    detail: 'Computerized Adaptive Testing ปรับระดับความยากตามคำตอบของผู้สอบ',
  },
  {
    label: 'เวลาสอบ & จำนวนข้อ',
    value: '2 ชั่วโมง · 100–125 ข้อ',
    detail: 'Multiple choice และ advanced item types (Pearson VUE Testing Center)',
  },
  {
    label: 'เกณฑ์คะแนนผ่าน',
    value: '700 / 1000',
    detail: 'ต้องได้ 700 จาก 1000 คะแนน (Scale Score ของ ISC2)',
  },
  {
    label: 'นโยบายสอบซ่อม (Retake)',
    value: '30 / 60 / 90 วัน',
    detail: 'ครั้งที่ 1 รอ 30 วัน · ครั้งที่ 2 รอ 60 วัน · ครั้งที่ 3+ รอ 90 วัน (สูงสุด 4 ครั้ง/12 เดือน)',
  },
  {
    label: 'ค่าธรรมเนียมสอบ',
    value: '$199 USD',
    detail: 'Americas / APAC / MEA · €191.04 EMEA · £161.19 UK (Reschedule $50 / Cancel $100)',
  },
  {
    label: 'CPE & AMF',
    value: '45 CPE / 3 ปี · $50 AMF/ปี',
    detail: '45 Group A CPE ต่อรอบ 3 ปี และค่าบำรุงสมาชิก (AMF) $50/ปี สำหรับผู้ถือ CC เท่านั้น',
  },
];

export interface StudyPlanWeek {
  id: string;
  week: number;
  title: string;
  domainsLabel: string;
  tasks: string[];
  passCriteria: string;
  targetRoute: string;
}

export const STUDY_PLAN_WEEKS: StudyPlanWeek[] = [
  {
    id: 'week-1',
    week: 1,
    title: 'รากฐานความมั่นคงและธรรมาภิบาล',
    domainsLabel: 'Domain 1 (24%) + Domain 2 (17.3%)',
    tasks: [
      'อ่าน Domain 1 และ Domain 2 ครบทุกหัวข้อพร้อมติ๊ก "อ่านจบหัวข้อนี้แล้ว"',
      'ทำ Quiz รายโดเมน D1–D2 และทบทวนคำอธิบายข้อที่ผิด',
    ],
    passCriteria: 'Quiz D1–D2 ≥ 80% และอ่านครบทุกหัวข้อ',
    targetRoute: '/domain/1',
  },
  {
    id: 'week-2',
    week: 2,
    title: 'การจัดการตัวตนและสิทธิ์การเข้าถึง',
    domainsLabel: 'Domain 3 IAM Concepts (20%)',
    tasks: [
      'อ่าน Domain 3 ครบทุกหัวข้อ (Lifecycle, PoLP, SoD, Access Models)',
      'ฝึก Flashcards โดเมน 3 และคัดแยกใบที่ยังไม่แน่ใจมาทบทวนซ้ำ',
    ],
    passCriteria: 'Quiz D3 ≥ 80% และจำความต่าง DAC/MAC/RBAC/ABAC ได้แม่น',
    targetRoute: '/domain/3',
  },
  {
    id: 'week-3',
    week: 3,
    title: 'เครือข่าย พอร์ต โปรโตคอล และคลาวด์',
    domainsLabel: 'Domain 4 Networking & Cloud (21.3%)',
    tasks: [
      'อ่าน Domain 4 ครบทุกหัวข้อและฝึกจำตาราง Ports/Protocols หลัก 10+ ตัว',
      'ทำความเข้าใจ Shared Responsibility Model (IaaS/PaaS/SaaS)',
    ],
    passCriteria: 'Quiz D4 ≥ 80% และแยก Layers ของ OSI / Ports ได้ทันที',
    targetRoute: '/domain/4',
  },
  {
    id: 'week-4',
    week: 4,
    title: 'ปฏิบัติการความปลอดภัย + จำลองสอบเต็มรูปแบบ',
    domainsLabel: 'Domain 5 (17.3%) + Full Mock Exam',
    tasks: [
      'อ่าน Domain 5 ครบทุกหัวข้อ (Crypto, SIEM, IR 6 ขั้นตอน, Testing)',
      'ทำ Mock Exam 100 ข้อ (Exam Mode จับเวลา 2 ชม.) แล้วกด Retake Missed เฉพาะข้อที่ผิด',
      'ทบทวน Cheat Sheet สรุปก่อนวันสอบจริง',
    ],
    passCriteria: 'ได้ ~700/1000 ขึ้นไปอย่างน้อย 2 ชุดติดต่อกัน',
    targetRoute: '/mock-exam',
  },
];

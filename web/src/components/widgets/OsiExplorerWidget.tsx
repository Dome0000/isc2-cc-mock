import {
  Cpu,
  Layers,
  Lightbulb,
  Network,
  Package,
  ShieldAlert,
} from 'lucide-react';
import { useState } from 'react';
import type { WidgetProps } from './types';

type TcpIpId = 'application' | 'transport' | 'internet' | 'network-access';

interface OsiLayerInfo {
  num: number;
  nameEn: string;
  nameTh: string;
  tcpIpId: TcpIpId;
  tcpIpName: string;
  pdu: string;
  roleTh: string;
  protocolsAndPorts: string[];
  devices: string[];
  attacks: string[];
  examTipTh: string;
}

interface TcpIpBlock {
  id: TcpIpId;
  name: string;
  nameTh: string;
  osiLayers: number[];
  defaultLayer: number;
}

const OSI_LAYERS: OsiLayerInfo[] = [
  {
    num: 7,
    nameEn: 'Application',
    nameTh: 'ชั้นแอปพลิเคชัน',
    tcpIpId: 'application',
    tcpIpName: 'Application (L7–L5)',
    pdu: 'Data',
    roleTh: 'เชื่อมต่อบริการเครือข่ายกับซอฟต์แวร์ของผู้ใช้โดยตรง เช่น เว็บ อีเมล และการถ่ายโอนไฟล์',
    protocolsAndPorts: [
      'HTTP (80) / HTTPS (443)',
      'DNS (53 TCP/UDP)',
      'SSH (22) / Telnet (23)',
      'SMTP (25) / IMAP (143) / POP3 (110)',
      'FTP (20,21) / RDP (3389)',
    ],
    devices: ['WAF (Web Application Firewall)', 'NGFW (L7 Inspection)', 'Reverse Proxy'],
    attacks: ['SQL Injection', 'XSS', 'HTTP Flood (L7 DDoS)', 'DNS Poisoning', 'Phishing'],
    examTipTh:
      'Layer 7 ไม่ใช่ตัวโปรแกรม Chrome/Outlook แต่คือ "โปรโตคอลบริการ" ที่แอปเรียกใช้ — ถ้าโจทย์ถามอุปกรณ์กรองคำขอ HTTP/SQLi ให้ตอบ WAF ที่ L7!',
  },
  {
    num: 6,
    nameEn: 'Presentation',
    nameTh: 'ชั้นนำเสนอข้อมูล',
    tcpIpId: 'application',
    tcpIpName: 'Application (L7–L5)',
    pdu: 'Data',
    roleTh: 'แปลงรูปแบบข้อมูล (Encoding), บีบอัด (Compression) และเข้ารหัส/ถอดรหัส (Encryption)',
    protocolsAndPorts: ['TLS / SSL', 'ASCII / UTF-8', 'JPEG / PNG / MPEG', 'MIME'],
    devices: ['SSL/TLS Offloader', 'Application Gateway'],
    attacks: ['SSL Stripping', 'TLS Downgrade Attack', 'Malformed Payload Parsing'],
    examTipTh:
      'คีย์เวิร์ดจำ Layer 6: "Format · Compress · Encrypt" (TLS/SSL มักถูกจัดอยู่ที่ชั้นนี้ในการสอบระดับ CC)',
  },
  {
    num: 5,
    nameEn: 'Session',
    nameTh: 'ชั้นควบคุมเซสชัน',
    tcpIpId: 'application',
    tcpIpName: 'Application (L7–L5)',
    pdu: 'Data',
    roleTh: 'สร้าง คงสภาพ และปิดการสนทนา (Session) ระหว่างสองโฮสต์ รวมถึงกำหนดจุด Checkpoint',
    protocolsAndPorts: ['NetBIOS', 'RPC', 'PPTP', 'SIP / H.323'],
    devices: ['Session Border Controller', 'Application Gateway'],
    attacks: ['Session Hijacking', 'Session Replay', 'Token Theft'],
    examTipTh:
      'หากโจทย์กล่าวถึงการเปิด–ปิดการสื่อสาร (Setup, Maintain, Teardown) หรือ Session Hijacking ให้นึกถึง Layer 5',
  },
  {
    num: 4,
    nameEn: 'Transport',
    nameTh: 'ชั้นขนส่งข้อมูล',
    tcpIpId: 'transport',
    tcpIpName: 'Transport (L4)',
    pdu: 'Segment (TCP) / Datagram (UDP)',
    roleTh: 'ส่งข้อมูลแบบ End-to-End ผ่านหมายเลข Port จัดการความน่าเชื่อถือ (TCP 3-Way Handshake) หรือความเร็ว (UDP)',
    protocolsAndPorts: ['TCP (Connection-oriented)', 'UDP (Connectionless)', 'Port 0–65535'],
    devices: ['Stateful Firewall', 'L4 Load Balancer'],
    attacks: ['TCP SYN Flood', 'UDP Flood', 'Port Scanning (Nmap)'],
    examTipTh:
      'จำให้แม่น! "Port + TCP/UDP + Segment" = Layer 4 เสมอ — TCP ชัวร์แต่ช้ากว่า (SYN → SYN-ACK → ACK), UDP เร็วไม่เช็กส่งถึง (Streaming, VoIP, DNS)',
  },
  {
    num: 3,
    nameEn: 'Network',
    nameTh: 'ชั้นเครือข่าย',
    tcpIpId: 'internet',
    tcpIpName: 'Internet (L3)',
    pdu: 'Packet',
    roleTh: 'กำหนดที่อยู่เชิงตรรกะ (Logical Addressing: IP) และเลือกเส้นทางส่งแพ็กเก็ตข้ามเครือข่าย (Routing)',
    protocolsAndPorts: ['IPv4 / IPv6', 'ICMP (Ping/Traceroute)', 'IPsec', 'OSPF / BGP'],
    devices: ['Router', 'Layer 3 Switch', 'Packet-Filtering Firewall'],
    attacks: ['IP Spoofing', 'Smurf Attack (ICMP)', 'Ping of Death', 'Routing Table Poisoning'],
    examTipTh:
      'จุดออกสอบบ่อยมาก: Router และ IP Address อยู่ที่ Layer 3 (PDU = Packet) — อย่าสลับกับ Switch/MAC (Layer 2)!',
  },
  {
    num: 2,
    nameEn: 'Data Link',
    nameTh: 'ชั้นเชื่อมโยงข้อมูล',
    tcpIpId: 'network-access',
    tcpIpName: 'Network Access / Link (L2–L1)',
    pdu: 'Frame',
    roleTh: 'ส่งเฟรมข้อมูลภายในเครือข่ายท้องถิ่นเดียวกัน (Node-to-Node / LAN) ด้วยที่อยู่ทางกายภาพ (MAC Address)',
    protocolsAndPorts: ['Ethernet (802.3)', 'ARP', 'VLAN (802.1Q)', 'STP', 'Wi-Fi (802.11 MAC)'],
    devices: ['Switch (L2)', 'Bridge', 'NIC (การ์ดแลน)', 'Wireless Access Point (WAP)'],
    attacks: ['ARP Spoofing / Poisoning', 'MAC Flooding', 'VLAN Hopping', 'Evil Twin'],
    examTipTh:
      'จำคู่คำทองคำ: "Switch · MAC · Frame · ARP · VLAN" = Layer 2 (Data Link) ทั้งหมด!',
  },
  {
    num: 1,
    nameEn: 'Physical',
    nameTh: 'ชั้นกายภาพ',
    tcpIpId: 'network-access',
    tcpIpName: 'Network Access / Link (L2–L1)',
    pdu: 'Bits (0 และ 1)',
    roleTh: 'ส่งสัญญาณไฟฟ้า คลื่นวิทยุ หรือแสงผ่านตัวกลางทางกายภาพในรูปบิต 0 และ 1',
    protocolsAndPorts: ['Ethernet Physical (Cat6)', 'Fiber Optics', 'Bluetooth / RF', 'USB'],
    devices: ['Hub', 'Repeater', 'Patch Panel', 'Cables / Fiber / Antenna'],
    attacks: ['Wiretapping (ดักสัญญาณสาย)', 'RF Jamming', 'Cable Cut / Physical Tampering'],
    examTipTh:
      'Hub ส่งทราฟฟิกออกทุกพอร์ตแบบ Broadcast (ไม่ฉลาดเท่า Switch) อยู่ที่ Layer 1 — อุปกรณ์ป้องกันหลักคือ Physical Security และ Fiber แทนสายทองแดง',
  },
];

const TCPIP_BLOCKS: TcpIpBlock[] = [
  {
    id: 'application',
    name: 'Application',
    nameTh: 'เทียบ OSI L7–L5',
    osiLayers: [7, 6, 5],
    defaultLayer: 7,
  },
  {
    id: 'transport',
    name: 'Transport',
    nameTh: 'เทียบ OSI L4',
    osiLayers: [4],
    defaultLayer: 4,
  },
  {
    id: 'internet',
    name: 'Internet',
    nameTh: 'เทียบ OSI L3',
    osiLayers: [3],
    defaultLayer: 3,
  },
  {
    id: 'network-access',
    name: 'Network Access',
    nameTh: 'เทียบ OSI L2–L1',
    osiLayers: [2, 1],
    defaultLayer: 2,
  },
];

export default function OsiExplorerWidget(_props: WidgetProps) {
  const [selectedLayerNum, setSelectedLayerNum] = useState<number>(4);

  const selected =
    OSI_LAYERS.find((l) => l.num === selectedLayerNum) ?? OSI_LAYERS[3];

  return (
    <section
      aria-label="ตัวสำรวจโมเดล OSI 7 ชั้น เทียบกับ TCP/IP 4 ชั้น"
      className="my-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5 shadow-sm"
    >
      {/* Header */}
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-amber-800 dark:text-amber-300">
            Interactive Explorer · Domain 4
          </span>
          <h3 className="mt-1 text-base sm:text-lg font-bold text-[var(--text)]">
            สำรวจ 7-Layer OSI ↔ 4-Layer TCP/IP Stack
          </h3>
        </div>
        <div className="text-[11px] text-[var(--muted)]">
          จำบนลงล่าง: <strong className="text-[var(--text)]">A-P-S-T-N-D-P</strong> (All People Seem To Need Data Processing)
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left: Aligned 7-Layer OSI + 4-Layer TCP/IP Stack */}
        <div className="lg:col-span-5">
          <div className="mb-2 grid grid-cols-[1.45fr_1fr] gap-2 text-center text-[11px] font-bold uppercase tracking-wide text-[var(--muted)]">
            <div>OSI Model (7 Layers)</div>
            <div>TCP/IP (4 Layers)</div>
          </div>

          <div className="grid grid-cols-[1.45fr_1fr] gap-2">
            {/* Column 1: 7 OSI buttons */}
            <div className="grid grid-rows-7 gap-1.5">
              {OSI_LAYERS.map((layer) => {
                const isSelected = layer.num === selectedLayerNum;
                return (
                  <button
                    key={layer.num}
                    type="button"
                    onClick={() => setSelectedLayerNum(layer.num)}
                    aria-pressed={isSelected}
                    className={`flex items-center justify-between gap-2 rounded-xl border-2 px-3 py-2 text-left transition cursor-pointer ${
                      isSelected
                        ? 'border-[var(--brand)] bg-[var(--brand-soft)] shadow-xs'
                        : 'border-[var(--border)] bg-[var(--surface-2)]/50 hover:border-[var(--brand)]/60'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded font-mono text-[11px] font-bold ${
                            isSelected
                              ? 'bg-[var(--brand)] text-[var(--on-brand)]'
                              : 'bg-[var(--surface)] text-[var(--text)] border border-[var(--border)]'
                          }`}
                        >
                          L{layer.num}
                        </span>
                        <span className="truncate text-xs sm:text-sm font-bold text-[var(--text)]">
                          {layer.nameEn}
                        </span>
                      </div>
                    </div>
                    <span className="shrink-0 font-mono text-[10px] font-semibold text-[var(--muted)]">
                      {layer.pdu.split(' ')[0]}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Column 2: 4 TCP/IP aligned blocks */}
            <div className="grid grid-rows-7 gap-1.5">
              {TCPIP_BLOCKS.map((block) => {
                const isMapped = block.id === selected.tcpIpId;
                const rowSpanClass =
                  block.osiLayers.length === 3
                    ? 'row-span-3'
                    : block.osiLayers.length === 2
                      ? 'row-span-2'
                      : 'row-span-1';

                return (
                  <button
                    key={block.id}
                    type="button"
                    onClick={() => setSelectedLayerNum(block.defaultLayer)}
                    aria-pressed={isMapped}
                    className={`${rowSpanClass} flex flex-col items-center justify-center rounded-xl border-2 px-2 py-2 text-center transition cursor-pointer ${
                      isMapped
                        ? 'border-amber-500 bg-amber-500/15 text-[var(--text)]'
                        : 'border-[var(--border)] bg-[var(--surface-2)]/40 text-[var(--muted)] hover:border-amber-500/60 hover:text-[var(--text)]'
                    }`}
                  >
                    <span className="text-xs font-bold leading-tight text-[var(--text)]">
                      {block.name}
                    </span>
                    <span className="mt-0.5 text-[10px] font-medium text-[var(--muted)]">
                      {block.nameTh}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Rich Layer Detail Card */}
        <div
          aria-live="polite"
          className="lg:col-span-7 flex flex-col justify-between rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/50 p-4 space-y-3.5"
        >
          {/* Top Title Row */}
          <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[var(--border)] pb-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-lg bg-[var(--brand)] px-2.5 py-0.5 font-mono text-xs font-bold text-[var(--on-brand)]">
                  <Layers className="h-3.5 w-3.5" />
                  OSI Layer {selected.num}
                </span>
                <span className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-2.5 py-0.5 text-xs font-bold text-amber-800 dark:text-amber-300">
                  TCP/IP: {selected.tcpIpName}
                </span>
              </div>
              <h4 className="mt-1.5 text-base sm:text-lg font-extrabold text-[var(--text)]">
                {selected.nameEn} ({selected.nameTh})
              </h4>
              <p className="mt-0.5 text-xs sm:text-sm text-[var(--muted)]">
                {selected.roleTh}
              </p>
            </div>

            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-right">
              <div className="flex items-center justify-end gap-1 text-[10px] font-bold uppercase tracking-wide text-[var(--muted)]">
                <Package className="h-3 w-3" />
                PDU
              </div>
              <div className="font-mono text-xs sm:text-sm font-extrabold text-[var(--brand-strong)] dark:text-[var(--brand)]">
                {selected.pdu}
              </div>
            </div>
          </div>

          {/* 3-Card Details Grid */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3">
              <div className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-[var(--text)]">
                <Network className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                Key Protocols &amp; Ports
              </div>
              <ul className="space-y-1 text-xs text-[var(--text)]">
                {selected.protocolsAndPorts.map((item) => (
                  <li key={item} className="font-mono">
                    • {item}
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-3">
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3">
                <div className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-[var(--text)]">
                  <Cpu className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  Network Devices
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {selected.devices.map((dev) => (
                    <span
                      key={dev}
                      className="rounded-md border border-[var(--border)] bg-[var(--surface-2)] px-2 py-0.5 text-xs font-medium text-[var(--text)]"
                    >
                      {dev}
                    </span>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3">
                <div className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-[var(--text)]">
                  <ShieldAlert className="h-4 w-4 text-rose-600 dark:text-rose-400" />
                  Common Attacks
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {selected.attacks.map((atk) => (
                    <span
                      key={atk}
                      className="rounded-md border border-rose-500/30 bg-rose-500/10 px-2 py-0.5 text-xs font-medium text-rose-800 dark:text-rose-300"
                    >
                      {atk}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* ISC2 Exam Tip */}
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs sm:text-sm text-[var(--text)]">
            <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <div>
              <strong className="text-amber-900 dark:text-amber-200">
                ISC2 Exam Tip (Layer {selected.num}):{' '}
              </strong>
              <span>{selected.examTipTh}</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

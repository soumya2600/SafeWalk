import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";

// ═══════════════════════════════════════════════════════════
//  TYPES
// ═══════════════════════════════════════════════════════════
type RouteType = "fastest" | "safest";
type SosStage  = "idle" | "confirming" | "sending" | "sent";
type RiskLevel = "low" | "medium" | "high";

interface RiskZone {
  id: string;
  cx: number; cy: number;
  rx: number; ry: number;
  level: RiskLevel;
  name: string;
  desc: string;
}

interface RouteData {
  label: string;
  from: string;
  to: string;
  distance: string;
  duration: string;
  riskScore: number;
  riskLabel: string;
  riskColor: string;
  via: string;
  points: string;
  color: string;
  dashed: boolean;
}

// ═══════════════════════════════════════════════════════════
//  DATA
// ═══════════════════════════════════════════════════════════
const MESSAGES = ["Is it safe?", "Route secured.", "SOS sent.", "You're protected."];

const RISK_ZONES: RiskZone[] = [
  { id: "z1", cx: 250, cy: 322, rx: 70, ry: 52, level: "high",   name: "Old Town Area",     desc: "Unlit lane — 14 community reports this month" },
  { id: "z2", cx: 345, cy: 248, rx: 55, ry: 42, level: "medium", name: "Raj Mahal Square",  desc: "Harassment reports after 10 PM"               },
  { id: "z3", cx: 222, cy: 193, rx: 48, ry: 38, level: "medium", name: "Kalinga Back Road", desc: "No CCTV coverage — low foot traffic at night"  },
];

const ROUTES: Record<RouteType, RouteData> = {
  fastest: {
    label: "Fastest",
    from: "KIIT University",
    to: "Master Canteen",
    distance: "3.4 km",
    duration: "12 min",
    riskScore: 4,
    riskLabel: "High Risk",
    riskColor: "#EF4444",
    via: "Kalinga Nagar → Old Town Rd",
    points: "90,65 148,148 222,192 272,276 345,322 425,370",
    color: "#EF4444",
    dashed: true,
  },
  safest: {
    label: "Safest",
    from: "KIIT University",
    to: "Master Canteen",
    distance: "4.1 km",
    duration: "16 min",
    riskScore: 1,
    riskLabel: "Low Risk",
    riskColor: "#22C55E",
    via: "Infocity Rd → AIIMS Bypass",
    points: "90,65 162,96 282,122 390,188 428,254 425,370",
    color: "#22C55E",
    dashed: false,
  },
};

const POLICE_STATIONS = [
  { name: "Bhubaneswar Town PS",     distance: "0.8 km", phone: "0674-2394321", eta: "~4 min" },
  { name: "Infocity Police Outpost", distance: "1.2 km", phone: "0674-2300100", eta: "~6 min" },
  { name: "KIIT Area PS",            distance: "1.5 km", phone: "0674-2742000", eta: "~7 min" },
];

const HOW_STEPS = [
  {
    icon: "🗺️",
    step: "01",
    title: "Enter Your Destination",
    desc: "Type where you're headed. SafeWalk fetches multiple route options using your current GPS location.",
  },
  {
    icon: "🛡️",
    step: "02",
    title: "See the Risk Map",
    desc: "A live heatmap overlays danger zones from 10,000+ community reports. Red means risky. Green means safe.",
  },
  {
    icon: "🚨",
    step: "03",
    title: "Tap SOS Instantly",
    desc: "One tap sends your GPS to 5 emergency contacts and alerts the nearest police station. No typing needed.",
  },
];

const IMPACT_STATS = [
  { display: "4 Lakh+", label: "Students in\nBhubaneswar colleges"        },
  { display: "68%",     label: "Women feel unsafe\nafter 10 PM"           },
  { display: "23,000+", label: "Night-route incidents\nreported in Odisha" },
  { display: "<7 Min",  label: "Police response time\nin our pilot test"   },
];

const TEAM = [
  { name: "Saket Kumar",          role: "Team Lead",       initials: "SK", color: "#0871E7", skills: "Full Stack + Project Lead" },
  { name: "Subhadeep Sharma",     role: "UI/UX + React",   initials: "SS", color: "#8B5CF6", skills: "Design + Frontend"        },
  { name: "SoumyaSri Mohapatra",  role: "Backend + Maps",  initials: "SM", color: "#06B6D4", skills: "Backend + API"            },
  { name: "Subhra Padhy",         role: "ML + Research",   initials: "SP", color: "#F59E0B", skills: "Data + Innovation"        },
];

const RISK_TYPES = [
  "Poor Lighting",
  "Harassment Reported",
  "No CCTV",
  "Unsafe Road Condition",
  "Accident Prone Area",
  "Other",
];

const BHU_LOCS = [
  "KIIT University Area",
  "Old Town / Lingaraj",
  "Raj Mahal Square",
  "Kalinga Nagar",
  "Infocity / IT Park",
  "Saheed Nagar",
  "AIIMS Bhubaneswar",
  "Unit 9 / Jan Path",
  "Vani Vihar / Utkal",
  "Other",
];

// ═══════════════════════════════════════════════════════════
//  HOOK — typing effect
// ═══════════════════════════════════════════════════════════
function useTypingEffect(messages: string[]) {
  const [idx,   setIdx]   = useState(0);
  const [text,  setText]  = useState("");
  const [isDel, setIsDel] = useState(false);
  const [pause, setPause] = useState(false);

  useEffect(() => {
    const msg = messages[idx];
    if (pause) {
      const t = setTimeout(() => { setPause(false); setIsDel(true); }, 2000);
      return () => clearTimeout(t);
    }
    if (!isDel && text === msg) {
      setPause(true);
      return;
    }
    const t = setTimeout(() => {
      if (!isDel) {
        setText(msg.slice(0, text.length + 1));
      } else {
        if (text === "") {
          setIsDel(false);
          setIdx(i => (i + 1) % messages.length);
        } else {
          setText(text.slice(0, -1));
        }
      }
    }, isDel ? 50 : 100);
    return () => clearTimeout(t);
  }, [text, isDel, pause, idx, messages]);

  return text;
}

// ═══════════════════════════════════════════════════════════
//  COMPONENT — TypingMessages
// ═══════════════════════════════════════════════════════════
function TypingMessages() {
  const text = useTypingEffect(MESSAGES);
  return (
    <div className="absolute left-[48.5%] md:left-[47.5%] lg:left-[48.5%] -translate-x-1/2 bottom-[22%] sm:bottom-[20%] md:bottom-[22%] lg:bottom-[26%] z-30 w-[110px] sm:w-[130px] md:w-[140px] flex justify-start text-left">
      <span className="font-nokia text-[#2A3616] text-[10px] sm:text-[14px] leading-tight break-words">
        {text}
        <motion.span
          className="inline-block w-1.5 h-3 bg-[#2A3616] ml-0.5 align-middle"
          animate={{ opacity: [0, 1, 0] }}
          transition={{ duration: 0.8, repeat: Infinity, ease: "linear" }}
        />
      </span>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
//  COMPONENT — Navbar
// ═══════════════════════════════════════════════════════════
function Navbar() {
  const [open, setOpen] = useState(false);
  const links = ["How it Works", "Safety Data", "Community", "For Campuses"];

  return (
    <div className="relative z-20 text-center px-6 pointer-events-none pb-20 md:pb-24">
      {/* Main bar */}
      <nav className="pointer-events-auto backdrop-blur-md bg-white/60 border border-black/10 rounded-full px-5 py-3 flex items-center justify-between">
        {/* Logo */}
        <span className="font-instrument text-[28px] tracking-tight text-[#1a1a1a] select-none">
          SafeWalk
        </span>

        {/* Desktop links */}
        <div className="hidden md:flex items-center gap-8">
          {links.map(l => (
            <a
              key={l}
              href="#"
              className="font-sans text-[14px] text-[#1a1a1a] hover:opacity-60 transition-opacity duration-200"
            >
              {l}
            </a>
          ))}
        </div>

        {/* CTA + hamburger */}
        <div className="flex items-center gap-2">
          <button className="relative group overflow-hidden bg-[#0871E7] text-white font-sans text-[14px] rounded-full px-5 py-2 shadow-[inset_0_-4px_4px_rgba(255,255,255,0.39)] outline outline-1 outline-[#0871E7] -outline-offset-1 hover:brightness-110 transition-all duration-200">
            <div className="absolute w-[80%] h-4 left-[10%] top-[1px] bg-gradient-to-b from-[#DEF0FC] to-transparent rounded-[12px] pointer-events-none transition-transform duration-300 group-hover:scale-x-105" />
            <span className="relative z-10">Try Demo</span>
          </button>

          {/* Hamburger (mobile) */}
          <button
            onClick={() => setOpen(o => !o)}
            className="md:hidden p-2 flex flex-col gap-[5px]"
            aria-label="Toggle menu"
          >
            <span className={`w-5 h-0.5 bg-[#1a1a1a] block transition-all duration-300 origin-center ${open ? "rotate-45 translate-y-[7px]" : ""}`} />
            <span className={`w-5 h-0.5 bg-[#1a1a1a] block transition-all duration-300 ${open ? "opacity-0 scale-x-0" : ""}`} />
            <span className={`w-5 h-0.5 bg-[#1a1a1a] block transition-all duration-300 origin-center ${open ? "-rotate-45 -translate-y-[7px]" : ""}`} />
          </button>
        </div>
      </nav>

      {/* Mobile dropdown */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1,  y: 0   }}
            exit={{    opacity: 0,  y: -10  }}
            transition={{ duration: 0.2 }}
            className="pointer-events-auto mt-2 backdrop-blur-md bg-white/92 border border-black/10 rounded-3xl px-5 py-4 flex flex-col gap-1"
          >
            {links.map(l => (
              <a
                key={l}
                href="#"
                onClick={() => setOpen(false)}
                className="font-sans text-[15px] text-[#1a1a1a] py-2.5 border-b border-black/5 last:border-0 hover:opacity-60 transition-opacity"
              >
                {l}
              </a>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
//  COMPONENT — Hero
// ═══════════════════════════════════════════════════════════
function Hero() {
  return (
    <section className="relative min-h-screen bg-[#F3F4ED] flex items-start justify-center overflow-hidden">

      {/* Video background */}
      <video
        className="absolute inset-0 w-full h-full object-cover z-0"
        autoPlay
        loop
        muted
        playsInline
        src="https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260427_054418_a6d194f0-ac86-4df9-abe5-ded73e596d7c.mp4"
      />

      {/* White tint overlay */}
      <div className="absolute inset-0 bg-white/5 z-10" />

      {/* Text content */}
      <div className="relative z-20 text-center px-6 pointer-events-none pt-10 md:pt-14 max-w-3xl mx-auto">
        <motion.h1
          className="font-instrument text-[34px] md:text-[50px] lg:text-[60px] leading-[0.85] tracking-tight text-[#1a1a1a] mb-4"
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1,  scale: 1   }}
          transition={{ duration: 1.5, ease: [0.16, 1, 0.3, 1] }}
        >
          Your safest route.<br />Every single time.
        </motion.h1>

        <motion.p
          className="font-sans text-[15px] md:text-[17px] text-[#1a1a1a]/70 leading-relaxed font-normal max-w-xl mx-auto mt-2"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.2, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
        >
          Real-time risk heatmap. Smartest route. Instant SOS.<br />
          <span className="font-medium">Built for students in India.</span>
        </motion.p>
      </div>

      {/* Nokia typing overlay on phone screen */}
      <TypingMessages />

    </section>
  );
}

// ═══════════════════════════════════════════════════════════
//  COMPONENT — HowItWorks
// ═══════════════════════════════════════════════════════════
function HowItWorks() {
  return (
    <section id="how-it-works" className="bg-white py-24 md:py-32">
      <div className="max-w-6xl mx-auto px-6">

        <motion.div
          className="text-center mb-16"
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        >
          <h2 className="font-instrument text-[42px] md:text-[56px] tracking-tight text-[#1a1a1a] mb-4">
            How SafeWalk Works
          </h2>
          <p className="font-sans text-[17px] text-[#1a1a1a]/60 max-w-xl mx-auto">
            Three steps. Zero compromise on your safety.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {HOW_STEPS.map((s, i) => (
            <motion.div
              key={s.step}
              className="relative bg-[#F3F4ED] rounded-3xl p-8 overflow-hidden cursor-default"
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.7, delay: i * 0.12, ease: [0.16, 1, 0.3, 1] }}
              whileHover={{ y: -6, transition: { duration: 0.25 } }}
            >
              <span className="absolute top-6 right-6 font-nokia text-[11px] text-[#1a1a1a]/20 select-none">
                {s.step}
              </span>
              <div className="w-12 h-12 bg-[#0871E7]/10 rounded-2xl flex items-center justify-center text-2xl mb-6">
                {s.icon}
              </div>
              <h3 className="font-instrument text-[22px] text-[#1a1a1a] mb-3 tracking-tight">
                {s.title}
              </h3>
              <p className="font-sans text-[15px] text-[#1a1a1a]/60 leading-relaxed">
                {s.desc}
              </p>
            </motion.div>
          ))}
        </div>

      </div>
    </section>
  );
}

// ═══════════════════════════════════════════════════════════
//  COMPONENT — Mapfunction Navbar() {Mockup
// ═══════════════════════════════════════════════════════════
function MapMockup({
  activeRoute,
  selectedZone,
  onZoneClick,
}: {
  activeRoute: RouteType;
  selectedZone: RiskZone | null;
  onZoneClick: (z: RiskZone | null) => void;
}) {
  const active   = ROUTES[activeRoute];
  const inactive = ROUTES[activeRoute === "fastest" ? "safest" : "fastest"];

  const riskCol = (l: RiskLevel) =>
    l === "high" ? "#EF4444" : l === "medium" ? "#F59E0B" : "#22C55E";

  const heatCls = ["heat-zone", "heat-zone-2", "heat-zone-3"];

  return (
    <div className="relative rounded-3xl overflow-hidden bg-[#E8E3D8] shadow-lg border border-black/5">
      <svg viewBox="0 0 600 450" style={{ display: "block", width: "100%", height: "auto" }}>

        {/* Background */}
        <rect width="600" height="450" fill="#E8E3D8" />

        {/* Minor road grid */}
        {[65, 110, 155, 200, 250, 300, 355, 400].map(y => (
          <line key={`h${y}`} x1="0" y1={y} x2="600" y2={y} stroke="#D6D0C8" strokeWidth="1" />
        ))}
        {[90, 160, 235, 310, 385, 460, 530].map(x => (
          <line key={`v${x}`} x1={x} y1="0" x2={x} y2="450" stroke="#D6D0C8" strokeWidth="1" />
        ))}

        {/* Major roads */}
        <line x1="0"   y1="200" x2="600" y2="200" stroke="#C8C2B8" strokeWidth="3"   />
        <line x1="310" y1="0"   x2="310" y2="450" stroke="#C8C2B8" strokeWidth="3"   />
        <line x1="0"   y1="420" x2="600" y2="65"  stroke="#C8C2B8" strokeWidth="2.5" />

        {/* Park */}
        <ellipse cx="55" cy="38" rx="52" ry="32" fill="#C5DDB5" opacity="0.55" />
        <text x="30" y="41" fontSize="7" fontFamily="Inter,sans-serif" fill="#6A8A5A">Biju Patnaik</text>
        <text x="33" y="50" fontSize="7" fontFamily="Inter,sans-serif" fill="#6A8A5A">Park Area</text>

        {/* KIIT safe zone glow */}
        <ellipse cx="90" cy="65" rx="55" ry="45" fill="#22C55E" opacity="0.08" />

        {/* Heatmap risk zones */}
        {RISK_ZONES.map((z, i) => (
          <ellipse
            key={z.id}
            cx={z.cx} cy={z.cy} rx={z.rx} ry={z.ry}
            fill={riskCol(z.level)}
            opacity="0.25"
            className={heatCls[i % 3]}
            style={{ cursor: "pointer" }}
            onClick={() => onZoneClick(selectedZone?.id === z.id ? null : z)}
          />
        ))}

        {/* Inactive route (dimmed) */}
        <polyline
          points={inactive.points}
          fill="none"
          stroke={inactive.color}
          strokeWidth="2"
          opacity="0.20"
          strokeDasharray={inactive.dashed ? "8,4" : undefined}
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Active route glow */}
        <polyline
          points={active.points}
          fill="none"
          stroke={active.color}
          strokeWidth="12"
          opacity="0.10"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Active route line */}
        <polyline
          points={active.points}
          fill="none"
          stroke={active.color}
          strokeWidth="3.5"
          strokeDasharray={active.dashed ? "8,4" : undefined}
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Risk zone pins */}
        {RISK_ZONES.map(z => {
          const c   = riskCol(z.level);
          const sel = selectedZone?.id === z.id;
          return (
            <g
              key={`pin-${z.id}`}
              onClick={() => onZoneClick(sel ? null : z)}
              style={{ cursor: "pointer" }}
            >
              {sel && <circle cx={z.cx} cy={z.cy} r={16} fill={c} opacity={0.18} />}
              <circle cx={z.cx} cy={z.cy} r={8}   fill={c}       stroke="white" strokeWidth={2} />
              <circle cx={z.cx} cy={z.cy} r={3.5} fill="white" />
            </g>
          );
        })}

        {/* Start marker — KIIT */}
        <circle cx="90"  cy="65"  r={10} fill="#0871E7" stroke="white" strokeWidth={2.5} />
        <circle cx="90"  cy="65"  r={4}  fill="white" />

        {/* End marker — Master Canteen */}
        <circle cx="425" cy="370" r={10} fill="#1a1a1a" stroke="white" strokeWidth={2.5} />
        <circle cx="425" cy="370" r={4}  fill="white" />

        {/* Labels */}
        <text x="105" y="58"  fontSize="9" fontFamily="Inter,sans-serif" fontWeight="600" fill="#5C5652">KIIT University</text>
        <text x="168" y="90"  fontSize="8" fontFamily="Inter,sans-serif" fill="#7A7370">Infocity IT Park</text>
        <text x="288" y="115" fontSize="8" fontFamily="Inter,sans-serif" fill="#7A7370">AIIMS</text>
        <text x="230" y="178" fontSize="8" fontFamily="Inter,sans-serif" fill="#7A7370">Kalinga</text>
        <text x="230" y="188" fontSize="8" fontFamily="Inter,sans-serif" fill="#7A7370">Stadium</text>
        <text x="355" y="235" fontSize="8" fontFamily="Inter,sans-serif" fill="#7A7370">Raj Mahal Sq.</text>
        <text x="256" y="310" fontSize="8" fontFamily="Inter,sans-serif" fill="#7A7370">Old Town</text>
        <text x="432" y="358" fontSize="9" fontFamily="Inter,sans-serif" fontWeight="600" fill="#5C5652">Master Canteen</text>

        {/* Compass */}
        <text x="574" y="22" fontSize="10" fontFamily="Inter,sans-serif" fill="#8C8680" textAnchor="middle">N</text>
        <polygon points="574,26 570,38 578,38" fill="#8C8680" />

      </svg>

      {/* Zone tooltip */}
      <AnimatePresence>
        {selectedZone && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1,  y: 0 }}
            exit={{    opacity: 0,  y: 8 }}
            transition={{ duration: 0.2 }}
            className="absolute bottom-4 left-4 right-4 bg-white/96 backdrop-blur-sm rounded-2xl px-4 py-3 shadow-lg border border-black/5"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 mb-1 flex-wrap">
                  <span
                    className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                    style={{ background: selectedZone.level === "high" ? "#EF4444" : "#F59E0B" }}
                  />
                  <span className="font-sans text-[13px] font-semibold text-[#1a1a1a]">
                    {selectedZone.name}
                  </span>
                  <span
                    className="text-[10px] font-sans font-semibold px-2 py-0.5 rounded-full"
                    style={{
                      background: selectedZone.level === "high" ? "#FEF2F2" : "#FFFBEB",
                      color:      selectedZone.level === "high" ? "#DC2626" : "#D97706",
                    }}
                  >
                    {selectedZone.level === "high" ? "HIGH RISK" : "MEDIUM RISK"}
                  </span>
                </div>
                <p className="font-sans text-[12px] text-[#1a1a1a]/60">{selectedZone.desc}</p>
              </div>
              <button
                onClick={() => onZoneClick(null)}
                className="text-[#1a1a1a]/30 hover:text-[#1a1a1a]/70 text-xl leading-none mt-0.5 flex-shrink-0"
              >
                ×
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Map legend */}
      <div className="absolute top-3 left-3 bg-white/85 backdrop-blur-sm rounded-xl px-3 py-2 flex flex-col gap-1.5 border border-black/5 shadow-sm">
        {([["#EF4444", "Fastest"], ["#22C55E", "Safest"]] as [string, string][]).map(([c, l]) => (
          <div key={l} className="flex items-center gap-1.5">
            <span className="w-4 h-0.5 rounded" style={{ background: c }} />
            <span className="font-sans text-[10px] text-[#1a1a1a]/60">{l}</span>
          </div>
        ))}
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#EF4444]/50" />
          <span className="font-sans text-[10px] text-[#1a1a1a]/60">Danger zone</span>
        </div>
      </div>

    </div>
  );
}

// ═══════════════════════════════════════════════════════════
//  COMPONENT — SOS Modal
// ═══════════════════════════════════════════════════════════
function SOSModal({
  stage,
  onConfirm,
  onClose,
}: {
  stage: SosStage;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <motion.div
      className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center px-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{    opacity: 0 }}
      onClick={stage === "sent" ? onClose : undefined}
    >
      <motion.div
        className="bg-white rounded-3xl p-8 max-w-sm w-full shadow-2xl"
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1,   opacity: 1 }}
        exit={{    scale: 0.9, opacity: 0 }}
        transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
        onClick={e => e.stopPropagation()}
      >

        {/* Stage: confirming */}
        {stage === "confirming" && (
          <div className="text-center">
            <div className="text-5xl mb-4">🚨</div>
            <h3 className="font-instrument text-[28px] text-[#1a1a1a] mb-2">Send SOS Now?</h3>
            <p className="font-sans text-[15px] text-[#1a1a1a]/60 mb-6 leading-relaxed">
              Your GPS location will be sent to your 5 emergency contacts and the nearest
              police station immediately.
            </p>
            <div className="flex gap-3">
              <button
                onClick={onClose}
                className="flex-1 bg-[#F3F4ED] text-[#1a1a1a] font-sans text-[15px] rounded-full py-3 hover:bg-[#E8E9E3] transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={onConfirm}
                className="flex-1 bg-[#E84545] text-white font-sans text-[15px] font-semibold rounded-full py-3 hover:brightness-105 transition-all"
              >
                Send SOS
              </button>
            </div>
          </div>
        )}

        {/* Stage: sending */}
        {stage === "sending" && (
          <div className="text-center py-4">
            <motion.div
              className="w-14 h-14 border-4 border-[#E84545] border-t-transparent rounded-full mx-auto mb-5"
              animate={{ rotate: 360 }}
              transition={{ duration: 0.8, repeat: Infinity, ease: "linear" }}
            />
            <h3 className="font-instrument text-[26px] text-[#1a1a1a] mb-1">Sending SOS…</h3>
            <p className="font-sans text-[14px] text-[#1a1a1a]/55">
              Alerting emergency contacts and police
            </p>
          </div>
        )}

        {/* Stage: sent */}
        {stage === "sent" && (
          <div className="text-center">
            <motion.div
              className="w-16 h-16 bg-[#22C55E]/15 rounded-full flex items-center justify-center text-3xl mx-auto mb-4"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 300, damping: 20 }}
            >
              ✅
            </motion.div>
            <h3 className="font-instrument text-[28px] text-[#1a1a1a] mb-2">SOS Sent</h3>
            <p className="font-sans text-[14px] text-[#1a1a1a]/60 mb-5 leading-relaxed">
              Your location has been shared with your emergency contacts.
            </p>
            <div className="bg-[#F3F4ED] rounded-2xl p-4 mb-5 text-left">
              <p className="font-sans text-[12px] font-semibold text-[#1a1a1a]/50 uppercase tracking-wider mb-3">
                Nearest Police Stations
              </p>
              {POLICE_STATIONS.map(ps => (
                <div
                  key={ps.name}
                  className="flex items-center justify-between py-2 border-b border-black/5 last:border-0"
                >
                  <div>
                    <p className="font-sans text-[13px] font-medium text-[#1a1a1a]">{ps.name}</p>
                    <p className="font-sans text-[11px] text-[#1a1a1a]/50">{ps.distance} · ETA {ps.eta}</p>
                  </div>
                  <a
                    href={`tel:${ps.phone}`}
                    className="font-sans text-[12px] text-[#0871E7] font-medium bg-[#EFF6FF] px-2 py-1 rounded-lg hover:bg-[#DBEAFE] transition-colors"
                  >
                    Call
                  </a>
                </div>
              ))}
            </div>
            <button
              onClick={onClose}
              className="w-full bg-[#1a1a1a] text-white font-sans text-[15px] rounded-full py-3 hover:bg-[#333] transition-colors"
            >
              Close
            </button>
          </div>
        )}

      </motion.div>
    </motion.div>
  );
}

// ═══════════════════════════════════════════════════════════
//  COMPONENT — ReportForm
// ═══════════════════════════════════════════════════════════
function ReportForm() {
  const [loc,  setLoc]  = useState("");
  const [type, setType] = useState("");
  const [desc, setDesc] = useState("");
  const [done, setDone] = useState(false);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!loc || !type) return;
    setDone(true);
  };

  return (
    <div className="bg-[#F3F4ED] rounded-3xl p-6">
      <div className="flex items-center gap-2 mb-5">
        <span className="text-xl">📍</span>
        <h3 className="font-instrument text-[20px] text-[#1a1a1a] tracking-tight">
          Report a Risk Point
        </h3>
      </div>

      <AnimatePresence mode="wait">
        {done ? (
          <motion.div
            key="success"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1,  scale: 1   }}
            className="text-center py-6"
          >
            <div className="text-4xl mb-3">🗺️</div>
            <p className="font-instrument text-[22px] text-[#1a1a1a] mb-1">Report submitted!</p>
            <p className="font-sans text-[14px] text-[#1a1a1a]/55">
              Your marker is now live on the SafeWalk map.
            </p>
            <button
              onClick={() => { setDone(false); setLoc(""); setType(""); setDesc(""); }}
              className="mt-4 font-sans text-[13px] text-[#0871E7] hover:underline"
            >
              Submit another
            </button>
          </motion.div>
        ) : (
          <motion.form
            key="form"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            onSubmit={submit}
            className="flex flex-col gap-3"
          >
            <select
              value={loc}
              onChange={e => setLoc(e.target.value)}
              required
              className="font-sans text-[14px] text-[#1a1a1a] bg-white border border-black/10 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#0871E7]/30"
            >
              <option value="">Select location…</option>
              {BHU_LOCS.map(o => <option key={o}>{o}</option>)}
            </select>

            <select
              value={type}
              onChange={e => setType(e.target.value)}
              required
              className="font-sans text-[14px] text-[#1a1a1a] bg-white border border-black/10 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#0871E7]/30"
            >
              <option value="">Risk type…</option>
              {RISK_TYPES.map(o => <option key={o}>{o}</option>)}
            </select>

            <textarea
              value={desc}
              onChange={e => setDesc(e.target.value)}
              placeholder="Brief description (optional)"
              rows={2}
              className="font-sans text-[14px] text-[#1a1a1a] bg-white border border-black/10 rounded-xl px-4 py-3 resize-none focus:outline-none focus:ring-2 focus:ring-[#0871E7]/30 placeholder:text-[#1a1a1a]/30"
            />

            <button
              type="submit"
              className="relative group overflow-hidden bg-[#0871E7] text-white font-sans text-[14px] rounded-xl py-3 hover:brightness-110 transition-all shadow-[inset_0_-3px_3px_rgba(255,255,255,0.3)]"
            >
              <div className="absolute w-[80%] h-3 left-[10%] top-[2px] bg-gradient-to-b from-[#DEF0FC] to-transparent rounded-lg pointer-events-none group-hover:scale-x-105 transition-transform" />
              <span className="relative z-10">Submit Report</span>
            </button>
          </motion.form>
        )}
      </AnimatePresence>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
//  COMPONENT — LiveDemo
// ═══════════════════════════════════════════════════════════
function LiveDemo() {
  const [activeRoute,   setActiveRoute]   = useState<RouteType>("safest");
  const [sosStage,      setSosStage]      = useState<SosStage>("idle");
  const [selectedZone,  setSelectedZone]  = useState<RiskZone | null>(null);

  const route = ROUTES[activeRoute];

  const handleSOSConfirm = () => {
    setSosStage("sending");
    setTimeout(() => setSosStage("sent"), 2400);
  };

  return (
    <section id="demo" className="bg-[#F3F4ED] py-24 md:py-32">
      <div className="max-w-6xl mx-auto px-6">

        <motion.div
          className="text-center mb-14"
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        >
          <h2 className="font-instrument text-[42px] md:text-[56px] tracking-tight text-[#1a1a1a] mb-3">
            Try It Live — Bhubaneswar
          </h2>
          <p className="font-sans text-[16px] text-[#1a1a1a]/55 max-w-lg mx-auto">
            KIIT University → Master Canteen. Two routes. Very different risk profiles.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">

          {/* Left: Map */}
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          >
            <MapMockup
              activeRoute={activeRoute}
              selectedZone={selectedZone}
              onZoneClick={setSelectedZone}
            />
            <p className="font-sans text-[12px] text-center text-[#1a1a1a]/40 mt-2">
              Tap the colored zones on the map for details
            </p>
          </motion.div>

          {/* Right: Controls */}
          <motion.div
            className="flex flex-col gap-4"
            initial={{ opacity: 0, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          >

            {/* Route toggle */}
            <div className="bg-white rounded-3xl p-1.5 flex gap-1.5 shadow-sm border border-black/5">
              {(["fastest", "safest"] as RouteType[]).map(r => (
                <button
                  key={r}
                  onClick={() => setActiveRoute(r)}
                  className={`flex-1 font-sans text-[14px] font-medium rounded-2xl py-2.5 transition-all duration-300 ${
                    activeRoute === r
                      ? r === "fastest"
                        ? "bg-[#FEF2F2] text-[#DC2626] shadow-sm"
                        : "bg-[#F0FDF4] text-[#16A34A] shadow-sm"
                      : "text-[#1a1a1a]/50 hover:text-[#1a1a1a]/80"
                  }`}
                >
                  {r === "fastest" ? "⚡ Fastest Route" : "🛡 Safest Route"}
                </button>
              ))}
            </div>

            {/* Route card */}
            <AnimatePresence mode="wait">
              <motion.div
                key={activeRoute}
                initial={{ opacity: 0, y: 10  }}
                animate={{ opacity: 1, y: 0   }}
                exit={{    opacity: 0, y: -10  }}
                transition={{ duration: 0.25 }}
                className="bg-white rounded-3xl p-5 border border-black/5 shadow-sm"
                style={{ borderLeft: `4px solid ${route.riskColor}` }}
              >
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <p className="font-sans text-[12px] text-[#1a1a1a]/45 uppercase tracking-wider mb-0.5">
                      {route.label} Route
                    </p>
                    <p className="font-instrument text-[20px] text-[#1a1a1a] tracking-tight">
                      {route.from}
                    </p>
                    <p className="font-sans text-[13px] text-[#1a1a1a]/50">to {route.to}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-instrument text-[28px] leading-none text-[#1a1a1a]">
                      {route.duration}
                    </p>
                    <p className="font-sans text-[13px] text-[#1a1a1a]/50">{route.distance}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2 mb-3">
                  <span className="font-sans text-[12px] text-[#1a1a1a]/45">Risk:</span>
                  <div className="flex gap-1">
                    {[1, 2, 3, 4, 5].map(i => (
                      <div
                        key={i}
                        className="w-5 h-2 rounded-sm transition-all duration-300"
                        style={{ background: i <= route.riskScore ? route.riskColor : "#E5E7EB" }}
                      />
                    ))}
                  </div>
                  <span
                    className="font-sans text-[12px] font-semibold"
                    style={{ color: route.riskColor }}
                  >
                    {route.riskLabel}
                  </span>
                </div>

                <p className="font-sans text-[13px] text-[#1a1a1a]/50">Via: {route.via}</p>
              </motion.div>
            </AnimatePresence>

            {/* SOS Button */}
            <div className="bg-white rounded-3xl p-6 flex flex-col items-center gap-3 border border-black/5 shadow-sm">
              <p className="font-sans text-[13px] text-[#1a1a1a]/45 uppercase tracking-wider">
                Emergency SOS
              </p>
              <div className="relative flex items-center justify-center">
                <div className="absolute w-28 h-28 bg-[#E84545]/20 rounded-full sos-ring" />
                <div className="absolute w-28 h-28 bg-[#E84545]/15 rounded-full sos-ring" style={{ animationDelay: "0.6s" }} />
                <motion.button
                  onClick={() => setSosStage("confirming")}
                  className="relative w-24 h-24 bg-[#E84545] rounded-full text-white font-instrument text-[22px] tracking-tight shadow-[0_8px_30px_rgba(232,69,69,0.45)] z-10"
                  whileHover={{ scale: 1.06 }}
                  whileTap={{   scale: 0.94 }}
                  transition={{ type: "spring", stiffness: 320, damping: 18 }}
                >
                  SOS
                </motion.button>
              </div>
              <p className="font-sans text-[12px] text-[#1a1a1a]/40 text-center">
                Tap to alert 5 contacts + nearest police
              </p>
            </div>

            {/* Report form */}
            <ReportForm />

          </motion.div>
        </div>
      </div>

      {/* SOS Modal */}
      <AnimatePresence>
        {sosStage !== "idle" && (
          <SOSModal
            stage={sosStage}
            onConfirm={handleSOSConfirm}
            onClose={() => setSosStage("idle")}
          />
        )}
      </AnimatePresence>

    </section>
  );
}

// ═══════════════════════════════════════════════════════════
//  COMPONENT — Impact
// ═══════════════════════════════════════════════════════════
function ImpactSection() {
  return (
    <section className="bg-[#0D0D0D] py-24 md:py-32">
      <div className="max-w-6xl mx-auto px-6">

        <motion.div
          className="text-center mb-16"
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        >
          <h2 className="font-instrument text-[42px] md:text-[56px] tracking-tight text-white mb-4">
            The Numbers Behind the Need
          </h2>
          <p className="font-sans text-[16px] text-white/45 max-w-lg mx-auto">
            SafeWalk is built for real students facing real dangers on real streets.
          </p>
        </motion.div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-16">
          {IMPACT_STATS.map((s, i) => (
            <motion.div
              key={s.display}
              className="bg-white/5 border border-white/8 rounded-3xl p-6 text-center"
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.7, delay: i * 0.1, ease: [0.16, 1, 0.3, 1] }}
            >
              <p className="font-instrument text-[36px] md:text-[44px] text-white leading-none mb-2">
                {s.display}
              </p>
              <p className="font-sans text-[12px] md:text-[13px] text-white/45 whitespace-pre-line leading-relaxed">
                {s.label}
              </p>
            </motion.div>
          ))}
        </div>

        <motion.blockquote
          className="text-center"
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 1, delay: 0.3 }}
        >
          <p className="font-instrument italic text-[22px] md:text-[28px] text-white/75 max-w-2xl mx-auto leading-relaxed">
            "SafeWalk is built for every student leaving KIIT at midnight — and every campus after that."
          </p>
          <cite className="font-sans text-[14px] text-white/35 mt-4 block not-italic">
            — Team ByteSphere, Bhubaneswar
          </cite>
        </motion.blockquote>

      </div>
    </section>
  );
}

// ═══════════════════════════════════════════════════════════
//  COMPONENT — TechStack
// ═══════════════════════════════════════════════════════════
function TechStack() {
  const cols = [
    { label: "Frontend", items: ["React 19", "TypeScript", "Tailwind CSS v4", "motion/react", "Vite 6"] },
    { label: "Backend",  items: ["Node.js", "Express.js", "Socket.io", "REST API", "JWT Auth"] },
    { label: "Data",     items: ["MongoDB Atlas", "PostGIS / GeoJSON", "Redis Cache", "Google Maps API", "Twilio SMS"] },
    { label: "Infra",    items: ["Vercel (frontend)", "Railway (backend)", "Firebase Push", "GitHub Actions", "PWA Ready"] },
  ];

  return (
    <section className="bg-white py-24 md:py-32">
      <div className="max-w-6xl mx-auto px-6">

        <motion.div
          className="text-center mb-14"
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        >
          <h2 className="font-instrument text-[42px] md:text-[56px] tracking-tight text-[#1a1a1a] mb-3">
            The Stack Behind Safety
          </h2>
          <p className="font-sans text-[16px] text-[#1a1a1a]/55">
            Production-grade architecture, built for India's network conditions.
          </p>
        </motion.div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {cols.map((col, i) => (
            <motion.div
              key={col.label}
              className="bg-[#F3F4ED] rounded-3xl p-6"
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.6, delay: i * 0.1, ease: [0.16, 1, 0.3, 1] }}
            >
              <p className="font-sans text-[11px] font-semibold uppercase tracking-widest text-[#0871E7] mb-4">
                {col.label}
              </p>
              <ul className="flex flex-col gap-2">
                {col.items.map(item => (
                  <li key={item} className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#0871E7]/40 flex-shrink-0" />
                    <span className="font-sans text-[13px] text-[#1a1a1a]/75">{item}</span>
                  </li>
                ))}
              </ul>
            </motion.div>
          ))}
        </div>

      </div>
    </section>
  );
}

// ═══════════════════════════════════════════════════════════
//  COMPONENT — Team
// ═══════════════════════════════════════════════════════════
function TeamSection() {
  return (
    <section className="bg-[#F3F4ED] py-24 md:py-32">
      <div className="max-w-6xl mx-auto px-6">

        <motion.div
          className="text-center mb-14"
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        >
          <h2 className="font-instrument text-[42px] md:text-[56px] tracking-tight text-[#1a1a1a] mb-3">
            Team ByteSphere
          </h2>
          <p className="font-sans text-[16px] text-[#1a1a1a]/55">
            Built in 24 hours for a safer India · EFOS SkillUp India 2026
          </p>
        </motion.div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
          {TEAM.map((m, i) => (
            <motion.div
              key={m.name}
              className="bg-white rounded-3xl p-6 text-center border border-black/5 cursor-default"
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.6, delay: i * 0.1, ease: [0.16, 1, 0.3, 1] }}
              whileHover={{ y: -5, transition: { duration: 0.2 } }}
            >
              <div
                className="w-14 h-14 rounded-full flex items-center justify-center text-white font-instrument text-[20px] mx-auto mb-4"
                style={{ background: `linear-gradient(135deg, ${m.color}, ${m.color}99)` }}
              >
                {m.initials}
              </div>
              <p className="font-instrument text-[18px] text-[#1a1a1a] tracking-tight mb-1">{m.name}</p>
              <p className="font-sans text-[12px] font-semibold text-[#0871E7] mb-2">{m.role}</p>
              <p className="font-sans text-[11px] text-[#1a1a1a]/45 leading-relaxed">{m.skills}</p>
            </motion.div>
          ))}
        </div>

      </div>
    </section>
  );
}

// ═══════════════════════════════════════════════════════════
//  COMPONENT — Footer
// ═══════════════════════════════════════════════════════════
function Footer() {
  const cols = [
    { title: "Product", links: ["How it Works", "Safety Data", "Community Reports", "For Campuses"] },
    { title: "Company", links: ["About ByteSphere", "Team", "Contact Us", "Press"] },
    { title: "Connect", links: ["GitHub", "Twitter", "LinkedIn", "Devfolio"] },
  ];

  return (
    <footer className="bg-[#0D0D0D] pt-16 pb-10">
      <div className="max-w-6xl mx-auto px-6">

        <div className="grid grid-cols-2 md:grid-cols-4 gap-10 mb-14">

          {/* Brand */}
          <div className="col-span-2 md:col-span-1">
            <p className="font-instrument text-[28px] text-white tracking-tight mb-2">SafeWalk</p>
            <p className="font-sans text-[13px] text-white/40 leading-relaxed max-w-[200px]">
              Your safest route. Every single time.
            </p>
            <div className="mt-5 inline-flex items-center gap-1.5 bg-[#22C55E]/10 border border-[#22C55E]/25 text-[#22C55E] font-sans text-[11px] rounded-full px-3 py-1">
              <span className="w-1.5 h-1.5 bg-[#22C55E] rounded-full" />
              EFOS SkillUp India 2026
            </div>
          </div>

          {/* Link columns */}
          {cols.map(col => (
            <div key={col.title}>
              <p className="font-sans text-[11px] font-semibold uppercase tracking-widest text-white/30 mb-4">
                {col.title}
              </p>
              <ul className="flex flex-col gap-2.5">
                {col.links.map(l => (
                  <li key={l}>
                    <a
                      href="#"
                      className="font-sans text-[14px] text-white/55 hover:text-white/90 transition-colors duration-200"
                    >
                      {l}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="border-t border-white/8 pt-8 flex flex-col md:flex-row items-center justify-between gap-3">
          <p className="font-sans text-[13px] text-white/30">© 2026 SafeWalk · Team ByteSphere</p>
          <p className="font-sans text-[13px] text-white/30">Built with ❤️ for safer streets in India</p>
        </div>

      </div>
    </footer>
  );
}

// ═══════════════════════════════════════════════════════════
//  ROOT — App
// ═══════════════════════════════════════════════════════════
export default function App() {
  return (
    <div className="min-h-screen">
      <Navbar />
      <main>
        <Hero />
        <HowItWorks />
        <LiveDemo />
        <ImpactSection />
        <TechStack />
        <TeamSection />
      </main>
      <Footer />
    </div>
  );
}
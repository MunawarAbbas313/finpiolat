// ─── src/components/dashboard/dashboardShared.js ─────────────
// Shared design tokens, helpers, and reusable components
// used across all dashboard tab files.
// No path imports needed here — only third-party packages.
// ─────────────────────────────────────────────────────────────

import { toast } from "sonner";
import {
  Lock,
  ShoppingCart, BadgeDollarSign, Bolt, Bus, Utensils,
  TrendingUp, HeartPulse, GraduationCap, Building2,
  Gem, Car, ReceiptText,
  Target, PiggyBank,
  House, ChartPie, SlidersHorizontal, Gift, Wand2,
} from "lucide-react";

/* ─── Toast dedup helper ─────────────────────────────────
   Wraps sonner so the same message can never appear more than
   once at a time. Uses the message text as the toast ID.      */
export const _activeToasts = new Set();
export const dedupToast = {
  success: (msg, opts = {}) => {
    const id = opts.id ?? msg;
    if (_activeToasts.has(id)) return;
    _activeToasts.add(id);
    toast.success(msg, {
      duration: 1500, ...opts, id,
      onDismiss:   () => { _activeToasts.delete(id); opts.onDismiss?.(); },
      onAutoClose: () => { _activeToasts.delete(id); opts.onAutoClose?.(); },
    });
  },
  error: (msg, opts = {}) => {
    const id = opts.id ?? msg;
    if (_activeToasts.has(id)) return;
    _activeToasts.add(id);
    toast.error(msg, {
      duration: 1500, ...opts, id,
      onDismiss:   () => { _activeToasts.delete(id); opts.onDismiss?.(); },
      onAutoClose: () => { _activeToasts.delete(id); opts.onAutoClose?.(); },
    });
  },
  info: (msg, opts = {}) => {
    const id = opts.id ?? msg;
    if (_activeToasts.has(id)) return;
    _activeToasts.add(id);
    toast.info(msg, {
      duration: 1500, ...opts, id,
      onDismiss:   () => { _activeToasts.delete(id); opts.onDismiss?.(); },
      onAutoClose: () => { _activeToasts.delete(id); opts.onAutoClose?.(); },
    });
  },
  warning: (msg, opts = {}) => {
    const id = opts.id ?? msg;
    if (_activeToasts.has(id)) return;
    _activeToasts.add(id);
    toast.warning(msg, {
      duration: 1500, ...opts, id,
      onDismiss:   () => { _activeToasts.delete(id); opts.onDismiss?.(); },
      onAutoClose: () => { _activeToasts.delete(id); opts.onAutoClose?.(); },
    });
  },
};

/* ─── Design Tokens — Dynamic Theme (Light / Dark) ──────── */
export const C = {
  bg:       "var(--bg-primary)",
  white:    "var(--bg-secondary)",
  border:   "var(--border-subtle)",
  border2:  "var(--border-subtle)",
  text:     "var(--text-primary)",
  sub:      "var(--text-secondary)",
  muted:    "var(--text-secondary)",
  green:    "var(--accent)",
  greenMid: "var(--accent)",
  greenLt:  "#86efac",
  greenBg:  "var(--accent-transparent)",
  greenBg2: "var(--accent-transparent)",
  teal:     "#2dd4bf",
  tealLt:   "#5eead4",
  blue:     "#60a5fa",
  red:      "#ef4444",
  redBg:    "rgba(248,113,113,0.12)",
  gold:     "#d97706",
  goldBg:   "rgba(251,191,36,0.12)",
  indigo:   "#6366f1",
  pink:     "#f472b6",
  amber:    "#fcd34d",
  sidebar:  "var(--bg-secondary)",
  sidebarT: "var(--text-primary)",
  sidebarM: "var(--text-secondary)",
  sidebarB: "var(--border-subtle)",
  sidebarA: "var(--accent-transparent)",
};

/* ─── Category/transaction icon & color map ───────────────── */
export const CAT_COLORS = [
  "#0d9488","#6366f1","#d97706","#ec4899",
  "#4ade80","#d1d5db","#3b82f6","#c07a3a",
];

export const catToIcon = {
  Groceries:     ShoppingCart,
  Income:        BadgeDollarSign,
  Subscriptions: Bolt,
  Transport:     Bus,
  Dining:        Utensils,
  Salary:        BadgeDollarSign,
  Freelance:     TrendingUp,
  Investment:    TrendingUp,
  "Other Income":BadgeDollarSign,
  Shopping:      ShoppingCart,
  Health:        HeartPulse,
  Education:     GraduationCap,
  Utilities:     Bolt,
  Rent:          Building2,
  Entertainment: Gem,
  Travel:        Car,
  "Other Expense": ReceiptText,
};

export const goalIcons = [
  HeartPulse, Target, PiggyBank, TrendingUp,
  GraduationCap, Building2, Car, Gem,
];

/* ─── Plan Feature Definitions ──────────────────────────── */
export const FREE_FEATURES = [
  "10 transactions / month",
  "5 AI queries / month",
  "Goal tracking",
  "Cash flow forecasting",
  "Spending calendar",
];
export const PRO_FEATURES = [
  "Unlimited transactions",
  "Unlimited AI queries",
  "AI auto-categorization",
  "Advanced analytics",
  "Export data anytime",
  "Priority support",
];
export const PRO_ONLY_IDS = [
  "export","ai_unlimited","advanced_analytics",
  "auto_categorize","priority_support",
];

/* ─── ProGate ────────────────────────────────────────────── */
export function ProGate({ isPro, navigate, children, blur = true }) {
  if (isPro) return children;
  return (
    <div style={{ position:"relative", borderRadius:16, overflow:"hidden" }}>
      {blur ? (
        <>
          <div style={{ filter:"blur(4px)", opacity:0.4, pointerEvents:"none", userSelect:"none" }}>
            {children}
          </div>
          <div style={{
            position:"absolute", inset:0,
            display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center",
            background: "var(--bg-overlay)",
            borderRadius:16, zIndex:10, gap:10,
          }}>
            <div style={{ width:36, height:36, borderRadius:10, background:C.text, display:"flex", alignItems:"center", justifyContent:"center", boxShadow:"0 4px 12px rgba(0,0,0,0.18)" }}>
              <Lock size={16} color={C.bg} strokeWidth={2.5}/>
            </div>
            <button type="button" onClick={() => navigate && navigate("/subscription")}
              style={{ padding:"7px 20px", borderRadius:100, border:"none", background:C.text, color:C.bg, fontSize:12, fontWeight:600, cursor:"pointer", letterSpacing:"-0.1px" }}>
              Upgrade to Pro
            </button>
          </div>
        </>
      ) : (
        <div style={{ display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", padding:"60px 24px", background:C.white, border:`1px solid ${C.border}`, borderRadius:16, gap:10 }}>
          <div style={{ width:36, height:36, borderRadius:10, background:C.text, display:"flex", alignItems:"center", justifyContent:"center" }}>
            <Lock size={16} color={C.bg} strokeWidth={2.5}/>
          </div>
          <div style={{ fontSize:13.5, fontWeight:600, color:C.text }}>Pro feature</div>
          <div style={{ fontSize:12, color:C.muted, textAlign:"center", maxWidth:220 }}>
            Upgrade your plan to access this.
          </div>
          <button type="button" onClick={() => navigate && navigate("/subscription")}
            style={{ marginTop:4, padding:"7px 22px", borderRadius:100, border:"none", background:C.text, color:C.bg, fontSize:12, fontWeight:600, cursor:"pointer" }}>
            Upgrade to Pro
          </button>
        </div>
      )}
    </div>
  );
}

/* ─── ChartTip ───────────────────────────────────────────── */
export const ChartTip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background:C.white, border:`1px solid ${C.border}`, borderRadius:10, padding:"10px 14px", boxShadow:"0 8px 24px rgba(0,0,0,0.10)", fontSize:12 }}>
      <div style={{ color:C.muted, marginBottom:5, fontWeight:600, fontSize:10, textTransform:"uppercase", letterSpacing:"0.05em" }}>{label}</div>
      {payload.map((p,i) => (
        <div key={i} style={{ color:p.color, fontWeight:700, marginBottom:2 }}>
          {`${p.name}: $${typeof p.value==="number" && p.value>10000 ? (p.value/1000).toFixed(0)+"k" : p.value?.toLocaleString?.() ?? p.value}`}
        </div>
      ))}
    </div>
  );
};

/* ─── Card ───────────────────────────────────────────────── */
export const Card = ({ children, style={}, className="" }) => (
  <div className={`fp-card ${className}`} style={{
    background:C.white, border:`1px solid ${C.border}`,
    borderRadius:16, padding:"20px",
    boxShadow:"0 1px 3px rgba(0,0,0,0.04),0 1px 2px rgba(0,0,0,0.03)",
    transition:"box-shadow 0.2s,transform 0.2s", ...style,
  }}>
    {children}
  </div>
);

/* ─── Nav sections ───────────────────────────────────────── */
export const navSections = [
  {
    label: "TRACK",
    items: [
      { id:"dashboard",  label:"Home",              icon: House            },
      { id:"spending",   label:"Spending",           icon: ReceiptText      },
      { id:"portfolio",  label:"Assets",             icon: ChartPie         },
      { id:"planning",   label:"Financial Planning", icon: SlidersHorizontal},
      { id:"forecast",   label:"Forecast",           icon: TrendingUp       },
      { id:"benefits",   label:"Benefits",           icon: Gift             },
    ],
  },
  {
    label: "SERVICES",
    items: [
      { id:"ai_advisor", label:"AI Advisor", icon: Wand2 },
    ],
  },
];
export const navItems = navSections.flatMap(s => s.items);

export const timeTabs = ["1W","1M","3M","YTD","ALL"];
export const aiInitial = [{ role:"bot", text:"Ask me about your spending, goals, or how to improve your financial score." }];
import { motion } from "framer-motion";
import {
  LayoutDashboard, CreditCard, Target, Bot, TrendingUp, Settings,
  ArrowUpRight, ArrowDownRight, Minus, Wifi,
} from "lucide-react";

const statCards = [
  { label: "Total Income", value: "$8,400", color: "#10b981", badge: "↑ 12% this month", badgeType: "up" },
  { label: "Total Expenses", value: "$5,230", color: "#0f172a", badge: "↑ 4% this month", badgeType: "dn" },
  { label: "Net Balance", value: "$3,170", color: "#10b981", badge: "37% savings rate", badgeType: "up" },
  { label: "AI Score", value: "74", valueSuffix: "/100", color: "#0f172a", badge: "Good", badgeType: "neu" },
];

const barData = [
  { inc: 34, exp: 24 }, { inc: 40, exp: 30 }, { inc: 36, exp: 27 },
  { inc: 50, exp: 33 }, { inc: 44, exp: 27 }, { inc: 56, exp: 36 },
];
const barLabels = ["Oct", "Nov", "Dec", "Jan", "Feb", "Mar"];

const pieItems = [
  { label: "Rent", pct: "37%", color: "#10b981" },
  { label: "Dining", pct: "24%", color: "#6366f1" },
  { label: "Transport", pct: "18%", color: "#f59e0b" },
  { label: "Shopping", pct: "14%", color: "#f87171" },
];

const sideNav = [
  { label: "Dashboard", icon: LayoutDashboard, active: true },
  { label: "Transactions", icon: CreditCard, active: false },
  { label: "Goals", icon: Target, active: false },
  { label: "AI Assistant", icon: Bot, active: false },
  { label: "Forecast", icon: TrendingUp, active: false },
  { label: "Settings", icon: Settings, active: false },
];

const badgeStyle = {
  up: { background: "rgba(16,185,129,.1)", color: "#059669" },
  dn: { background: "rgba(248,113,113,.08)", color: "#ef4444" },
  neu: { background: "rgba(245,158,11,.1)", color: "#d97706" },
};

const BadgeIcon = ({ type }) => {
  if (type === "up") return <ArrowUpRight size={10} />;
  if (type === "dn") return <ArrowDownRight size={10} />;
  return <Minus size={10} />;
};

export default function DashboardPreview() {
  return (
    <div className="w-full">
      <div
        className="rounded-t-[16px] overflow-hidden border border-[rgba(0,0,0,.08)]"
        style={{
          background: "#fff",
          boxShadow: "0 32px 80px rgba(0,0,0,.1), 0 8px 24px rgba(0,0,0,.06)",
        }}
      >
        {/* Browser chrome */}
        <div
          className="flex items-center gap-2 px-3 py-2 sm:px-4 sm:py-3"
          style={{ background: "#f8fafc", borderBottom: "1px solid rgba(0,0,0,.06)" }}
        >
          <span className="w-[9px] h-[9px] rounded-full bg-[#ef4444] opacity-70" />
          <span className="w-[9px] h-[9px] rounded-full bg-[#f59e0b] opacity-70" />
          <span className="w-[9px] h-[9px] rounded-full bg-[#22c55e] opacity-70" />
          <div
            className="flex-1 mx-4 py-1 px-3 rounded-md text-[.7rem] text-[#94a3b8] font-medium flex items-center gap-2"
            style={{ background: "#f1f5f9", maxWidth: 240 }}
          >
            <span className="opacity-50">🔒</span> app.finpilot.ai/dashboard
          </div>
          <span
            className="ml-auto text-[.68rem] font-semibold flex items-center gap-1.5 px-2.5 py-1 rounded-full"
            style={{ background: "#dcfce7", color: "#16a34a" }}
          >
            <Wifi size={10} />
            Live
          </span>
        </div>

        {/* App layout */}
        <div className="grid grid-cols-1 md:grid-cols-[200px_1fr]" style={{ minHeight: 320 }}>

          {/* Sidebar */}
          <div
            className="hidden md:flex flex-col py-4 px-2 border-r border-[rgba(0,0,0,.05)]"
            style={{ background: "#f8fafc" }}
          >
            <div className="flex items-center gap-2 px-2 mb-7">
              <div
                className="w-7 h-7 rounded-lg flex items-center justify-center"
                style={{ background: "linear-gradient(135deg, #10b981, #6366f1)" }}
              >
                <TrendingUp size={14} color="white" />
              </div>
              <span className="text-[.85rem] font-extrabold text-[#0f172a]">
                Fin<span style={{ color: "#10b981" }}>Pilot</span>
              </span>
            </div>
            <ul className="list-none flex flex-col gap-0.5">
              {sideNav.map((n) => {
                const Icon = n.icon;
                return (
                  <li
                    key={n.label}
                    className="flex items-center gap-2.5 py-2 px-2.5 rounded-[8px] text-[.76rem] font-medium cursor-pointer transition-colors"
                    style={{
                      background: n.active ? "rgba(16,185,129,.1)" : "transparent",
                      color: n.active ? "#059669" : "#64748b",
                    }}
                  >
                    <Icon size={14} />
                    {n.label}
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Main content */}
          <div className="p-2 sm:p-4 bg-white">
            {/* Header row */}
            <div className="flex items-center justify-between mb-2 sm:mb-4">
              <div>
                <div className="text-[.72rem] text-[#94a3b8] mb-0.5">Good morning 👋</div>
                <div className="text-[.9rem] font-bold text-[#0f172a]">Financial Overview — March 2026</div>
              </div>
              <div
                className="hidden sm:flex items-center gap-1.5 text-[.68rem] font-semibold px-3 py-1.5 rounded-full"
                style={{ background: "#f1f5f9", color: "#475569" }}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-[#10b981]" />
                All accounts synced
              </div>
            </div>

            {/* Stat cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-1.5 sm:gap-2.5 mb-2 sm:mb-4">
              {statCards.map((c, i) => (
                <motion.div
                  key={c.label}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.6 + i * 0.08 }}
                  className="rounded-[10px] p-3.5 border border-[rgba(0,0,0,.05)]"
                  style={{ background: "#f8fafc" }}
                >
                  <div className="text-[.6rem] font-semibold uppercase tracking-wider text-[#94a3b8] mb-2">{c.label}</div>
                  <div className="text-[1.15rem] font-bold tracking-tight mb-1.5" style={{ color: c.color }}>
                    {c.value}
                    {c.valueSuffix && <span className="text-[.72rem] text-[#94a3b8] font-medium">{c.valueSuffix}</span>}
                  </div>
                  <span
                    className="inline-flex items-center gap-1 text-[.6rem] font-semibold px-2 py-0.5 rounded-full"
                    style={badgeStyle[c.badgeType]}
                  >
                    <BadgeIcon type={c.badgeType} />
                    {c.badge}
                  </span>
                </motion.div>
              ))}
            </div>

            {/* Charts row */}
            <div className="grid grid-cols-1 sm:grid-cols-[1.5fr_1fr] gap-2 sm:gap-3 mb-2 sm:mb-3">
              {/* Bar chart */}
              <div className="rounded-[10px] p-2.5 sm:p-3.5 border border-[rgba(0,0,0,.05)]" style={{ background: "#f8fafc" }}>
                <div className="flex items-center justify-between mb-3">
                  <div className="text-[.64rem] font-semibold uppercase tracking-wider text-[#94a3b8]">Income vs Expenses</div>
                  <span className="text-[.6rem] text-[#94a3b8]">6 months</span>
                </div>
                <div className="flex items-end gap-1.5" style={{ height: 64 }}>
                  {barData.map((b, i) => (
                    <div key={i} className="flex-1 flex gap-[2px] items-end">
                      <motion.div
                        initial={{ scaleY: 0 }}
                        animate={{ scaleY: 1 }}
                        transition={{ delay: 0.8 + i * 0.06, duration: 0.4, origin: "bottom" }}
                        className="flex-1 rounded-t-[3px] bg-[#10b981] opacity-75"
                        style={{ height: b.inc, transformOrigin: "bottom" }}
                      />
                      <motion.div
                        initial={{ scaleY: 0 }}
                        animate={{ scaleY: 1 }}
                        transition={{ delay: 0.85 + i * 0.06, duration: 0.4, origin: "bottom" }}
                        className="flex-1 rounded-t-[3px] bg-[#6366f1] opacity-60"
                        style={{ height: b.exp, transformOrigin: "bottom" }}
                      />
                    </div>
                  ))}
                </div>
                <div className="flex gap-1.5 mt-1.5 mb-2">
                  {barLabels.map(l => (
                    <span key={l} className="flex-1 text-center text-[.56rem] text-[#94a3b8]">{l}</span>
                  ))}
                </div>
                <div className="flex gap-4">
                  <span className="flex items-center gap-1.5 text-[.62rem] text-[#94a3b8]">
                    <span className="w-2 h-2 rounded-sm bg-[#10b981] opacity-80 inline-block" /> Income
                  </span>
                  <span className="flex items-center gap-1.5 text-[.62rem] text-[#94a3b8]">
                    <span className="w-2 h-2 rounded-sm bg-[#6366f1] opacity-70 inline-block" /> Expenses
                  </span>
                </div>
              </div>

              {/* Donut chart */}
              <div className="rounded-[10px] p-2.5 sm:p-3.5 border border-[rgba(0,0,0,.05)]" style={{ background: "#f8fafc" }}>
                <div className="text-[.64rem] font-semibold uppercase tracking-wider text-[#94a3b8] mb-3">Spending by Category</div>
                <div className="flex items-center gap-3">
                  <svg width="72" height="72" viewBox="0 0 32 32" className="shrink-0">
                    <circle r="12" cx="16" cy="16" fill="none" stroke="#10b981" strokeWidth="4" strokeDasharray="28 76" strokeDashoffset="0" opacity=".85" />
                    <circle r="12" cx="16" cy="16" fill="none" stroke="#6366f1" strokeWidth="4" strokeDasharray="18 76" strokeDashoffset="-28" opacity=".8" />
                    <circle r="12" cx="16" cy="16" fill="none" stroke="#f59e0b" strokeWidth="4" strokeDasharray="14 76" strokeDashoffset="-46" opacity=".8" />
                    <circle r="12" cx="16" cy="16" fill="none" stroke="#f87171" strokeWidth="4" strokeDasharray="10 76" strokeDashoffset="-60" opacity=".75" />
                  </svg>
                  <div className="flex-1 flex flex-col gap-1.5">
                    {pieItems.map(p => (
                      <div key={p.label} className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full shrink-0" style={{ background: p.color }} />
                        <span className="flex-1 text-[.65rem] text-[#64748b]">{p.label}</span>
                        <span className="text-[.65rem] font-bold text-[#0f172a]">{p.pct}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* AI advisor card */}
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1.1 }}
              className="rounded-[10px] p-2.5 sm:p-3.5 flex gap-2 sm:gap-3 items-start"
              style={{
                background: "linear-gradient(135deg, rgba(16,185,129,.05) 0%, rgba(99,102,241,.04) 100%)",
                border: "1px solid rgba(16,185,129,.15)",
              }}
            >
              <div
                className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
                style={{ background: "linear-gradient(135deg, #10b981, #6366f1)" }}
              >
                <Bot size={15} color="white" />
              </div>
              <div>
                <div className="text-[.65rem] text-[#94a3b8] mb-1 flex items-center gap-1.5">
                  <Bot size={10} className="text-[#10b981]" /> AI Insight
                </div>
                <div className="text-[.72rem] text-[#0f172a] leading-relaxed">
                  You asked: <span className="text-[#475569]">"Can I afford a MacBook this month?"</span>
                  <br />
                  Based on your balance of <strong className="text-[#10b981]">$3,170</strong> and projected expenses of <strong className="text-[#10b981]">$1,800</strong> remaining, you can — but savings rate drops from <strong className="text-[#10b981]">37% → 18%</strong>. Consider waiting one month.
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
}

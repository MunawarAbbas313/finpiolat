import { motion } from "framer-motion";
import {
  LayoutDashboard, CreditCard, Target, Bot, TrendingUp, Settings,
  ArrowUpRight, Search, Plus, Bell, ShoppingCart, Tv, Zap,
  DollarSign, Wifi,
} from "lucide-react";

const sideNav = [
  { label: "Dashboard",    icon: LayoutDashboard, active: true  },
  { label: "Transactions", icon: CreditCard,       active: false },
  { label: "Goals",        icon: Target,           active: false },
  { label: "AI Assistant", icon: Bot,              active: false },
  { label: "Forecast",     icon: TrendingUp,       active: false },
  { label: "Settings",     icon: Settings,         active: false },
];

const statCards = [
  { label: "Total Income",  value: "$5,800", color: "#10b981", badge: "↑ 12%",      badgeColor: "#10b981", badgeBg: "rgba(16,185,129,0.1)"  },
  { label: "Total Expenses",value: "$140",   color: "#0f172a", badge: "↓ 8%",       badgeColor: "#ef4444", badgeBg: "rgba(239,68,68,0.08)"   },
  { label: "Net Savings",   value: "$5,660", color: "#10b981", badge: "↑ 18%",      badgeColor: "#10b981", badgeBg: "rgba(16,185,129,0.1)"  },
  { label: "Savings Rate",  value: "98%",    color: "#6366f1", badge: "Excellent",  badgeColor: "#6366f1", badgeBg: "rgba(99,102,241,0.08)" },
];

const transactions = [
  { icon: ShoppingCart, label: "Whole Foods",    sub: "Groceries · Mar 6",      amount: "-$125",   color: "#f59e0b", neg: true  },
  { icon: DollarSign,   label: "Employer Salary",sub: "Salary · Mar 1",         amount: "+$5,800", color: "#10b981", neg: false },
  { icon: Tv,           label: "Netflix",         sub: "Subscriptions · Mar 1",  amount: "-$16",    color: "#6366f1", neg: true  },
  { icon: Zap,          label: "Shell Gas",       sub: "Transport · Mar 5",      amount: "-$60",    color: "#f87171", neg: true  },
];

const goals = [
  { label: "Vacation Fund",   current: 840,  target: 3000, color: "#10b981", emoji: "✈️" },
  { label: "Emergency Fund",  current: 2200, target: 5000, color: "#6366f1", emoji: "🛡️" },
];

const sparkPath = "M0,60 C40,58 80,50 120,42 C160,34 200,28 240,20 C280,12 320,8 360,4";

// ─── Reusable sub-components ────────────────────────────────────────────────

function StatCards() {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
      {statCards.map((c, i) => (
        <motion.div key={c.label}
          initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 + i * 0.07 }}
          className="bg-white rounded-xl p-3 border border-[#f1f5f9]"
          style={{ boxShadow: "0 1px 4px rgba(0,0,0,0.04)" }}>
          <p className="text-[.58rem] font-semibold uppercase tracking-wider text-[#94a3b8] mb-1.5 leading-tight">{c.label}</p>
          <p className="text-[.95rem] md:text-[1.05rem] font-bold mb-1.5" style={{ color: c.color }}>{c.value}</p>
          <span className="inline-flex items-center gap-1 text-[.58rem] font-semibold px-1.5 py-0.5 rounded-full"
            style={{ background: c.badgeBg, color: c.badgeColor }}>
            {c.badge}
          </span>
        </motion.div>
      ))}
    </div>
  );
}

function NetWorthChart() {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.65 }}
      className="bg-white rounded-xl p-3.5 border border-[#f1f5f9]"
      style={{ boxShadow: "0 1px 4px rgba(0,0,0,0.04)" }}>
      <div className="flex items-center justify-between mb-2">
        <div>
          <p className="text-[.58rem] font-semibold uppercase tracking-wider text-[#94a3b8]">Net Worth</p>
          <p className="text-[1.05rem] font-bold text-[#0f172a]">$5,660</p>
          <p className="text-[.6rem] text-[#10b981] flex items-center gap-0.5 mt-0.5">
            <ArrowUpRight size={9} /> Net this month
          </p>
        </div>
        <div className="flex gap-1">
          {["1W","1M","3M","YTD","ALL"].map((t, i) => (
            <span key={t} className="text-[.56rem] font-semibold px-1.5 py-0.5 rounded-md cursor-pointer"
              style={{ background: i === 1 ? "#0f172a" : "transparent", color: i === 1 ? "white" : "#94a3b8" }}>
              {t}
            </span>
          ))}
        </div>
      </div>
      <div className="w-full overflow-hidden" style={{ height: 48 }}>
        <svg width="100%" height="48" viewBox="0 0 360 64" preserveAspectRatio="none">
          <defs>
            <linearGradient id="sg2" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#10b981" stopOpacity="0.15" />
              <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d={`${sparkPath} L360,64 L0,64 Z`} fill="url(#sg2)" />
          <path d={sparkPath} fill="none" stroke="#10b981" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </div>
    </motion.div>
  );
}

function GoalsCard() {
  return (
    <div className="bg-white rounded-xl p-3.5 border border-[#f1f5f9]" style={{ boxShadow: "0 1px 4px rgba(0,0,0,0.04)" }}>
      <div className="flex items-center justify-between mb-3">
        <p className="text-[.68rem] font-bold text-[#0f172a]">Financial Goals</p>
        <div className="w-5 h-5 rounded-md bg-[#f1f5f9] flex items-center justify-center">
          <Plus size={10} className="text-[#64748b]" />
        </div>
      </div>
      {goals.map((g) => {
        const pct = Math.round((g.current / g.target) * 100);
        return (
          <div key={g.label} className="mb-3 last:mb-0">
            <div className="flex items-center justify-between mb-1">
              <div className="flex items-center gap-1.5">
                <span className="text-[.65rem]">{g.emoji}</span>
                <span className="text-[.65rem] font-semibold text-[#374151]">{g.label}</span>
              </div>
              <span className="text-[.6rem] font-bold" style={{ color: g.color }}>{pct}%</span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-[#f1f5f9] overflow-hidden">
              <motion.div initial={{ width: 0 }} animate={{ width: `${pct}%` }}
                transition={{ duration: 0.8, delay: 0.9, ease: "easeOut" }}
                className="h-full rounded-full" style={{ background: g.color }} />
            </div>
            <div className="flex justify-between mt-1">
              <span className="text-[.56rem] text-[#94a3b8]">${g.current.toLocaleString()} saved</span>
              <span className="text-[.56rem] text-[#94a3b8]">of ${g.target.toLocaleString()}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function BreakdownCard() {
  return (
    <div className="bg-white rounded-xl p-3.5 border border-[#f1f5f9]" style={{ boxShadow: "0 1px 4px rgba(0,0,0,0.04)" }}>
      <p className="text-[.68rem] font-bold text-[#0f172a] mb-3">Where You Spend</p>
      <div className="flex items-center gap-3 mb-3">
        <svg width="56" height="56" viewBox="0 0 36 36" className="shrink-0 -rotate-90">
          <circle r="14" cx="18" cy="18" fill="none" stroke="#f1f5f9" strokeWidth="5" />
          <circle r="14" cx="18" cy="18" fill="none" stroke="#10b981" strokeWidth="5" strokeDasharray="78 88" strokeDashoffset="0" opacity=".9" />
          <circle r="14" cx="18" cy="18" fill="none" stroke="#6366f1" strokeWidth="5" strokeDasharray="10 88" strokeDashoffset="-78" opacity=".85" />
        </svg>
        <div className="flex-1 flex flex-col gap-2.5">
          {[
            { label: "Groceries",     amount: "$125", pct: "89%", color: "#10b981" },
            { label: "Subscriptions", amount: "$16",  pct: "11%", color: "#6366f1" },
          ].map((b) => (
            <div key={b.label}>
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full" style={{ background: b.color }} />
                  <span className="text-[.62rem] font-medium text-[#475569]">{b.label}</span>
                </div>
                <div className="flex items-center gap-1">
                  <span className="text-[.62rem] font-bold text-[#0f172a]">{b.amount}</span>
                  <span className="text-[.55rem] text-[#94a3b8]">{b.pct}</span>
                </div>
              </div>
              <div className="w-full h-1 rounded-full bg-[#f1f5f9] overflow-hidden">
                <div className="h-full rounded-full" style={{ width: b.pct, background: b.color }} />
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="rounded-lg px-2.5 py-1.5 flex items-center gap-1.5"
        style={{ background: "rgba(16,185,129,0.06)", border: "1px solid rgba(16,185,129,0.12)" }}>
        <span className="text-[.6rem]">💡</span>
        <span className="text-[.6rem] text-[#475569]">
          Total spend <strong className="text-[#0f172a]">$141</strong> — well within budget
        </span>
      </div>
    </div>
  );
}

function AIPanel() {
  return (
    <div className="flex flex-col gap-2">
      {/* Credit Score */}
      <div className="bg-white rounded-xl px-3.5 py-3 border border-[#f1f5f9]" style={{ boxShadow: "0 1px 4px rgba(0,0,0,0.04)" }}>
        <p className="text-[.55rem] font-semibold uppercase tracking-widest text-[#94a3b8] mb-2 flex items-center gap-1">
          <span className="text-[#10b981]">✓</span> Credit Score
        </p>
        <div className="flex items-center gap-2.5">
          <span className="text-[1.5rem] font-extrabold text-[#0f172a]">85</span>
          <div>
            <p className="text-[.68rem] font-bold text-[#10b981]">Excellent 🟢</p>
            <p className="text-[.55rem] text-[#94a3b8]">Based on goals & savings</p>
          </div>
        </div>
      </div>

      {/* AI Co-Pilot */}
      <div className="bg-white rounded-xl p-3.5 border border-[#f1f5f9] flex flex-col gap-2" style={{ boxShadow: "0 1px 4px rgba(0,0,0,0.04)" }}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <div className="w-5 h-5 rounded-lg flex items-center justify-center" style={{ background: "linear-gradient(135deg,#10b981,#6366f1)" }}>
              <Bot size={10} color="white" />
            </div>
            <p className="text-[.68rem] font-bold text-[#0f172a]">AI Co-Pilot</p>
          </div>
          <span className="text-[.55rem] font-semibold text-[#10b981] flex items-center gap-1">
            <span className="w-1 h-1 rounded-full bg-[#10b981]" style={{ animation: "pulse 2s infinite" }} /> Live
          </span>
        </div>
        <div className="rounded-lg p-2 text-[.6rem] text-[#475569] leading-relaxed"
          style={{ background: "#f8fafc", border: "1px solid #f1f5f9" }}>
          👋 Ask me about your spending, goals, or how to improve your score.
        </div>
        {["Where am I overspending?", "Can I afford a MacBook?"].map((q) => (
          <div key={q} className="py-1.5 px-2.5 rounded-lg text-[.6rem] text-[#374151] border border-[#f1f5f9] cursor-pointer"
            style={{ background: "#f8fafc" }}>
            {q}
          </div>
        ))}
        <div className="flex items-center gap-1.5 rounded-lg border border-[#e2e8f0] px-2.5 py-1.5" style={{ background: "#f8fafc" }}>
          <span className="flex-1 text-[.6rem] text-[#94a3b8]">Ask anything...</span>
          <div className="w-5 h-5 rounded-md flex items-center justify-center" style={{ background: "#0f172a" }}>
            <ArrowUpRight size={9} color="white" />
          </div>
        </div>
      </div>
    </div>
  );
}

function TransactionsPanel() {
  return (
    <div className="bg-white rounded-xl p-3.5 border border-[#f1f5f9]" style={{ boxShadow: "0 1px 4px rgba(0,0,0,0.04)" }}>
      <div className="flex items-center justify-between mb-2">
        <p className="text-[.68rem] font-bold text-[#0f172a]">Recent Activity</p>
        <span className="text-[.58rem] font-semibold text-[#10b981] cursor-pointer">View all ›</span>
      </div>
      <div className="flex flex-col gap-2">
        {transactions.map((t) => {
          const Icon = t.icon;
          return (
            <motion.div key={t.label} initial={{ opacity: 0, x: 6 }} animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.85 }} className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0"
                style={{ background: `${t.color}18` }}>
                <Icon size={11} style={{ color: t.color }} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[.62rem] font-semibold text-[#0f172a] truncate">{t.label}</p>
                <p className="text-[.55rem] text-[#94a3b8] truncate">{t.sub}</p>
              </div>
              <span className="text-[.62rem] font-bold shrink-0" style={{ color: t.neg ? "#0f172a" : "#10b981" }}>
                {t.amount}
              </span>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Main component ──────────────────────────────────────────────────────────
export default function DashboardPreview() {
  return (
    <div className="w-full">
      <div className="rounded-t-[16px] overflow-hidden border border-[rgba(0,0,0,0.08)]"
        style={{ boxShadow: "0 32px 80px rgba(0,0,0,0.11), 0 8px 24px rgba(0,0,0,0.06)" }}>

        {/* Browser chrome */}
        <div className="flex items-center gap-2 px-4 py-2.5"
          style={{ background: "#f8fafc", borderBottom: "1px solid rgba(0,0,0,0.06)" }}>
          <span className="w-[9px] h-[9px] rounded-full bg-[#ef4444] opacity-70" />
          <span className="w-[9px] h-[9px] rounded-full bg-[#f59e0b] opacity-70" />
          <span className="w-[9px] h-[9px] rounded-full bg-[#22c55e] opacity-70" />
          <div className="flex-1 mx-3 py-1 px-3 rounded-md text-[.68rem] text-[#94a3b8] flex items-center gap-1.5 max-w-[220px]"
            style={{ background: "#f1f5f9" }}>
            <span className="opacity-40">🔒</span> app.finpilot.ai/dashboard
          </div>
          <span className="ml-auto text-[.65rem] font-semibold flex items-center gap-1 px-2 py-1 rounded-full"
            style={{ background: "#dcfce7", color: "#16a34a" }}>
            <Wifi size={9} /> Live
          </span>
        </div>

        {/* ── MOBILE layout (< md) ── */}
        <div className="md:hidden flex flex-col gap-3 p-3" style={{ background: "#f8fafc" }}>
          {/* Mobile topbar */}
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[.78rem] font-bold text-[#0f172a]">Hi, Ahmed 👋</p>
              <p className="text-[.6rem] text-[#94a3b8]">March 2026 · Financial Overview</p>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-7 h-7 rounded-lg bg-white border border-[#e2e8f0] flex items-center justify-center">
                <Bell size={12} className="text-[#94a3b8]" />
              </div>
              <div className="w-7 h-7 rounded-full bg-[#10b981] flex items-center justify-center text-[.62rem] font-bold text-white">A</div>
            </div>
          </div>

          <StatCards />
          <NetWorthChart />

          {/* Goals + Breakdown stacked */}
          <GoalsCard />
          <BreakdownCard />

          {/* AI + Transactions stacked */}
          <AIPanel />
          <TransactionsPanel />
        </div>

        {/* ── DESKTOP layout (md+) ── */}
        <div className="hidden md:grid" style={{ gridTemplateColumns: "176px 1fr 200px", minHeight: 480 }}>

          {/* Sidebar */}
          <div className="flex flex-col py-4 px-3 border-r border-[#f1f5f9]" style={{ background: "#0f172a" }}>
            <div className="flex items-center gap-2 px-2 mb-6">
              <div className="w-6 h-6 rounded-lg flex items-center justify-center" style={{ background: "linear-gradient(135deg,#10b981,#6366f1)" }}>
                <TrendingUp size={12} color="white" />
              </div>
              <span className="text-[.82rem] font-extrabold text-white">
                Fin<span style={{ color: "#10b981" }}>Pilot</span>
              </span>
              <span className="text-[.48rem] text-[#475569] font-semibold tracking-wider">AI</span>
            </div>
            <p className="text-[.55rem] font-semibold uppercase tracking-widest text-[#475569] px-2 mb-2">Menu</p>
            <ul className="flex flex-col gap-0.5 flex-1">
              {sideNav.map(({ label, icon: Icon, active }) => (
                <li key={label} className="flex items-center gap-2 py-1.5 px-2.5 rounded-lg text-[.72rem] font-medium cursor-pointer"
                  style={{ background: active ? "rgba(16,185,129,0.12)" : "transparent", color: active ? "#10b981" : "#64748b" }}>
                  <Icon size={13} /> {label}
                </li>
              ))}
            </ul>
            <div className="px-2 pt-3 border-t border-white/5">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-6 h-6 rounded-full bg-[#10b981] flex items-center justify-center text-[.6rem] font-bold text-white">A</div>
                <div>
                  <p className="text-[.65rem] font-semibold text-white">Ahmed</p>
                  <p className="text-[.55rem] text-[#475569]">Free Plan</p>
                </div>
              </div>
              <div className="w-full py-1 rounded-lg text-center text-[.6rem] font-bold text-white"
                style={{ background: "linear-gradient(135deg,#10b981,#6366f1)" }}>
                Upgrade to Pro
              </div>
            </div>
          </div>

          {/* Main content */}
          <div className="flex flex-col p-4 gap-3 overflow-hidden" style={{ background: "#f8fafc" }}>
            <div className="flex items-center justify-between mb-1">
              <div>
                <p className="text-[.75rem] font-bold text-[#0f172a]">Hi, Ahmed 👋</p>
                <p className="text-[.6rem] text-[#94a3b8]">March 2026 · Financial Overview</p>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white border border-[#e2e8f0] text-[.65rem] text-[#94a3b8]">
                  <Search size={10} /> Search...
                </div>
                <div className="flex items-center gap-1 px-2 py-1.5 rounded-lg text-[.65rem] font-bold text-white" style={{ background: "#0f172a" }}>
                  <Plus size={10} /> Add Transaction
                </div>
                <div className="w-7 h-7 rounded-lg bg-white border border-[#e2e8f0] flex items-center justify-center">
                  <Bell size={11} className="text-[#94a3b8]" />
                </div>
              </div>
            </div>
            <StatCards />
            <NetWorthChart />
            <div className="grid grid-cols-2 gap-2">
              <GoalsCard />
              <BreakdownCard />
            </div>
          </div>

          {/* Right panel */}
          <div className="flex flex-col border-l border-[#f1f5f9] p-3 gap-3 overflow-y-auto" style={{ background: "#fff" }}>
            {/* Credit Score */}
            <div className="px-0.5">
              <p className="text-[.55rem] font-semibold uppercase tracking-widest text-[#94a3b8] mb-2 flex items-center gap-1">
                <span className="text-[#10b981]">✓</span> Credit Score
              </p>
              <div className="flex items-center gap-2.5">
                <span className="text-[1.5rem] font-extrabold text-[#0f172a]">85</span>
                <div>
                  <p className="text-[.68rem] font-bold text-[#10b981]">Excellent 🟢</p>
                  <p className="text-[.55rem] text-[#94a3b8]">Based on goals & savings</p>
                </div>
              </div>
            </div>
            <div className="h-px bg-[#f1f5f9]" />

            {/* AI Co-Pilot */}
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <div className="w-5 h-5 rounded-lg flex items-center justify-center" style={{ background: "linear-gradient(135deg,#10b981,#6366f1)" }}>
                    <Bot size={10} color="white" />
                  </div>
                  <p className="text-[.68rem] font-bold text-[#0f172a]">AI Co-Pilot</p>
                </div>
                <span className="text-[.55rem] font-semibold text-[#10b981] flex items-center gap-1">
                  <span className="w-1 h-1 rounded-full bg-[#10b981]" style={{ animation: "pulse 2s infinite" }} /> Live
                </span>
              </div>
              <div className="rounded-lg p-2 text-[.6rem] text-[#475569] leading-relaxed"
                style={{ background: "#f8fafc", border: "1px solid #f1f5f9" }}>
                👋 Ask me about your spending, goals, or how to improve your score.
              </div>
              {["Where am I overspending?", "Can I afford a MacBook?", "Improve my score?"].map((q) => (
                <div key={q} className="py-1.5 px-2.5 rounded-lg text-[.6rem] text-[#374151] border border-[#f1f5f9] cursor-pointer hover:border-[#10b981] transition-colors"
                  style={{ background: "#f8fafc" }}>{q}</div>
              ))}
              <div className="flex items-center gap-1.5 rounded-lg border border-[#e2e8f0] px-2.5 py-1.5" style={{ background: "#f8fafc" }}>
                <span className="flex-1 text-[.6rem] text-[#94a3b8]">Ask anything...</span>
                <div className="w-5 h-5 rounded-md flex items-center justify-center" style={{ background: "#0f172a" }}>
                  <ArrowUpRight size={9} color="white" />
                </div>
              </div>
            </div>
            <div className="h-px bg-[#f1f5f9]" />

            {/* Transactions */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <p className="text-[.65rem] font-bold text-[#0f172a]">Recent Activity</p>
                <span className="text-[.58rem] font-semibold text-[#10b981] cursor-pointer">View all ›</span>
              </div>
              <div className="flex flex-col gap-2">
                {transactions.map((t) => {
                  const Icon = t.icon;
                  return (
                    <motion.div key={t.label} initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.9 }} className="flex items-center gap-2">
                      <div className="w-5 h-5 rounded-lg flex items-center justify-center shrink-0"
                        style={{ background: `${t.color}18` }}>
                        <Icon size={9} style={{ color: t.color }} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-[.62rem] font-semibold text-[#0f172a] truncate">{t.label}</p>
                        <p className="text-[.55rem] text-[#94a3b8] truncate">{t.sub}</p>
                      </div>
                      <span className="text-[.62rem] font-bold shrink-0" style={{ color: t.neg ? "#0f172a" : "#10b981" }}>
                        {t.amount}
                      </span>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
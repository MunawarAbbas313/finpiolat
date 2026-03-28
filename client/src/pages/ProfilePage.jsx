// ─── src/pages/ProfilePage.jsx ───────────────────────────────
// Tabs: Profile | Accounts | Security | Documents | Membership | AI Financial Profile
// Accounts tab kept from current working implementation
// ─────────────────────────────────────────────────────────────

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useLocation, useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ChevronLeft, Eye, EyeOff, FileText, Pencil,
  X, ChevronRight, Brain,
  Car, Home, Building2, Gem, DollarSign, Layers,
  House, ReceiptText, ChartPie, SlidersHorizontal, Gift,
  Wand2, TrendingUp, Lock, Settings,
  Bell, Moon, Sun, ArrowUpRight,
} from "lucide-react";
import { useAuthContext } from "../hooks/useAuthContext";
import { useAuth } from "../hooks/useAuth";
import { dashboardService } from "../services/dashboardService";
import { cryptoService } from "../services/cryptoService";
import api from "../services/api";
import { ROUTES } from "../constants/routes";

// ─── Design tokens ────────────────────────────────────────────
const BG = "var(--bg-primary)";
const WHITE = "var(--bg-secondary)";
const BORDER = "var(--border-subtle)";
const TEXT = "var(--text-primary)";
const SUB = "var(--text-secondary)";
const MUTED = "var(--text-secondary)";
const GREEN = "var(--accent)";
const RED = "var(--error, #ef4444)";

// ─── Shared input styles ──────────────────────────────────────
const inp = {
  width: "100%", border: `1px solid ${BORDER}`, borderRadius: 12,
  padding: "14px 16px", fontSize: 14, color: TEXT, background: WHITE,
  outline: "none", fontFamily: "Inter, sans-serif", boxSizing: "border-box",
  transition: "border-color 0.15s",
};
const inputStyle = inp;
const labelSx = {
  fontSize: 10.5, fontWeight: 600, color: MUTED,
  textTransform: "uppercase", letterSpacing: "0.08em",
  marginBottom: 7, display: "block",
};

const fi = (e) => { e.target.style.borderColor = "#999"; };
const fo = (e) => { e.target.style.borderColor = BORDER; };

// ─── Accounts helper constants (kept for working AccountsTab) ─
const ASSET_TYPES = [
  { value: "crypto", label: "Crypto", icon: Gem, color: "#f59e0b" },
  { value: "cash", label: "Cash", icon: DollarSign, color: "#16a34a" },
  { value: "vehicle", label: "Vehicle", icon: Car, color: "#6366f1" },
  { value: "property", label: "Property", icon: Home, color: "#0d9488" },
  { value: "private_equity", label: "Private Equity", icon: Building2, color: "#3b82f6" },
  { value: "other", label: "Other", icon: Layers, color: "#9ca3af" },
];
const getAssetTypeConfig = (type) => ASSET_TYPES.find((t) => t.value === type) || ASSET_TYPES[5];

// ─── Shared primitives ────────────────────────────────────────
function Card({ children, style = {} }) {
  return (
    <div style={{ background: WHITE, border: `1px solid ${BORDER}`, borderRadius: 14, overflow: "hidden", ...style }}>
      {children}
    </div>
  );
}
function CardHeader({ label, right }) {
  return (
    <div style={{ padding: "13px 20px", borderBottom: `1px solid ${BORDER}`, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
      <span style={{ fontSize: 10, fontWeight: 600, color: MUTED, textTransform: "uppercase", letterSpacing: "0.12em" }}>{label}</span>
      {right}
    </div>
  );
}
function InfoRow({ label, value, last }) {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "15px 0", borderBottom: last ? "none" : `1px solid ${BORDER}` }}>
      <span style={{ fontSize: 14, color: SUB }}>{label}</span>
      <span style={{ fontSize: 14, color: TEXT }}>{value ?? "—"}</span>
    </div>
  );
}
function StatusMsg({ msg }) {
  if (!msg) return null;
  const ok = msg.type === "success";
  return (
    <div style={{ padding: "11px 16px", borderRadius: 10, background: ok ? "var(--accent-transparent)" : "var(--error-transparent, rgba(239, 68, 68, 0.1))", border: `1px solid ${ok ? "var(--accent)" : "rgba(239, 68, 68, 0.4)"}`, marginBottom: 12 }}>
      <span style={{ fontSize: 13, color: ok ? "var(--accent)" : "var(--error, #ef4444)" }}>{msg.text}</span>
    </div>
  );
}
function Notice({ msg }) {
  return <StatusMsg msg={msg} />;
}

function Modal({ onClose, children }) {
  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 300, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(0,0,0,0.45)", padding: 16 }} onClick={onClose}>
      <div style={{ background: WHITE, borderRadius: 16, width: "100%", maxWidth: 480, padding: 28, boxShadow: "0 20px 60px rgba(0,0,0,0.18)", maxHeight: "90vh", overflowY: "auto" }} onClick={e => e.stopPropagation()}>
        {children}
      </div>
    </div>
  );
}

function DashboardSidebar() {
  const navigate = useNavigate();
  const items = [
    { section: "TRACK", rows: [
      { id: "dashboard", label: "Home", icon: House, path: `${ROUTES.DASHBOARD}?nav=dashboard` },
      { id: "spending", label: "Spending", icon: ReceiptText, path: `${ROUTES.DASHBOARD}?nav=spending` },
      { id: "portfolio", label: "Assets", icon: ChartPie, path: `${ROUTES.DASHBOARD}?nav=portfolio` },
      { id: "planning", label: "Financial Planning", icon: SlidersHorizontal, path: `${ROUTES.DASHBOARD}?nav=planning` },
      { id: "forecast", label: "Forecast", icon: TrendingUp, path: `${ROUTES.DASHBOARD}?nav=forecast`, locked: true },
      { id: "benefits", label: "Benefits", icon: Gift, path: `${ROUTES.DASHBOARD}?nav=benefits` },
    ]},
    { section: "SERVICES", rows: [
      { id: "ai_advisor", label: "AI Advisor", icon: Wand2, path: `${ROUTES.DASHBOARD}?nav=dashboard&advisor=1`, locked: true },
    ]},
  ];

  return (
    <aside className="profile-sidebar" style={{ width: 224, flexShrink: 0, background: "var(--bg-secondary)", borderRight: "1px solid var(--border-subtle)", minHeight: "100vh", position: "fixed", left: 0, top: 0, bottom: 0, overflowY: "auto", zIndex: 20 }}>
      <div style={{ padding: "20px 16px 14px", display: "flex", alignItems: "center", gap: 9 }}>
        <div style={{ width: 28, height: 28, borderRadius: 8, background: "linear-gradient(135deg, #0ea5e9 0%, #10b981 100%)", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 2px 8px rgba(14,165,233,0.35)" }}>
          <TrendingUp size={15} color="#ffffff" strokeWidth={2.5} />
        </div>
        <div style={{ fontSize: 15, fontWeight: 700, color: "var(--text-primary)", letterSpacing: "-0.3px" }}>FinPilot</div>
      </div>

      <nav style={{ padding: "2px 8px" }}>
        {items.map((section) => (
          <div key={section.section} style={{ marginBottom: 4 }}>
            <div style={{ fontSize: 9, fontWeight: 600, color: "#a3a9b5", textTransform: "uppercase", letterSpacing: "0.09em", padding: "10px 8px 3px" }}>
              {section.section}
            </div>
            {section.rows.map((item) => {
              const Icon = item.icon;
              const active = item.id === "profile";
              return (
                <div
                  key={item.id}
                  onClick={() => navigate(item.path)}
                  style={{ display: "flex", alignItems: "center", gap: 9, padding: "6px 8px", borderRadius: 7, marginBottom: 1, cursor: "pointer", background: active ? "var(--border-subtle)" : "transparent" }}
                >
                  <Icon size={15} style={{ color: active ? "var(--text-primary)" : "var(--text-secondary)", strokeWidth: active ? 2 : 1.6 }} />
                  <span style={{ fontSize: 13, fontWeight: active ? 500 : 400, color: active ? "var(--text-primary)" : "var(--text-secondary)", display: "flex", alignItems: "center", gap: 5 }}>
                    {item.label}
                    {item.locked && <Lock size={10} style={{ color: "var(--text-secondary)", opacity: 0.6, marginLeft: 2 }} />}
                  </span>
                </div>
              );
            })}
          </div>
        ))}

        <div style={{ marginTop: 8, borderTop: "1px solid var(--border-subtle)", paddingTop: 10 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 9, padding: "6px 8px", borderRadius: 7, marginBottom: 1, background: "var(--border-subtle)" }}>
            <Pencil size={15} style={{ color: "var(--text-primary)", strokeWidth: 2 }} />
            <span style={{ fontSize: 13, fontWeight: 500, color: "var(--text-primary)" }}>Profile</span>
          </div>
        </div>
      </nav>
    </aside>
  );
}

// ═════════════════════════════════════════════════════════════
//  TAB 1 — PROFILE
// ═════════════════════════════════════════════════════════════
const COUNTRIES = [
  "United States", "United Kingdom", "Pakistan", "India", "Canada", "Australia",
  "Germany", "France", "UAE", "Singapore", "Netherlands", "Sweden", "Norway",
  "Denmark", "Switzerland", "New Zealand", "South Africa", "Kenya", "Nigeria",
  "Brazil", "Mexico", "Argentina", "Japan", "South Korea", "China", "Other",
];
const EMP_STATUS = ["Employed", "Self-employed", "Freelance", "Business owner", "Student", "Retired", "Unemployed"];
const TAX_STATUS = ["Single", "Married filing jointly", "Married filing separately", "Head of household", "Qualifying widow(er)"];

function FloatingInput({ label, value, onChange, type = "text", readOnly = false, half = false }) {
  const [focused, setFocused] = useState(false);
  const hasVal = value && value.toString().length > 0;
  const lifted = focused || hasVal;
  return (
    <div style={{ position: "relative", flex: half ? "1 1 calc(50% - 8px)" : "1 1 100%", minWidth: 0 }}>
      <label style={{ position: "absolute", left: 16, top: lifted ? 8 : "50%", transform: lifted ? "none" : "translateY(-50%)", fontSize: lifted ? 11 : 14, color: focused ? "#555" : MUTED, transition: "all 0.15s ease", pointerEvents: "none", zIndex: 1, fontFamily: "inherit", fontWeight: lifted ? 500 : 400 }}>
        {label}
      </label>
      <input
        type={type}
        value={value}
        onChange={onChange}
        readOnly={readOnly}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={{ width: "100%", border: `1px solid ${focused ? "#999" : BORDER}`, borderRadius: 12, padding: lifted ? "22px 16px 8px" : "14px 16px", fontSize: 14, color: TEXT, background: readOnly ? BG : WHITE, outline: "none", fontFamily: "inherit", boxSizing: "border-box", transition: "border-color 0.15s, padding 0.15s", cursor: readOnly ? "default" : "text" }}
      />
    </div>
  );
}

function FloatingSelect({ label, value, onChange, options, half = false }) {
  const [focused, setFocused] = useState(false);
  return (
    <div style={{ position: "relative", flex: half ? "1 1 calc(50% - 8px)" : "1 1 100%", minWidth: 0 }}>
      <label style={{ position: "absolute", left: 16, top: 8, fontSize: 11, color: MUTED, pointerEvents: "none", zIndex: 1, fontFamily: "inherit", fontWeight: 500 }}>{label}</label>
      <select
        value={value}
        onChange={onChange}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={{ width: "100%", border: `1px solid ${focused ? "#999" : BORDER}`, borderRadius: 12, padding: "22px 40px 8px 16px", fontSize: 14, color: TEXT, background: WHITE, outline: "none", fontFamily: "inherit", boxSizing: "border-box", appearance: "none", cursor: "pointer", transition: "border-color 0.15s" }}
      >
        {options.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
      <ChevronRight size={14} style={{ position: "absolute", right: 14, top: "50%", transform: "translateY(-50%) rotate(90deg)", color: MUTED, pointerEvents: "none" }} />
    </div>
  );
}

function SectionHeader({ label }) {
  return (
    <div style={{ padding: "16px 0 10px" }}>
      <span style={{ fontSize: 10, fontWeight: 600, color: MUTED, textTransform: "uppercase", letterSpacing: "0.12em" }}>{label}</span>
    </div>
  );
}

function ProfileTab({ user, refreshUser, pushNotif }) {
  const [form, setForm] = useState({
    fullName: user?.name || "",
    dob: user?.dob || "",
    country: user?.country || "",
    phone: user?.phone || "",
    address: user?.address || "",
    email: user?.email || "",
    employment: user?.employment || "Self-employed",
    annualIncome: user?.annualIncome || "",
    taxStatus: user?.taxStatus || "Single",
  });
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState(null);
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const save = async () => {
    if (!form.fullName.trim()) return setMsg({ type: "error", text: "Full name is required." });
    if (!form.email.trim()) return setMsg({ type: "error", text: "Email is required." });
    setSaving(true); setMsg(null);
    try {
      await api.put("/auth/profile", {
        name: form.fullName.trim(),
        email: form.email.trim(),
        dob: form.dob || undefined,
        country: form.country || undefined,
        phone: form.phone || undefined,
        address: form.address || undefined,
        employment: form.employment || undefined,
        annualIncome: form.annualIncome ? parseFloat(form.annualIncome) : undefined,
        taxStatus: form.taxStatus || undefined,
      });
      await refreshUser?.();
      setMsg({ type: "success", text: "Profile saved successfully." });
      pushNotif?.("success", "Profile saved successfully.");
    } catch (e) {
      const errMsg = e?.response?.data?.message || "Failed to save profile.";
      setMsg({ type: "error", text: errMsg });
      pushNotif?.("error", errMsg);
    } finally { setSaving(false); }
  };

  return (
    <div className="profile-tab-grid" style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) minmax(0, 0.9fr)", gap: 16 }}>
      <div className="profile-tab-card profile-tab-card-lg" style={{ background: WHITE, border: `1px solid ${BORDER}`, borderRadius: 14, padding: "0 24px 20px", marginBottom: 0 }}>
        <SectionHeader label="Personal Information" />
        <div style={{ display: "flex", gap: 16, marginBottom: 14 }}>
          <FloatingInput label="Full legal name" value={form.fullName} onChange={set("fullName")} half />
          <div style={{ flex: "1 1 calc(50% - 8px)", minWidth: 0 }}>
            <label style={{ fontSize: 10, fontWeight: 600, color: MUTED, textTransform: "uppercase", letterSpacing: "0.10em", display: "block", marginBottom: 8 }}>Date of birth</label>
            <input type="date" value={form.dob} onChange={set("dob")} style={{ ...inp, colorScheme: "light" }} onFocus={fi} onBlur={fo} />
          </div>
        </div>
        <div style={{ display: "flex", gap: 16, marginBottom: 6 }}>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 10, fontWeight: 600, color: MUTED, textTransform: "uppercase", letterSpacing: "0.10em", marginBottom: 8 }}>Phone</div>
            <div style={{ display: "flex", gap: 10 }}>
              <div style={{ position: "relative", width: 160, flexShrink: 0 }}>
                <select value={form.country} onChange={set("country")}
                  style={{ width: "100%", border: `1px solid ${BORDER}`, borderRadius: 12, padding: "14px 36px 14px 14px", fontSize: 14, color: form.country ? TEXT : MUTED, background: WHITE, outline: "none", fontFamily: "inherit", appearance: "none", cursor: "pointer" }}>
                  <option value="">Country</option>
                  {COUNTRIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
                <ChevronRight size={14} style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%) rotate(90deg)", color: MUTED, pointerEvents: "none" }} />
              </div>
              <FloatingInput label="Phone number" value={form.phone} onChange={set("phone")} />
            </div>
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 10, fontWeight: 600, color: MUTED, textTransform: "uppercase", letterSpacing: "0.10em", marginBottom: 8 }}>Address</div>
            <FloatingInput label="Address" value={form.address} onChange={set("address")} />
          </div>
        </div>
        <div style={{ marginTop: 14 }}>
          <div style={{ fontSize: 10, fontWeight: 600, color: MUTED, textTransform: "uppercase", letterSpacing: "0.10em", marginBottom: 8 }}>E-Mails</div>
          <FloatingInput label="E-mail" value={form.email} onChange={set("email")} type="email" />
        </div>
      </div>

      <div className="profile-tab-card" style={{ background: WHITE, border: `1px solid ${BORDER}`, borderRadius: 14, padding: "0 24px 20px", marginBottom: 0 }}>
        <SectionHeader label="Taxes and Income Details" />
        <div style={{ display: "flex", gap: 16, marginBottom: 14 }}>
          <FloatingSelect label="Employment status" value={form.employment} onChange={set("employment")} options={EMP_STATUS} half />
          <div style={{ position: "relative", flex: "1 1 calc(50% - 8px)", minWidth: 0 }}>
            <label style={{ position: "absolute", left: 16, top: 8, fontSize: 11, color: MUTED, pointerEvents: "none", zIndex: 1, fontFamily: "inherit", fontWeight: 500 }}>Annual gross income</label>
            <div style={{ position: "absolute", left: 16, bottom: 10, fontSize: 14, color: MUTED, zIndex: 1, pointerEvents: "none" }}>US$</div>
            <input type="number" min="0" value={form.annualIncome} onChange={set("annualIncome")}
              style={{ width: "100%", border: `1px solid ${BORDER}`, borderRadius: 12, padding: "22px 16px 8px 48px", fontSize: 14, color: TEXT, background: WHITE, outline: "none", fontFamily: "inherit", boxSizing: "border-box", transition: "border-color 0.15s" }}
              onFocus={fi} onBlur={fo} />
          </div>
        </div>
        <FloatingSelect label="Tax filing status" value={form.taxStatus} onChange={set("taxStatus")} options={TAX_STATUS} />
      </div>

      <div className="profile-actions-row" style={{ gridColumn: "1 / -1" }}>
      <StatusMsg msg={msg} />
      <div style={{ display: "flex", justifyContent: "flex-end" }}>
        <button type="button" onClick={save} disabled={saving}
          style={{ padding: "12px 36px", borderRadius: 10, border: "none", background: saving ? "#ccc" : TEXT, color: WHITE, fontSize: 14, fontWeight: 600, cursor: saving ? "not-allowed" : "pointer", fontFamily: "inherit", transition: "all 0.15s" }}>
          {saving ? "Saving…" : "Save changes"}
        </button>
      </div>
      </div>
    </div>
  );
}

// ═════════════════════════════════════════════════════════════
//  TAB 2 — ACCOUNTS (kept from current working implementation)
// ═════════════════════════════════════════════════════════════
function AccountsTab({ pushNotif }) {
  const { user } = useAuthContext();
  const queryClient = useQueryClient();
  const { data: dashboardRes, refetch: refetchDashboard } = useQuery({
    queryKey: ["dashboard", user?._id],
    queryFn: () => dashboardService.getDashboard().then((r) => r.data),
    enabled: !!user?._id,
    staleTime: 0,
    refetchOnMount: true,
  });
  const {
    data: assets = [],
    isLoading: assetsLoading,
    refetch: refetchAssets,
  } = useQuery({
    queryKey: ["profile-assets", user?._id],
    queryFn: () => cryptoService.list().then((r) => r.data?.assets || []),
    enabled: !!user?._id,
    staleTime: 0,
    refetchOnMount: true,
  });

  const apiBudget = dashboardRes?.dashboard?.budget || null;
  const [assetModalOpen, setAssetModalOpen] = useState(false);
  const [assetSaving, setAssetSaving] = useState(false);
  const [assetMsg, setAssetMsg] = useState(null);
  const [assetForm, setAssetForm] = useState({
    assetType: "cash",
    coin: "",
    symbol: "",
    quantity: "",
    buyPrice: "",
    buyDate: "",
    name: "",
    buyingPrice: "",
    currentValue: "",
    notes: "",
  });
  const [budgetModalOpen, setBudgetModalOpen] = useState(false);
  const [budgetAmount, setBudgetAmount] = useState("");
  const [budgetSaving, setBudgetSaving] = useState(false);
  const [msg, setMsg] = useState(null);

  const now = new Date();
  const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const monthLabel = now.toLocaleDateString("en-US", { month: "long" });

  useEffect(() => {
    if (apiBudget?.amount) setBudgetAmount(String(apiBudget.amount));
  }, [apiBudget]);

  const saveBudget = async () => {
    const amount = parseFloat(budgetAmount);
    if (!amount || Number.isNaN(amount) || amount <= 0) {
      setMsg({ type: "error", text: "Enter a valid budget amount." });
      return;
    }

    setBudgetSaving(true);
    setMsg(null);
    try {
      await api.post("/dashboard/budget", { month: currentMonth, amount });
      await refetchDashboard();
      queryClient.invalidateQueries({ queryKey: ["dashboard", user?._id] });
      setMsg({ type: "success", text: "Budget updated successfully." });
      pushNotif?.("success", "Budget updated successfully.");
      setBudgetModalOpen(false);
    } catch (error) {
      const errMsg = error.response?.data?.message || "Failed to update budget.";
      setMsg({ type: "error", text: errMsg });
      pushNotif?.("error", errMsg);
    } finally {
      setBudgetSaving(false);
    }
  };

  const openAddAssetModal = () => {
    setAssetMsg(null);
    setAssetForm({
      assetType: "cash",
      coin: "",
      symbol: "",
      quantity: "",
      buyPrice: "",
      buyDate: "",
      name: "",
      buyingPrice: "",
      currentValue: "",
      notes: "",
    });
    setAssetModalOpen(true);
  };

  const handleAssetChange = (key) => (e) => {
    setAssetForm((prev) => ({ ...prev, [key]: e.target.value }));
  };

  const saveAsset = async () => {
    const isCrypto = assetForm.assetType === "crypto";

    if (isCrypto) {
      if (!assetForm.coin || !assetForm.symbol || !assetForm.quantity || !assetForm.buyPrice) {
        setAssetMsg({ type: "error", text: "Coin, symbol, quantity and buy price are required." });
        return;
      }
    } else if (!assetForm.name || !assetForm.buyingPrice) {
      setAssetMsg({ type: "error", text: "Asset name and purchase price are required." });
      return;
    }

    const payload = isCrypto
      ? {
          assetType: "crypto",
          coin: assetForm.coin.trim().toLowerCase(),
          symbol: assetForm.symbol.trim().toUpperCase(),
          quantity: Number(assetForm.quantity),
          buyPrice: Number(assetForm.buyPrice),
          buyDate: assetForm.buyDate || undefined,
          notes: assetForm.notes || undefined,
        }
      : {
          assetType: assetForm.assetType,
          name: assetForm.name.trim(),
          buyingPrice: Number(assetForm.buyingPrice),
          currentValue: assetForm.currentValue ? Number(assetForm.currentValue) : Number(assetForm.buyingPrice),
          notes: assetForm.notes || undefined,
        };

    setAssetSaving(true);
    setAssetMsg(null);
    try {
      await cryptoService.add(payload);
      await refetchAssets();
      await refetchDashboard();
      queryClient.invalidateQueries({ queryKey: ["dashboard", user?._id] });
      pushNotif?.("success", "Asset added successfully.");
      setAssetModalOpen(false);
    } catch (error) {
      const errMsg = error.response?.data?.message || "Failed to add asset.";
      setAssetMsg({ type: "error", text: errMsg });
      pushNotif?.("error", errMsg);
    } finally {
      setAssetSaving(false);
    }
  };

  const fmt = (n) => {
    if (n == null) return "$0";
    const abs = Math.abs(n);
    if (abs >= 1000000) return `$${(abs / 1000000).toFixed(1)}M`;
    if (abs >= 1000) return `$${(abs / 1000).toFixed(1)}k`;
    return `$${abs.toLocaleString("en-US", { maximumFractionDigits: 0 })}`;
  };

  const spent = dashboardRes?.dashboard?.summary?.totalExpense ?? 0;
  const limit = apiBudget?.amount || 0;
  const pct = limit > 0 ? Math.min((spent / limit) * 100, 100) : 0;
  const over = limit > 0 && spent > limit;
  const diff = limit > 0 ? Math.abs(spent - limit) : 0;
  const barColor = over ? RED : pct > 80 ? "#f59e0b" : "#0d9488";
  const latestAssets = [...(assets || [])]
    .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime())
    .slice(0, 8);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <Card>
        <CardHeader
          label={`Monthly Budget - ${monthLabel}`}
          right={
            <button
              onClick={() => {
                setBudgetModalOpen(true);
                setBudgetAmount(apiBudget?.amount ? String(apiBudget.amount) : "");
              }}
              style={{
                border: "none",
                borderRadius: 10,
                background: TEXT,
                color: WHITE,
                fontSize: 13,
                fontWeight: 600,
                padding: "8px 14px",
                cursor: "pointer",
              }}
            >
              {apiBudget ? "Edit Budget" : "Set Budget"}
            </button>
          }
        />

        {apiBudget ? (
          <div style={{ padding: 20 }}>
            <div style={{ marginBottom: 14 }}>
              <div style={{ display: "flex", alignItems: "baseline", gap: 6 }}>
                <span style={{ fontSize: 22, fontWeight: 700, color: over ? RED : TEXT }}>{fmt(spent)}</span>
                <span style={{ fontSize: 12, color: SUB }}>of {fmt(limit)}</span>
              </div>
              <div style={{ fontSize: 11, color: over ? RED : GREEN, marginTop: 2 }}>
                {over ? `${fmt(diff)} over budget` : `${fmt(diff)} remaining`}
              </div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <div style={{ flex: 1, height: 6, borderRadius: 99, background: BORDER, overflow: "hidden" }}>
                <div style={{ width: `${pct}%`, height: "100%", background: barColor, transition: "width 0.5s ease" }} />
              </div>
              <span style={{ fontSize: 11, fontWeight: 700, color: barColor }}>{Math.round(pct)}%</span>
            </div>
          </div>
        ) : (
          <div style={{ padding: "30px 24px", textAlign: "center", color: MUTED, fontSize: 13 }}>
            No budget set for {monthLabel}.
          </div>
        )}
      </Card>

      <Card>
        <CardHeader
          label="Assets"
          right={
            <button
              onClick={openAddAssetModal}
              style={{
                border: "none",
                borderRadius: 10,
                background: TEXT,
                color: WHITE,
                fontSize: 13,
                fontWeight: 600,
                padding: "8px 14px",
                cursor: "pointer",
              }}
            >
              Add Asset
            </button>
          }
        />
        {assetsLoading ? (
          <div style={{ padding: "30px 24px", textAlign: "center", color: MUTED, fontSize: 13 }}>
            Loading assets...
          </div>
        ) : latestAssets.length > 0 ? (
          <div style={{ padding: 0 }}>
            <div style={{ display: "grid", gridTemplateColumns: "1.7fr 1fr 1fr", padding: "10px 20px", background: "var(--bg-primary)", borderBottom: `1px solid ${BORDER}`, opacity: 0.8 }}>
              <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: MUTED }}>Asset</span>
              <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: MUTED }}>Category</span>
              <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: MUTED, textAlign: "right" }}>Current Value</span>
            </div>
            {latestAssets.map((asset) => {
              const cfg = getAssetTypeConfig(asset.assetType);
              const value = asset.currentValue || asset.buyingPrice || (asset.buyPrice && asset.quantity ? asset.buyPrice * asset.quantity : 0);
              const title = asset.assetType === "crypto"
                ? `${asset.coin?.charAt(0)?.toUpperCase() || ""}${asset.coin?.slice(1) || ""}${asset.symbol ? ` (${asset.symbol.toUpperCase()})` : ""}`
                : asset.name || "Unnamed Asset";

              return (
                <div key={asset._id} style={{ display: "grid", gridTemplateColumns: "1.7fr 1fr 1fr", gap: 8, padding: "12px 20px", borderBottom: `1px solid ${BORDER}` }}>
                  <span style={{ fontSize: 13, color: TEXT, fontWeight: 500 }}>{title}</span>
                  <span style={{ fontSize: 12, color: cfg.color, fontWeight: 600 }}>{cfg.label}</span>
                  <span style={{ fontSize: 13, color: TEXT, textAlign: "right", fontWeight: 600 }}>{fmt(value)}</span>
                </div>
              );
            })}
          </div>
        ) : (
          <div style={{ padding: "30px 24px", textAlign: "center", color: MUTED, fontSize: 13 }}>
            No assets added yet. Click Add Asset to begin.
          </div>
        )}
      </Card>

      {budgetModalOpen && createPortal((
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 9998,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: "rgba(0,0,0,0.45)",
            padding: 16,
          }}
          onClick={() => !budgetSaving && setBudgetModalOpen(false)}
        >
          <div
            style={{
              background: WHITE,
              borderRadius: 16,
              border: `1px solid ${BORDER}`,
              boxShadow: "0 20px 60px rgba(0,0,0,0.18)",
              maxWidth: 420,
              width: "100%",
              padding: 20,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <span style={{ fontSize: 15, fontWeight: 600, color: TEXT }}>
                {apiBudget ? "Edit Budget" : "Set Monthly Budget"}
              </span>
              <button
                type="button"
                onClick={() => setBudgetModalOpen(false)}
                style={{ border: "none", background: "none", color: MUTED, cursor: "pointer" }}
              >
                <X size={18} />
              </button>
            </div>
            <div>
              <div style={{ fontSize: 11, color: MUTED, marginBottom: 6 }}>Budget Amount ({monthLabel})</div>
              <input
                style={inputStyle}
                type="number"
                min="0"
                value={budgetAmount}
                onChange={(e) => setBudgetAmount(e.target.value)}
                placeholder="e.g. 2500"
              />
            </div>
            <Notice msg={msg} />
            <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
              <button
                type="button"
                onClick={() => setBudgetModalOpen(false)}
                style={{
                  flex: 1,
                  borderRadius: 10,
                  border: `1px solid ${BORDER}`,
                  background: WHITE,
                  color: SUB,
                  padding: "11px 0",
                  cursor: "pointer",
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={saveBudget}
                disabled={budgetSaving || !budgetAmount}
                style={{
                  flex: 1,
                  borderRadius: 10,
                  border: "none",
                  background: TEXT,
                  color: WHITE,
                  padding: "11px 0",
                  cursor: budgetSaving ? "not-allowed" : "pointer",
                }}
              >
                {budgetSaving ? "Saving..." : "Save Budget"}
              </button>
            </div>
          </div>
        </div>
      ), document.body)}

      {assetModalOpen && createPortal((
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 9999,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: "rgba(0,0,0,0.45)",
            padding: 16,
          }}
          onClick={() => !assetSaving && setAssetModalOpen(false)}
        >
          <div
            style={{
              background: WHITE,
              borderRadius: 16,
              border: `1px solid ${BORDER}`,
              boxShadow: "0 20px 60px rgba(0,0,0,0.18)",
              maxWidth: 520,
              width: "100%",
              padding: 20,
              maxHeight: "90vh",
              overflowY: "auto",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14 }}>
              <div>
                <div style={{ fontSize: 16, fontWeight: 700, color: TEXT }}>Add Asset</div>
                <div style={{ fontSize: 12, color: MUTED, marginTop: 2 }}>Choose category and enter asset details</div>
              </div>
              <button
                type="button"
                onClick={() => setAssetModalOpen(false)}
                style={{ border: "none", background: "none", color: MUTED, cursor: "pointer" }}
              >
                <X size={18} />
              </button>
            </div>

            <div style={{ marginBottom: 14 }}>
              <div style={{ fontSize: 11, color: MUTED, marginBottom: 8, textTransform: "uppercase", letterSpacing: "0.06em", fontWeight: 700 }}>Asset Type</div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8 }}>
                {ASSET_TYPES.map((type) => {
                  const Icon = type.icon;
                  const active = assetForm.assetType === type.value;
                  return (
                    <button
                      key={type.value}
                      type="button"
                      onClick={() => setAssetForm((prev) => ({ ...prev, assetType: type.value }))}
                      style={{
                        border: `1px solid ${active ? type.color : BORDER}`,
                        background: active ? `${type.color}12` : "#fafaf8",
                        borderRadius: 10,
                        padding: "10px 8px",
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 6,
                        color: active ? TEXT : SUB,
                        fontSize: 12,
                        fontWeight: active ? 600 : 500,
                      }}
                    >
                      <Icon size={14} style={{ color: type.color }} /> {type.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {assetForm.assetType === "crypto" ? (
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div style={{ gridColumn: "1 / -1" }}>
                  <div style={{ fontSize: 11, color: MUTED, marginBottom: 6 }}>Coin ID</div>
                  <input style={inputStyle} value={assetForm.coin} onChange={handleAssetChange("coin")} placeholder="e.g. bitcoin" />
                </div>
                <div>
                  <div style={{ fontSize: 11, color: MUTED, marginBottom: 6 }}>Symbol</div>
                  <input style={inputStyle} value={assetForm.symbol} onChange={handleAssetChange("symbol")} placeholder="BTC" />
                </div>
                <div>
                  <div style={{ fontSize: 11, color: MUTED, marginBottom: 6 }}>Quantity</div>
                  <input style={inputStyle} type="number" min="0" step="any" value={assetForm.quantity} onChange={handleAssetChange("quantity")} placeholder="0.00" />
                </div>
                <div>
                  <div style={{ fontSize: 11, color: MUTED, marginBottom: 6 }}>Buy Price (USD)</div>
                  <input style={inputStyle} type="number" min="0" step="any" value={assetForm.buyPrice} onChange={handleAssetChange("buyPrice")} placeholder="0.00" />
                </div>
                <div>
                  <div style={{ fontSize: 11, color: MUTED, marginBottom: 6 }}>Buy Date</div>
                  <input style={inputStyle} type="date" value={assetForm.buyDate} onChange={handleAssetChange("buyDate")} />
                </div>
              </div>
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div style={{ gridColumn: "1 / -1" }}>
                  <div style={{ fontSize: 11, color: MUTED, marginBottom: 6 }}>Asset Name</div>
                  <input style={inputStyle} value={assetForm.name} onChange={handleAssetChange("name")} placeholder="e.g. Toyota Camry" />
                </div>
                <div>
                  <div style={{ fontSize: 11, color: MUTED, marginBottom: 6 }}>Purchase Price (USD)</div>
                  <input style={inputStyle} type="number" min="0" step="any" value={assetForm.buyingPrice} onChange={handleAssetChange("buyingPrice")} placeholder="0.00" />
                </div>
                <div>
                  <div style={{ fontSize: 11, color: MUTED, marginBottom: 6 }}>Current Value (USD)</div>
                  <input style={inputStyle} type="number" min="0" step="any" value={assetForm.currentValue} onChange={handleAssetChange("currentValue")} placeholder="Optional" />
                </div>
              </div>
            )}

            <div style={{ marginTop: 12 }}>
              <div style={{ fontSize: 11, color: MUTED, marginBottom: 6 }}>Notes</div>
              <input style={inputStyle} value={assetForm.notes} onChange={handleAssetChange("notes")} placeholder="Optional" />
            </div>

            <Notice msg={assetMsg} />

            <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
              <button
                type="button"
                onClick={() => setAssetModalOpen(false)}
                style={{
                  flex: 1,
                  borderRadius: 10,
                  border: `1px solid ${BORDER}`,
                  background: WHITE,
                  color: SUB,
                  padding: "11px 0",
                  cursor: "pointer",
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={saveAsset}
                disabled={assetSaving}
                style={{
                  flex: 1,
                  borderRadius: 10,
                  border: "none",
                  background: TEXT,
                  color: WHITE,
                  padding: "11px 0",
                  cursor: assetSaving ? "not-allowed" : "pointer",
                }}
              >
                {assetSaving ? "Saving..." : "Add Asset"}
              </button>
            </div>
          </div>
        </div>
      ), document.body)}
    </div>
  );
}

// ═════════════════════════════════════════════════════════════
//  TAB 3 — SECURITY
// ═════════════════════════════════════════════════════════════
function PwField({ value, onChange, show, onToggle, placeholder }) {
  return (
    <div style={{ position: "relative" }}>
      <input type={show ? "text" : "password"} value={value} onChange={onChange} placeholder={placeholder}
        style={{ ...inp, paddingRight: 46 }} onFocus={fi} onBlur={fo} />
      <button type="button" onClick={onToggle} style={{ position: "absolute", right: 14, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: MUTED, display: "flex" }}>
        {show ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
  );
}

function SecurityTab({ pushNotif }) {
  const [curPw, setCurPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [conPw, setConPw] = useState("");
  const [sCur, setSCur] = useState(false);
  const [sNew, setSNew] = useState(false);
  const [sCon, setSCon] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState(null);

  const reqs = [
    { label: "Minimum 6 characters", met: newPw.length >= 6 },
  ];
  const ok = curPw.length > 0 && reqs.every((r) => r.met) && conPw === newPw;

  const handleSave = async () => {
    if (!ok) return;
    setSaving(true); setMsg(null);
    try {
      await api.put("/auth/password", { currentPassword: curPw, newPassword: newPw });
      setMsg({ type: "success", text: "Password changed successfully." });
      pushNotif?.("success", "Password changed successfully.");
      setCurPw(""); setNewPw(""); setConPw("");
    } catch (e) {
      const errMsg = e?.response?.data?.message || "Failed to change password.";
      setMsg({ type: "error", text: errMsg });
      pushNotif?.("error", errMsg);
    } finally { setSaving(false); }
  };

  return (
    <Card>
      <div style={{ padding: "13px 20px", borderBottom: `1px solid ${BORDER}` }}>
        <span style={{ fontSize: 10, fontWeight: 600, color: MUTED, textTransform: "uppercase", letterSpacing: "0.12em" }}>Change Password</span>
      </div>
      <div style={{ padding: "20px 24px", borderBottom: `1px solid ${BORDER}` }}>
        <PwField value={curPw} onChange={(e) => setCurPw(e.target.value)} show={sCur} onToggle={() => setSCur((v) => !v)} placeholder="Current password" />
      </div>
      <div style={{ padding: "13px 20px", borderBottom: `1px solid ${BORDER}` }}>
        <span style={{ fontSize: 10, fontWeight: 600, color: MUTED, textTransform: "uppercase", letterSpacing: "0.12em" }}>Update Your Password</span>
      </div>
      <div style={{ padding: "20px 24px" }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginBottom: 22 }}>
          <PwField value={newPw} onChange={(e) => setNewPw(e.target.value)} show={sNew} onToggle={() => setSNew((v) => !v)} placeholder="New password" />
          <PwField value={conPw} onChange={(e) => setConPw(e.target.value)} show={sCon} onToggle={() => setSCon((v) => !v)} placeholder="Confirm new password" />
        </div>
        <ul style={{ paddingLeft: 20, margin: 0, display: "flex", flexDirection: "column", gap: 7 }}>
          {reqs.map((r) => (
            <li key={r.label} style={{ fontSize: 13, color: newPw.length === 0 ? MUTED : r.met ? GREEN : RED, transition: "color 0.2s" }}>{r.label}</li>
          ))}
        </ul>
        {msg && <div style={{ marginTop: 16 }}><StatusMsg msg={msg} /></div>}
        <div style={{ display: "flex", justifyContent: "center", marginTop: 36 }}>
          <button type="button" onClick={handleSave} disabled={!ok || saving}
            style={{ padding: "12px 52px", borderRadius: 10, border: "none", background: ok && !saving ? "#111827" : "#d1d5db", color: ok && !saving ? WHITE : "#9ca3af", fontSize: 14, fontWeight: 600, cursor: ok && !saving ? "pointer" : "not-allowed", fontFamily: "inherit", transition: "all 0.15s" }}>
            {saving ? "Saving…" : "Save changes"}
          </button>
        </div>
      </div>
    </Card>
  );
}

// ═════════════════════════════════════════════════════════════
//  TAB 4 — DOCUMENTS
// ═════════════════════════════════════════════════════════════
const FINPILOT_DOCS = [
  { label: "Terms of Service", href: "/docs/terms" },
  { label: "Privacy Policy", href: "/docs/privacy" },
  { label: "Disclaimers", href: "/docs/disclaimers" },
  { label: "Cookie Policy", href: "/docs/cookies" },
];
const ACCOUNT_DOCS = [
  { label: "User Agreement", href: "/docs/user-agreement" },
  { label: "Data Processing Agreement", href: "/docs/dpa" },
  { label: "Acceptable Use Policy", href: "/docs/aup" },
  { label: "Refund Policy", href: "/docs/refunds" },
  { label: "Security Policy", href: "/docs/security" },
  { label: "AI Usage Policy", href: "/docs/ai-policy" },
  { label: "Financial Data Disclaimer", href: "/docs/financial-disclaimer" },
  { label: "Subscription Agreement", href: "/docs/subscription" },
];

function DocGroup({ label, docs }) {
  return (
    <Card>
      <CardHeader label={label} />
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr" }}>
        {docs.map((d, i) => {
          const isLeft = i % 2 === 0;
          const isLastRow = i >= docs.length - 2;
          return (
            <a key={d.label} href={d.href} target="_blank" rel="noreferrer"
              style={{ display: "flex", alignItems: "center", gap: 12, padding: "14px 18px", textDecoration: "none", background: WHITE, borderRight: isLeft && i + 1 < docs.length ? `1px solid ${BORDER}` : "none", borderBottom: isLastRow ? "none" : `1px solid ${BORDER}`, transition: "background 0.12s" }}
              onMouseEnter={(e) => e.currentTarget.style.background = BG}
              onMouseLeave={(e) => e.currentTarget.style.background = WHITE}>
              <div style={{ width: 32, height: 32, borderRadius: 8, background: BG, border: `1px solid ${BORDER}`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <FileText size={15} style={{ color: SUB }} />
              </div>
              <span style={{ fontSize: 13.5, color: TEXT, flex: 1 }}>{d.label}</span>
              <ChevronRight size={14} style={{ color: MUTED }} />
            </a>
          );
        })}
      </div>
    </Card>
  );
}

function DocumentsTab() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <DocGroup label="FinPilot Docs" docs={FINPILOT_DOCS} />
      <DocGroup label="Account Policies" docs={ACCOUNT_DOCS} />
    </div>
  );
}

// ═════════════════════════════════════════════════════════════
//  TAB 5 — MEMBERSHIP
// ═════════════════════════════════════════════════════════════
function MembershipTab({ user, navigate }) {
  const isPro = user?.subscriptionTier === "pro";
  const since = user?.createdAt ? new Date(user.createdAt).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }) : "—";
  const renewal = user?.usageResetDate ? new Date(user.usageResetDate).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }) : "—";

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <Card>
        <CardHeader label="Your Current Plan"
          right={
            <button type="button" onClick={() => navigate(ROUTES.SUBSCRIPTION)}
              style={{ padding: "9px 20px", borderRadius: 10, border: "none", background: TEXT, color: WHITE, fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>
              Manage membership
            </button>
          }
        />
        <div style={{ padding: "8px 20px 28px" }}>
          {[
            { label: "Membership type", value: isPro ? "Annual" : "Free" },
            { label: "Membership since", value: since },
            ...(isPro ? [
              { label: "Renewal date", value: renewal },
              { label: "Subscription via", value: "Stripe" },
            ] : []),
          ].map((row) => (
            <div key={row.label} style={{ marginTop: 20 }}>
              <div style={{ fontSize: 12, color: MUTED, marginBottom: 4 }}>{row.label}</div>
              <div style={{ fontSize: 16, fontWeight: 600, color: TEXT }}>{row.value}</div>
            </div>
          ))}
        </div>
      </Card>

      {!isPro && (
        <Card>
          <CardHeader label="Monthly Usage" />
          <div style={{ padding: "16px 20px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            {[
              { label: "Transactions", used: user?.transactionsUsed ?? 0, limit: 10 },
              { label: "AI Queries", used: user?.aiQueriesUsed ?? 0, limit: 5 },
            ].map((s) => {
              const pct = Math.min((s.used / s.limit) * 100, 100);
              const over = s.used >= s.limit;
              return (
                <div key={s.label} style={{ padding: "14px 16px", borderRadius: 12, border: `1px solid ${BORDER}`, background: BG }}>
                  <div style={{ fontSize: 12, color: MUTED, marginBottom: 8 }}>{s.label}</div>
                  <div style={{ fontSize: 22, fontWeight: 800, color: TEXT, marginBottom: 8 }}>
                    {s.used}<span style={{ fontSize: 13, fontWeight: 400, color: MUTED }}> / {s.limit}</span>
                  </div>
                  <div style={{ height: 4, borderRadius: 100, background: "#e5e7eb", overflow: "hidden" }}>
                    <div style={{ width: `${pct}%`, height: "100%", borderRadius: 100, background: over ? RED : GREEN, transition: "width 0.5s" }} />
                  </div>
                  <div style={{ fontSize: 11, color: over ? RED : MUTED, marginTop: 6 }}>
                    {over ? "Limit reached" : `${s.limit - s.used} remaining`}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}
    </div>
  );
}

// ═════════════════════════════════════════════════════════════
//  TAB 6 — AI FINANCIAL PROFILE
// ═════════════════════════════════════════════════════════════
const EMP_OPTS = ["Employed", "Self-employed", "Freelance", "Business owner", "Student", "Retired", "Unemployed"];
const RISK_OPTS = ["Conservative", "Moderately Conservative", "Moderate", "Moderately Aggressive", "Aggressive"];

function AIProfileTab() {
  const { user, fetchMe } = useAuthContext();
  const [profile, setProfile] = useState({ age: "", location: "", employment: "Self-employed", annualIncome: "", riskProfile: "Moderately Aggressive", dependents: 0 });
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState({ ...profile });
  const [saving, setSaving] = useState(false);
  const [memories, setMemories] = useState([]);
  const [memoryAssistEnabled, setMemoryAssistEnabled] = useState(true);
  const [memorySettingsSaving, setMemorySettingsSaving] = useState(false);
  const [showMemorySettings, setShowMemorySettings] = useState(false);

  useEffect(() => {
    if (!user) return;

    setProfile({
      age: user?.age ?? "",
      location: user?.location ?? "",
      employment: user?.employment || "Self-employed",
      annualIncome: user?.annualIncome ?? "",
      riskProfile: user?.riskProfile || "Moderately Aggressive",
      dependents: user?.dependents ?? 0,
    });

    setMemoryAssistEnabled(user?.memoryAssistEnabled !== false);
  }, [user]);

  const startEdit = () => { setDraft({ ...profile }); setEditing(true); };
  const cancel = () => setEditing(false);
  const save = async () => {
    setSaving(true);
    try { await api.put("/auth/financial-profile", draft).catch(() => {}); }
    finally { setProfile({ ...draft }); setEditing(false); setSaving(false); }
  };

  const fmtIncome = (v) => { const n = Number(v); return n ? `$${n.toLocaleString("en-US")}` : "—"; };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <Card>
        <div style={{ padding: "13px 20px", borderBottom: `1px solid ${BORDER}`, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Brain size={13} style={{ color: MUTED }} />
            <span style={{ fontSize: 10, fontWeight: 600, color: MUTED, textTransform: "uppercase", letterSpacing: "0.12em" }}>AI Memory</span>
          </div>
          <button
            type="button"
            onClick={() => setShowMemorySettings(true)}
            style={{
              border: `1px solid ${BORDER}`,
              background: WHITE,
              borderRadius: 8,
              padding: "5px 10px",
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              cursor: "pointer",
              color: SUB,
              fontSize: 11,
              fontWeight: 600,
            }}
          >
            <Settings size={13} />
            Memories Settings
          </button>
        </div>
        <div style={{ padding: "24px 20px" }}>
          {!memoryAssistEnabled && (
            <div style={{ marginBottom: 12, padding: "10px 12px", borderRadius: 9, background: "#fff7ed", border: "1px solid #fed7aa", fontSize: 12, color: "#9a3412" }}>
              AI memory is disabled. AI Advisor will not save or use memories from previous conversations.
            </div>
          )}
          {memories.length === 0 ? (
            <>
              <div style={{ fontSize: 11, fontWeight: 700, color: TEXT, textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 6 }}>No Memories Yet</div>
              <div style={{ fontSize: 13.5, color: MUTED }}>Allow AI to remember your conversations.</div>
            </>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {memories.map((m, i) => (
                <div key={i} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 14px", borderRadius: 8, background: BG, border: `1px solid ${BORDER}` }}>
                  <span style={{ fontSize: 13.5, color: TEXT }}>{m}</span>
                  <button type="button" onClick={() => setMemories((p) => p.filter((_, j) => j !== i))} style={{ background: "none", border: "none", cursor: "pointer", color: MUTED, display: "flex" }}><X size={14} /></button>
                </div>
              ))}
            </div>
          )}
        </div>
      </Card>

      {showMemorySettings && createPortal(
        <Modal onClose={() => setShowMemorySettings(false)}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
            <div style={{ fontSize: 17, fontWeight: 700, color: TEXT }}>Memories Settings</div>
            <button
              type="button"
              onClick={() => setShowMemorySettings(false)}
              style={{ border: "none", background: "none", cursor: "pointer", color: MUTED, padding: 2, display: "flex" }}
            >
              <X size={16} />
            </button>
          </div>

          <div style={{ fontSize: 13.5, color: SUB, lineHeight: 1.55, marginBottom: 14 }}>
            Allow AI Advisor to save and recall memories when asked.
          </div>

          <div style={{ padding: "10px 12px", borderRadius: 10, border: `1px solid ${BORDER}`, background: BG, marginBottom: 16 }}>
            <div style={{ fontSize: 12, color: MUTED, marginBottom: 4 }}>Current setting</div>
            <div style={{ fontSize: 14, color: TEXT, fontWeight: 600 }}>
              {memoryAssistEnabled ? "Enabled: AI can use previous conversation memories." : "Disabled: AI will not use previous conversation memories."}
            </div>
          </div>

          <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
            <button
              type="button"
              onClick={() => setShowMemorySettings(false)}
              style={{ padding: "9px 14px", borderRadius: 9, border: `1px solid ${BORDER}`, background: WHITE, fontSize: 12.5, color: SUB, cursor: "pointer" }}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                const next = !memoryAssistEnabled;
                setMemorySettingsSaving(true);
                api.put("/auth/financial-profile", { memoryAssistEnabled: next })
                  .then(async () => {
                    setMemoryAssistEnabled(next);
                    await fetchMe?.();
                    setShowMemorySettings(false);
                  })
                  .catch(() => {})
                  .finally(() => setMemorySettingsSaving(false));
              }}
              disabled={memorySettingsSaving}
              style={{ padding: "9px 14px", borderRadius: 9, border: "none", background: memoryAssistEnabled ? "#991b1b" : "#111827", color: WHITE, fontSize: 12.5, fontWeight: 600, cursor: memorySettingsSaving ? "not-allowed" : "pointer", opacity: memorySettingsSaving ? 0.75 : 1 }}
            >
              {memorySettingsSaving ? "Updating..." : (memoryAssistEnabled ? "Disable Memory Answers" : "Enable Memory Answers")}
            </button>
          </div>
        </Modal>,
        document.body
      )}

      <Card>
        <div style={{ padding: "13px 20px", borderBottom: `1px solid ${BORDER}`, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Brain size={13} style={{ color: MUTED }} />
            <span style={{ fontSize: 10, fontWeight: 600, color: MUTED, textTransform: "uppercase", letterSpacing: "0.12em" }}>About You</span>
          </div>
          {!editing ? (
            <button type="button" onClick={startEdit} style={{ background: "none", border: "none", cursor: "pointer", color: MUTED, display: "flex", padding: 4 }}><Pencil size={15} /></button>
          ) : (
            <div style={{ display: "flex", gap: 8 }}>
              <button type="button" onClick={cancel} style={{ padding: "5px 14px", borderRadius: 8, border: `1px solid ${BORDER}`, background: WHITE, fontSize: 12, color: SUB, cursor: "pointer", fontFamily: "inherit" }}>Cancel</button>
              <button type="button" onClick={save} disabled={saving} style={{ padding: "5px 14px", borderRadius: 8, border: "none", background: TEXT, color: WHITE, fontSize: 12, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>{saving ? "Saving…" : "Save"}</button>
            </div>
          )}
        </div>

        {!editing ? (
          <div style={{ padding: "0 20px" }}>
            <InfoRow label="Age" value={profile.age || "—"} />
            <InfoRow label="Location" value={profile.location || "—"} />
            <InfoRow label="Employment status" value={profile.employment} />
            <InfoRow label="Annual income" value={fmtIncome(profile.annualIncome)} />
            <InfoRow label="Risk profile" value={profile.riskProfile} />
            <InfoRow label="Dependents" value={profile.dependents} last />
          </div>
        ) : (
          <div style={{ padding: "20px" }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
              {[{ label: "Age", key: "age", type: "number", ph: "e.g. 27" }, { label: "Location", key: "location", type: "text", ph: "e.g. US" }].map((f) => (
                <div key={f.key}>
                  <label style={labelSx}>{f.label}</label>
                  <input type={f.type} value={draft[f.key]} onChange={(e) => setDraft((d) => ({ ...d, [f.key]: e.target.value }))} placeholder={f.ph} style={inp} onFocus={fi} onBlur={fo} />
                </div>
              ))}
              <div style={{ gridColumn: "1/-1" }}>
                <label style={labelSx}>Employment Status</label>
                <select value={draft.employment} onChange={(e) => setDraft((d) => ({ ...d, employment: e.target.value }))} style={inp}>
                  {EMP_OPTS.map((o) => <option key={o} value={o}>{o}</option>)}
                </select>
              </div>
              <div>
                <label style={labelSx}>Annual Income ($)</label>
                <input type="number" value={draft.annualIncome} onChange={(e) => setDraft((d) => ({ ...d, annualIncome: e.target.value }))} placeholder="e.g. 75000" style={inp} onFocus={fi} onBlur={fo} />
              </div>
              <div>
                <label style={labelSx}>Dependents</label>
                <input type="number" min="0" value={draft.dependents} onChange={(e) => setDraft((d) => ({ ...d, dependents: Number(e.target.value) }))} style={inp} onFocus={fi} onBlur={fo} />
              </div>
              <div style={{ gridColumn: "1/-1" }}>
                <label style={labelSx}>Risk Profile</label>
                <select value={draft.riskProfile} onChange={(e) => setDraft((d) => ({ ...d, riskProfile: e.target.value }))} style={inp}>
                  {RISK_OPTS.map((o) => <option key={o} value={o}>{o}</option>)}
                </select>
              </div>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}

// ═════════════════════════════════════════════════════════════
//  SHARED THEME HOOK
// ═════════════════════════════════════════════════════════════
function usePageTheme() {
  const [dark, setDark] = useState(() => {
    try { return localStorage.getItem("fp_theme") === "dark"; } catch { return false; }
  });
  useEffect(() => {
    // Apply on mount
    if (typeof document !== "undefined") {
      document.documentElement.setAttribute("data-theme", dark ? "dark" : "light");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    const onEvent = (e) => setDark(e?.detail?.theme === "dark");
    const onStorage = (e) => { if (e.key === "fp_theme") setDark(e.newValue === "dark"); };
    window.addEventListener("fp-theme-change", onEvent);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("fp-theme-change", onEvent);
      window.removeEventListener("storage", onStorage);
    };
  }, []);
  const toggle = () => {
    setDark(d => {
      const next = !d;
      try { localStorage.setItem("fp_theme", next ? "dark" : "light"); } catch { void 0; }
      document.documentElement.setAttribute("data-theme", next ? "dark" : "light");
      window.dispatchEvent(new CustomEvent("fp-theme-change", { detail: { theme: next ? "dark" : "light" } }));
      return next;
    });
  };
  return { dark, toggle };
}

// ═════════════════════════════════════════════════════════════
//  PROFILE TOP BAR — identical look to Dashboard header
// ═════════════════════════════════════════════════════════════
function ProfileTopBar({ dark, toggleTheme, navigate, goToTab, logout, queryClient }) {
  const [notifOpen, setNotifOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const notifRef = useRef(null);
  const menuRef  = useRef(null);

  useEffect(() => {
    const handler = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
      if (menuRef.current  && !menuRef.current.contains(e.target))  setMenuOpen(false);
    };
    document.addEventListener("pointerdown", handler);
    return () => document.removeEventListener("pointerdown", handler);
  }, []);

  const hBg      = "var(--bg-primary)";
  const hText    = "var(--text-primary)";
  const hSub     = "var(--text-secondary)";
  const hBorder  = "var(--border-subtle)";
  const hSurface = "var(--bg-secondary)";
  const hHover   = "var(--border-subtle)";

  const menuItems = [
    { label: "Dashboard Home",      action: () => navigate(ROUTES.DASHBOARD) },
    { label: "AI Financial Profile", action: () => goToTab("aiprofile") },
    { label: "Security",             action: () => goToTab("security") },
    { label: "Membership",           action: () => navigate(ROUTES.SUBSCRIPTION) },
  ];

  return (
    <header style={{ height: 58, background: hBg, display: "flex", alignItems: "center", padding: "0 20px", gap: 12, flexShrink: 0, zIndex: 30, position: "sticky", top: 0, borderBottom: `1px solid ${hBorder}` }}>

      {/* Title */}
      <div style={{ flex: 1, minWidth: 0, fontSize: 22, fontWeight: 500, color: hText, fontFamily: "Georgia,'Times New Roman',serif", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", letterSpacing: "-0.2px" }}>
        Profile
      </div>

      {/* AI Advisor → opens Dashboard advisor popup directly */}
      <button
        type="button"
        onClick={() => navigate(`${ROUTES.DASHBOARD}?nav=dashboard&advisor=1`)}
        style={{ display: "flex", alignItems: "center", gap: 7, background: hSurface, border: `1px solid ${hBorder}`, borderRadius: 8, padding: "7px 14px", cursor: "pointer", boxShadow: "0 1px 3px rgba(0,0,0,0.06)", flexShrink: 0, transition: "all 0.15s" }}
        onMouseEnter={e => { e.currentTarget.style.borderColor = dark ? "#444" : "#d1d5db"; e.currentTarget.style.background = hHover; }}
        onMouseLeave={e => { e.currentTarget.style.borderColor = hBorder; e.currentTarget.style.background = hSurface; }}
      >
        <Wand2 size={13} style={{ color: hSub, strokeWidth: 1.75, flexShrink: 0 }} />
        <span style={{ fontSize: 12.5, fontWeight: 500, color: hSub, whiteSpace: "nowrap", letterSpacing: "-0.1px" }}>AI Advisor</span>
      </button>

      {/* Notifications bell */}
      <div ref={notifRef} style={{ position: "relative" }}>
        <button
          type="button"
          onClick={() => setNotifOpen(v => !v)}
          style={{ background: "none", border: "none", cursor: "pointer", color: hSub, display: "flex", padding: 4, borderRadius: 8, transition: "background 0.15s", position: "relative" }}
          onMouseEnter={e => e.currentTarget.style.background = hHover}
          onMouseLeave={e => e.currentTarget.style.background = "none"}
        >
          <Bell size={18} style={{ color: hSub }} />
        </button>
        {notifOpen && (
          <div style={{ position: "absolute", top: 38, right: 0, width: 300, maxWidth: 340, background: hSurface, border: `1px solid ${hBorder}`, borderRadius: 14, boxShadow: "0 18px 40px rgba(17,24,39,0.12)", zIndex: 100, overflow: "hidden" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 14px", borderBottom: `1px solid ${hBorder}` }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: hText }}>Notifications</div>
            </div>
            <div style={{ padding: "32px 16px", textAlign: "center" }}>
              <div style={{ display: "flex", justifyContent: "center", marginBottom: 8 }}>
                <Bell size={20} style={{ color: "#d1d5db", strokeWidth: 1.5 }} />
              </div>
              <div style={{ fontSize: 12, color: hSub }}>No notifications yet</div>
              <div style={{ fontSize: 10.5, color: hSub, marginTop: 4 }}>Profile actions will appear here</div>
            </div>
          </div>
        )}
      </div>

      {/* Settings gear + dropdown */}
      <div ref={menuRef} style={{ position: "relative" }}>
        <button
          type="button"
          onClick={() => setMenuOpen(v => !v)}
          aria-label="Open settings menu"
          style={{ width: 36, height: 36, borderRadius: "50%", background: menuOpen ? "#e8e6e2" : hHover, border: "none", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", padding: 0, transition: "background 0.15s", flexShrink: 0 }}
          onMouseEnter={e => e.currentTarget.style.background = "#e8e6e2"}
          onMouseLeave={e => e.currentTarget.style.background = menuOpen ? "#e8e6e2" : hHover}
        >
          <Settings size={17} style={{ color: "#555", strokeWidth: 1.75 }} />
        </button>

        {menuOpen && (
          <div style={{ position: "absolute", top: 44, right: 0, width: 248, background: hSurface, border: `1px solid ${hBorder}`, borderRadius: 14, boxShadow: dark ? "0 12px 40px rgba(0,0,0,0.55)" : "0 8px 32px rgba(0,0,0,0.09)", overflow: "hidden", zIndex: 50, fontFamily: "inherit" }}>

            {/* Preferences section */}
            <div style={{ fontSize: 10, fontWeight: 600, color: hSub, textTransform: "uppercase", letterSpacing: "0.09em", padding: "12px 14px 5px" }}>Preferences</div>
            <button
              type="button"
              onClick={toggleTheme}
              style={{ display: "flex", alignItems: "center", gap: 11, padding: "9px 14px", background: "none", border: "none", cursor: "pointer", fontFamily: "inherit", borderRadius: 8, margin: "1px 4px", width: "calc(100% - 8px)" }}
              onMouseEnter={e => e.currentTarget.style.background = hHover}
              onMouseLeave={e => e.currentTarget.style.background = "none"}
            >
              <span style={{ width: 28, height: 28, borderRadius: 7, background: hHover, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                {dark ? <Moon size={13.5} style={{ color: hSub }} /> : <Sun size={13.5} style={{ color: hSub }} />}
              </span>
              <span style={{ flex: 1, textAlign: "left", fontSize: 13, fontWeight: 400, color: hText, letterSpacing: "-0.1px" }}>Appearance</span>
              <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "3px 4px 3px 10px", background: "var(--bg-primary)", borderRadius: 100 }}>
                <span style={{ fontSize: 10.5, color: hSub, fontWeight: 500 }}>{dark ? "Dark" : "Light"}</span>
                <div style={{ width: 34, height: 18, borderRadius: 100, background: dark ? "var(--bg-secondary)" : "var(--border-subtle)", position: "relative", transition: "background 0.2s", flexShrink: 0 }}>
                  <div style={{ width: 14, height: 14, borderRadius: "50%", background: "var(--text-primary)", position: "absolute", top: 2, left: dark ? 18 : 2, transition: "left 0.2s" }} />
                </div>
              </div>
            </button>

            <div style={{ height: 1, background: hBorder, margin: "4px 0" }} />

            {/* Navigate section */}
            <div style={{ fontSize: 10, fontWeight: 600, color: hSub, textTransform: "uppercase", letterSpacing: "0.09em", padding: "12px 14px 5px" }}>Navigate</div>
            {menuItems.map(item => (
              <button
                key={item.label}
                type="button"
                onClick={() => { setMenuOpen(false); item.action(); }}
                style={{ display: "flex", alignItems: "center", gap: 11, padding: "9px 14px", background: "none", border: "none", cursor: "pointer", fontFamily: "inherit", borderRadius: 8, margin: "1px 4px", width: "calc(100% - 8px)", textAlign: "left", fontSize: 13, color: hText }}
                onMouseEnter={e => e.currentTarget.style.background = hHover}
                onMouseLeave={e => e.currentTarget.style.background = "none"}
              >
                <TrendingUp size={13} style={{ color: hSub, flexShrink: 0, opacity: 0.6 }} />
                {item.label}
              </button>
            ))}

            <div style={{ height: 1, background: hBorder, margin: "4px 0" }} />
            <div style={{ padding: "4px 0 6px" }}>
              <button
                type="button"
                onClick={async () => { setMenuOpen(false); queryClient.clear(); await logout(); }}
                style={{ display: "flex", alignItems: "center", gap: 11, padding: "9px 14px", background: "none", border: "none", cursor: "pointer", fontFamily: "inherit", borderRadius: 8, margin: "1px 4px", width: "calc(100% - 8px)", textAlign: "left", fontSize: 13, color: "#ef4444" }}
                onMouseEnter={e => e.currentTarget.style.background = "#fef2f2"}
                onMouseLeave={e => e.currentTarget.style.background = "none"}
              >
                <ArrowUpRight size={13} style={{ color: "#ef4444", flexShrink: 0 }} />
                Sign out
              </button>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}

// ═════════════════════════════════════════════════════════════
//  MAIN PAGE SHELL
// ═════════════════════════════════════════════════════════════
const TABS = [
  { id: "profile", label: "Profile" },
  { id: "accounts", label: "Accounts" },
  { id: "security", label: "Security" },
  { id: "documents", label: "Documents" },
  { id: "membership", label: "Membership" },
  { id: "aiprofile", label: "AI Financial Profile" },
];

export default function ProfilePage() {
  const navigate   = useNavigate();
  const location   = useLocation();
  const queryClient = useQueryClient();
  const { user, fetchMe } = useAuthContext();
  const { logout } = useAuth();
  const { dark, toggle: toggleTheme } = usePageTheme();

  const pushNotif = (type, text) => { void type; void text; };

  const queryTab = new URLSearchParams(location.search).get("tab");
  const tab = TABS.some((t) => t.id === queryTab) ? queryTab : "profile";

  const goToTab = (nextTab) => {
    navigate(`${ROUTES.PROFILEPAGE}?tab=${nextTab}`, { replace: true });
  };

  /* ── theme-aware tokens for structural elements ── */
  const pageBg     = "var(--bg-primary)";
  const pageText   = "var(--text-primary)";
  const pageBorder = "var(--border-subtle)";
  const pageSurface = "var(--bg-secondary)";
  const pageMuted  = "var(--text-secondary)";

  return (
    <div style={{ minHeight: "100vh", background: pageBg, fontFamily: "Inter, sans-serif", color: pageText }}>
      <style>{`
        @keyframes fadeUp { from { opacity:0; transform:translateY(6px) } to { opacity:1; transform:translateY(0) } }
        * { box-sizing: border-box }
        select { appearance: auto }
        .profile-shell { min-height: 100vh; }
        .profile-main { min-width: 0; min-height: 100vh; display: flex; flex-direction: column; margin-left: 224px; }
        .profile-tab-grid { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 0.9fr); gap: 16px; }
        .profile-tab-card-lg { grid-column: span 1; }
        .profile-actions-row { margin-top: 2px; }
        .profile-content-wrap { width: 100%; margin: 0; padding: 24px 28px 80px; animation: fadeUp 0.25s ease; }

        @media (max-width: 1150px) {
          .profile-tab-grid { grid-template-columns: 1fr; }
        }

        @media (max-width: 920px) {
          .profile-shell { display: block; }
          .profile-sidebar { display: none; }
          .profile-main { margin-left: 0; }
          .profile-content-wrap { padding: 18px 12px 86px; }
        }
      `}</style>

      <div className="profile-shell">
        <DashboardSidebar />

        <div className="profile-main">

          {/* ── Same topbar as Dashboard ── */}
          <ProfileTopBar
            dark={dark}
            toggleTheme={toggleTheme}
            navigate={navigate}
            goToTab={goToTab}
            logout={logout}
            queryClient={queryClient}
          />

          {/* ── Tab navigation bar ── */}
          <div style={{ background: pageSurface, borderBottom: `1px solid ${pageBorder}`, padding: "0 20px", position: "sticky", top: 58, zIndex: 24 }}>
            <div style={{ display: "flex", gap: 0, overflowX: "auto", WebkitOverflowScrolling: "touch" }}>
              {TABS.map((t) => {
                const active = tab === t.id;
                return (
                  <button key={t.id} type="button" onClick={() => goToTab(t.id)}
                    style={{ padding: "16px 18px", border: "none", background: "none", cursor: "pointer", fontSize: 14, fontWeight: active ? 600 : 400, color: active ? pageText : pageMuted, borderBottom: active ? `2px solid ${pageText}` : "2px solid transparent", whiteSpace: "nowrap", fontFamily: "inherit", transition: "all 0.15s", marginBottom: -1 }}>
                    {t.label}
                  </button>
                );
              })}
            </div>
          </div>

      <div className="profile-content-wrap" key={tab}>
        {tab === "profile" && <ProfileTab user={user} refreshUser={fetchMe} pushNotif={pushNotif} />}
        {tab === "accounts" && <AccountsTab pushNotif={pushNotif} />}
        {tab === "security" && <SecurityTab pushNotif={pushNotif} />}
        {tab === "documents" && <DocumentsTab />}
        {tab === "membership" && <MembershipTab user={user} navigate={navigate} />}
        {tab === "aiprofile" && <AIProfileTab />}
      </div>
        </div>
      </div>
    </div>
  );
}

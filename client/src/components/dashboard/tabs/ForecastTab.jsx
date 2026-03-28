// ─── src/components/dashboard/tabs/ForecastTab.jsx ───────────
//
// FILE LOCATION: src/components/dashboard/tabs/ForecastTab.jsx
//
// Path map (relative to THIS file):
//   dashboardShared  →  ../dashboardShared          (one level up)
//   PortfolioContext →  ../../../context/PortfolioContext
// ─────────────────────────────────────────────────────────────

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid,
  LineChart, Line, BarChart, Bar, ReferenceLine, ReferenceDot,
} from "recharts";
import {
  TrendingUp, ChevronRight, ArrowUpRight, ArrowDownRight,
  BadgeDollarSign, Wallet, Gem, Building2, Car,
  X, PlusCircle, GraduationCap, Banknote, DollarSign, ChartLine, Baby, RotateCcw, ChevronDown, ChevronUp, Heart, TreePalm, Info, CalendarDays
} from "lucide-react";

// ── Shared (../dashboardShared — one level up from tabs/) ─────
import { C, CAT_COLORS, dedupToast } from "../dashboardShared";

// ── PortfolioContext (../../../context/PortfolioContext) ──────
import { usePortfolio } from "../../../context/PortfolioContext";
import { dashboardService } from "../../../services/dashboardService";

const DEFAULT_CUSTOM_DATA = {
  portfolioGrowth: 0.05,
  annualIncome: "",
  monthlyExpenses: "",
  liabilities: 0,
  birthDate: "",
  lifeExpectancy: 85,
  netWorthTarget: "",
  taxFilingStatus: "single",
  location: "US",
  dependents: 0,
};

function ForecastPage({ C, monthlyChart, apiTransactions, effectiveForecast, isMobile }) {
  const [forecastTab, setForecastTab] = useState("networth"); // "networth" | "cashflow" | "assets"
  const { assets = [] } = usePortfolio();
  const queryClient = useQueryClient();
  
  const eventTemplates = [
    { type: "home_purchase", label: "Buy a home", icon: Building2, details: { age: 35, amount: 400000, downPayment: 80000 } },
    { type: "home_sale", label: "Sell home", icon: Building2, details: { age: 55, amount: 500000 } },
    { type: "child", label: "Have a kid", icon: Baby, details: { age: 34, annualCost: 12000 } },
    { type: "college", label: "College savings", icon: GraduationCap, details: { age: 40, annualContribution: 6000 } },
    { type: "windfall", label: "Windfall event", icon: Banknote, details: { age: 45, amount: 50000 } },
    { type: "additional_income", label: "Additional income", icon: DollarSign, details: { age: 38, amount: 500 } },
    { type: "equity", label: "Equity", icon: ChartLine, details: { age: 36, amount: 25000 } },
    { type: "custom", label: "Custom event", icon: PlusCircle, details: { age: 35, note: "Custom event" } },
  ];

  const eventLabel = (type) => eventTemplates.find((t) => t.type === type)?.label || type;

  // Modal + draft state
  const [showModal, setShowModal] = useState(false);
  const [modalTab, setModalTab] = useState("events"); // "events" | "customize"
  const [draftEvents, setDraftEvents] = useState([]);
  const [draftCustomData, setDraftCustomData] = useState(DEFAULT_CUSTOM_DATA);
  const [collapsedEventIndexes, setCollapsedEventIndexes] = useState([]);
  const [activeMilestoneHint, setActiveMilestoneHint] = useState(null);

  const { data: customizationRes } = useQuery({
    queryKey: ["forecast-customizations"],
    queryFn: () => dashboardService.getForecastCustomizations().then((r) => r.data),
  });

  const { data: forecastRes } = useQuery({
    queryKey: ["forecast", "customized"],
    queryFn: () => dashboardService.getForecast({ useCustomizations: true }).then((r) => r.data),
  });

  const saveCustomizationsMutation = useMutation({
    mutationFn: (payload) => dashboardService.saveForecastCustomizations(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["forecast", "customized"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["forecast-customizations"] });
      dedupToast.success("Forecast settings saved");
      setShowModal(false);
    },
    onError: (err) => {
      dedupToast.error(err?.response?.data?.message || "Failed to save forecast settings");
    },
  });

  const resetCustomizationsMutation = useMutation({
    mutationFn: () => dashboardService.resetForecastCustomizations(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["forecast", "customized"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["forecast-customizations"] });
      dedupToast.success("Forecast settings reset");
    },
    onError: () => dedupToast.error("Failed to reset forecast settings"),
  });

  // ── Formatting helpers ─────────────────────────────────
  const fmt = (n) => {
    if (n == null) return "$0";
    const abs = Math.abs(n), sign = n < 0 ? "-" : "";
    if (abs >= 1_000_000_000) return `${sign}$${(abs / 1_000_000_000).toFixed(2)}B`;
    if (abs >= 1_000_000) return `${sign}$${(abs / 1_000_000).toFixed(1)}M`;
    if (abs >= 1_000)     return `${sign}$${(abs / 1_000).toFixed(1)}k`;
    return `${sign}$${Math.round(abs).toLocaleString("en-US")}`;
  };

  // ── Core data ──────────────────────────────────────────
  const sorted = [...(monthlyChart || [])].sort((a, b) => (a.month || "").localeCompare(b.month || ""));
  const recent3 = sorted.slice(-3);
  const weights = recent3.length === 3 ? [1, 2, 3] : recent3.length === 2 ? [1, 2] : [1];
  const wTotal  = weights.reduce((s, w) => s + w, 0);

  const activeForecast = forecastRes?.forecast || effectiveForecast;
  const predictedIncome  = activeForecast?.predictedIncome  ?? (recent3.length ? Math.round(recent3.reduce((s, m, i) => s + (m.income  || 0) * weights[i], 0) / wTotal) : 0);
  const predictedExpense = activeForecast?.predictedExpense ?? (recent3.length ? Math.round(recent3.reduce((s, m, i) => s + (m.expense || 0) * weights[i], 0) / wTotal) : 0);
  const monthlySavings   = predictedIncome - predictedExpense;
  const confidence       = activeForecast?.confidence ?? (sorted.length >= 3 ? "high" : sorted.length >= 2 ? "medium" : "low");

  // Keep current cash baseline aligned with Dashboard net worth view.
  // monthlyChart is server-aggregated and already drives Home net worth.
  const currentBalance = sorted.reduce((s, m) => s + (m.income || 0) - (m.expense || 0), 0);

  // Total assets
  const totalAssetsNow = assets.reduce((s, a) => s + (a.currentValue || 0), 0);

  // Net worth = assets + cash savings
  const currentNetWorth = totalAssetsNow + currentBalance;

  // Cash Flow Forecast = Current Balance + Predicted Income – Predicted Expenses
  const cashFlowForecast = currentBalance + predictedIncome - predictedExpense;

  const now = new Date();
  const AGE_START = 30;
  const AGE_END = 90;
  const customData = customizationRes?.customizations?.customData || {};

  const configuredBirthDate = customData.birthDate;
  const currentAge = (() => {
    const fallbackAge = 30;
    if (!configuredBirthDate) return fallbackAge;
    const birth = new Date(configuredBirthDate);
    if (Number.isNaN(birth.getTime())) return fallbackAge;
    let age = now.getFullYear() - birth.getFullYear();
    const monthDiff = now.getMonth() - birth.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < birth.getDate())) age -= 1;
    return Math.min(89, Math.max(18, age));
  })();

  const timelineBirthYear = (() => {
    if (!configuredBirthDate) return now.getFullYear() - currentAge;
    const birth = new Date(configuredBirthDate);
    return Number.isNaN(birth.getTime()) ? now.getFullYear() - currentAge : birth.getFullYear();
  })();

  const netWorthBase = currentNetWorth - (Number(customData.liabilities) || 0);
  let growthInput = Number(customData.portfolioGrowth);
  if (!Number.isFinite(growthInput)) growthInput = 0.05;
  // Accept both decimal (0.05) and percent-like (5) user input.
  if (Math.abs(growthInput) > 1) growthInput = growthInput / 100;
  const annualGrowthRate = Math.min(0.25, Math.max(-0.5, growthInput));
  const annualContribution = monthlySavings * 12;

  const netWorthAtAge = (age) => {
    const years = age - currentAge;
    if (Math.abs(annualGrowthRate) < 1e-9) {
      return Math.round(netWorthBase + (annualContribution * years));
    }

    const growthFactor = Math.pow(1 + annualGrowthRate, years);
    const annuityFactor = (growthFactor - 1) / annualGrowthRate;
    return Math.round((netWorthBase * growthFactor) + (annualContribution * annuityFactor));
  };

  // ── Net Worth projection data (Today -> Age 90) ───────
  const nwProjectionData = (() => {
    const out = [];
    for (let age = AGE_START; age <= AGE_END; age += 1) {
      out.push({
        age,
        label: age === AGE_START ? "Today" : `Age ${age}`,
        netWorth: netWorthAtAge(age),
      });
    }
    return out;
  })();

  const ageTicks = (() => {
    const ticks = [AGE_START];
    for (let age = 40; age <= AGE_END; age += 10) ticks.push(age);
    return ticks;
  })();

  const eventMilestones = (() => {
    const enabledEvents = (customizationRes?.customizations?.events || []).filter((e) => e?.enabled === true);
    const markers = [
      { age: 44, iconType: "info", title: "Info milestone", fromUser: false },
      { age: 52, iconType: "heart", title: "Health milestone", fromUser: false },
      { age: 67, iconType: "retirement", title: "Retirement milestone", fromUser: false },
    ];

    enabledEvents.forEach((event) => {
      let age = null;
      if (Number.isFinite(Number(event?.details?.age))) {
        age = Number(event.details.age);
      } else if (event?.type === "retirement") {
        age = Number(event?.details?.age) || 67;
      } else if (event?.details?.month && /^\d{4}-\d{2}$/.test(event.details.month)) {
        const y = Number(event.details.month.slice(0, 4));
        age = y - timelineBirthYear;
      }

      if (!Number.isFinite(age)) return;
      if (age < AGE_START || age > AGE_END) return;

      const iconType = event.type === "retirement"
        ? "retirement"
        : event.type === "child"
        ? "heart"
        : "info";

      markers.push({ age: Math.round(age), iconType, title: eventLabel(event.type), fromUser: true });
    });

    return markers.map((m, i) => ({
      ...m,
      id: `${m.iconType}-${m.age}-${i}`,
      netWorth: netWorthAtAge(m.age),
      year: timelineBirthYear + m.age,
    }));
  })();

  // ── Cash Flow projection data ─────────────────────────
  const cfProjectionData = (() => {
    const startAge = currentAge;
    const out = [
      {
        age: startAge,
        label: "Today",
        balance: Math.round(currentBalance),
        milestone: true,
        milestoneLabel: "Today",
        income: predictedIncome,
        expense: predictedExpense,
      },
    ];

    for (let age = startAge + 1; age <= 90; age += 1) {
      const yearsAhead = age - startAge;
      const projectedBalance = Math.round(currentBalance + (monthlySavings * 12 * yearsAhead));
      const isMilestone = age % 5 === 0 || age === 90;

      out.push({
        age,
        label: `Age ${age}`,
        balance: projectedBalance,
        milestone: isMilestone,
        milestoneLabel: isMilestone ? `Age ${age}` : null,
        income: predictedIncome,
        expense: predictedExpense,
      });
    }

    return out;
  })();

  // ── Future values ─────────────────────────────────────
  // 12-month forecast should be 1 year ahead, not 12 years.
  const futureNW12  = netWorthAtAge(Math.min(AGE_END, currentAge + 1));
  const futureCF12  = Math.round(currentBalance + (monthlySavings * 12));
  const nwGain      = futureNW12 - currentNetWorth;
  const cfGain      = futureCF12 - currentBalance;
  const nwGainPct   = Math.abs(currentNetWorth) > 0
    ? ((nwGain / Math.abs(currentNetWorth)) * 100)
    : null;
  const minNW = Math.min(...nwProjectionData.map((p) => p.netWorth));
  const maxNW = Math.max(...nwProjectionData.map((p) => p.netWorth));
  const showDebtBaseline = minNW < 0 && maxNW > 0;

  const confColor = confidence === "high" ? "#10b981" : confidence === "medium" ? C.gold : C.muted;
  const confBg    = confidence === "high" ? "rgba(16, 185, 129, 0.1)" : confidence === "medium" ? "rgba(217, 119, 6, 0.1)" : C.border;

  const noData = sorted.length < 1;

  const closeSettingsModal = () => {
    setShowModal(false);
    setCollapsedEventIndexes([]);
  };

  // Custom dot renderer — only show dot on hovered point
  const openSettingsModal = () => {
    const customization = customizationRes?.customizations;
    const nextEvents = Array.isArray(customization?.events) ? customization.events : [];
    setDraftEvents(nextEvents);
    setCollapsedEventIndexes(nextEvents.map((_, idx) => idx));
    setDraftCustomData({
      ...DEFAULT_CUSTOM_DATA,
      ...(customization?.customData || {}),
      birthDate: customization?.customData?.birthDate
        ? new Date(customization.customData.birthDate).toISOString().slice(0, 10)
        : "",
    });
    setShowModal(true);
  };

  // ── Asset table ───────────────────────────────────────
  const assetTypeLabel = { Stock: "Stocks", Crypto: "Crypto", Cash: "Cash", Bond: "Bonds", "Real Estate": "Real Estate", Other: "Other" };
  const growthRates    = { Stock: 0.007, Crypto: 0.01, Cash: 0.0003, Bond: 0.003, "Real Estate": 0.004, Other: 0.002 };

  const assetGroups = (() => {
    const map = {};
    assets.forEach(a => {
      const k = a.assetType || a.type || "Other";
      if (!map[k]) map[k] = { key: k, label: assetTypeLabel[k] || k, total: 0 };
      map[k].total += a.currentValue || 0;
    });
    return Object.values(map).sort((a, b) => b.total - a.total);
  })();

  const projCols = Array.from({ length: 7 }, (_, i) => {
    if (i === 0) return "Today";
    const d = new Date(now.getFullYear(), now.getMonth() + i * 2, 1);
    return d.toLocaleDateString("en-US", { month: "short", year: "2-digit" });
  });

  const assetProjections = assetGroups.map(g => {
    const rate = growthRates[g.key] || 0.002;
    const vals = Array.from({ length: 7 }, (_, i) => Math.round(g.total * Math.pow(1 + rate, i * 2)));
    return { label: g.label, vals };
  });
  const totalAssetVals = Array.from({ length: 7 }, (_, i) => assetProjections.reduce((s, g) => s + g.vals[i], 0));

  // ── Category spending breakdown ───────────────────────
  const catTotals = {};
  (apiTransactions || []).forEach(t => {
    if (t.type !== "expense") return;
    catTotals[t.category || "Other"] = (catTotals[t.category || "Other"] || 0) + Math.abs(t.amount || 0);
  });
  const totalSpentAll = Object.values(catTotals).reduce((s, v) => s + v, 0) || 1;
  const catBreakdown = Object.entries(catTotals).sort((a, b) => b[1] - a[1]).slice(0, 5)
    .map(([cat, amt]) => ({ cat, projected: Math.round((amt / totalSpentAll) * predictedExpense) }));

  // ── Shared chart props ─────────────────────────────────
  const chartHeight = isMobile ? 220 : 320;

  const isValidEventMonth = (month) => {
    if (!month) return true;
    return /^\d{4}-\d{2}$/.test(String(month));
  };

  const validateEventFields = (event) => {
    if (!event?.enabled) return null;

    const details = event?.details || {};
    const hasValidNumber = (v) => Number.isFinite(Number(v)) && Number(v) >= 0;

    if (!isValidEventMonth(details.month)) {
      return `${eventLabel(event.type)} has an invalid month format.`;
    }

    if (event.type === "retirement") {
      if (Number.isFinite(Number(details.age))) {
        const age = Number(details.age);
        if (age < AGE_START || age > AGE_END) {
          return `Retirement age must be between ${AGE_START} and ${AGE_END}.`;
        }
      }
      return null;
    }

    const age = Number(details.age);
    if (!Number.isFinite(age) || age < AGE_START || age > AGE_END) {
      return `${eventLabel(event.type)} requires age between ${AGE_START} and ${AGE_END}.`;
    }

    const requiredByType = {
      home_purchase: ["amount", "downPayment"],
      home_sale: ["amount"],
      additional_income: ["amount"],
      windfall: ["amount"],
      equity: ["amount"],
      child: ["annualCost"],
      college: ["annualContribution"],
    };

    const required = requiredByType[event.type] || [];
    for (const field of required) {
      if (!hasValidNumber(details[field])) {
        return `${eventLabel(event.type)} requires a valid ${field}.`;
      }
    }

    if (event.type === "custom") {
      const title = String(details.title || "").trim();
      const note = String(details.note || "").trim();
      if (!title && !note) {
        return "Custom event requires a title or notes.";
      }
    }

    return null;
  };

  const handleSaveSettings = () => {
    const firstValidationError = draftEvents
      .map((event) => validateEventFields(event))
      .find(Boolean);

    if (firstValidationError) {
      dedupToast.error(firstValidationError);
      return;
    }

    const sanitizedEvents = draftEvents.map((e) => ({
      type: e.type,
      enabled: !!e.enabled,
      details: {
        ...(e.details || {}),
        age: Number.isFinite(Number(e?.details?.age)) ? Number(e.details.age) : undefined,
      },
    }));

    const customData = {
      ...draftCustomData,
      portfolioGrowth: Number(draftCustomData.portfolioGrowth) || 0,
      annualIncome: draftCustomData.annualIncome === "" ? null : Number(draftCustomData.annualIncome),
      monthlyExpenses: draftCustomData.monthlyExpenses === "" ? null : Number(draftCustomData.monthlyExpenses),
      liabilities: Number(draftCustomData.liabilities) || 0,
      lifeExpectancy: Number(draftCustomData.lifeExpectancy) || 85,
      netWorthTarget: draftCustomData.netWorthTarget === "" ? null : Number(draftCustomData.netWorthTarget),
      dependents: Number(draftCustomData.dependents) || 0,
      birthDate: draftCustomData.birthDate || null,
    };

    saveCustomizationsMutation.mutate({ events: sanitizedEvents, customData });
  };

  const addEvent = (tpl) => {
    setDraftEvents((prev) => [
      ...prev,
      { type: tpl.type, enabled: true, details: { ...tpl.details } },
    ]);
    setCollapsedEventIndexes((prev) => prev.filter((i) => i >= 0));
  };

  const updateEventDetail = (index, key, value) => {
    setDraftEvents((prev) => prev.map((event, i) => {
      if (i !== index) return event;
      return {
        ...event,
        details: {
          ...(event.details || {}),
          [key]: value,
        },
      };
    }));
  };

  const toggleEventCollapsed = (index) => {
    setCollapsedEventIndexes((prev) => (
      prev.includes(index)
        ? prev.filter((i) => i !== index)
        : [...prev, index]
    ));
  };

  const removeDraftEvent = (index) => {
    setDraftEvents((prev) => prev.filter((_, i) => i !== index));
    setCollapsedEventIndexes((prev) => (
      prev
        .filter((i) => i !== index)
        .map((i) => (i > index ? i - 1 : i))
    ));
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>

      {/* ── Tab row ───────────────────────────────────────── */}
      <div style={{ display: "flex", gap: 2, marginBottom: 20, borderBottom: `1px solid ${C.border}`, paddingBottom: 0, overflowX: "auto", WebkitOverflowScrolling: "touch" }}>
        {[
          { id: "networth",  label: "Net Worth"  },
          { id: "cashflow",  label: "Cash Flow"  },
          { id: "assets",    label: "Assets & Liabilities" },
        ].map(t => (
          <button key={t.id} type="button" onClick={() => setForecastTab(t.id)}
            style={{
              padding: "10px 20px", border: "none", cursor: "pointer", fontFamily: "inherit",
              fontSize: 13.5, fontWeight: forecastTab === t.id ? 600 : 400,
              background: "transparent",
              color: forecastTab === t.id ? C.text : C.muted,
              borderBottom: forecastTab === t.id ? `2px solid ${C.text}` : "2px solid transparent",
              marginBottom: -1, transition: "all 0.15s",
            }}
          >{t.label}</button>
        ))}

        {/* Confidence badge — right side */}
        <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 6, padding: "4px 12px", borderRadius: 20, background: confBg, border: `1px solid ${confColor}30`, alignSelf: "center", marginBottom: 4 }}>
          <div style={{ width: 6, height: 6, borderRadius: "50%", background: confColor }} />
          <span style={{ fontSize: 10.5, fontWeight: 700, color: confColor, textTransform: "uppercase", letterSpacing: "0.06em" }}>
            {confidence} confidence
          </span>
          <span style={{ fontSize: 10, color: C.muted }}>· {sorted.length} month{sorted.length !== 1 ? "s" : ""} of data</span>
        </div>
      </div>

      {noData ? (
        <div style={{ background: C.white, border: `1px solid ${C.border}`, borderRadius: 16, padding: "64px 24px", textAlign: "center" }}>
          <TrendingUp size={36} style={{ color: C.muted, marginBottom: 14 }} />
          <div style={{ fontSize: 16, fontWeight: 600, color: C.text, marginBottom: 8 }}>No data yet</div>
          <div style={{ fontSize: 13, color: C.muted }}>Add transactions to generate your financial forecast.</div>
        </div>
      ) : (
        <>
          {/* ════════════════════════════════════════════════
              NET WORTH TAB
          ════════════════════════════════════════════════ */}
          {forecastTab === "networth" && (
            <div style={{ background: C.white, border: `1px solid ${C.border}`, borderRadius: 16, overflow: "hidden" }}>

              <div style={{ display: "flex", justifyContent: "flex-end", padding: "14px 16px 0" }}>
                <button
                  type="button"
                  onClick={openSettingsModal}
                  style={{
                    padding: "7px 12px",
                    background: C.white,
                    border: `1px solid ${C.border}`,
                    borderRadius: 9,
                    fontSize: 11.5,
                    color: C.text,
                    fontWeight: 600,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  <PlusCircle size={13} />
                  Add Events / Customize
                </button>
              </div>

              {/* Value row — Professional wealth summary */}
              <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", padding: isMobile ? "20px 16px 0" : "28px 32px 0", flexWrap: "wrap", gap: 16 }}>
                <div>
                  <div style={{ fontSize: 11, color: C.muted, marginBottom: 6 }}>Current net worth</div>
                  <div style={{ fontSize: isMobile ? 26 : 36, fontWeight: 700, letterSpacing: "-0.8px", color: currentNetWorth < 0 ? C.red : C.text, fontFamily: "Inter, sans-serif" }}>
                    {fmt(currentNetWorth)}
                  </div>
                  {currentNetWorth < 0 && (
                    <div style={{ fontSize: 11, color: "#dc2626", marginTop: 4, fontWeight: 600 }}>
                      In debt
                    </div>
                  )}
                </div>
                <div style={{ textAlign: isMobile ? "left" : "right" }}>
                  <div style={{ fontSize: 11, color: C.muted, marginBottom: 6 }}>Forecast net worth in 12 months</div>
                  <div style={{ fontSize: isMobile ? 26 : 36, fontWeight: 700, letterSpacing: "-0.8px", color: C.text }}>
                    {fmt(futureNW12)}
                  </div>
                  {nwGain !== 0 && (
                    <div style={{ fontSize: 13, fontWeight: 600, color: nwGain >= 0 ? "#16a34a" : C.red, marginTop: 4 }}>
                      {nwGain >= 0 ? "+" : ""}{fmt(nwGain)}
                      {nwGainPct != null ? ` (${nwGain >= 0 ? "+" : ""}${nwGainPct.toFixed(1)}%)` : ""}
                    </div>
                  )}
                </div>
              </div>

              {/* Full-width chart */}
              <div style={{ padding: isMobile ? "12px 0 0" : "20px 0 0", position: "relative" }}>
                <ResponsiveContainer width="100%" height={chartHeight}>
                  <LineChart data={nwProjectionData} margin={{ top: 10, right: isMobile ? 10 : 24, bottom: 0, left: isMobile ? 10 : 24 }}>
                    <CartesianGrid stroke={C.border} strokeDasharray="2 6" vertical={true} horizontal={true} />
                    <XAxis
                      dataKey="age"
                      type="number"
                      domain={[AGE_START, AGE_END]}
                      ticks={ageTicks}
                      tickFormatter={(v) => (v === AGE_START ? "Today" : `Age ${v}`)}
                      tick={{ fontSize: 10, fill: "#94a3b8", fontFamily: "Inter,sans-serif" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis orientation="right" axisLine={false} tickLine={false} width={isMobile ? 50 : 70}
                      tickFormatter={v => { const a = Math.abs(v); if (a >= 1e9) return `${v<0?"-":""}$${(a/1e9).toFixed(1)}B`; if (a >= 1e6) return `${v<0?"-":""}$${(a/1e6).toFixed(1)}M`; if (a >= 1e3) return `${v<0?"-":""}$${Math.round(a/1e3)}k`; return `$${v}`; }}
                      tick={{ fontSize: 10, fill: C.muted, fontFamily: "Inter,sans-serif" }}
                    />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload?.length) return null;
                        const d = payload[0]?.payload;
                        return (
                          <div style={{ background: C.white, border: `1px solid ${C.border}`, borderRadius: 12, padding: "12px 16px", boxShadow: "0 8px 32px rgba(0,0,0,0.12)", fontSize: 12, minWidth: 160 }}>
                            <div style={{ fontWeight: 700, color: C.text, marginBottom: 8, fontSize: 13 }}>{d?.label}</div>
                            <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
                              <DollarSign size={12} style={{ color: "#2563eb" }} />
                              <span style={{ color: C.muted }}>Net worth:</span>
                              <span style={{ fontWeight: 700, color: C.text }}>{fmt(d?.netWorth)}</span>
                            </div>
                            <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 10, color: C.muted, marginTop: 6, padding: "4px 8px", background: C.bg, borderRadius: 6 }}>
                              <CalendarDays size={12} />
                              <span>Age: {d?.age} in {timelineBirthYear + (d?.age || 0)}</span>
                            </div>
                          </div>
                        );
                      }}
                    />
                    {showDebtBaseline && <ReferenceLine y={0} stroke={C.red} strokeWidth={1.8} />}
                    {eventMilestones.map((m) => (
                      <ReferenceLine
                        key={`${m.id}-line`}
                        x={m.age}
                        stroke={C.muted}
                        strokeWidth={1.1}
                        strokeDasharray="3 4"
                      />
                    ))}
                    <Line
                      type="monotone"
                      dataKey="netWorth"
                      stroke={C.indigo}
                      strokeWidth={2.5}
                      strokeDasharray="8 6"
                      dot={false}
                      activeDot={{ r: 5, fill: C.indigo, stroke: C.white, strokeWidth: 2 }}
                    />
                    {eventMilestones.map((m) => {
                      const icon = m.iconType === "retirement"
                        ? <TreePalm size={12} style={{ color: C.text }} />
                        : m.iconType === "heart"
                        ? <Heart size={12} style={{ color: C.text }} />
                        : <Info size={12} style={{ color: C.text }} />;
                      return (
                        <ReferenceDot
                          key={m.id}
                          x={m.age}
                          y={m.netWorth}
                          r={0}
                          isFront={true}
                          shape={({ cx, cy }) => (
                            <g
                              transform={`translate(${cx - 9}, ${cy - 9})`}
                              onMouseEnter={() => setActiveMilestoneHint({ ...m, cx, cy, pinned: false })}
                              onMouseLeave={() => setActiveMilestoneHint((prev) => (prev?.id === m.id && !prev?.pinned ? null : prev))}
                              onClick={() => setActiveMilestoneHint((prev) => (prev?.id === m.id && prev?.pinned ? null : { ...m, cx, cy, pinned: true }))}
                              style={{ cursor: "pointer" }}
                            >
                              <circle cx="9" cy="9" r="9" fill={C.bg} stroke={C.text} strokeWidth="1.2" />
                              <g transform="translate(3,3)">{icon}</g>
                            </g>
                          )}
                        />
                      );
                    })}
                  </LineChart>
                </ResponsiveContainer>

                {activeMilestoneHint && (
                  <div
                    style={{
                      position: "absolute",
                      left: Math.max(8, (activeMilestoneHint.cx || 0) + 14),
                      top: Math.max(8, (activeMilestoneHint.cy || 0) - 18),
                      background: C.white,
                      border: `1px solid ${C.border}`,
                      borderRadius: 10,
                      padding: "8px 10px",
                      boxShadow: "0 8px 24px rgba(0,0,0,0.12)",
                      minWidth: 170,
                      zIndex: 5,
                    }}
                  >
                    <div style={{ fontSize: 11, fontWeight: 700, color: C.text, marginBottom: 4 }}>
                      {activeMilestoneHint.title}
                    </div>
                    <div style={{ fontSize: 11, color: C.sub, marginBottom: 2 }}>Age {activeMilestoneHint.age} · Year {activeMilestoneHint.year}</div>
                    <div style={{ fontSize: 11, color: C.sub }}>Projected Net Worth: <span style={{ fontWeight: 700, color: C.text }}>{fmt(activeMilestoneHint.netWorth)}</span></div>
                  </div>
                )}

                {/* Legend */}
                <div style={{ display: "flex", gap: 16, justifyContent: isMobile ? "flex-start" : "flex-end", flexWrap: "wrap", padding: isMobile ? "8px 14px 16px" : "8px 24px 16px", borderTop: `1px solid ${C.border}` }}>
                  {[{ color: C.indigo, label: "Net Worth Projection", dashed: true }, ...(showDebtBaseline ? [{ color: C.red, label: "Debt Baseline", dashed: false }] : []), { color: C.text, label: "Life Story Events", dashed: false }].map(l => (
                    <div key={l.label} style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      <svg width={22} height={10}>
                        {l.dashed
                          ? <line x1="0" y1="5" x2="22" y2="5" stroke={l.color} strokeWidth={2} strokeDasharray="8 6" />
                          : l.label === "Debt Baseline"
                          ? <line x1="0" y1="5" x2="22" y2="5" stroke={l.color} strokeWidth={2} />
                          : <circle cx="11" cy="5" r="3" fill={l.color} />}
                      </svg>
                      <span style={{ fontSize: 11, color: C.sub }}>{l.label}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Summary bar — Origin style */}
              <div style={{ borderTop: `1px solid ${C.border}`, padding: isMobile ? "14px 14px" : "16px 32px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, background: C.bg, flexWrap: "wrap" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, flex: 1, minWidth: 0 }}>
                  <div style={{ width: 28, height: 28, borderRadius: 8, background: C.greenBg, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                    <TrendingUp size={13} style={{ color: C.greenMid }} />
                  </div>
                  <div>
                    <div style={{ fontSize: 11, fontWeight: 700, color: C.muted, textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: 3 }}>SUMMARY</div>
                    <div style={{ fontSize: 12.5, color: C.sub, lineHeight: 1.55 }}>
                      {monthlySavings >= 0
                        ? `Saving ${fmt(monthlySavings)}/month. At this rate your net worth grows from ${fmt(currentNetWorth)} to ${fmt(futureNW12)} in 12 months — a gain of ${fmt(nwGain)}.`
                        : `Spending ${fmt(Math.abs(monthlySavings))}/month more than earned. Reducing expenses will reverse the net worth decline.`}
                    </div>
                  </div>
                </div>
                <ChevronRight size={16} style={{ color: C.muted, flexShrink: 0 }} />
              </div>
            </div>
          )}

          {/* ════════════════════════════════════════════════
              CASH FLOW TAB
          ════════════════════════════════════════════════ */}
          {forecastTab === "cashflow" && (
            <div style={{ background: C.white, border: `1px solid ${C.border}`, borderRadius: 16, overflow: "hidden" }}>

              <div style={{ display: "flex", justifyContent: "flex-end", padding: "14px 16px 0" }}>
                <button
                  type="button"
                  onClick={openSettingsModal}
                  style={{
                    padding: "7px 12px",
                    background: C.white,
                    border: `1px solid ${C.border}`,
                    borderRadius: 9,
                    fontSize: 11.5,
                    color: C.text,
                    fontWeight: 600,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  <PlusCircle size={13} />
                  Add Events / Customize
                </button>
              </div>

              {/* Value row */}
              <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", padding: isMobile ? "20px 16px 0" : "28px 32px 0", flexWrap: "wrap", gap: 16 }}>
                <div>
                  <div style={{ fontSize: 11, color: C.muted, marginBottom: 6 }}>Current cash balance</div>
                  <div style={{ fontSize: isMobile ? 26 : 36, fontWeight: 700, letterSpacing: "-0.8px", color: currentBalance < 0 ? C.red : C.text }}>
                    {fmt(currentBalance)}
                  </div>
                </div>
                <div style={{ textAlign: isMobile ? "left" : "right" }}>
                  <div style={{ fontSize: 11, color: C.muted, marginBottom: 6 }}>Forecasted in 12 months</div>
                  <div style={{ fontSize: isMobile ? 26 : 36, fontWeight: 700, letterSpacing: "-0.8px", color: futureCF12 < 0 ? C.red : C.text }}>
                    {fmt(futureCF12)}
                  </div>
                  {cfGain !== 0 && (
                    <div style={{ fontSize: 13, fontWeight: 600, color: cfGain >= 0 ? C.greenMid : C.red, marginTop: 4 }}>
                      {cfGain >= 0 ? "+" : ""}{fmt(cfGain)} over 12 months
                    </div>
                  )}
                </div>
              </div>

              {/* Formula strip */}
              <div style={{ margin: isMobile ? "16px 14px 0" : "16px 32px 0", padding: "10px 16px", background: C.greenBg, border: `1px solid ${C.border}`, borderRadius: 10, display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <TrendingUp size={13} style={{ color: C.greenMid, flexShrink: 0 }} />
                <span style={{ fontSize: 11.5, color: C.text, lineHeight: 1.5 }}>
                  Cash Flow Forecast = Current Balance ({fmt(currentBalance)}) + Predicted Income ({fmt(predictedIncome)}) − Predicted Expenses ({fmt(predictedExpense)}) = <strong>{fmt(cashFlowForecast)}</strong>
                </span>
              </div>

              {/* Full-width chart */}
              <div style={{ padding: "20px 0 0" }}>
                <ResponsiveContainer width="100%" height={chartHeight}>
                  <LineChart data={cfProjectionData} margin={{ top: 10, right: isMobile ? 10 : 24, bottom: 0, left: isMobile ? 10 : 24 }}>
                    <CartesianGrid stroke={C.border} strokeDasharray="2 6" vertical={true} horizontal={true} />
                    <XAxis
                      dataKey="age"
                      type="number"
                      domain={[currentAge, 90]}
                      ticks={ageTicks}
                      tickFormatter={(v) => (v === currentAge ? "Today" : `Age ${v}`)}
                      tick={{ fontSize: 10, fill: "#94a3b8", fontFamily: "Inter,sans-serif" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis orientation="right" axisLine={false} tickLine={false} width={isMobile ? 50 : 70}
                      tickFormatter={v => { const a = Math.abs(v); if (a >= 1e6) return `${v<0?"-":""}$${(a/1e6).toFixed(1)}M`; if (a >= 1e3) return `${v<0?"-":""}$${Math.round(a/1e3)}k`; return `$${v}`; }}
                      tick={{ fontSize: 10, fill: C.muted }}
                    />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload?.length) return null;
                        const d = payload[0]?.payload;
                        return (
                          <div style={{ background: C.white, border: `1px solid ${C.border}`, borderRadius: 12, padding: "12px 16px", boxShadow: "0 8px 32px rgba(0,0,0,0.12)", fontSize: 12, minWidth: 170 }}>
                            <div style={{ fontWeight: 700, color: C.text, marginBottom: 8 }}>{d?.label}</div>
                            <div style={{ color: C.muted, marginBottom: 3 }}>Cash Balance: <span style={{ fontWeight: 700, color: C.text }}>{fmt(d?.balance)}</span></div>
                            {d && <div style={{ color: C.greenMid }}>Income: {fmt(d.income)}</div>}
                            {d && <div style={{ color: C.red }}>Expenses: {fmt(d.expense)}</div>}
                            {d?.milestone && <div style={{ fontSize: 10, color: C.muted, marginTop: 6, padding: "3px 8px", background: "#eff6ff", borderRadius: 6 }}>Milestone · {d?.milestoneLabel}</div>}
                          </div>
                        );
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="balance"
                      stroke={C.indigo}
                      strokeWidth={2.5}
                      strokeDasharray="8 6"
                      dot={({ cx, cy, payload }) => {
                        if (!payload?.milestone) return null;
                        return <circle cx={cx} cy={cy} r={4} fill={C.indigo} stroke={C.white} strokeWidth={2} />;
                      }}
                      activeDot={{ r: 5, fill: C.indigo, stroke: C.white, strokeWidth: 2 }}
                    />
                  </LineChart>
                </ResponsiveContainer>

                {/* Legend */}
                <div style={{ display: "flex", gap: 20, justifyContent: "flex-end", padding: "8px 24px 16px", borderTop: `1px solid ${C.border}` }}>
                  {[{ color: C.indigo, label: "Cash Flow Projection", dashed: true }, { color: C.indigo, label: "Milestones", dashed: false }].map(l => (
                    <div key={l.label} style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      <svg width={22} height={l.dashed ? 3 : 10}>
                        {l.dashed
                          ? <line x1="0" y1="1.5" x2="22" y2="1.5" stroke={l.color} strokeWidth={2} strokeDasharray="8 6" />
                          : <circle cx="11" cy="5" r="3" fill={l.color} />}
                      </svg>
                      <span style={{ fontSize: 11, color: C.sub }}>{l.label}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Bottom two-col: monthly bar + category breakdown */}
              <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr", gap: 0, borderTop: `1px solid ${C.border}` }}>
                {/* Monthly income vs expense */}
                <div style={{ padding: "20px 24px", borderRight: isMobile ? "none" : `1px solid ${C.border}`, borderBottom: isMobile ? `1px solid ${C.border}` : "none" }}>
                  <div style={{ fontSize: 10, fontWeight: 700, color: C.muted, textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 14 }}>Monthly Avg (Last 3 Months)</div>
                  {recent3.length === 0 ? (
                    <div style={{ color: C.muted, fontSize: 12 }}>Not enough data</div>
                  ) : (
                    <ResponsiveContainer width="100%" height={140}>
                      <BarChart data={recent3.map(m => {
                        const [y, mo] = (m.month || "").split("-").map(Number);
                        return { label: (y && mo) ? new Date(y, mo - 1, 1).toLocaleDateString("en-US", { month: "short" }) : m.month, income: m.income || 0, expense: m.expense || 0 };
                      })} margin={{ top: 0, right: 0, bottom: 0, left: 0 }}>
                        <XAxis dataKey="label" tick={{ fontSize: 10, fill: C.muted }} axisLine={false} tickLine={false} />
                        <CartesianGrid vertical={false} stroke={C.border} strokeDasharray="3 3" />
                        <Tooltip content={({ active, payload }) => {
                          if (!active || !payload?.length) return null;
                          return (
                            <div style={{ background: C.white, border: `1px solid ${C.border}`, borderRadius: 8, padding: "8px 12px", fontSize: 11 }}>
                              {payload.map((p, i) => <div key={i} style={{ color: p.fill, fontWeight: 600 }}>{p.name}: {fmt(p.value)}</div>)}
                            </div>
                          );
                        }} />
                        <Bar dataKey="income"  name="Income"  fill={C.greenMid} radius={[4, 4, 0, 0]} maxBarSize={40} />
                        <Bar dataKey="expense" name="Expense" fill={C.red}      radius={[4, 4, 0, 0]} maxBarSize={40} />
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </div>

                {/* Predicted expense by category */}
                <div style={{ padding: "20px 24px" }}>
                  <div style={{ fontSize: 10, fontWeight: 700, color: C.muted, textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 14 }}>Predicted Next Month — by Category</div>
                  {catBreakdown.length === 0 ? (
                    <div style={{ color: C.muted, fontSize: 12 }}>No expense data yet</div>
                  ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                      {catBreakdown.map((c, i) => {
                        const pct = predictedExpense > 0 ? Math.round((c.projected / predictedExpense) * 100) : 0;
                        return (
                          <div key={c.cat}>
                            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                              <span style={{ fontSize: 12, color: C.text, fontWeight: 500 }}>{c.cat}</span>
                              <span style={{ fontSize: 12, color: C.muted }}>{fmt(c.projected)} <span style={{ fontSize: 10 }}>({pct}%)</span></span>
                            </div>
                            <div style={{ height: 4, background: C.border2, borderRadius: 99, overflow: "hidden" }}>
                              <div style={{ width: `${pct}%`, height: "100%", background: CAT_COLORS[i % CAT_COLORS.length], borderRadius: 99, transition: "width 0.6s ease" }} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Summary bar */}
              <div style={{ borderTop: `1px solid ${C.border}`, padding: "16px 32px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, background: C.bg }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, flex: 1, minWidth: 0 }}>
                  <div style={{ width: 28, height: 28, borderRadius: 8, background: C.greenBg, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                    <TrendingUp size={13} style={{ color: C.greenMid }} />
                  </div>
                  <div>
                    <div style={{ fontSize: 11, fontWeight: 700, color: C.muted, textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: 3 }}>SUMMARY</div>
                    <div style={{ fontSize: 12.5, color: C.sub, lineHeight: 1.55 }}>
                      {monthlySavings >= 0
                        ? `Predicted to save ${fmt(monthlySavings)}/month. Cash balance grows from ${fmt(currentBalance)} to ${fmt(futureCF12)} over 12 months.`
                        : `Spending ${fmt(Math.abs(monthlySavings))}/month more than earning. Cash balance projected to fall to ${fmt(futureCF12)} in 12 months.`}
                    </div>
                  </div>
                </div>
                <ChevronRight size={16} style={{ color: C.muted, flexShrink: 0 }} />
              </div>
            </div>
          )}

          {/* ════════════════════════════════════════════════
              ASSETS & LIABILITIES TAB
          ════════════════════════════════════════════════ */}
          {forecastTab === "assets" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div style={{ display: "flex", justifyContent: "flex-end" }}>
                <button
                  type="button"
                  onClick={openSettingsModal}
                  style={{
                    padding: "7px 12px",
                    background: C.white,
                    border: `1px solid ${C.border}`,
                    borderRadius: 9,
                    fontSize: 11.5,
                    color: C.text,
                    fontWeight: 600,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  <PlusCircle size={13} />
                  Add Events / Customize
                </button>
              </div>

              {assets.length === 0 ? (
                <div style={{ background: C.white, border: `1px solid ${C.border}`, borderRadius: 16, padding: "64px 24px", textAlign: "center" }}>
                  <TrendingUp size={32} style={{ color: C.muted, marginBottom: 12 }} />
                  <div style={{ fontSize: 15, fontWeight: 600, color: C.text, marginBottom: 6 }}>No assets tracked yet</div>
                  <div style={{ fontSize: 12, color: C.muted }}>Add assets in the Assets tab to see your 12-month projection table.</div>
                </div>
              ) : (
                <>
                  {/* Scrollable projection table */}
                  <div style={{ background: C.white, border: `1px solid ${C.border}`, borderRadius: 16, overflow: "hidden" }}>
                    <div style={{ padding: "14px 20px 10px", borderBottom: `1px solid ${C.border2}`, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                      <div style={{ fontSize: 10, fontWeight: 700, color: C.muted, textTransform: "uppercase", letterSpacing: "0.09em" }}>ASSETS AND LIABILITIES FORECAST</div>
                    </div>
                    <div style={{ overflowX: "auto", WebkitOverflowScrolling: "touch" }}>
                      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5, minWidth: 680 }}>
                        <thead>
                          <tr style={{ borderBottom: `1px solid ${C.border2}` }}>
                            <th style={{ textAlign: "left", padding: "10px 20px", fontWeight: 500, color: C.sub, fontSize: 11, position: "sticky", left: 0, background: C.white, zIndex: 2, minWidth: 130 }}>Type</th>
                            {projCols.map((col, i) => (
                              <th key={i} style={{ textAlign: "right", padding: "10px 16px", fontWeight: 600, color: i === 0 ? C.text : C.muted, fontSize: 11, whiteSpace: "nowrap", minWidth: 110 }}>{col}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {/* Assets header row */}
                          <tr style={{ background: C.bg, borderBottom: `1px solid ${C.border2}` }}>
                            <td style={{ padding: "12px 20px", fontWeight: 700, color: C.text, fontSize: 13, position: "sticky", left: 0, background: C.bg, zIndex: 1 }}>
                              ↑ Assets
                            </td>
                            {totalAssetVals.map((v, i) => (
                              <td key={i} style={{ textAlign: "right", padding: "12px 16px", fontWeight: 700, color: C.greenMid }}>
                                {fmt(v)}
                                {i > 0 && <span style={{ marginLeft: 3, fontSize: 10 }}>↗</span>}
                              </td>
                            ))}
                          </tr>

                          {/* Individual asset rows */}
                          {assetProjections.map(row => (
                            <tr key={row.label} style={{ borderBottom: `1px solid ${C.border2}` }}>
                              <td style={{ padding: "11px 20px 11px 32px", color: C.sub, position: "sticky", left: 0, background: C.white, zIndex: 1 }}>{row.label}</td>
                              {row.vals.map((v, i) => (
                                <td key={i} style={{ textAlign: "right", padding: "11px 16px", color: C.text }}>
                                  {fmt(v)}
                                  {i > 0 && v > row.vals[i - 1] && <span style={{ marginLeft: 3, fontSize: 10, color: C.greenMid }}>↗</span>}
                                  {i > 0 && v < row.vals[i - 1] && <span style={{ marginLeft: 3, fontSize: 10, color: C.red }}>↘</span>}
                                </td>
                              ))}
                            </tr>
                          ))}

                          {/* Projected savings row */}
                          <tr style={{ background: C.goldBg, borderTop: `2px solid ${C.border}` }}>
                            <td style={{ padding: "11px 20px 11px 32px", color: C.gold, fontWeight: 600, position: "sticky", left: 0, background: C.goldBg, zIndex: 1 }}>Savings (projected)</td>
                            {projCols.map((_, i) => {
                              const v = Math.max(0, monthlySavings * i * 2);
                              return (
                                <td key={i} style={{ textAlign: "right", padding: "11px 16px", color: C.gold, fontWeight: 600 }}>
                                  {i === 0 ? "—" : fmt(v)}
                                  {i > 0 && monthlySavings > 0 && <span style={{ marginLeft: 3, fontSize: 10 }}>↗</span>}
                                </td>
                              );
                            })}
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Asset type cards */}
                  <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr 1fr" : "repeat(auto-fill, minmax(190px, 1fr))", gap: 10 }}>
                    {assetGroups.map((g) => {
                      const rate = growthRates[g.key] || 0.002;
                      const projected12 = Math.round(g.total * Math.pow(1 + rate, 12));
                      const gain = projected12 - g.total;
                      return (
                        <div key={g.label} style={{ background: C.white, border: `1px solid ${C.border}`, borderRadius: 14, padding: "14px 16px" }}>
                          <div style={{ fontSize: 10, fontWeight: 700, color: C.muted, textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: 8 }}>{g.label}</div>
                          <div style={{ fontSize: 18, fontWeight: 700, color: C.text, marginBottom: 3, letterSpacing: "-0.3px" }}>{fmt(g.total)}</div>
                          <div style={{ fontSize: 11.5, color: C.greenMid, fontWeight: 600 }}>→ {fmt(projected12)} in 12mo</div>
                          <div style={{ fontSize: 10.5, color: C.muted, marginTop: 2 }}>Est. +{fmt(gain)} ({(rate * 12 * 100).toFixed(1)}%/yr)</div>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          )}
        </>
      )}

      {showModal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.45)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1100,
            padding: 16,
          }}
          onClick={closeSettingsModal}
        >
          <div
            style={{
              background: C.white,
              borderRadius: 16,
              width: "100%",
              maxWidth: 680,
              maxHeight: "88vh",
              border: `1px solid ${C.border}`,
              boxShadow: "0 24px 60px rgba(0,0,0,0.24)",
              overflow: "hidden",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ padding: "16px 20px", borderBottom: `1px solid ${C.border}`, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <div style={{ fontSize: 11, letterSpacing: "0.08em", color: C.muted, textTransform: "uppercase", fontWeight: 700 }}>Forecast Settings</div>
                <div style={{ fontSize: 13, color: C.sub, marginTop: 4 }}>Adjust events and financial assumptions used for projection.</div>
              </div>
              <button type="button" onClick={closeSettingsModal} style={{ background: "none", border: "none", cursor: "pointer", color: C.muted, padding: 2 }}>
                <X size={18} />
              </button>
            </div>

            <div style={{ display: "flex", borderBottom: `1px solid ${C.border}` }}>
              {[{ id: "events", label: "Events" }, { id: "customize", label: "Customize Data" }].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setModalTab(tab.id)}
                  style={{
                    flex: 1,
                    padding: "12px 0",
                    border: "none",
                    background: "none",
                    cursor: "pointer",
                    fontSize: 13,
                    fontWeight: modalTab === tab.id ? 700 : 500,
                    color: modalTab === tab.id ? C.text : C.muted,
                    borderBottom: modalTab === tab.id ? `2px solid ${C.text}` : "2px solid transparent",
                  }}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div style={{ padding: "16px 20px", maxHeight: "56vh", overflowY: "auto" }}>
              {modalTab === "events" && (
                <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                  {draftEvents.length === 0 && (
                    <div style={{ fontSize: 12, color: C.muted, padding: "12px 14px", background: C.bg, border: `1px dashed ${C.border}`, borderRadius: 10 }}>
                      No events added yet. Add one from templates below.
                    </div>
                  )}

                  {draftEvents.map((event, index) => (
                    <div key={`${event.type}-${index}`} style={{ border: `1px solid ${C.border}`, borderRadius: 12, padding: "12px 14px" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
                        <div style={{ fontSize: 13, fontWeight: 700, color: C.text }}>{eventLabel(event.type)}</div>
                        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                          <button
                            type="button"
                            onClick={() => toggleEventCollapsed(index)}
                            style={{ border: `1px solid ${C.border}`, background: C.white, borderRadius: 7, cursor: "pointer", fontSize: 11, color: C.sub, padding: "4px 8px", display: "flex", alignItems: "center", gap: 4 }}
                          >
                            {collapsedEventIndexes.includes(index) ? <ChevronDown size={12} /> : <ChevronUp size={12} />}
                            {collapsedEventIndexes.includes(index) ? "Expand" : "Minimize"}
                          </button>
                          <label style={{ fontSize: 11, color: C.muted, display: "flex", alignItems: "center", gap: 6 }}>
                            <input
                              type="checkbox"
                              checked={!!event.enabled}
                              onChange={(e) => {
                                const checked = e.target.checked;
                                setDraftEvents((prev) => prev.map((x, i) => i === index ? { ...x, enabled: checked } : x));
                              }}
                            />
                            enabled
                          </label>
                          <button
                            type="button"
                            onClick={() => removeDraftEvent(index)}
                            style={{ border: `1px solid ${C.border}`, background: C.white, borderRadius: 7, cursor: "pointer", fontSize: 11, color: C.muted, padding: "4px 8px" }}
                          >
                            Remove
                          </button>
                        </div>
                      </div>

                      {!collapsedEventIndexes.includes(index) && (
                      <div style={{ marginTop: 10, display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr", gap: 10 }}>
                        {(event.type !== "retirement") && (
                          <label style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                            <span style={{ fontSize: 11, color: C.muted }}>Age at event</span>
                            <input
                              type="number"
                              value={event.details?.age ?? ""}
                              onChange={(e) => updateEventDetail(index, "age", e.target.value === "" ? "" : Number(e.target.value))}
                              placeholder="e.g. 42"
                              style={{ border: `1px solid ${C.border}`, borderRadius: 8, padding: "8px 10px", fontSize: 12 }}
                            />
                          </label>
                        )}
                        {(event.type === "retirement") && (
                          <>
                            <label style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                              <span style={{ fontSize: 11, color: C.muted }}>Income replacement (%)</span>
                              <input type="number" value={event.details?.incomeReplacement ?? 30} onChange={(e) => updateEventDetail(index, "incomeReplacement", Number(e.target.value) || 30)} placeholder="30" style={{ border: `1px solid ${C.border}`, borderRadius: 8, padding: "8px 10px", fontSize: 12 }} />
                            </label>
                          </>
                        )}
                        {(event.type === "home_purchase") && (
                          <>
                            <label style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                              <span style={{ fontSize: 11, color: C.muted }}>Home price</span>
                              <input type="number" value={event.details?.amount ?? 0} onChange={(e) => updateEventDetail(index, "amount", Number(e.target.value) || 0)} placeholder="400000" style={{ border: `1px solid ${C.border}`, borderRadius: 8, padding: "8px 10px", fontSize: 12 }} />
                            </label>
                            <label style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                              <span style={{ fontSize: 11, color: C.muted }}>Down payment</span>
                              <input type="number" value={event.details?.downPayment ?? 0} onChange={(e) => updateEventDetail(index, "downPayment", Number(e.target.value) || 0)} placeholder="80000" style={{ border: `1px solid ${C.border}`, borderRadius: 8, padding: "8px 10px", fontSize: 12 }} />
                            </label>
                            <label style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                              <span style={{ fontSize: 11, color: C.muted }}>Expected month (optional)</span>
                              <input type="month" value={event.details?.month || ""} onChange={(e) => updateEventDetail(index, "month", e.target.value)} style={{ border: `1px solid ${C.border}`, borderRadius: 8, padding: "8px 10px", fontSize: 12 }} />
                            </label>
                          </>
                        )}
                        {(event.type === "home_sale") && (
                          <>
                            <label style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                              <span style={{ fontSize: 11, color: C.muted }}>Sale value</span>
                              <input type="number" value={event.details?.amount ?? 0} onChange={(e) => updateEventDetail(index, "amount", Number(e.target.value) || 0)} placeholder="500000" style={{ border: `1px solid ${C.border}`, borderRadius: 8, padding: "8px 10px", fontSize: 12 }} />
                            </label>
                            <label style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                              <span style={{ fontSize: 11, color: C.muted }}>Expected month (optional)</span>
                              <input type="month" value={event.details?.month || ""} onChange={(e) => updateEventDetail(index, "month", e.target.value)} style={{ border: `1px solid ${C.border}`, borderRadius: 8, padding: "8px 10px", fontSize: 12 }} />
                            </label>
                          </>
                        )}
                        {(event.type === "additional_income") && (
                          <>
                            <label style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                              <span style={{ fontSize: 11, color: C.muted }}>Monthly amount</span>
                              <input type="number" value={event.details?.amount ?? 0} onChange={(e) => updateEventDetail(index, "amount", Number(e.target.value) || 0)} placeholder="500" style={{ border: `1px solid ${C.border}`, borderRadius: 8, padding: "8px 10px", fontSize: 12 }} />
                            </label>
                            <label style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                              <span style={{ fontSize: 11, color: C.muted }}>Start month (optional)</span>
                              <input type="month" value={event.details?.month || ""} onChange={(e) => updateEventDetail(index, "month", e.target.value)} style={{ border: `1px solid ${C.border}`, borderRadius: 8, padding: "8px 10px", fontSize: 12 }} />
                            </label>
                          </>
                        )}
                        {(event.type === "windfall") && (
                          <>
                            <label style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                              <span style={{ fontSize: 11, color: C.muted }}>One-time amount</span>
                              <input type="number" value={event.details?.amount ?? 0} onChange={(e) => updateEventDetail(index, "amount", Number(e.target.value) || 0)} placeholder="50000" style={{ border: `1px solid ${C.border}`, borderRadius: 8, padding: "8px 10px", fontSize: 12 }} />
                            </label>
                            <label style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                              <span style={{ fontSize: 11, color: C.muted }}>Expected month (optional)</span>
                              <input type="month" value={event.details?.month || ""} onChange={(e) => updateEventDetail(index, "month", e.target.value)} style={{ border: `1px solid ${C.border}`, borderRadius: 8, padding: "8px 10px", fontSize: 12 }} />
                            </label>
                          </>
                        )}
                        {(event.type === "equity") && (
                          <>
                            <label style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                              <span style={{ fontSize: 11, color: C.muted }}>Equity value</span>
                              <input type="number" value={event.details?.amount ?? 0} onChange={(e) => updateEventDetail(index, "amount", Number(e.target.value) || 0)} placeholder="25000" style={{ border: `1px solid ${C.border}`, borderRadius: 8, padding: "8px 10px", fontSize: 12 }} />
                            </label>
                            <label style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                              <span style={{ fontSize: 11, color: C.muted }}>Vesting month (optional)</span>
                              <input type="month" value={event.details?.month || ""} onChange={(e) => updateEventDetail(index, "month", e.target.value)} style={{ border: `1px solid ${C.border}`, borderRadius: 8, padding: "8px 10px", fontSize: 12 }} />
                            </label>
                          </>
                        )}
                        {(event.type === "child") && (
                          <>
                            <label style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                              <span style={{ fontSize: 11, color: C.muted }}>Annual cost</span>
                              <input type="number" value={event.details?.annualCost ?? 12000} onChange={(e) => updateEventDetail(index, "annualCost", Number(e.target.value) || 0)} placeholder="12000" style={{ border: `1px solid ${C.border}`, borderRadius: 8, padding: "8px 10px", fontSize: 12 }} />
                            </label>
                            <label style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                              <span style={{ fontSize: 11, color: C.muted }}>Event month (optional)</span>
                              <input type="month" value={event.details?.month || ""} onChange={(e) => updateEventDetail(index, "month", e.target.value)} style={{ border: `1px solid ${C.border}`, borderRadius: 8, padding: "8px 10px", fontSize: 12 }} />
                            </label>
                          </>
                        )}
                        {(event.type === "college") && (
                          <>
                            <label style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                              <span style={{ fontSize: 11, color: C.muted }}>Annual contribution</span>
                              <input type="number" value={event.details?.annualContribution ?? 6000} onChange={(e) => updateEventDetail(index, "annualContribution", Number(e.target.value) || 0)} placeholder="6000" style={{ border: `1px solid ${C.border}`, borderRadius: 8, padding: "8px 10px", fontSize: 12 }} />
                            </label>
                            <label style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                              <span style={{ fontSize: 11, color: C.muted }}>Start month (optional)</span>
                              <input type="month" value={event.details?.month || ""} onChange={(e) => updateEventDetail(index, "month", e.target.value)} style={{ border: `1px solid ${C.border}`, borderRadius: 8, padding: "8px 10px", fontSize: 12 }} />
                            </label>
                          </>
                        )}
                        {(event.type === "custom") && (
                          <>
                            <label style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                              <span style={{ fontSize: 11, color: C.muted }}>Title</span>
                              <input type="text" value={event.details?.title ?? ""} onChange={(e) => updateEventDetail(index, "title", e.target.value)} placeholder="Custom event" style={{ border: `1px solid ${C.border}`, borderRadius: 8, padding: "8px 10px", fontSize: 12 }} />
                            </label>
                            <label style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                              <span style={{ fontSize: 11, color: C.muted }}>Amount impact (optional)</span>
                              <input type="number" value={event.details?.amount ?? ""} onChange={(e) => updateEventDetail(index, "amount", e.target.value === "" ? "" : Number(e.target.value))} placeholder="0" style={{ border: `1px solid ${C.border}`, borderRadius: 8, padding: "8px 10px", fontSize: 12 }} />
                            </label>
                            <label style={{ display: "flex", flexDirection: "column", gap: 5, gridColumn: isMobile ? "auto" : "span 2" }}>
                              <span style={{ fontSize: 11, color: C.muted }}>Notes</span>
                              <input type="text" value={event.details?.note ?? ""} onChange={(e) => updateEventDetail(index, "note", e.target.value)} placeholder="Notes" style={{ border: `1px solid ${C.border}`, borderRadius: 8, padding: "8px 10px", fontSize: 12 }} />
                            </label>
                          </>
                        )}
                      </div>
                      )}
                    </div>
                  ))}

                  <div style={{ marginTop: 4 }}>
                    <div style={{ fontSize: 11, letterSpacing: "0.08em", textTransform: "uppercase", color: C.muted, fontWeight: 700, marginBottom: 8 }}>Add Event</div>
                    <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr", gap: 8 }}>
                      {eventTemplates.map((tpl) => (
                        <button
                          key={tpl.type}
                          type="button"
                          onClick={() => addEvent(tpl)}
                          style={{
                            border: `1px solid ${C.border}`,
                            background: C.white,
                            borderRadius: 10,
                            padding: "9px 10px",
                            cursor: "pointer",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            gap: 10,
                          }}
                        >
                          <span style={{ display: "flex", alignItems: "center", gap: 8, color: C.text, fontSize: 12.5, fontWeight: 600 }}>
                            <tpl.icon size={14} style={{ color: C.muted }} />
                            {tpl.label}
                          </span>
                          <PlusCircle size={14} style={{ color: C.muted }} />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {modalTab === "customize" && (
                <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr", gap: 10 }}>
                  {[
                    ["portfolioGrowth", "Portfolio Growth (e.g. 0.05)"],
                    ["annualIncome", "Annual Income"],
                    ["monthlyExpenses", "Monthly Expenses"],
                    ["liabilities", "Liabilities"],
                    ["birthDate", "Birth Date"],
                    ["lifeExpectancy", "Life Expectancy"],
                    ["location", "Location"],
                    ["dependents", "Dependents"],
                    ["netWorthTarget", "Net Worth Target"],
                  ].map(([key, label]) => (
                    <label key={key} style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                      <span style={{ fontSize: 11.5, fontWeight: 600, color: C.sub }}>{label}</span>
                      <input
                        type={key === "birthDate" ? "date" : ["location"].includes(key) ? "text" : "number"}
                        value={draftCustomData[key] ?? ""}
                        onChange={(e) => setDraftCustomData((prev) => ({ ...prev, [key]: e.target.value }))}
                        style={{ border: `1px solid ${C.border}`, borderRadius: 8, padding: "8px 10px", fontSize: 12.5 }}
                      />
                    </label>
                  ))}
                  <label style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                    <span style={{ fontSize: 11.5, fontWeight: 600, color: C.sub }}>Tax Filing Status</span>
                    <select
                      value={draftCustomData.taxFilingStatus || "single"}
                      onChange={(e) => setDraftCustomData((prev) => ({ ...prev, taxFilingStatus: e.target.value }))}
                      style={{ border: `1px solid ${C.border}`, borderRadius: 8, padding: "8px 10px", fontSize: 12.5 }}
                    >
                      <option value="single">Single</option>
                      <option value="married">Married</option>
                      <option value="head_of_household">Head of Household</option>
                    </select>
                  </label>
                </div>
              )}
            </div>

            <div style={{ padding: "14px 20px", borderTop: `1px solid ${C.border}`, display: "flex", justifyContent: "space-between", gap: 8, background: C.bg }}>
              <button
                type="button"
                onClick={() => {
                  const confirmed = window.confirm("Reset forecast settings to defaults? This clears your custom events and custom data, then keeps only the default retirement event.");
                  if (confirmed) resetCustomizationsMutation.mutate();
                }}
                disabled={resetCustomizationsMutation.isPending}
                style={{
                  border: `1px solid ${C.border}`,
                  background: C.white,
                  borderRadius: 8,
                  padding: "8px 12px",
                  fontSize: 12,
                  fontWeight: 600,
                  color: C.sub,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <RotateCcw size={13} />
                Reset Defaults
              </button>
              <span style={{ fontSize: 11, color: C.muted, alignSelf: "center", marginLeft: 8 }}>
                Clears custom events/data and restores default retirement setup.
              </span>

              <div style={{ display: "flex", gap: 8 }}>
                <button type="button" onClick={closeSettingsModal} style={{ border: `1px solid ${C.border}`, background: C.white, borderRadius: 8, padding: "8px 12px", fontSize: 12, color: C.sub, cursor: "pointer" }}>Cancel</button>
                <button
                  type="button"
                  onClick={handleSaveSettings}
                  disabled={saveCustomizationsMutation.isPending}
                  style={{ border: "none", background: C.text, color: C.bg, borderRadius: 8, padding: "8px 14px", fontSize: 12, fontWeight: 700, cursor: "pointer" }}
                >
                  {saveCustomizationsMutation.isPending ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export { ForecastPage };

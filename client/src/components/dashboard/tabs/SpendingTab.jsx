// ─── src/components/dashboard/tabs/SpendingTab.jsx ───────────
//
// FILE LOCATION: src/components/dashboard/tabs/SpendingTab.jsx
//
// Path map (relative to THIS file):
//   dashboardShared  →  ../dashboardShared        (one level up)
//   services         →  ../../../services/...     (three levels up)
//   constants        →  ../../../constants/routes
//   api              →  ../../../services/api
// ─────────────────────────────────────────────────────────────

import { useState, useEffect, useRef, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  AreaChart, Area, PieChart, Pie, Cell,
  XAxis, YAxis, Tooltip, ResponsiveContainer,
  BarChart, Bar, CartesianGrid, LineChart, Line, ComposedChart,
} from "recharts";
import {
  ChevronRight, ChevronDown, Plus, X, Download, Upload, Check,
  Filter, CalendarDays, SortAsc, SortDesc, XCircle,
  AlertTriangle, ArrowUpRight, ArrowDownRight,
  ShoppingCart, Utensils, Bus, Building2, Bolt,
  BadgeDollarSign, HeartPulse, TrendingUp, Wallet,
  GraduationCap, Gem, Lock, Trash2, Pencil,
  Search, Car, ReceiptText, Wand2,
} from "lucide-react";

// ── Shared (../dashboardShared — one level up from tabs/) ─────
import { C, CAT_COLORS, catToIcon, dedupToast, ProGate } from "../dashboardShared.jsx";

// ── Services (../../../services/...) ─────────────────────────
import { transactionService } from "../../../services/transactionService";
import api from "../../../services/api";

// ── Constants (../../../constants/routes) ────────────────────
import { ROUTES } from "../../../constants/routes";

// ── Hooks (../../../hooks/) ──────────────────────────────────
import { useAuthContext } from "../../../hooks/useAuthContext";

function SpendingPage({ transactionService, queryClient, C, isPro, txLimitReached, navigate, toast, setAddModalOpen, pushNotif, summary, monthlyChart, apiTransactions, isMobile, refreshUser, budget, categoryBreakdown: apiCategoryBreakdown, onBudgetSaved }) {
  const [spendTab, setSpendTab] = useState("overview"); // "overview" | "transactions" | "breakdown"
  const [addOpen,  setAddOpen]  = useState(false);       // add-transaction modal
  const [addMode,  setAddMode]  = useState("manual");    // "manual" | "csv"
  const ROUTES_SP = ROUTES;

  // ── manual form state ──
  const emptyForm = { merchant:"", category:"Dining", amount:"", type:"expense", date: new Date().toISOString().slice(0,10), notes:"" };
  const [form, setForm]         = useState(emptyForm);
  const [formLoading, setFormLoading] = useState(false);

  // ── csv state ──
  const [csvRows,     setCsvRows]     = useState([]);   // parsed preview rows
  const [csvHeaders,  setCsvHeaders]  = useState([]);
  const [csvMapping,  setCsvMapping]  = useState({});   // { date, merchant, amount, type, category, notes }
  const [csvFile,     setCsvFile]     = useState(null);
  const [csvLoading,  setCsvLoading]  = useState(false);
  const [csvError,    setCsvError]    = useState("");

  const REQUIRED_FIELDS = ["date","merchant","amount","type"];

  const openAdd = () => {
    if (txLimitReached) {
      dedupToast.error("Free limit reached. Upgrade to Pro.");
      return;
    }
    setForm(emptyForm);
    setCsvRows([]); setCsvHeaders([]); setCsvMapping({}); setCsvFile(null); setCsvError("");
    setAddOpen(true);
  };
  const closeAdd = () => setAddOpen(false);

  // ── manual submit ──
  const submitManual = async () => {
    if (!form.merchant.trim()) { dedupToast.error("Merchant is required"); return; }
    if (!form.amount || isNaN(parseFloat(form.amount))) { dedupToast.error("Enter a valid amount"); return; }
    setFormLoading(true);
    try {
      await transactionService.create({
        merchant: form.merchant.trim(),
        category: form.category,
        amount:   parseFloat(form.amount),
        type:     form.type,
        date:     form.date,
        notes:    form.notes.trim(),
      });
      queryClient.invalidateQueries({ queryKey: ["transactions"] });
      queryClient.invalidateQueries({ queryKey: ["transactions-page"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      refreshUser?.();
      dedupToast.success("Transaction added");
      setForm(emptyForm);
      closeAdd();
      setSpendTab("transactions");
    } catch(e) {
      dedupToast.error(e?.response?.data?.message || "Failed to add transaction");
    } finally { setFormLoading(false); }
  };

  // ── csv parse ──
  const parseCSV = (text) => {
    const lines = text.trim().split(/\r?\n/);
    if (lines.length < 2) return { headers:[], rows:[] };
    const headers = lines[0].split(",").map(h => h.trim().replace(/^"|"$/g,""));
    const rows = lines.slice(1).map(line => {
      const cols = line.split(",").map(c => c.trim().replace(/^"|"$/g,""));
      const obj = {};
      headers.forEach((h,i) => { obj[h] = cols[i] || ""; });
      return obj;
    }).filter(r => Object.values(r).some(v => v));
    return { headers, rows };
  };

  const onCsvFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCsvFile(file); setCsvError("");
    const reader = new FileReader();
    reader.onload = (ev) => {
      const { headers, rows } = parseCSV(ev.target.result);
      if (!headers.length) { setCsvError("Could not parse CSV — check the file format."); return; }
      setCsvHeaders(headers);
      setCsvRows(rows.slice(0,200)); // cap preview at 200
      // Auto-map by fuzzy match
      const autoMap = {};
      const fieldAliases = {
        date:     ["date","time","datetime","transaction date","trans date"],
        merchant: ["merchant","description","name","payee","vendor","memo"],
        amount:   ["amount","sum","total","value","debit","credit"],
        type:     ["type","transaction type","kind"],
        category: ["category","cat","label","tag"],
        notes:    ["notes","note","memo","remarks"],
      };
      headers.forEach(h => {
        const hl = h.toLowerCase();
        Object.entries(fieldAliases).forEach(([field, aliases]) => {
          if (!autoMap[field] && aliases.some(a => hl.includes(a))) autoMap[field] = h;
        });
      });
      setCsvMapping(autoMap);
    };
    reader.readAsText(file);
  };

  const submitCSV = async () => {
    const missing = REQUIRED_FIELDS.filter(f => !csvMapping[f]);
    if (missing.length) { setCsvError(`Please map: ${missing.join(", ")}`); return; }
    setCsvLoading(true); setCsvError("");
    try {
      const txns = csvRows.map(row => {
        const rawAmt = parseFloat((row[csvMapping.amount]||"0").replace(/[^0-9.-]/g,"")) || 0;
        const typeRaw = (row[csvMapping.type]||"").toLowerCase();
        const type = typeRaw.includes("income")||typeRaw.includes("credit") ? "income" : "expense";
        return {
          merchant: row[csvMapping.merchant]||"Unknown",
          category: row[csvMapping.category]||"Other",
          amount:   Math.abs(rawAmt),
          type,
          date:     row[csvMapping.date]||new Date().toISOString().slice(0,10),
          notes:    csvMapping.notes ? row[csvMapping.notes]||"" : "",
        };
      }).filter(t => t.amount > 0);
      for (const tx of txns) {
        await transactionService.create(tx);
      }
      queryClient.invalidateQueries({ queryKey: ["transactions"] });
      queryClient.invalidateQueries({ queryKey: ["transactions-page"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      refreshUser?.();
      dedupToast.success(`${txns.length} transactions imported`);
      closeAdd();
      setSpendTab("transactions");
    } catch(e) {
      setCsvError(e?.response?.data?.message || "Import failed");
    } finally { setCsvLoading(false); }
  };

  // ── overview data ──
  const catMap = {};
  apiTransactions.filter(t=>t.type==="expense").forEach(t => {
    catMap[t.category||"Other"] = (catMap[t.category||"Other"]||0) + Math.abs(t.amount||0);
  });
  const catBreakdown = Object.entries(catMap).map(([cat,total])=>({cat,total})).sort((a,b)=>b.total-a.total).slice(0,6);
  const totalSpendAll = catBreakdown.reduce((s,c)=>s+c.total,0);
  const CAT_PIE_COLORS = ["#ef4444","#f59e0b","#8b5cf6","#0d9488","#3b82f6","#ec4899"];

  const thisMonth = new Date().toISOString().slice(0,7);
  const thisMonthData = monthlyChart.find(m=>m.month===thisMonth)||{};
  const prevMonth = (() => { const d=new Date(); d.setMonth(d.getMonth()-1); return d.toISOString().slice(0,7); })();
  const prevMonthData = monthlyChart.find(m=>m.month===prevMonth)||{};
  const thisSpend = thisMonthData.expense||0;
  const prevSpend = prevMonthData.expense||0;
  const spendChange = prevSpend>0 ? (((thisSpend-prevSpend)/prevSpend)*100).toFixed(1) : null;

  // monthly spend trend (last 6 months)
  const trendData = [...monthlyChart].sort((a,b)=>(a.month||"").localeCompare(b.month||"")).slice(-6).map(m=>{
    const [y,mo]=(m.month||"").split("-").map(Number);
    const label=(y&&mo)?new Date(y,mo-1,1).toLocaleDateString("en-US",{month:"short"}):m.month;
    return { label, income:m.income||0, expense:m.expense||0, net:(m.income||0)-(m.expense||0) };
  });

  const recentTx = [...apiTransactions].sort((a,b)=>new Date(b.date)-new Date(a.date)).slice(0,5);

  const fmtMoney = n => {
    const abs=Math.abs(n||0), s=n<0?"-":"";
    if(abs>=1e6) return `${s}$${(abs/1e6).toFixed(1)}M`;
    if(abs>=1e3) return `${s}$${(abs/1e3).toFixed(1)}k`;
    return `${s}$${abs.toLocaleString("en-US",{maximumFractionDigits:0})}`;
  };

  const inputSx = { border:`1px solid ${C.border}`, borderRadius:8, padding:"8px 11px", fontSize:12.5, background:C.white, color:C.text, outline:"none", fontFamily:"'DM Sans',sans-serif", width:"100%" };

  return (
    <div style={{ display:"flex", flexDirection:"column", gap:0, animation:"fadeUp 0.3s ease" }}>

      {/* ── Add Transaction Modal ── */}
      {addOpen && (
        <div style={{ position:"fixed", inset:0, zIndex:300, display:"flex", alignItems:"center", justifyContent:"center", background:"rgba(0,0,0,0.45)", padding:16 }}
          onClick={closeAdd}>
          <div style={{ background:C.white, borderRadius:20, border:`1px solid ${C.border}`, boxShadow:"0 24px 64px rgba(0,0,0,0.18)", width:"100%", maxWidth:520, maxHeight:"90vh", overflowY:"auto", padding:0 }}
            onClick={e=>e.stopPropagation()}>

            {/* Modal header */}
            <div style={{ padding:"20px 24px 0", display:"flex", alignItems:"center", justifyContent:"space-between" }}>
              <div style={{ fontSize:17, fontWeight:700, color:C.text }}>Add Transaction</div>
              <button type="button" onClick={closeAdd} style={{ background:"none", border:"none", cursor:"pointer", color:C.muted, padding:4 }}><X size={18}/></button>
            </div>

            {/* Mode toggle */}
            <div style={{ margin:"16px 24px 0", display:"flex", background:C.bg, borderRadius:10, padding:4, gap:4 }}>
              {[["manual","✏️  Manual"],["csv","📄  Import CSV"]].map(([m,label])=>(
                <button key={m} type="button" onClick={()=>setAddMode(m)}
                  style={{ flex:1, padding:"8px 0", borderRadius:8, border:"none", cursor:"pointer", fontSize:12.5, fontWeight:addMode===m?700:500,
                    background:addMode===m?C.white:"transparent", color:addMode===m?C.text:C.muted,
                    boxShadow:addMode===m?"0 1px 4px rgba(0,0,0,0.10)":"none", transition:"all 0.15s" }}>
                  {label}
                </button>
              ))}
            </div>

            <div style={{ padding:"20px 24px 24px" }}>

              {/* ── Manual entry form ── */}
              {addMode==="manual" && (
                <div style={{ display:"flex", flexDirection:"column", gap:13 }}>
                  <div style={{ display:"flex", gap:10 }}>
                    <div style={{ flex:2 }}>
                      <label style={{ fontSize:11, fontWeight:600, color:C.sub, display:"block", marginBottom:5 }}>MERCHANT *</label>
                      <input value={form.merchant} onChange={e=>setForm(f=>({...f,merchant:e.target.value}))}
                        placeholder="e.g. Starbucks" style={inputSx}/>
                    </div>
                    <div style={{ flex:1 }}>
                      <label style={{ fontSize:11, fontWeight:600, color:C.sub, display:"block", marginBottom:5 }}>DATE *</label>
                      <input type="date" value={form.date} onChange={e=>setForm(f=>({...f,date:e.target.value}))} style={inputSx}/>
                    </div>
                  </div>
                  <div style={{ display:"flex", gap:10 }}>
                    <div style={{ flex:1 }}>
                      <label style={{ fontSize:11, fontWeight:600, color:C.sub, display:"block", marginBottom:5 }}>AMOUNT *</label>
                      <div style={{ position:"relative" }}>
                        <span style={{ position:"absolute", left:11, top:"50%", transform:"translateY(-50%)", fontSize:13, color:C.muted }}>$</span>
                        <input type="number" min="0" step="0.01" value={form.amount} onChange={e=>setForm(f=>({...f,amount:e.target.value}))}
                          placeholder="0.00" style={{ ...inputSx, paddingLeft:22 }}/>
                      </div>
                    </div>
                    <div style={{ flex:1 }}>
                      <label style={{ fontSize:11, fontWeight:600, color:C.sub, display:"block", marginBottom:5 }}>TYPE *</label>
                      <div style={{ display:"flex", gap:6 }}>
                        {["expense","income"].map(t=>(
                          <button key={t} type="button" onClick={()=>setForm(f=>({...f,type:t}))}
                            style={{ flex:1, padding:"8px 0", borderRadius:8, border:`1.5px solid ${form.type===t?(t==="income"?"#16a34a":C.red):C.border}`,
                              background: form.type===t?(t==="income"?"#f0fdf4":C.redBg):C.white,
                              color: form.type===t?(t==="income"?"#16a34a":C.red):C.sub,
                              fontSize:12, fontWeight:600, cursor:"pointer", transition:"all 0.12s", textTransform:"capitalize" }}>
                            {t}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div>
                    <label style={{ fontSize:11, fontWeight:600, color:C.sub, display:"block", marginBottom:5 }}>CATEGORY</label>
                    <select value={form.category} onChange={e=>setForm(f=>({...f,category:e.target.value}))} style={inputSx}>
                      {Object.keys(catToIcon).map(c=><option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                  <div>
                    <label style={{ fontSize:11, fontWeight:600, color:C.sub, display:"block", marginBottom:5 }}>NOTES</label>
                    <input value={form.notes} onChange={e=>setForm(f=>({...f,notes:e.target.value}))}
                      placeholder="Optional note…" style={inputSx}/>
                  </div>
                  <button type="button" onClick={submitManual} disabled={formLoading}
                    style={{ marginTop:4, padding:"12px 0", borderRadius:10, border:"none", background:"#111827", color:"#ffffff", fontSize:13.5, fontWeight:700, cursor:formLoading?"not-allowed":"pointer", opacity:formLoading?0.7:1, transition:"opacity 0.15s" }}>
                    {formLoading?"Adding…":"Add Transaction"}
                  </button>
                </div>
              )}

              {/* ── CSV import ── */}
              {addMode==="csv" && (
                <div style={{ display:"flex", flexDirection:"column", gap:14 }}>

                  {/* One-line format hint */}
                  <div style={{ background:"#f8faff", border:"1px solid #dbeafe", borderRadius:10, padding:"9px 14px", display:"flex", alignItems:"center", justifyContent:"space-between", gap:10, flexWrap:"wrap" }}>
                    <div style={{ fontSize:11.5, color:"#1e40af", lineHeight:1.5 }}>
                      Required: <strong>date</strong>, <strong>merchant</strong>, <strong>amount</strong>, <strong>type</strong>
                      <span style={{ color:"#60a5fa", fontStyle:"italic" }}> · category, notes optional</span>
                    </div>
                    <button type="button"
                      onClick={() => {
                        const sample = "date,type,amount,merchant,category,notes\n2024-03-01,expense,45.50,Whole Foods,Groceries,weekly shop\n2024-03-02,income,3500.00,Employer,Salary,March salary\n";
                        const blob = new Blob([sample], { type:"text/csv" });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement("a"); a.href=url; a.download="finpilot-sample.csv";
                        document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
                      }}
                      style={{ background:"none", border:"none", cursor:"pointer", padding:0, fontSize:11, fontWeight:600, color:"#3b82f6", fontFamily:"inherit", whiteSpace:"nowrap", display:"flex", alignItems:"center", gap:4, flexShrink:0 }}
                    >
                      <Download size={11}/> Sample
                    </button>
                  </div>

                  {/* Upload zone */}
                  <label style={{ display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:8, padding:"24px 20px", border:`2px dashed ${csvFile?C.greenMid:C.border}`, borderRadius:12, cursor:"pointer", background:csvFile?"#f0fdf4":C.bg, transition:"all 0.15s" }}>
                    <input type="file" accept=".csv" onChange={onCsvFile} style={{ display:"none" }}/>
                    <div style={{ width:38, height:38, borderRadius:10, background:csvFile?"#dcfce7":C.white, border:`1px solid ${csvFile?C.greenMid:C.border}`, display:"flex", alignItems:"center", justifyContent:"center" }}>
                      {csvFile ? <Check size={18} style={{ color:C.greenMid }}/> : <Upload size={18} style={{ color:C.muted }}/>}
                    </div>
                    <div style={{ textAlign:"center" }}>
                      <div style={{ fontSize:13, fontWeight:600, color:csvFile?C.greenMid:C.text }}>{csvFile ? csvFile.name : "Click to upload CSV"}</div>
                      <div style={{ fontSize:11, color:C.muted, marginTop:2 }}>{csvFile ? `${csvRows.length} rows ready` : "Max 2MB · .csv only"}</div>
                    </div>
                  </label>

                  {csvError && <div style={{ padding:"8px 12px", background:C.redBg, borderRadius:8, color:C.red, fontSize:12, fontWeight:600 }}>{csvError}</div>}

                  {csvRows.length>0 && (
                    <button type="button" onClick={submitCSV} disabled={csvLoading}
                      style={{ padding:"12px 0", borderRadius:10, border:"none", background:"#111827", color:"#ffffff", fontSize:13.5, fontWeight:700, cursor:csvLoading?"not-allowed":"pointer", opacity:csvLoading?0.7:1, transition:"opacity 0.15s", width:"100%" }}>
                      {csvLoading ? "Importing…" : `Import ${csvRows.length} Transactions`}
                    </button>
                  )}
                </div>
              )}

            </div>
          </div>
        </div>
      )}

      {/* ── Page header ── */}
      <div className="spend-header" style={{ display:"flex", alignItems:"center", justifyContent:"space-between", flexWrap:"wrap", gap:10, marginBottom:16 }}>
        <div>
          <div style={{ fontSize:22, fontWeight:700, color:C.text, letterSpacing:"-0.4px" }}>Spending</div>
          <div style={{ fontSize:12, color:C.muted, marginTop:2 }}>Track, analyse and manage your money</div>
        </div>
        {/* Add Transaction button — always visible */}
        <button type="button" onClick={openAdd}
          style={{ display:"flex", alignItems:"center", gap:7, background:"#111827", color:"#ffffff", border:"none", borderRadius:100, padding:"10px 20px", fontSize:13, fontWeight:600, cursor:"pointer", boxShadow:"0 2px 8px rgba(0,0,0,0.18)", transition:"opacity 0.15s", flexShrink:0 }}
          onMouseEnter={e=>e.currentTarget.style.opacity="0.85"} onMouseLeave={e=>e.currentTarget.style.opacity="1"}>
          <Plus size={15}/> Add Transaction
        </button>
      </div>

      {/* ── Sub-tabs ── */}
      <div className="spend-subtabs" style={{ display:"flex", gap:0, borderBottom:`1px solid ${C.border2}`, marginBottom:20, overflowX:"auto", WebkitOverflowScrolling:"touch" }}>
        {[["overview","Overview"],["transactions","Transactions"],["breakdown","Breakdown"],["reports","Reports"]].map(([id,label])=>(
          <button key={id} type="button" onClick={()=>setSpendTab(id)}
            style={{ padding:"10px 22px", border:"none", background:"none", cursor:"pointer", fontFamily:"inherit",
              fontSize:13.5, fontWeight:spendTab===id?700:500, color:spendTab===id?C.text:C.muted,
              borderBottom:spendTab===id?`2.5px solid ${C.text}`:"2.5px solid transparent",
              marginBottom:-1, transition:"all 0.15s" }}>
            {label}
          </button>
        ))}
      </div>

      {/* ── Overview Tab ── */}
      {spendTab==="overview" && (
        <div style={{ display:"flex", flexDirection:"column", gap:16 }}>

          {/* Hero KPI row */}
          <div style={{ display:"flex", gap:12, flexWrap:"wrap" }}>
            {[
              { label:"This Month", value:fmtMoney(thisSpend), sub: spendChange!==null ? `${spendChange>0?"+":""}${spendChange}% vs last month` : "Expenses", color:C.red, bg:C.redBg, icon:ArrowDownRight },
              { label:"This Month Income", value:fmtMoney(thisMonthData.income||0), sub:"Total received", color:C.greenMid, bg:C.greenBg, icon:TrendingUp },
              { label:"Net Savings", value:fmtMoney((thisMonthData.income||0)-(thisMonthData.expense||0)), sub:"Income − Expenses", color:((thisMonthData.income||0)-(thisMonthData.expense||0))>=0?C.greenMid:C.red, bg:((thisMonthData.income||0)-(thisMonthData.expense||0))>=0?C.greenBg:C.redBg, icon:BadgeDollarSign },
              { label:"Total Transactions", value:apiTransactions.length, sub:"All time", color:C.indigo||"#6366f1", bg:"#eef2ff", icon:ReceiptText },
            ].map(k=>(
              <div key={k.label} style={{ flex:"1 1 160px", background:C.white, border:`1px solid ${C.border}`, borderRadius:14, padding:"14px 16px", display:"flex", alignItems:"center", gap:12 }}>
                <div style={{ width:38, height:38, borderRadius:10, background:k.bg, display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
                  <k.icon size={16} style={{ color:k.color }}/>
                </div>
                <div>
                  <div style={{ fontSize:18, fontWeight:700, color:k.color, letterSpacing:"-0.3px" }}>{k.value}</div>
                  <div style={{ fontSize:10.5, color:C.muted, marginTop:1 }}>{k.label}</div>
                  <div style={{ fontSize:10, color:C.sub, marginTop:1 }}>{k.sub}</div>
                </div>
              </div>
            ))}
          </div>

          {/* Main row: trend chart + category breakdown — Pro feature */}
          <ProGate isPro={isPro} navigate={navigate}>
          <div style={{ display:"flex", gap:14, flexWrap:isMobile?"wrap":"nowrap" }}>

            {/* Spend trend chart */}
            <div style={{ flex:2, minWidth:0, background:C.white, border:`1px solid ${C.border}`, borderRadius:16, padding:"16px 0 0" }}>
              <div style={{ padding:"0 20px 12px", display:"flex", alignItems:"center", justifyContent:"space-between" }}>
                <div>
                  <div style={{ fontSize:13, fontWeight:700, color:C.text }}>Monthly Trend</div>
                  <div style={{ fontSize:10.5, color:C.muted, marginTop:1 }}>Income vs Expenses — last 6 months</div>
                </div>
                <div style={{ display:"flex", gap:12 }}>
                  {[{color:"#16a34a",label:"Income"},{color:"#ef4444",label:"Expenses"}].map(l=>(
                    <div key={l.label} style={{ display:"flex", alignItems:"center", gap:5 }}>
                      <div style={{ width:10, height:3, borderRadius:2, background:l.color }}/>
                      <span style={{ fontSize:10.5, color:C.muted }}>{l.label}</span>
                    </div>
                  ))}
                </div>
              </div>
              <ResponsiveContainer width="100%" height={isMobile?160:200}>
                <LineChart data={trendData} margin={{ top:4, right:20, bottom:4, left:0 }}>
                  <XAxis dataKey="label" tick={{ fontSize:10, fill:C.muted }} axisLine={false} tickLine={false}/>
                  <YAxis axisLine={false} tickLine={false} width={46}
                    tickFormatter={v=>Math.abs(v)>=1000?`$${Math.round(Math.abs(v)/1000)}k`:`$${v}`}
                    tick={{ fontSize:10, fill:C.muted }}/>
                  <CartesianGrid vertical={false} stroke="#f0f2f5" strokeDasharray="3 3"/>
                  <Tooltip content={({ active, payload }) => {
                    if (!active||!payload?.length) return null;
                    const row=payload[0]?.payload;
                    return (
                      <div style={{ background:C.white, border:`1px solid ${C.border2}`, borderRadius:10, padding:"10px 13px", boxShadow:"0 4px 16px rgba(0,0,0,0.09)" }}>
                        <div style={{ fontSize:10, color:C.muted, marginBottom:5 }}>{row?.label}</div>
                        {[{k:"income",c:"#16a34a",l:"Income"},{k:"expense",c:"#ef4444",l:"Expenses"}].map(s=>(
                          <div key={s.k} style={{ display:"flex", alignItems:"center", gap:6, marginBottom:3 }}>
                            <div style={{ width:7, height:7, borderRadius:"50%", background:s.c }}/>
                            <span style={{ fontSize:11, color:C.sub }}>{s.l}:</span>
                            <span style={{ fontSize:12, fontWeight:700, color:s.c }}>{fmtMoney(row?.[s.k])}</span>
                          </div>
                        ))}
                        <div style={{ borderTop:`1px solid ${C.border2}`, paddingTop:5, marginTop:2, fontSize:11, fontWeight:700, color:row?.net>=0?C.greenMid:C.red }}>
                          Net: {row?.net>=0?"+":""}{fmtMoney(row?.net)}
                        </div>
                      </div>
                    );
                  }}/>
                  <Line type="monotone" dataKey="income"  stroke="#16a34a" strokeWidth={2.5} dot={{ r:4, fill:"#16a34a", stroke:"#fff", strokeWidth:2 }} activeDot={{ r:6 }}/>
                  <Line type="monotone" dataKey="expense" stroke="#ef4444" strokeWidth={2.5} dot={{ r:4, fill:"#ef4444", stroke:"#fff", strokeWidth:2 }} activeDot={{ r:6 }}/>
                </LineChart>
              </ResponsiveContainer>
            </div>

            {/* Category breakdown */}
            <div style={{ flex:1, minWidth:220, background:C.white, border:`1px solid ${C.border}`, borderRadius:16, padding:"16px 18px" }}>
              <div style={{ fontSize:13, fontWeight:700, color:C.text, marginBottom:4 }}>Category Breakdown</div>
              <div style={{ fontSize:10.5, color:C.muted, marginBottom:14 }}>All-time expenses by category</div>
              {catBreakdown.length===0
                ? <div style={{ textAlign:"center", padding:"24px 0", color:C.muted, fontSize:12 }}>No expense data yet</div>
                : catBreakdown.map((c,i)=>{
                    const pct = totalSpendAll>0 ? Math.round((c.total/totalSpendAll)*100) : 0;
                    const color = CAT_PIE_COLORS[i%CAT_PIE_COLORS.length];
                    const Icon = catToIcon[c.cat]||BadgeDollarSign;
                    return (
                      <div key={c.cat} style={{ marginBottom:12 }}>
                        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:5 }}>
                          <div style={{ display:"flex", alignItems:"center", gap:7 }}>
                            <div style={{ width:24, height:24, borderRadius:6, background:`${color}18`, display:"flex", alignItems:"center", justifyContent:"center" }}>
                              <Icon size={11} style={{ color }}/>
                            </div>
                            <span style={{ fontSize:12, fontWeight:500, color:C.text }}>{c.cat}</span>
                          </div>
                          <div style={{ textAlign:"right" }}>
                            <span style={{ fontSize:12, fontWeight:700, color:C.text }}>{fmtMoney(c.total)}</span>
                            <span style={{ fontSize:10, color:C.muted, marginLeft:5 }}>{pct}%</span>
                          </div>
                        </div>
                        <div style={{ height:5, borderRadius:100, background:C.border2, overflow:"hidden" }}>
                          <div style={{ width:`${pct}%`, height:"100%", borderRadius:100, background:color, transition:"width 0.5s ease" }}/>
                        </div>
                      </div>
                    );
                  })
              }
            </div>
          </div>
          </ProGate>

          {/* Recent transactions */}
          <div style={{ background:C.white, border:`1px solid ${C.border}`, borderRadius:16, overflow:"hidden" }}>
            <div style={{ padding:"14px 18px", borderBottom:`1px solid ${C.border2}`, display:"flex", alignItems:"center", justifyContent:"space-between" }}>
              <div style={{ fontSize:13, fontWeight:700, color:C.text }}>Recent Transactions</div>
              <button type="button" onClick={()=>setSpendTab("transactions")}
                style={{ fontSize:11.5, fontWeight:600, color:C.teal, background:"none", border:"none", cursor:"pointer", display:"flex", alignItems:"center", gap:3 }}>
                View all <ChevronRight size={12}/>
              </button>
            </div>
            {recentTx.length===0
              ? <div style={{ padding:"28px 0", textAlign:"center", color:C.muted, fontSize:12 }}>No transactions yet</div>
              : recentTx.map((t,i)=>{
                  const cc = CAT_PIE_COLORS[Object.keys(catToIcon).indexOf(t.category)%CAT_PIE_COLORS.length]||C.muted;
                  const Icon = catToIcon[t.category]||BadgeDollarSign;
                  const isIncome = t.type==="income";
                  return (
                    <div key={t._id} style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"11px 18px", borderTop:i>0?`1px solid ${C.border2}`:"none" }}>
                      <div style={{ display:"flex", alignItems:"center", gap:10 }}>
                        <div style={{ width:34, height:34, borderRadius:9, background:`${cc}15`, border:`1px solid ${cc}22`, display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
                          <Icon size={13} style={{ color:cc }}/>
                        </div>
                        <div>
                          <div style={{ fontSize:13, fontWeight:500, color:C.text }}>{t.merchant||"—"}</div>
                          <div style={{ fontSize:10.5, color:C.muted, marginTop:1 }}>
                            {new Date(t.date).toLocaleDateString("en-US",{day:"numeric",month:"short",year:"numeric"})}
                            {t.category&&<span style={{ marginLeft:6, padding:"1px 7px", borderRadius:100, background:`${cc}14`, color:cc, fontSize:10, fontWeight:600 }}>{t.category}</span>}
                          </div>
                        </div>
                      </div>
                      <span style={{ fontSize:14, fontWeight:700, color:isIncome?C.greenMid:C.red }}>
                        {isIncome?"+":"-"}${Math.abs(t.amount||0).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2})}
                      </span>
                    </div>
                  );
                })
            }
          </div>

        </div>
      )}

      {/* ── Transactions Tab ── */}
      {spendTab==="transactions" && (
        <TransactionsPage
          transactionService={transactionService}
          queryClient={queryClient}
          C={C}
          isPro={isPro}
          txLimitReached={txLimitReached}
          navigate={navigate}
          toast={dedupToast}
          setAddModalOpen={()=>openAdd()}
          pushNotif={pushNotif}
          hideHeader
        />
      )}

      {spendTab==="breakdown" && (
        <BreakdownTab
          C={C}
          apiTransactions={apiTransactions}
          monthlyChart={monthlyChart}
          budget={budget}
          onBudgetSaved={onBudgetSaved}
          isMobile={isMobile}
        />
      )}

      {spendTab==="reports" && (
        <ReportsTab
          C={C}
          apiTransactions={apiTransactions}
          monthlyChart={monthlyChart}
          isMobile={isMobile}
        />
      )}

    </div>
  );
}

/* ─── MonthlyBudgetWidget ────────────────────────────── */
function MonthlyBudgetWidget({ C, budget, totalExpense, setActiveNav, onBudgetSaved }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [inputVal, setInputVal]   = useState("");
  const [saving, setSaving]       = useState(false);

  const now          = new Date();
  const currentMonth = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,"0")}`;
  const monthLabel   = now.toLocaleDateString("en-US",{month:"long"});

  const spent  = totalExpense || 0;
  const limit  = budget?.amount || 0;
  const pct    = limit > 0 ? Math.min((spent / limit) * 100, 100) : 0;
  const over   = limit > 0 && spent > limit;
  const diff   = limit > 0 ? Math.abs(spent - limit) : 0;

  const fmt = n => {
    const abs = Math.abs(n||0);
    if (abs >= 1e6) return `$${(abs/1e6).toFixed(1)}M`;
    if (abs >= 1e3) return `$${(abs/1e3).toFixed(1)}k`;
    return `$${abs.toLocaleString("en-US",{maximumFractionDigits:0})}`;
  };

  const barColor = over ? "#ef4444" : pct > 80 ? "#f59e0b" : "#0d9488";

  const handleSave = async () => {
    const amount = parseFloat(inputVal);
    if (!amount || isNaN(amount) || amount <= 0) return;
    setSaving(true);
    try {
      await api.post("/dashboard/budget", { month: currentMonth, amount });
      onBudgetSaved?.();
      setModalOpen(false);
      setInputVal("");
    } catch(e) {
      dedupToast.error("Failed to save budget");
    } finally { setSaving(false); }
  };

  return (
    <>
      <div style={{ background:C.white, border:`1px solid ${C.border}`, borderRadius:16, padding:"16px 18px 14px" }}>
        {/* Header */}
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:12 }}>
          <div style={{ display:"flex", alignItems:"center", gap:6, cursor:"pointer" }} onClick={()=>setActiveNav("spending")}>
            <span style={{ fontSize:9, fontWeight:700, color:C.muted, textTransform:"uppercase", letterSpacing:"0.09em" }}>
              BUDGET IN {monthLabel.toUpperCase()}
            </span>
            <ChevronRight size={10} style={{ color:C.muted }}/>
          </div>
          <button type="button"
            onClick={()=>{ setInputVal(budget?.amount?.toString()||""); setModalOpen(true); }}
            style={{ width:26, height:26, borderRadius:7, background:"#ede9fe", border:"none", cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center" }}>
            <Plus size={12} style={{ color:"#6366f1" }}/>
          </button>
        </div>

        {!budget ? (
          <div style={{ textAlign:"center", padding:"12px 0 6px" }}>
            <div style={{ fontSize:11.5, color:C.muted, marginBottom:10, lineHeight:1.5 }}>
              No budget set for {monthLabel}
            </div>
            <button type="button"
              onClick={()=>{ setInputVal(""); setModalOpen(true); }}
              style={{ padding:"8px 18px", borderRadius:100, border:"none", background:"#111827", color:"#fff", fontSize:12, fontWeight:600, cursor:"pointer" }}>
              Set Monthly Budget
            </button>
          </div>
        ) : (
          <>
            <div style={{ marginBottom:10 }}>
              <div style={{ display:"flex", alignItems:"baseline", gap:6 }}>
                <span style={{ fontSize:22, fontWeight:700, color:over?C.red:C.text, letterSpacing:"-0.4px" }}>{fmt(spent)}</span>
                <span style={{ fontSize:12, color:C.muted }}>of {fmt(limit)}</span>
              </div>
              <div style={{ fontSize:10.5, color:over?C.red:C.greenMid, marginTop:2, fontWeight:600 }}>
                {over ? `${fmt(diff)} over budget` : `${fmt(diff)} remaining`}
              </div>
            </div>
            <div style={{ display:"flex", alignItems:"center", gap:8 }}>
              <div style={{ flex:1, height:5, borderRadius:99, background:C.border2, overflow:"hidden" }}>
                <div style={{ width:`${pct}%`, height:"100%", borderRadius:99, background:barColor, transition:"width 0.6s ease" }}/>
              </div>
              <span style={{ fontSize:10.5, fontWeight:700, color:barColor, flexShrink:0 }}>{Math.round(pct)}%</span>
            </div>
          </>
        )}
      </div>

      {modalOpen && (
        <div style={{ position:"fixed", inset:0, zIndex:400, display:"flex", alignItems:"center", justifyContent:"center", background:"rgba(0,0,0,0.45)", padding:16 }}
          onClick={()=>setModalOpen(false)}>
          <div style={{ background:C.white, borderRadius:20, border:`1px solid ${C.border}`, boxShadow:"0 24px 64px rgba(0,0,0,0.18)", width:"100%", maxWidth:380, padding:"28px 28px 24px" }}
            onClick={e=>e.stopPropagation()}>
            <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:20 }}>
              <div>
                <div style={{ fontSize:17, fontWeight:700, color:C.text }}>{budget ? "Edit Budget" : "Set Monthly Budget"}</div>
                <div style={{ fontSize:11.5, color:C.muted, marginTop:2 }}>{monthLabel} {now.getFullYear()}</div>
              </div>
              <button type="button" onClick={()=>setModalOpen(false)} style={{ background:"none", border:"none", cursor:"pointer", color:C.muted }}><X size={18}/></button>
            </div>
            <div style={{ marginBottom:20 }}>
              <label style={{ fontSize:11, fontWeight:600, color:C.sub, display:"block", marginBottom:6, textTransform:"uppercase", letterSpacing:"0.04em" }}>
                Total budget for {monthLabel}
              </label>
              <div style={{ position:"relative" }}>
                <span style={{ position:"absolute", left:13, top:"50%", transform:"translateY(-50%)", fontSize:14, color:C.muted, fontWeight:600 }}>$</span>
                <input
                  type="number" min="0" step="100"
                  value={inputVal}
                  onChange={e=>setInputVal(e.target.value)}
                  onKeyDown={e=>{ if(e.key==="Enter") handleSave(); }}
                  placeholder="e.g. 15000"
                  autoFocus
                  style={{ width:"100%", border:`1.5px solid ${C.border}`, borderRadius:10, padding:"12px 14px 12px 30px", fontSize:16, fontWeight:600, color:C.text, background:C.bg, outline:"none", fontFamily:"inherit", boxSizing:"border-box" }}
                  onFocus={e=>e.target.style.borderColor="#6366f1"}
                  onBlur={e=>e.target.style.borderColor=C.border}
                />
              </div>
              {budget && <div style={{ fontSize:11, color:C.muted, marginTop:6 }}>Current: {fmt(budget.amount)} · You can update anytime</div>}
            </div>
            <button type="button" onClick={handleSave} disabled={saving||!inputVal}
              style={{ width:"100%", padding:"13px 0", borderRadius:10, border:"none", background:"#111827", color:"#fff", fontSize:14, fontWeight:700, cursor:saving||!inputVal?"not-allowed":"pointer", opacity:saving||!inputVal?0.65:1, transition:"opacity 0.15s" }}>
              {saving ? "Saving…" : budget ? "Update Budget" : "Set Budget"}
            </button>
          </div>
        </div>
      )}
    </>
  );
}

/* ─── BreakdownTab ───────────────────────────────────── */
function BreakdownTab({ C, apiTransactions, monthlyChart, budget, onBudgetSaved, isMobile }) {
  const now          = new Date();
  const currentMonth = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,"0")}`;
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  const [budgetModalOpen, setBudgetModalOpen] = useState(false);
  const [budgetInput, setBudgetInput]         = useState("");
  const [budgetSaving, setBudgetSaving]       = useState(false);
  const [breakdownTab, setBreakdownTab]       = useState("expenses"); // "expenses" | "budget" | "income"
  const [timePeriod, setTimePeriod]           = useState("Monthly");
  const [periodDropOpen, setPeriodDropOpen]   = useState(false);
  const [showAllCats, setShowAllCats]         = useState(false);
  const timelineRef = useRef(null);
  const currentMonthBtnRef = useRef(null);
  const [tooltip, setTooltip] = useState(null); // { x, y, m, data, net }

  // Auto-scroll timeline to current month on mount
  useEffect(() => {
    if (timelineRef.current && currentMonthBtnRef.current) {
      const container = timelineRef.current;
      const btn = currentMonthBtnRef.current;
      const scrollTarget = btn.offsetLeft - container.clientWidth + btn.offsetWidth + 20;
      container.scrollLeft = Math.max(0, scrollTarget);
    }
  }, []);

  const allMonths = useMemo(() => {
    const fromChart = monthlyChart.map(m => m.month);
    const set = new Set([...fromChart, currentMonth]);
    return [...set].sort().reverse();
  }, [monthlyChart, currentMonth]);

  const prevMonthKey = useMemo(() => {
    const [y,mo] = selectedMonth.split("-").map(Number);
    const d = new Date(y, mo-2, 1);
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}`;
  }, [selectedMonth]);

  const monthTx = useMemo(() =>
    apiTransactions.filter(t => {
      const d = new Date(t.date);
      return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}` === selectedMonth;
    }),
  [apiTransactions, selectedMonth]);

  const prevMonthTx = useMemo(() =>
    apiTransactions.filter(t => {
      const d = new Date(t.date);
      return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}` === prevMonthKey;
    }),
  [apiTransactions, prevMonthKey]);

  const catTotals = useMemo(() => {
    const map = {};
    monthTx.filter(t=>t.type==="expense").forEach(t=>{
      const c = t.category||"Other";
      map[c] = (map[c]||0) + Math.abs(t.amount||0);
    });
    return map;
  }, [monthTx]);

  const incomeCatTotals = useMemo(() => {
    const map = {};
    monthTx.filter(t=>t.type==="income").forEach(t=>{
      const c = t.category||"Other Income";
      map[c] = (map[c]||0) + Math.abs(t.amount||0);
    });
    return map;
  }, [monthTx]);

  const prevCatTotals = useMemo(() => {
    const map = {};
    prevMonthTx.filter(t=>t.type==="expense").forEach(t=>{
      const c = t.category||"Other";
      map[c] = (map[c]||0) + Math.abs(t.amount||0);
    });
    return map;
  }, [prevMonthTx]);

  const totalSpent  = Object.values(catTotals).reduce((s,v)=>s+v, 0);
  const totalIncome = monthTx.filter(t=>t.type==="income").reduce((s,t)=>s+Math.abs(t.amount||0), 0);
  const netCashFlow = totalIncome - totalSpent;
  const isCurrentMonth = selectedMonth === currentMonth;
  const budgetAmt   = isCurrentMonth ? (budget?.amount || 0) : 0;
  const budgetPct   = budgetAmt > 0 ? Math.min((totalSpent/budgetAmt)*100, 100) : 0;
  const overBudget  = budgetAmt > 0 && totalSpent > budgetAmt;

  // Largest transactions
  const largestTx = useMemo(() =>
    [...monthTx].filter(t=>t.type==="expense").sort((a,b)=>Math.abs(b.amount||0)-Math.abs(a.amount||0)).slice(0,3),
  [monthTx]);

  // Most frequent expense categories
  const freqCats = useMemo(() => {
    const freq = {};
    monthTx.filter(t=>t.type==="expense").forEach(t=>{
      const c = t.category||"Other";
      freq[c] = (freq[c]||0) + 1;
    });
    return Object.entries(freq).sort((a,b)=>b[1]-a[1]).slice(0,3);
  }, [monthTx]);

  const fmt = n => {
    const abs = Math.abs(n||0), s = n<0?"-":"";
    if(abs>=1e6) return `${s}$${(abs/1e6).toFixed(1)}M`;
    if(abs>=1e3) return `${s}$${(abs/1e3).toFixed(1)}k`;
    return `${s}$${abs.toLocaleString("en-US",{maximumFractionDigits:0})}`;
  };

  const fmtFull = n => `$${Math.abs(n||0).toFixed(2)}`;

  const fmtMonthShort = m => {
    if(!m) return "";
    const [y,mo] = m.split("-").map(Number);
    return new Date(y,mo-1,1).toLocaleDateString("en-US",{month:"short",year:"2-digit"}).replace(" ","'");
  };

  const fmtMonth = m => {
    if(!m) return "";
    const [y,mo] = m.split("-").map(Number);
    return new Date(y,mo-1,1).toLocaleDateString("en-US",{month:"short",year:"numeric"});
  };

  const CAT_COLORS_BD = ["#f59e0b","#6366f1","#0d9488","#ec4899","#3b82f6","#ef4444","#8b5cf6","#d97706"];

  const activeRows = breakdownTab === "income"
    ? Object.entries(incomeCatTotals).sort((a,b)=>b[1]-a[1])
    : Object.entries(catTotals).sort((a,b)=>b[1]-a[1]);
  const activeTotal = breakdownTab === "income" ? totalIncome : totalSpent;
  const displayRows = showAllCats ? activeRows : activeRows.slice(0, 5);

  // Donut SVG data
  const donutData = activeRows.slice(0, 8);
  const donutTotal = activeTotal || 1;
  const R = 90, cx = 110, cy = 110, stroke = 22;
  const circ = 2 * Math.PI * R;
  let cumPct = 0;
  const donutSegments = donutData.map(([ , amt], i) => {
    const pct = amt / donutTotal;
    const offset = circ * (1 - cumPct);
    const dash = circ * pct;
    cumPct += pct;
    return { offset, dash, color: CAT_COLORS_BD[i % CAT_COLORS_BD.length] };
  });

  const handleBudgetSave = async () => {
    const amount = parseFloat(budgetInput);
    if(!amount||isNaN(amount)||amount<=0) return;
    setBudgetSaving(true);
    try {
      await api.post("/dashboard/budget",{ month: currentMonth, amount });
      onBudgetSaved?.();
      setBudgetModalOpen(false);
      setBudgetInput("");
    } catch(e) {
      dedupToast.error("Failed to save budget");
    } finally { setBudgetSaving(false); }
  };

  // Close period dropdown on outside click
  useEffect(() => {
    const handler = e => { if(!e.target.closest(".period-drop")) setPeriodDropOpen(false); };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  return (
    <div style={{ display:"flex", flexDirection:"column", gap:0, animation:"fadeUp 0.3s ease" }}>

      {/* ── Timeline fixed tooltip — rendered outside scroll/overflow contexts ── */}
      {tooltip && (
        <div style={{
          position:"fixed",
          left: tooltip.x,
          top: tooltip.y - 8,
          transform:"translateX(-50%) translateY(-100%)",
          background:"#ffffff",
          border:"1px solid #e5e7eb",
          borderRadius:12,
          padding:"12px 16px",
          boxShadow:"0 8px 28px rgba(0,0,0,0.13)",
          zIndex:9999,
          minWidth:210,
          pointerEvents:"none",
        }}>
          <div style={{ fontSize:13, fontWeight:700, color:"#111827", marginBottom:10 }}>{fmtMonth(tooltip.m)}</div>
          <div style={{ display:"flex", flexDirection:"column", gap:7 }}>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", gap:16 }}>
              <div style={{ display:"flex", alignItems:"center", gap:6 }}>
                <div style={{ width:8,height:8,borderRadius:99,background:"#bfdbfe" }}/>
                <span style={{ fontSize:12, color:"#6b7280" }}>Income</span>
              </div>
              <span style={{ fontSize:12, fontWeight:600, color:"#111827" }}>${tooltip.data.income.toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2})}</span>
            </div>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", gap:16 }}>
              <div style={{ display:"flex", alignItems:"center", gap:6 }}>
                <div style={{ width:8,height:8,borderRadius:99,background:"#3b82f6" }}/>
                <span style={{ fontSize:12, color:"#6b7280" }}>Expenses</span>
              </div>
              <span style={{ fontSize:12, fontWeight:600, color:"#111827" }}>-${tooltip.data.expense.toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2})}</span>
            </div>
            <div style={{ borderTop:"1px solid #f3f4f6", paddingTop:7, display:"flex", justifyContent:"space-between", alignItems:"center", gap:16 }}>
              <span style={{ fontSize:12, color:"#6b7280" }}>Net Cash Flow</span>
              <span style={{ fontSize:12, fontWeight:700, color: tooltip.net >= 0 ? "#10b981" : "#ef4444" }}>
                {tooltip.net >= 0 ? "" : "-"}${Math.abs(tooltip.net).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2})}
              </span>
            </div>
          </div>
          {/* Arrow */}
          <div style={{ position:"absolute", bottom:-6, left:"50%", transform:"translateX(-50%) rotate(45deg)", width:10, height:10, background:"#ffffff", borderRight:"1px solid #e5e7eb", borderBottom:"1px solid #e5e7eb" }}/>
        </div>
      )}

      {/* ── TIME PERIOD + TIMELINE ── */}
      <div style={{ background:C.white, border:`1px solid ${C.border}`, borderRadius:16, padding:"16px 0 0", marginBottom:16, position:"relative", overflow:"visible" }}>
        {/* Header row */}
        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:16, padding:"0 20px" }}>
          <div style={{ fontSize:9, fontWeight:700, color:C.muted, textTransform:"uppercase", letterSpacing:"0.10em" }}>Time Period</div>
          {/* Period dropdown — high z-index so it overflows the card */}
          <div className="period-drop" style={{ position:"relative", zIndex:200 }}>
            <button type="button" onClick={()=>setPeriodDropOpen(v=>!v)}
              style={{ display:"flex", alignItems:"center", gap:5, padding:"5px 12px", borderRadius:8, border:`1px solid ${C.border}`, background:C.white, fontSize:12, fontWeight:600, color:C.text, cursor:"pointer", fontFamily:"inherit" }}>
              {timePeriod} <ChevronDown size={12}/>
            </button>
            {periodDropOpen && (
              <div style={{ position:"absolute", right:0, top:"calc(100% + 4px)", background:C.white, border:`1px solid ${C.border}`, borderRadius:10, boxShadow:"0 12px 32px rgba(0,0,0,0.14)", zIndex:300, minWidth:130 }}>
                {["Weekly","Monthly","Quarterly","Yearly"].map(p=>(
                  <button key={p} type="button"
                    onClick={()=>{ setTimePeriod(p); setPeriodDropOpen(false); setSelectedMonth(currentMonth); }}
                    style={{ display:"block", width:"100%", textAlign:"left", padding:"9px 16px", background:timePeriod===p?"#f3f4f6":"transparent", border:"none", fontSize:13, fontWeight:timePeriod===p?700:400, color:C.text, cursor:"pointer", fontFamily:"inherit" }}>
                    {p}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Timeline: full month history with data bars + hover tooltip */}
        {(() => {
          // Build full period list: 24 months back from current month → current month (always show all, even if empty)
          const periodList = [];
          const [cy, cm] = currentMonth.split("-").map(Number);
          for (let i = 23; i >= 0; i--) {
            const d = new Date(cy, cm - 1 - i, 1);
            periodList.push(`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}`);
          }

          // Build per-month income/expense totals from transactions
          const monthData = {};
          apiTransactions.forEach(t => {
            const d = new Date(t.date);
            const key = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}`;
            if (!monthData[key]) monthData[key] = { income:0, expense:0 };
            if (t.type === "income")  monthData[key].income  += Math.abs(t.amount||0);
            if (t.type === "expense") monthData[key].expense += Math.abs(t.amount||0);
          });

          // Max value for bar scaling
          const maxVal = Math.max(1, ...periodList.map(m => Math.max(monthData[m]?.income||0, monthData[m]?.expense||0)));
          const BAR_MAX_H = 28;

          const selIdx = periodList.indexOf(selectedMonth);
          const canPrev = selIdx > 0;
          const canNext = selIdx < periodList.length - 1;

          return (
            <div style={{ display:"flex", alignItems:"stretch", gap:0, padding:"0 12px" }}>
              {/* Left arrow */}
              <button type="button" onClick={()=>{ if(canPrev) setSelectedMonth(periodList[selIdx-1]); }}
                disabled={!canPrev}
                style={{ flexShrink:0, width:28, display:"flex", alignItems:"center", justifyContent:"center", background:"none", border:"none", cursor:canPrev?"pointer":"default", color:canPrev?C.sub:C.border, padding:0, borderRadius:6, transition:"color 0.15s" }}>
                <ChevronRight size={15} style={{ transform:"rotate(180deg)" }}/>
              </button>

              {/* Scrollable timeline */}
              <div style={{ flex:1, overflowX:"auto", overflowY:"visible", WebkitOverflowScrolling:"touch" }} ref={timelineRef}>
                <div style={{ display:"flex", alignItems:"flex-end", gap:0, minWidth:"max-content", borderBottom:`1px solid ${C.border2}`, paddingBottom:0 }}>
                  {periodList.map((m, idx) => {
                    const isSelected = m === selectedMonth;
                    const isCurrentPeriod = m === currentMonth;
                    const data = monthData[m] || { income:0, expense:0 };
                    const hasData = data.income > 0 || data.expense > 0;
                    const incH = hasData ? Math.max(3, Math.round((data.income / maxVal) * BAR_MAX_H)) : 0;
                    const expH = hasData ? Math.max(3, Math.round((data.expense / maxVal) * BAR_MAX_H)) : 0;
                    const net = data.income - data.expense;

                    return (
                      <div key={m} ref={isCurrentPeriod ? currentMonthBtnRef : null} style={{ position:"relative", flexShrink:0 }}
                        onMouseEnter={e => {
                          const rect = e.currentTarget.getBoundingClientRect();
                          setTooltip({ x: rect.left + rect.width / 2, y: rect.top, m, data, net });
                        }}
                        onMouseLeave={() => setTooltip(null)}>

                        <button type="button" onClick={()=>setSelectedMonth(m)}
                          style={{ flexShrink:0, padding:"0 12px 12px", paddingTop:8, background: isSelected ? "#f0fdf9" : "transparent", border:"none", cursor:"pointer", fontFamily:"inherit", display:"flex", flexDirection:"column", alignItems:"center", gap:0, position:"relative", borderRadius: isSelected ? "8px 8px 0 0" : 0, transition:"background 0.15s", minWidth:64 }}>

                          {/* Bar area — fixed height so all bars are bottom-aligned */}
                          <div style={{ height: BAR_MAX_H + 4, display:"flex", alignItems:"flex-end", justifyContent:"center", gap:2, marginBottom:6 }}>
                            {hasData ? (
                              <>
                                <div style={{ width:4, height:incH, borderRadius:"2px 2px 0 0", background:"#bfdbfe", transition:"height 0.3s" }}/>
                                <div style={{ width:4, height:expH, borderRadius:"2px 2px 0 0", background:"#3b82f6", transition:"height 0.3s" }}/>
                              </>
                            ) : (
                              <div style={{ width:2, height:8, borderRadius:1, background: isSelected ? C.teal : C.border2 }}/>
                            )}
                          </div>

                          <span style={{ fontSize:11, fontWeight:isSelected?700:400, color:isSelected?C.teal:C.muted, whiteSpace:"nowrap" }}>
                            {fmtMonthShort(m)}
                          </span>

                          {isSelected && (
                            <div style={{ position:"absolute", bottom:0, left:0, right:0, height:2, background:C.teal, borderRadius:"2px 2px 0 0" }}/>
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Right arrow */}
              <button type="button" onClick={()=>{ if(canNext) setSelectedMonth(periodList[selIdx+1]); }}
                disabled={!canNext}
                style={{ flexShrink:0, width:28, display:"flex", alignItems:"center", justifyContent:"center", background:"none", border:"none", cursor:canNext?"pointer":"default", color:canNext?C.sub:C.border, padding:0, borderRadius:6, transition:"color 0.15s" }}>
                <ChevronRight size={15}/>
              </button>
            </div>
          );
        })()}
      </div>

      {/* ── MAIN CONTENT: left panel + right sidebar ── */}
      <div style={{ display:"grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 280px", gap:16, alignItems:"start" }}>

        {/* LEFT: category breakdown panel */}
        <div style={{ background:C.white, border:`1px solid ${C.border}`, borderRadius:16, overflow:"hidden" }}>

          {/* Tabs: Expenses / Budget / Income */}
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", borderBottom:`1px solid ${C.border2}` }}>
            {[["expenses","Expenses"],["budget","Budget"],["income","Income"]].map(([id,label])=>(
              <button key={id} type="button" onClick={()=>setBreakdownTab(id)}
                style={{ padding:"13px 0", background:"none", border:"none", borderBottom:`2px solid ${breakdownTab===id?"#111827":"transparent"}`, fontSize:13, fontWeight:breakdownTab===id?700:400, color:breakdownTab===id?C.text:C.muted, cursor:"pointer", fontFamily:"inherit", transition:"all 0.15s" }}>
                {label}
              </button>
            ))}
          </div>

          {/* Budget tab content */}
          {breakdownTab === "budget" ? (
            <div style={{ padding:"24px 24px" }}>
              {budgetAmt > 0 ? (
                <>
                  <div style={{ textAlign:"center", marginBottom:24 }}>
                    <div style={{ fontSize:11, fontWeight:600, color:C.muted, textTransform:"uppercase", letterSpacing:"0.07em", marginBottom:6 }}>Budget for {fmtMonth(selectedMonth)}</div>
                    <div style={{ fontSize:32, fontWeight:800, color:C.text, letterSpacing:"-0.5px" }}>{fmt(budgetAmt)}</div>
                  </div>
                  {/* Budget donut */}
                  <div style={{ display:"flex", justifyContent:"center", marginBottom:20 }}>
                    <svg width={220} height={220} viewBox="0 0 220 220">
                      <circle cx={110} cy={110} r={R} fill="none" stroke={C.border2} strokeWidth={stroke}/>
                      <circle cx={110} cy={110} r={R} fill="none"
                        stroke={overBudget?"#ef4444":budgetPct>80?"#f59e0b":"#0d9488"}
                        strokeWidth={stroke}
                        strokeDasharray={`${(budgetPct/100)*circ} ${circ}`}
                        strokeLinecap="round"
                        transform={`rotate(-90 110 110)`}
                        style={{ transition:"stroke-dasharray 0.6s ease" }}
                      />
                      <text x={110} y={105} textAnchor="middle" style={{ fontSize:22, fontWeight:800, fill:C.text, fontFamily:"Inter,sans-serif" }}>{fmt(totalSpent)}</text>
                      <text x={110} y={125} textAnchor="middle" style={{ fontSize:11, fill:C.muted, fontFamily:"Inter,sans-serif" }}>Spent this month</text>
                    </svg>
                  </div>
                  {/* Budget progress bar */}
                  <div style={{ marginBottom:16 }}>
                    <div style={{ display:"flex", justifyContent:"space-between", marginBottom:6 }}>
                      <span style={{ fontSize:11, color:C.muted }}>Spent</span>
                      <span style={{ fontSize:11, fontWeight:700, color:overBudget?C.red:C.text }}>{budgetPct.toFixed(0)}%</span>
                    </div>
                    <div style={{ height:8, borderRadius:99, background:C.border2, overflow:"hidden" }}>
                      <div style={{ width:`${budgetPct}%`, height:"100%", borderRadius:99, background:overBudget?"#ef4444":budgetPct>80?"#f59e0b":"#0d9488", transition:"width 0.6s ease" }}/>
                    </div>
                    <div style={{ display:"flex", justifyContent:"space-between", marginTop:6 }}>
                      <span style={{ fontSize:11, color:C.muted }}>{fmt(totalSpent)} spent</span>
                      <span style={{ fontSize:11, color:C.muted }}>{fmt(budgetAmt)} budget</span>
                    </div>
                  </div>
                  {overBudget && (
                    <div style={{ background:"#fef2f2", border:"1px solid #fca5a5", borderRadius:10, padding:"10px 14px", fontSize:12, color:C.red, fontWeight:600, textAlign:"center", marginBottom:12 }}>
                      ⚠️ Over budget by {fmt(totalSpent - budgetAmt)}
                    </div>
                  )}
                  {isCurrentMonth && (
                    <button type="button" onClick={()=>{ setBudgetInput(budgetAmt?.toString()||""); setBudgetModalOpen(true); }}
                      style={{ width:"100%", padding:"10px 0", borderRadius:10, border:`1px solid ${C.border}`, background:"transparent", color:C.text, fontSize:13, fontWeight:600, cursor:"pointer", fontFamily:"inherit" }}>
                      Edit Budget
                    </button>
                  )}
                </>
              ) : (
                <div style={{ textAlign:"center", padding:"40px 0" }}>
                  <div style={{ fontSize:38, marginBottom:12 }}>🎯</div>
                  <div style={{ fontSize:14, fontWeight:700, color:C.text, marginBottom:6 }}>No budget set</div>
                  <div style={{ fontSize:12, color:C.muted, marginBottom:20 }}>Set a monthly budget to track your spending against a goal.</div>
                  {isCurrentMonth && (
                    <button type="button" onClick={()=>{ setBudgetInput(""); setBudgetModalOpen(true); }}
                      style={{ padding:"10px 24px", borderRadius:10, border:"none", background:"#111827", color:"#fff", fontSize:13, fontWeight:600, cursor:"pointer", fontFamily:"inherit" }}>
                      Set Budget
                    </button>
                  )}
                </div>
              )}
            </div>
          ) : (
            <>
              {/* Donut chart */}
              <div style={{ display:"flex", justifyContent:"center", padding:"28px 24px 12px" }}>
                <svg width={220} height={220} viewBox="0 0 220 220">
                  <circle cx={cx} cy={cy} r={R} fill="none" stroke={C.border2} strokeWidth={stroke}/>
                  {activeTotal === 0 ? (
                    <circle cx={cx} cy={cy} r={R} fill="none" stroke={C.border2} strokeWidth={stroke}/>
                  ) : donutSegments.map((seg, i) => (
                    <circle key={i} cx={cx} cy={cy} r={R} fill="none"
                      stroke={seg.color} strokeWidth={stroke}
                      strokeDasharray={`${seg.dash} ${circ - seg.dash}`}
                      strokeDashoffset={seg.offset}
                      transform={`rotate(-90 ${cx} ${cy})`}
                      style={{ transition:"stroke-dasharray 0.6s ease" }}
                    />
                  ))}
                  <text x={cx} y={cy - 10} textAnchor="middle" style={{ fontSize:22, fontWeight:800, fill:C.text, fontFamily:"Inter,sans-serif" }}>
                    {fmt(activeTotal)}
                  </text>
                  <text x={cx} y={cy + 12} textAnchor="middle" style={{ fontSize:11, fill:C.muted, fontFamily:"Inter,sans-serif" }}>
                    {breakdownTab === "income" ? "Earned this month" : "Spent this month"}
                  </text>
                </svg>
              </div>

              {/* View by label */}
              <div style={{ display:"flex", alignItems:"center", justifyContent:"flex-end", padding:"0 20px 10px", gap:8 }}>
                <span style={{ fontSize:11, color:C.muted }}>View by</span>
                <span style={{ fontSize:11, fontWeight:600, color:C.text, background:C.bg, border:`1px solid ${C.border}`, borderRadius:6, padding:"2px 10px", display:"flex", alignItems:"center", gap:4 }}>
                  Category <ChevronDown size={10}/>
                </span>
              </div>

              {/* Category table */}
              {activeRows.length === 0 ? (
                <div style={{ padding:"32px 0", textAlign:"center", color:C.muted, fontSize:12 }}>
                  No {breakdownTab === "income" ? "income" : "expense"} transactions in {fmtMonth(selectedMonth)}
                </div>
              ) : (
                <>
                  <div style={{ overflowX:"auto" }}>
                    <table style={{ width:"100%", borderCollapse:"collapse" }}>
                      <thead>
                        <tr style={{ borderTop:`1px solid ${C.border2}`, borderBottom:`1px solid ${C.border2}` }}>
                          <th style={{ padding:"9px 20px", textAlign:"left", fontSize:10, fontWeight:600, color:C.muted, letterSpacing:"0.04em" }}>Category</th>
                          <th style={{ padding:"9px 20px", textAlign:"right", fontSize:10, fontWeight:600, color:C.muted, letterSpacing:"0.04em", display:"flex", alignItems:"center", justifyContent:"flex-end", gap:4 }}>
                            Amount spent <ArrowDownRight size={10}/>
                          </th>
                          <th style={{ padding:"9px 20px", textAlign:"right", fontSize:10, fontWeight:600, color:C.muted, letterSpacing:"0.04em" }}>% of expenses</th>
                          <th style={{ padding:"9px 20px", textAlign:"right", fontSize:10, fontWeight:600, color:C.muted, letterSpacing:"0.04em", display:"flex", alignItems:"center", justifyContent:"flex-end", gap:4 }}>
                            Filter change <ArrowUpRight size={10}/>
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {displayRows.map(([cat,amt],i)=>{
                          const pct    = activeTotal>0 ? ((amt/activeTotal)*100).toFixed(0) : "0";
                          const prev   = prevCatTotals[cat]||0;
                          const change = prev>0 ? (((amt-prev)/prev)*100).toFixed(0) : null;
                          const color  = CAT_COLORS_BD[i%CAT_COLORS_BD.length];
                          const Icon   = catToIcon[cat]||BadgeDollarSign;
                          return (
                            <tr key={cat} style={{ borderBottom:`1px solid ${C.border2}` }}
                              onMouseEnter={e=>e.currentTarget.style.background="#f9f9f7"}
                              onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
                              <td style={{ padding:"13px 20px" }}>
                                <div style={{ display:"flex", alignItems:"center", gap:10 }}>
                                  <div style={{ width:32,height:32,borderRadius:99,background:`${color}20`,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0 }}>
                                    <Icon size={13} style={{ color }}/>
                                  </div>
                                  <span style={{ fontSize:13, fontWeight:500, color:C.text }}>{cat}</span>
                                </div>
                              </td>
                              <td style={{ padding:"13px 20px", textAlign:"right", fontSize:13, fontWeight:600, color:C.text }}>{fmt(amt)}</td>
                              <td style={{ padding:"13px 20px", textAlign:"right", fontSize:13, color:C.muted }}>{pct}%</td>
                              <td style={{ padding:"13px 20px", textAlign:"right" }}>
                                {change===null ? (
                                  <span style={{ fontSize:11.5, color:C.muted, background:C.bg, border:`1px solid ${C.border}`, borderRadius:6, padding:"2px 8px" }}>0%  •</span>
                                ) : (
                                  <span style={{ fontSize:11.5, fontWeight:600, color:parseFloat(change)>0?C.red:C.greenMid, background:parseFloat(change)>0?"#fef2f2":C.greenBg, border:`1px solid ${parseFloat(change)>0?"#fca5a5":C.greenBg2}`, borderRadius:6, padding:"2px 8px" }}>
                                    {parseFloat(change)>0?"+":""}{change}%  {parseFloat(change)>0?"▲":"▼"}
                                  </span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                  {activeRows.length > 5 && (
                    <div style={{ borderTop:`1px solid ${C.border2}`, padding:"12px 0", textAlign:"center" }}>
                      <button type="button" onClick={()=>setShowAllCats(v=>!v)}
                        style={{ background:"none", border:"none", fontSize:12, fontWeight:600, color:C.teal, cursor:"pointer", fontFamily:"inherit" }}>
                        {showAllCats ? "Show less" : `Show all (${activeRows.length})`}
                      </button>
                    </div>
                  )}
                </>
              )}
            </>
          )}
        </div>

        {/* RIGHT: sidebar */}
        <div style={{ display:"flex", flexDirection:"column", gap:12 }}>

          {/* Cash Flow */}
          <div style={{ background:C.white, border:`1px solid ${C.border}`, borderRadius:14, padding:"16px 18px" }}>
            <div style={{ fontSize:9, fontWeight:700, color:C.muted, textTransform:"uppercase", letterSpacing:"0.10em", marginBottom:14 }}>Cash Flow</div>
            <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
              {/* Income row */}
              <div>
                <div style={{ display:"flex", justifyContent:"space-between", marginBottom:5 }}>
                  <span style={{ fontSize:12, color:C.sub }}>Income</span>
                  <span style={{ fontSize:12, fontWeight:700, color:C.text }}>{fmtFull(totalIncome)}</span>
                </div>
                <div style={{ height:4, borderRadius:99, background:C.border2, overflow:"hidden" }}>
                  <div style={{ width: totalIncome > 0 ? "100%" : "2%", height:"100%", borderRadius:99, background:C.teal }}/>
                </div>
              </div>
              {/* Expenses row */}
              <div>
                <div style={{ display:"flex", justifyContent:"space-between", marginBottom:5 }}>
                  <span style={{ fontSize:12, color:C.sub }}>Expenses</span>
                  <span style={{ fontSize:12, fontWeight:700, color:C.red }}>-{fmtFull(totalSpent)}</span>
                </div>
                <div style={{ height:4, borderRadius:99, background:C.border2, overflow:"hidden" }}>
                  <div style={{ width: totalIncome > 0 ? `${Math.min((totalSpent/Math.max(totalIncome,1))*100,100)}%` : "100%", height:"100%", borderRadius:99, background:C.blue }}/>
                </div>
              </div>
              {/* Divider + Net */}
              <div style={{ borderTop:`1px solid ${C.border2}`, paddingTop:10, display:"flex", justifyContent:"space-between" }}>
                <span style={{ fontSize:12, color:C.sub }}>Net Cash Flow</span>
                <span style={{ fontSize:12, fontWeight:700, color:netCashFlow>=0?C.greenMid:C.red }}>{netCashFlow>=0?"":"-"}{fmtFull(Math.abs(netCashFlow))}</span>
              </div>
            </div>
          </div>

          {/* Largest Transactions */}
          <div style={{ background:C.white, border:`1px solid ${C.border}`, borderRadius:14, padding:"16px 18px" }}>
            <div style={{ fontSize:9, fontWeight:700, color:C.muted, textTransform:"uppercase", letterSpacing:"0.10em", marginBottom:14 }}>Largest Transactions</div>
            {largestTx.length === 0 ? (
              <div style={{ fontSize:12, color:C.muted, textAlign:"center", padding:"16px 0" }}>No transactions this month</div>
            ) : largestTx.map((tx,i) => {
              const color = CAT_COLORS_BD[i % CAT_COLORS_BD.length];
              const Icon = catToIcon[tx.category] || BadgeDollarSign;
              const d = new Date(tx.date);
              const dateStr = d.toLocaleDateString("en-US",{month:"short",day:"numeric"});
              return (
                <div key={tx._id||i} style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:i<largestTx.length-1?12:0 }}>
                  <div style={{ display:"flex", alignItems:"center", gap:9 }}>
                    <div style={{ width:30,height:30,borderRadius:8,background:`${color}18`,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0 }}>
                      <Icon size={12} style={{ color }}/>
                    </div>
                    <div>
                      <div style={{ fontSize:12, fontWeight:600, color:C.text }}>{tx.merchant||tx.category||"Expense"}</div>
                      <div style={{ fontSize:10.5, color:C.muted }}>{dateStr}</div>
                    </div>
                  </div>
                  <div style={{ display:"flex", alignItems:"center", gap:6 }}>
                    <div style={{ width:8, height:8, borderRadius:99, background:color, flexShrink:0 }}/>
                    <span style={{ fontSize:12, fontWeight:700, color:C.text }}>{fmtFull(Math.abs(tx.amount||0))}</span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Most Frequent Expenses */}
          <div style={{ background:C.white, border:`1px solid ${C.border}`, borderRadius:14, padding:"16px 18px" }}>
            <div style={{ fontSize:9, fontWeight:700, color:C.muted, textTransform:"uppercase", letterSpacing:"0.10em", marginBottom:14 }}>Most Frequent Expenses</div>
            {freqCats.length === 0 ? (
              <div style={{ display:"flex", flexDirection:"column", alignItems:"center", padding:"20px 0", gap:8 }}>
                <div style={{ fontSize:24 }}>🔗</div>
                <div style={{ fontSize:11.5, color:C.muted, textAlign:"center", lineHeight:1.5 }}>No transactions found in your accounts for the selected month</div>
              </div>
            ) : freqCats.map(([cat, count], i) => {
              const color = CAT_COLORS_BD[i % CAT_COLORS_BD.length];
              const Icon = catToIcon[cat] || BadgeDollarSign;
              return (
                <div key={cat} style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:i<freqCats.length-1?10:0 }}>
                  <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                    <div style={{ width:28,height:28,borderRadius:7,background:`${color}18`,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0 }}>
                      <Icon size={11} style={{ color }}/>
                    </div>
                    <span style={{ fontSize:12, color:C.text }}>{cat}</span>
                  </div>
                  <span style={{ fontSize:11, color:C.muted }}>{count}x</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Budget modal */}
      {budgetModalOpen && (
        <div style={{ position:"fixed",inset:0,zIndex:400,display:"flex",alignItems:"center",justifyContent:"center",background:"rgba(0,0,0,0.45)",padding:16 }}
          onClick={()=>setBudgetModalOpen(false)}>
          <div style={{ background:C.white,borderRadius:20,border:`1px solid ${C.border}`,boxShadow:"0 24px 64px rgba(0,0,0,0.18)",width:"100%",maxWidth:380,padding:"28px 28px 24px" }}
            onClick={e=>e.stopPropagation()}>
            <div style={{ display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:20 }}>
              <div>
                <div style={{ fontSize:17,fontWeight:700,color:C.text }}>{budgetAmt>0?"Edit Budget":"Set Monthly Budget"}</div>
                <div style={{ fontSize:11.5,color:C.muted,marginTop:2 }}>
                  {new Date().toLocaleDateString("en-US",{month:"long"})} {new Date().getFullYear()}
                </div>
              </div>
              <button type="button" onClick={()=>setBudgetModalOpen(false)} style={{ background:"none",border:"none",cursor:"pointer",color:C.muted }}><X size={18}/></button>
            </div>
            <div style={{ marginBottom:20 }}>
              <label style={{ fontSize:11,fontWeight:600,color:C.sub,display:"block",marginBottom:6,textTransform:"uppercase",letterSpacing:"0.04em" }}>Total budget for this month</label>
              <div style={{ position:"relative" }}>
                <span style={{ position:"absolute",left:13,top:"50%",transform:"translateY(-50%)",fontSize:14,color:C.muted,fontWeight:600 }}>$</span>
                <input type="number" min="0" step="100" value={budgetInput}
                  onChange={e=>setBudgetInput(e.target.value)}
                  onKeyDown={e=>{ if(e.key==="Enter") handleBudgetSave(); }}
                  placeholder="e.g. 15000" autoFocus
                  style={{ width:"100%",border:`1.5px solid ${C.border}`,borderRadius:10,padding:"12px 14px 12px 30px",fontSize:16,fontWeight:600,color:C.text,background:C.bg,outline:"none",fontFamily:"inherit",boxSizing:"border-box" }}
                  onFocus={e=>e.target.style.borderColor="#6366f1"}
                  onBlur={e=>e.target.style.borderColor=C.border}
                />
              </div>
              {budgetAmt>0 && <div style={{ fontSize:11,color:C.muted,marginTop:6 }}>Current: {fmt(budgetAmt)}</div>}
            </div>
            <button type="button" onClick={handleBudgetSave} disabled={budgetSaving||!budgetInput}
              style={{ width:"100%",padding:"13px 0",borderRadius:10,border:"none",background:"#111827",color:"#fff",fontSize:14,fontWeight:700,cursor:budgetSaving||!budgetInput?"not-allowed":"pointer",opacity:budgetSaving||!budgetInput?0.65:1,transition:"opacity 0.15s" }}>
              {budgetSaving?"Saving…":budgetAmt>0?"Update Budget":"Set Budget"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function TransactionsPage({ transactionService, queryClient, C, isPro, txLimitReached, navigate, toast, setAddModalOpen, pushNotif, hideHeader }) {
  const ROUTES_TX = ROUTES;

  // ── Own query — fetch all transactions (not capped at 20) ──
  const { user: txUser } = useAuthContext();
  const { data: txRes, isLoading: txLoading } = useQuery({
    queryKey: ["transactions-page", txUser?._id],
    queryFn: () => transactionService.getList({ limit: 500 }).then(r => r.data),
    enabled: !!txUser?._id,
    staleTime: 0,
    refetchOnMount: true,
  });
  const apiTransactions = txRes?.transactions || [];

  // ── Filter sidebar & select mode state ─────────────────
  const [filterSidebarOpen, setFilterSidebarOpen] = useState(false);
  const [selectMode, setSelectMode]               = useState(false);
  const [dotsMenuOpen, setDotsMenuOpen]           = useState(false);
  const dotsRef = useRef(null);

  // Filter sidebar draft state (applied on "Apply")
  const [draftDateFrom,  setDraftDateFrom]  = useState("");
  const [draftDateTo,    setDraftDateTo]    = useState("");
  const [draftType,      setDraftType]      = useState("all");
  const [draftCategories,setDraftCategories]= useState([]); // []= all
  const [draftAmtMin,    setDraftAmtMin]    = useState("");
  const [draftAmtMax,    setDraftAmtMax]    = useState("");
  const [draftMerchant,  setDraftMerchant]  = useState("");
  // Expanded filter sections
  const [expandedSection, setExpandedSection] = useState(null);

  // Close dots menu on outside click
  useEffect(() => {
    const h = e => { if (dotsRef.current && !dotsRef.current.contains(e.target)) setDotsMenuOpen(false); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  // ── Core filter/sort/selection state ──────────────────
  const [search, setSearch]                 = useState("");
  const [dateFrom, setDateFrom]             = useState("");
  const [dateTo, setDateTo]                 = useState("");
  const [typeFilter, setTypeFilter]         = useState("all");
  const [catFilter, setCatFilter]           = useState([]);
  const [amtMin, setAmtMin]                 = useState("");
  const [amtMax, setAmtMax]                 = useState("");
  const [merchantFilter, setMerchantFilter] = useState("");
  const [sortField, setSortField]           = useState("date");
  const [sortDir, setSortDir]               = useState("desc");
  const [selected, setSelected]             = useState(new Set());
  const [editingId, setEditingId]           = useState(null);
  const [editDraft, setEditDraft]           = useState({});
  const [bulkLoading, setBulkLoading]       = useState(false);
  const [confirmBulk, setConfirmBulk]       = useState(false);
  const [allFilteredSelected, setAllFilteredSelected] = useState(false);
  const [page, setPage]                     = useState(1);
  const PER_PAGE = 20;

  // ── Derived list ───────────────────────────────────────
  const filtered = useMemo(() => {
    let list = [...apiTransactions];
    if (search.trim()) { const q = search.toLowerCase(); list = list.filter(t => (t.merchant||"").toLowerCase().includes(q)||(t.category||"").toLowerCase().includes(q)||(t.notes||"").toLowerCase().includes(q)); }
    if (typeFilter !== "all") list = list.filter(t => t.type === typeFilter);
    if (catFilter.length > 0) list = list.filter(t => catFilter.includes(t.category));
    if (merchantFilter.trim()) { const mq = merchantFilter.toLowerCase(); list = list.filter(t => (t.merchant||"").toLowerCase().includes(mq)); }
    if (dateFrom) { const from = new Date(dateFrom); list = list.filter(t => new Date(t.date) >= from); }
    if (dateTo)   { const to = new Date(dateTo); to.setHours(23,59,59,999); list = list.filter(t => new Date(t.date) <= to); }
    if (amtMin !== "") list = list.filter(t => Math.abs(t.amount||0) >= parseFloat(amtMin));
    if (amtMax !== "") list = list.filter(t => Math.abs(t.amount||0) <= parseFloat(amtMax));
    list.sort((a, b) => {
      let va, vb;
      if (sortField === "date") { va = new Date(a.date); vb = new Date(b.date); }
      else if (sortField === "amount") { va = a.amount; vb = b.amount; }
      else { va = (a[sortField]||"").toString().toLowerCase(); vb = (b[sortField]||"").toString().toLowerCase(); }
      if (va < vb) return sortDir === "asc" ? -1 : 1;
      if (va > vb) return sortDir === "asc" ?  1 : -1;
      return 0;
    });
    return list;
  }, [apiTransactions, search, typeFilter, catFilter, merchantFilter, dateFrom, dateTo, amtMin, amtMax, sortField, sortDir]);

  const totalPages   = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const paginated    = filtered.slice((page-1)*PER_PAGE, page*PER_PAGE);
  const allSelected  = paginated.length > 0 && paginated.every(t => selected.has(t._id));
  const someSelected = selected.size > 0;
  const effectiveSelected = allFilteredSelected ? new Set(filtered.map(t => t._id)) : selected;
  const effectiveCount    = allFilteredSelected ? filtered.length : selected.size;
  const hasFilters = search || dateFrom || dateTo || typeFilter !== "all" || catFilter.length > 0 || amtMin !== "" || amtMax !== "" || merchantFilter;

  useEffect(() => { setPage(1); }, [search, typeFilter, catFilter, merchantFilter, dateFrom, dateTo, amtMin, amtMax, sortField, sortDir]);

  const totalIncome  = filtered.filter(t => t.type === "income").reduce((s,t) => s + t.amount, 0);
  const totalExpense = filtered.filter(t => t.type === "expense").reduce((s,t) => s + t.amount, 0);
  const sortedByDate = [...filtered].sort((a,b) => new Date(a.date)-new Date(b.date));
  const dateMin = sortedByDate.length ? sortedByDate[0].date : null;
  const dateMax = sortedByDate.length ? sortedByDate[sortedByDate.length-1].date : null;
  const fmtDateRange = (d) => d ? new Date(d).toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric"}) : "—";

  // ── Handlers ──────────────────────────────────────────
  const toggleSort = (field) => { if (sortField === field) setSortDir(d => d === "asc" ? "desc" : "asc"); else { setSortField(field); setSortDir("desc"); } };
  const toggleRow = (id) => setSelected(s => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const toggleAll = () => {
    if (allSelected) { setSelected(s => { const n = new Set(s); paginated.forEach(t => n.delete(t._id)); return n; }); }
    else { setSelected(s => { const n = new Set(s); paginated.forEach(t => n.add(t._id)); return n; }); }
  };
  const startEdit = (t) => { setEditingId(t._id); setEditDraft({ merchant: t.merchant||"", category: t.category||"", amount: Math.abs(t.amount), type: t.type, date: t.date ? t.date.slice(0,10) : "", notes: t.notes||"" }); };
  const cancelEdit = () => { setEditingId(null); setEditDraft({}); };
  const saveEdit = async (id) => {
    try {
      await transactionService.update(id, { merchant: editDraft.merchant, category: editDraft.category, amount: parseFloat(editDraft.amount), type: editDraft.type, date: editDraft.date, notes: editDraft.notes });
      queryClient.invalidateQueries({ queryKey: ["transactions"] }); queryClient.invalidateQueries({ queryKey: ["transactions-page"] }); queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      dedupToast.success("Transaction updated"); if(pushNotif) pushNotif("success","Transaction updated successfully");
      setEditingId(null); setEditDraft({});
    } catch (err) { dedupToast.error(err?.response?.data?.message || err?.message || "Failed to update"); }
  };
  const deleteSingle = async (id) => {
    try {
      await transactionService.delete(id);
      queryClient.invalidateQueries({ queryKey: ["transactions"] }); queryClient.invalidateQueries({ queryKey: ["transactions-page"] }); queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      dedupToast.success("Transaction deleted"); if(pushNotif) pushNotif("info","A transaction was deleted");
      setSelected(s => { const n = new Set(s); n.delete(id); return n; }); setPage(1);
    } catch (err) { dedupToast.error(err?.response?.data?.message || err?.message || "Failed to delete"); }
  };
  const bulkDelete = async () => {
    const ids = [...effectiveSelected]; if (!ids.length) return;
    setConfirmBulk(false); setBulkLoading(true);
    try {
      await api.delete("/transactions/bulk", { data: { ids } });
      queryClient.invalidateQueries({ queryKey: ["transactions"] }); queryClient.invalidateQueries({ queryKey: ["transactions-page"] }); queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      const bkMsg = `${ids.length} transaction${ids.length>1?"s":""} deleted`; dedupToast.success(bkMsg,{duration:1200}); if(pushNotif) pushNotif("info",bkMsg);
      setSelected(new Set()); setAllFilteredSelected(false); setSelectMode(false); setPage(1);
    } catch (err) { dedupToast.error(err?.response?.data?.message || err?.message || "Bulk delete failed"); }
    finally { setBulkLoading(false); }
  };
  const clearAllFilters = () => { setSearch(""); setDateFrom(""); setDateTo(""); setTypeFilter("all"); setCatFilter([]); setAmtMin(""); setAmtMax(""); setMerchantFilter(""); };
  const applyFilters = () => { setDateFrom(draftDateFrom); setDateTo(draftDateTo); setTypeFilter(draftType); setCatFilter(draftCategories); setAmtMin(draftAmtMin); setAmtMax(draftAmtMax); setMerchantFilter(draftMerchant); setFilterSidebarOpen(false); };
  const openFilterSidebar = () => { setDraftDateFrom(dateFrom); setDraftDateTo(dateTo); setDraftType(typeFilter); setDraftCategories([...catFilter]); setDraftAmtMin(amtMin); setDraftAmtMax(amtMax); setDraftMerchant(merchantFilter); setFilterSidebarOpen(true); };
  const clearDraftFilters = () => { setDraftDateFrom(""); setDraftDateTo(""); setDraftType("all"); setDraftCategories([]); setDraftAmtMin(""); setDraftAmtMax(""); setDraftMerchant(""); };

  const fmtDate = (d) => { if (!d) return "—"; return new Date(d).toLocaleDateString("en-US",{day:"numeric",month:"short",year:"numeric"}); };
  const fmtAmt  = (t) => { const sign = t.type==="income"?"+":"-"; const color = t.type==="income"?C.greenMid:C.red; return { text:`${sign}$${Math.abs(t.amount).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2})}`, color }; };
  const catColor = (cat) => { const idx = Object.keys(catToIcon).indexOf(cat); return CAT_COLORS[idx>=0?idx%CAT_COLORS.length:0]; };
  const inputSx = { border:`1px solid ${C.border}`, borderRadius:8, padding:"5px 10px", fontSize:12, background:C.white, color:C.text, outline:"none", fontFamily:"inherit" };
  const SortIcon = ({ field }) => {
    if (sortField !== field) return <SortAsc size={11} style={{ color: C.muted, opacity: 0.4 }} />;
    return sortDir === "asc"
      ? <SortAsc size={11} style={{ color: C.teal }} />
      : <SortDesc size={11} style={{ color: C.teal }} />;
  };
  const TH = ({ field, label, style={} }) => (
    <th onClick={()=>field&&toggleSort(field)} style={{ padding:"11px 16px", textAlign:"left", fontSize:11, fontWeight:600, color:C.muted, background:C.bg, borderBottom:`1px solid ${C.border}`, cursor:field?"pointer":"default", userSelect:"none", whiteSpace:"nowrap", ...style }}>
      <span style={{ display:"inline-flex", alignItems:"center", gap:5 }}>{label}</span>
    </th>
  );

  const allCategories = [...new Set(apiTransactions.map(t => t.category).filter(Boolean))].sort();

  return (
    <div style={{ display:"flex", flexDirection:"column", gap:0, animation:"fadeUp 0.3s ease", position:"relative" }}>

      {/* ── Filter Sidebar overlay ── */}
      {filterSidebarOpen && (
        <div style={{ position:"fixed", inset:0, zIndex:500, display:"flex" }} onClick={()=>setFilterSidebarOpen(false)}>
          <div style={{ flex:1, background:"rgba(0,0,0,0.35)" }}/>
          <div style={{ width:420, maxWidth:"95vw", background:C.white, boxShadow:"-8px 0 40px rgba(0,0,0,0.14)", display:"flex", flexDirection:"column", height:"100%" }}
            onClick={e=>e.stopPropagation()}>
            <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"20px 24px 16px", borderBottom:`1px solid ${C.border2}` }}>
              <div style={{ fontSize:11, fontWeight:700, color:C.muted, textTransform:"uppercase", letterSpacing:"0.10em" }}>Filters</div>
              <button type="button" onClick={()=>setFilterSidebarOpen(false)} style={{ background:"none", border:"none", cursor:"pointer", color:C.muted, padding:4 }}><X size={16}/></button>
            </div>
            <div style={{ flex:1, overflowY:"auto", padding:"20px 24px" }}>
              <div style={{ fontSize:12, fontWeight:600, color:C.sub, marginBottom:12 }}>Filter by:</div>
              {[
                { id:"date", label:"Date" },
                { id:"type", label:"Type / Category" },
                { id:"amount", label:"Amount" },
                { id:"merchant", label:"Merchants" },
              ].map(sec => (
                <div key={sec.id} style={{ borderRadius:10, border:`1px solid ${C.border}`, marginBottom:8, overflow:"hidden" }}>
                  <button type="button" onClick={()=>setExpandedSection(v=>v===sec.id?null:sec.id)}
                    style={{ width:"100%", display:"flex", alignItems:"center", justifyContent:"space-between", padding:"13px 16px", background:"none", border:"none", cursor:"pointer", fontFamily:"inherit" }}>
                    <span style={{ fontSize:13, fontWeight:500, color:C.text }}>{sec.label}</span>
                    <ChevronRight size={14} style={{ color:C.muted, transform: expandedSection===sec.id?"rotate(90deg)":"rotate(0deg)", transition:"transform 0.2s" }}/>
                  </button>
                  {expandedSection === sec.id && (
                    <div style={{ borderTop:`1px solid ${C.border2}`, padding:"14px 16px", background:"#fafaf8" }}>
                      {sec.id === "date" && (
                        <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
                          <div><label style={{ fontSize:11, fontWeight:600, color:C.muted, display:"block", marginBottom:4, textTransform:"uppercase", letterSpacing:"0.04em" }}>From</label><input type="date" value={draftDateFrom} onChange={e=>setDraftDateFrom(e.target.value)} style={{ ...inputSx, width:"100%", boxSizing:"border-box" }}/></div>
                          <div><label style={{ fontSize:11, fontWeight:600, color:C.muted, display:"block", marginBottom:4, textTransform:"uppercase", letterSpacing:"0.04em" }}>To</label><input type="date" value={draftDateTo} onChange={e=>setDraftDateTo(e.target.value)} style={{ ...inputSx, width:"100%", boxSizing:"border-box" }}/></div>
                        </div>
                      )}
                      {sec.id === "type" && (
                        <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
                          <div>
                            <div style={{ fontSize:11, fontWeight:600, color:C.muted, marginBottom:8, textTransform:"uppercase", letterSpacing:"0.04em" }}>Type</div>
                            <div style={{ display:"flex", gap:6 }}>
                              {[["all","All"],["income","Income"],["expense","Expense"]].map(([val,lbl])=>(
                                <button key={val} type="button" onClick={()=>setDraftType(val)}
                                  style={{ padding:"6px 14px", borderRadius:100, border:`1.5px solid ${draftType===val?"#111827":C.border}`, background:draftType===val?"#111827":"transparent", color:draftType===val?"#fff":C.muted, fontSize:12, fontWeight:600, cursor:"pointer", fontFamily:"inherit" }}>
                                  {lbl}
                                </button>
                              ))}
                            </div>
                          </div>
                          <div>
                            <div style={{ fontSize:11, fontWeight:600, color:C.muted, marginBottom:8, textTransform:"uppercase", letterSpacing:"0.04em" }}>Categories</div>
                            <div style={{ display:"flex", flexWrap:"wrap", gap:6 }}>
                              {allCategories.map(cat=>{ const sel = draftCategories.includes(cat); const cc = catColor(cat); return (
                                <button key={cat} type="button" onClick={()=>setDraftCategories(v=>sel?v.filter(c=>c!==cat):[...v,cat])}
                                  style={{ padding:"4px 12px", borderRadius:100, border:`1.5px solid ${sel?cc:C.border}`, background:sel?`${cc}15`:"transparent", color:sel?cc:C.muted, fontSize:11.5, fontWeight:600, cursor:"pointer", fontFamily:"inherit" }}>
                                  {cat}
                                </button>
                              );})}
                            </div>
                          </div>
                        </div>
                      )}
                      {sec.id === "amount" && (
                        <div style={{ display:"flex", gap:10 }}>
                          <div style={{ flex:1 }}><label style={{ fontSize:11, fontWeight:600, color:C.muted, display:"block", marginBottom:4, textTransform:"uppercase", letterSpacing:"0.04em" }}>Min ($)</label><input type="number" min="0" value={draftAmtMin} onChange={e=>setDraftAmtMin(e.target.value)} placeholder="0" style={{ ...inputSx, width:"100%", boxSizing:"border-box" }}/></div>
                          <div style={{ flex:1 }}><label style={{ fontSize:11, fontWeight:600, color:C.muted, display:"block", marginBottom:4, textTransform:"uppercase", letterSpacing:"0.04em" }}>Max ($)</label><input type="number" min="0" value={draftAmtMax} onChange={e=>setDraftAmtMax(e.target.value)} placeholder="Any" style={{ ...inputSx, width:"100%", boxSizing:"border-box" }}/></div>
                        </div>
                      )}
                      {sec.id === "merchant" && (
                        <div><label style={{ fontSize:11, fontWeight:600, color:C.muted, display:"block", marginBottom:4, textTransform:"uppercase", letterSpacing:"0.04em" }}>Merchant name</label><input value={draftMerchant} onChange={e=>setDraftMerchant(e.target.value)} placeholder="e.g. Amazon, Netflix…" style={{ ...inputSx, width:"100%", boxSizing:"border-box" }}/></div>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
            <div style={{ padding:"16px 24px", borderTop:`1px solid ${C.border2}`, display:"flex", gap:10 }}>
              <button type="button" onClick={clearDraftFilters} style={{ flex:1, padding:"12px 0", borderRadius:10, border:`1px solid ${C.border}`, background:C.white, color:C.sub, fontSize:13, fontWeight:600, cursor:"pointer", fontFamily:"inherit" }}>Clear filters</button>
              <button type="button" onClick={applyFilters} style={{ flex:1, padding:"12px 0", borderRadius:10, border:"none", background:"#111827", color:"#fff", fontSize:13, fontWeight:700, cursor:"pointer", fontFamily:"inherit" }}>Apply</button>
            </div>
          </div>
        </div>
      )}

      {/* ── Bulk Delete Confirmation Modal ── */}
      {confirmBulk && (
        <div style={{ position:"fixed", inset:0, zIndex:600, display:"flex", alignItems:"center", justifyContent:"center", background:"rgba(0,0,0,0.45)", padding:16 }}
          onClick={()=>setConfirmBulk(false)}>
          <div style={{ background:C.white, borderRadius:16, border:`1px solid ${C.border}`, boxShadow:"0 20px 60px rgba(0,0,0,0.18)", maxWidth:380, width:"100%", padding:24 }}
            onClick={e=>e.stopPropagation()}>
            <div style={{ width:44,height:44,borderRadius:12,background:C.redBg,display:"flex",alignItems:"center",justifyContent:"center",marginBottom:14 }}><Trash2 size={20} style={{ color:C.red }}/></div>
            <div style={{ fontSize:16,fontWeight:700,color:C.text,marginBottom:6 }}>Delete {effectiveCount} transaction{effectiveCount!==1?"s":""}?</div>
            <div style={{ fontSize:12.5,color:C.sub,marginBottom:20,lineHeight:1.55 }}>This will permanently remove {effectiveCount} transaction{effectiveCount!==1?"s":""} from your account. This cannot be undone.</div>
            <div style={{ display:"flex", gap:10 }}>
              <button type="button" onClick={bulkDelete} disabled={bulkLoading}
                style={{ flex:1,padding:"10px 0",borderRadius:10,border:"none",background:C.red,color:C.white,fontSize:13,fontWeight:700,cursor:bulkLoading?"not-allowed":"pointer",opacity:bulkLoading?0.7:1 }}>
                {bulkLoading?"Deleting…":`Yes, delete ${effectiveCount}`}
              </button>
              <button type="button" onClick={()=>setConfirmBulk(false)}
                style={{ flex:1,padding:"10px 0",borderRadius:10,border:`1px solid ${C.border}`,background:C.white,color:C.sub,fontSize:13,fontWeight:600,cursor:"pointer" }}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* ── Main card ── */}
      <div style={{ background:C.white, border:`1px solid ${C.border}`, borderRadius:16, overflow:"hidden" }}>

        {/* ── Top bar ── */}
        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"14px 20px", borderBottom:`1px solid ${C.border2}` }}>
          <div style={{ fontSize:9, fontWeight:700, color:C.muted, textTransform:"uppercase", letterSpacing:"0.12em" }}>Transactions</div>
          <div style={{ display:"flex", alignItems:"center", gap:8 }}>
            <div style={{ display:"flex", alignItems:"center", gap:7, border:`1px solid ${C.border}`, borderRadius:8, padding:"6px 12px", background:C.bg, minWidth:200 }}>
              <Search size={12} style={{ color:C.muted, flexShrink:0 }}/>
              <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search"
                style={{ background:"none", border:"none", outline:"none", fontSize:12.5, color:C.text, fontFamily:"inherit", width:"100%" }}/>
              {search && <button type="button" onClick={()=>setSearch("")} style={{ background:"none", border:"none", cursor:"pointer", padding:0, color:C.muted, display:"flex" }}><X size={11}/></button>}
            </div>
            <button type="button" onClick={openFilterSidebar} title="Filters"
              style={{ width:34,height:34,borderRadius:8,border:`1px solid ${hasFilters?"#111827":C.border}`,background:hasFilters?"#111827":"transparent",color:hasFilters?"#fff":C.sub,display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer",transition:"all 0.15s",position:"relative" }}>
              <Filter size={14}/>
              {hasFilters && <span style={{ position:"absolute",top:-4,right:-4,width:8,height:8,borderRadius:99,background:C.teal,border:"2px solid #fff" }}/>}
            </button>
            <button type="button" onClick={()=>{ setSelectMode(v=>!v); setSelected(new Set()); setAllFilteredSelected(false); }} title="Select"
              style={{ width:34,height:34,borderRadius:8,border:`1px solid ${selectMode?"#111827":C.border}`,background:selectMode?"#111827":"transparent",color:selectMode?"#fff":C.sub,display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer",transition:"all 0.15s" }}>
              <Check size={14}/>
            </button>
            <div ref={dotsRef} style={{ position:"relative" }}>
              <button type="button" onClick={()=>setDotsMenuOpen(v=>!v)} title="More"
                style={{ width:34,height:34,borderRadius:8,border:`1px solid ${C.border}`,background:"transparent",color:C.sub,display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer" }}>
                <span style={{ display:"flex", flexDirection:"column", gap:2.5 }}>
                  {[0,1,2].map(i=><span key={i} style={{ width:3,height:3,borderRadius:99,background:"currentColor",display:"block" }}/>)}
                </span>
              </button>
              {dotsMenuOpen && (
                <div style={{ position:"absolute",right:0,top:"calc(100% + 6px)",background:C.white,border:`1px solid ${C.border}`,borderRadius:12,boxShadow:"0 8px 32px rgba(0,0,0,0.12)",zIndex:100,minWidth:170,overflow:"hidden" }}>
                  <button type="button" onClick={()=>{ setDotsMenuOpen(false); if(!isPro){ dedupToast.error("Export is a Pro feature."); return; } }}
                    style={{ width:"100%",display:"flex",alignItems:"center",gap:10,padding:"11px 16px",background:"none",border:"none",cursor:"pointer",fontSize:13,color:C.text,fontFamily:"inherit",textAlign:"left" }}
                    onMouseEnter={e=>e.currentTarget.style.background=C.bg} onMouseLeave={e=>e.currentTarget.style.background="none"}>
                    <Download size={14} style={{ color:C.muted }}/> Export CSV
                  </button>
                  <button type="button" onClick={()=>{ setDotsMenuOpen(false); if(txLimitReached){ dedupToast.error("Free limit reached. Upgrade to Pro."); return; } setAddModalOpen(true); }}
                    style={{ width:"100%",display:"flex",alignItems:"center",gap:10,padding:"11px 16px",background:"none",border:"none",cursor:"pointer",fontSize:13,color:C.text,fontFamily:"inherit",textAlign:"left" }}
                    onMouseEnter={e=>e.currentTarget.style.background=C.bg} onMouseLeave={e=>e.currentTarget.style.background="none"}>
                    <Plus size={14} style={{ color:C.muted }}/> Add transaction
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ── Summary stats bar ── */}
        <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", borderBottom:`1px solid ${C.border2}` }}>
          {[
            { label:"Total transactions", value: String(filtered.length) },
            { label:"Date range", value: filtered.length ? `${fmtDateRange(dateMin)} - ${fmtDateRange(dateMax)}` : "—" },
            { label:"Total expenses", value: `-$${totalExpense.toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2})}` },
            { label:"Total income", value: `$${totalIncome.toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2})}` },
          ].map((s,i)=>(
            <div key={s.label} style={{ padding:"13px 20px", borderRight: i<3?`1px solid ${C.border2}`:"none" }}>
              <span style={{ fontSize:12.5, color:C.muted }}>{s.label} </span>
              <span style={{ fontSize:12.5, fontWeight:700, color:C.text }}>{s.value}</span>
            </div>
          ))}
        </div>

        {/* ── Select mode bar ── */}
        {selectMode && (
          <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"10px 20px", background:"#f9f9f7", borderBottom:`1px solid ${C.border2}` }}>
            <div style={{ display:"flex", alignItems:"center", gap:10 }}>
              <input type="checkbox" checked={allSelected} onChange={toggleAll} style={{ cursor:"pointer", width:15, height:15, accentColor:"#111827" }}/>
              <span style={{ fontSize:13, fontWeight:500, color:C.text }}>Select all</span>
            </div>
            <div style={{ display:"flex", alignItems:"center", gap:8 }}>
              {(someSelected || allFilteredSelected) && (
                <button type="button" onClick={()=>setConfirmBulk(true)} disabled={bulkLoading}
                  style={{ padding:"6px 16px", borderRadius:8, border:"none", background:C.red, color:"#fff", fontSize:12.5, fontWeight:600, cursor:"pointer", fontFamily:"inherit" }}>
                  {bulkLoading?"Deleting…":`Delete (${effectiveCount})`}
                </button>
              )}
              <button type="button" onClick={()=>{ setSelectMode(false); setSelected(new Set()); setAllFilteredSelected(false); }}
                style={{ width:28,height:28,borderRadius:7,border:`1px solid ${C.border}`,background:C.white,color:C.sub,display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer" }}>
                <X size={13}/>
              </button>
            </div>
          </div>
        )}

        {/* ── Loading skeleton ── */}
        {txLoading && (
          <div>{[...Array(6)].map((_,i)=>(
            <div key={i} style={{ display:"flex",gap:16,padding:"15px 20px",borderBottom:`1px solid ${C.border2}`,alignItems:"center" }}>
              {[180,140,110,80,90,160].map((w,j)=>(
                <div key={j} style={{ height:12,borderRadius:6,background:C.border,width:w,animation:`shimmer 1.2s ${j*0.1}s ease infinite alternate`}}/>
              ))}
            </div>
          ))}</div>
        )}

        {/* ── Table ── */}
        {!txLoading && (
          <div style={{ overflowX:"auto" }}>
            <style>{`.tx-row-actions { opacity: 0; transition: opacity 0.15s; } tr:hover .tx-row-actions { opacity: 1 !important; }`}</style>
            <table style={{ width:"100%", borderCollapse:"collapse" }}>
              <thead>
                <tr>
                  {selectMode && <th style={{ width:46, padding:"11px 16px", background:C.bg, borderBottom:`1px solid ${C.border}` }}/>}
                  <TH field="merchant" label="Merchant / Description" />
                  <TH field="category" label="Category" />
                  <TH label="Account" />
                  <TH field="date" label={<span style={{ display:"inline-flex",alignItems:"center",gap:4 }}>Date {sortField==="date"?(sortDir==="asc"?<SortAsc size={11} style={{color:C.teal}}/>:<SortDesc size={11} style={{color:C.teal}}/>):<SortAsc size={11} style={{color:C.muted,opacity:0.4}}/>}</span>} />
                  <TH field="amount" label={<span style={{ display:"inline-flex",alignItems:"center",gap:4 }}>Amount {sortField==="amount"?(sortDir==="asc"?<SortAsc size={11} style={{color:C.teal}}/>:<SortDesc size={11} style={{color:C.teal}}/>):<SortAsc size={11} style={{color:C.muted,opacity:0.4}}/>}</span>} style={{ textAlign:"right" }}/>
                  {!selectMode && <TH label="" style={{ width:60 }}/>}
                </tr>
              </thead>
              <tbody>
                {paginated.length === 0 && (
                  <tr><td colSpan={6} style={{ padding:"52px 20px", textAlign:"center", color:C.muted, fontSize:13 }}>
                    {hasFilters ? "No transactions match your filters." : "No transactions yet."}
                  </td></tr>
                )}
                {paginated.map((t, idx) => {
                  const isEditing = editingId === t._id;
                  const amt = fmtAmt(t);
                  const cc = catColor(t.category);
                  const Icon = catToIcon[t.category] || BadgeDollarSign;
                  const isChecked = selected.has(t._id);
                  return (
                    <tr key={t._id} style={{ background: isChecked&&selectMode?"#f0fdf9":C.white, borderBottom:`1px solid ${C.border2}`, transition:"background 0.1s" }}
                      onMouseEnter={e=>{ if(!isChecked) e.currentTarget.style.background="#f9f9f7"; }}
                      onMouseLeave={e=>{ e.currentTarget.style.background=isChecked&&selectMode?"#f0fdf9":C.white; }}>
                      {selectMode && (
                        <td style={{ padding:"12px 16px", width:46 }}>
                          <input type="checkbox" checked={isChecked} onChange={()=>toggleRow(t._id)} style={{ cursor:"pointer", width:15, height:15, accentColor:"#111827" }}/>
                        </td>
                      )}
                      <td style={{ padding:"13px 16px", maxWidth:220 }}>
                        {isEditing ? (
                          <input value={editDraft.merchant} onChange={e=>setEditDraft(d=>({...d,merchant:e.target.value}))} style={{ ...inputSx, width:"100%" }} placeholder="Merchant"/>
                        ) : (
                          <div style={{ display:"flex", alignItems:"center", gap:10 }}>
                            <div style={{ width:32,height:32,borderRadius:9,background:`${cc}15`,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,border:`1px solid ${cc}20` }}>
                              <Icon size={13} style={{ color:cc }}/>
                            </div>
                            <span style={{ fontSize:13, fontWeight:600, color:C.text, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{t.merchant||"—"}</span>
                          </div>
                        )}
                      </td>
                      <td style={{ padding:"13px 16px" }}>
                        {isEditing ? (
                          <select value={editDraft.category} onChange={e=>setEditDraft(d=>({...d,category:e.target.value}))} style={{ ...inputSx }}>
                            {Object.keys(catToIcon).map(c=><option key={c} value={c}>{c}</option>)}
                          </select>
                        ) : (
                          <div style={{ display:"flex", alignItems:"center", gap:6 }}>
                            <div style={{ width:24,height:24,borderRadius:99,background:`${cc}20`,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0 }}><Icon size={10} style={{ color:cc }}/></div>
                            <span style={{ fontSize:12.5, fontWeight:500, color:C.text }}>{t.category||"—"}</span>
                          </div>
                        )}
                      </td>
                      <td style={{ padding:"13px 16px" }}>
                        <div style={{ display:"flex", alignItems:"center", gap:6 }}>
                          <div style={{ width:22,height:22,borderRadius:5,background:"#e0e7ff",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0 }}><span style={{ fontSize:9,fontWeight:800,color:"#6366f1" }}>P</span></div>
                          <span style={{ fontSize:12.5, color:C.sub }}>Personal</span>
                        </div>
                      </td>
                      <td style={{ padding:"13px 16px", whiteSpace:"nowrap" }}>
                        {isEditing ? (
                          <input type="date" value={editDraft.date} onChange={e=>setEditDraft(d=>({...d,date:e.target.value}))} style={{ ...inputSx, width:130 }}/>
                        ) : (
                          <span style={{ fontSize:12.5, color:C.sub }}>{fmtDate(t.date)}</span>
                        )}
                      </td>
                      <td style={{ padding:"13px 16px", textAlign:"right" }}>
                        {isEditing ? (
                          <div style={{ display:"flex", gap:6, justifyContent:"flex-end", alignItems:"center" }}>
                            <select value={editDraft.type} onChange={e=>setEditDraft(d=>({...d,type:e.target.value}))} style={{ ...inputSx, fontSize:11 }}>
                              <option value="income">Income</option><option value="expense">Expense</option>
                            </select>
                            <input type="number" min="0" step="0.01" value={editDraft.amount} onChange={e=>setEditDraft(d=>({...d,amount:e.target.value}))} style={{ ...inputSx, width:90, textAlign:"right" }}/>
                          </div>
                        ) : (
                          <div style={{ display:"flex", alignItems:"center", justifyContent:"flex-end", gap:8 }}>
                            <div style={{ width:8,height:8,borderRadius:99,background:t.type==="income"?C.greenMid:C.indigo,flexShrink:0 }}/>
                            <span style={{ fontSize:13, fontWeight:700, color:C.text }}>{Math.abs(t.amount).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2})}</span>
                          </div>
                        )}
                      </td>
                      {!selectMode && (
                        <td style={{ padding:"13px 12px", textAlign:"right", whiteSpace:"nowrap" }}>
                          {isEditing ? (
                            <div style={{ display:"flex", gap:5, justifyContent:"flex-end" }}>
                              <button type="button" onClick={()=>saveEdit(t._id)} style={{ width:28,height:28,borderRadius:7,border:"none",background:C.greenBg,color:C.greenMid,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center" }}><Check size={12}/></button>
                              <button type="button" onClick={cancelEdit} style={{ width:28,height:28,borderRadius:7,border:"none",background:C.bg,color:C.muted,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center" }}><X size={12}/></button>
                            </div>
                          ) : (
                            <div className="tx-row-actions" style={{ display:"flex", gap:4, justifyContent:"flex-end" }}>
                              <button type="button" onClick={()=>startEdit(t)}
                                style={{ width:28,height:28,borderRadius:7,border:`1px solid ${C.border}`,background:C.white,color:C.sub,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center" }}
                                onMouseEnter={e=>{e.currentTarget.style.background=C.bg;e.currentTarget.style.color=C.text;}}
                                onMouseLeave={e=>{e.currentTarget.style.background=C.white;e.currentTarget.style.color=C.sub;}}>
                                <Pencil size={11}/>
                              </button>
                              <button type="button" onClick={()=>deleteSingle(t._id)}
                                style={{ width:28,height:28,borderRadius:7,border:`1px solid ${C.border}`,background:C.white,color:C.sub,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center" }}
                                onMouseEnter={e=>{e.currentTarget.style.background=C.redBg;e.currentTarget.style.color=C.red;e.currentTarget.style.borderColor=`${C.red}40`;}}
                                onMouseLeave={e=>{e.currentTarget.style.background=C.white;e.currentTarget.style.color=C.sub;e.currentTarget.style.borderColor=C.border;}}>
                                <Trash2 size={11}/>
                              </button>
                            </div>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* ── Pagination ── */}
        {totalPages > 1 && (
          <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"12px 20px", borderTop:`1px solid ${C.border2}`, background:C.bg }}>
            <span style={{ fontSize:11.5, color:C.muted }}>Showing {Math.min((page-1)*PER_PAGE+1, filtered.length)}–{Math.min(page*PER_PAGE, filtered.length)} of {filtered.length}</span>
            <div style={{ display:"flex", gap:4 }}>
              <button type="button" onClick={()=>setPage(p=>Math.max(1,p-1))} disabled={page===1}
                style={{ padding:"4px 12px", borderRadius:8, border:`1px solid ${C.border}`, background:C.white, fontSize:12, fontWeight:600, color:page===1?C.muted:C.text, cursor:page===1?"not-allowed":"pointer", opacity:page===1?0.5:1 }}>← Prev</button>
              {Array.from({ length: Math.min(5,totalPages) }, (_,i) => { const p = Math.max(1, Math.min(page-2, totalPages-4)) + i; return (
                <button key={p} type="button" onClick={()=>setPage(p)}
                  style={{ width:30,height:30,borderRadius:8,border:`1px solid ${page===p?"#111827":C.border}`,background:page===p?"#111827":C.white,fontSize:12,fontWeight:600,color:page===p?C.white:C.text,cursor:"pointer" }}>{p}</button>
              );})}
              <button type="button" onClick={()=>setPage(p=>Math.min(totalPages,p+1))} disabled={page===totalPages}
                style={{ padding:"4px 12px", borderRadius:8, border:`1px solid ${C.border}`, background:C.white, fontSize:12, fontWeight:600, color:page===totalPages?C.muted:C.text, cursor:page===totalPages?"not-allowed":"pointer", opacity:page===totalPages?0.5:1 }}>Next →</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}



// ═══════════════════════════════════════════════════════════
//  REPORTS TAB
//  Sub-tabs: Cash flow | Expenses | Income
//  Layout: main panel (left) + saved reports sidebar (right)
// ═══════════════════════════════════════════════════════════
function ReportsTab({ apiTransactions = [], isMobile = false }) {
  const [reportTab,    setReportTab]    = useState("cashflow"); // cashflow|expenses|income
  const [viewBy,       setViewBy]       = useState("Category");
  const [viewByOpen,   setViewByOpen]   = useState(false);
  const REPORTS_STORAGE_KEY = "finpilot:spending:reports:v1";
  const [savedReports, setSavedReports] = useState(() => {
    try {
      if (typeof window === "undefined") return [];
      const raw = window.localStorage.getItem(REPORTS_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.filter((r) => r?.id && r?.name && r?.tab && r?.dateFrom && r?.dateTo);
    } catch {
      return [];
    }
  });
  const [saveName,     setSaveName]     = useState("");
  const [saveOpen,     setSaveOpen]     = useState(false);
  const viewByRef = useRef(null);

  // ── Date range defaults ─────────────────────────────────
  const todayStr = new Date().toISOString().slice(0, 10);
  const sixMonthsAgo = (() => {
    const d = new Date(); d.setMonth(d.getMonth() - 5); d.setDate(1);
    return d.toISOString().slice(0, 10);
  })();
  const earliestTxDate = useMemo(() => {
    if (!apiTransactions.length) return null;
    const timestamps = apiTransactions
      .map((t) => new Date(t?.date).getTime())
      .filter((ts) => Number.isFinite(ts));
    if (!timestamps.length) return null;
    const minTs = Math.min(...timestamps);
    return new Date(minTs).toISOString().slice(0, 10);
  }, [apiTransactions]);
  const defaultFrom = earliestTxDate || sixMonthsAgo;

  const [dateFrom, setDateFrom] = useState(defaultFrom);
  const [dateTo,   setDateTo]   = useState(todayStr);
  const [filterOpen, setFilterOpen] = useState(false);
  const [draftFrom, setDraftFrom] = useState(defaultFrom);
  const [draftTo,   setDraftTo]   = useState(todayStr);

  // Close viewBy dropdown on outside click
  useEffect(() => {
    const h = e => { if (viewByRef.current && !viewByRef.current.contains(e.target)) setViewByOpen(false); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  // Persist saved reports whenever they change.
  useEffect(() => {
    try {
      window.localStorage.setItem(REPORTS_STORAGE_KEY, JSON.stringify(savedReports));
    } catch {
      // Ignore storage quota/privacy errors.
    }
  }, [savedReports]);

  // ── Normalize transaction types so reports can use the same
  // dataset as Transactions page even if type/category labels vary.
  const normalizedTransactions = useMemo(() => {
    const incomeCategorySet = new Set([
      "salary",
      "freelance",
      "investment",
      "other income",
    ]);
    return (apiTransactions || [])
      .map((t) => {
        const rawType = String(t?.type || "").trim().toLowerCase();
        const category = String(t?.category || "").trim().toLowerCase();

        let normalizedType = rawType;
        if (rawType === "income" || rawType === "credit") normalizedType = "income";
        else if (rawType === "expense" || rawType === "debit") normalizedType = "expense";
        else if (incomeCategorySet.has(category)) normalizedType = "income";
        else normalizedType = "expense";

        const parsedDate = new Date(t?.date);
        return {
          ...t,
          _normalizedType: normalizedType,
          _normalizedAmount: Math.abs(Number(t?.amount) || 0),
          _parsedDate: parsedDate,
        };
      })
      .filter((t) => !Number.isNaN(t._parsedDate.getTime()));
  }, [apiTransactions]);

  // ── Filtered transactions within date range ───────────
  const filtered = useMemo(() => {
    const from = new Date(dateFrom);
    const to   = new Date(dateTo); to.setHours(23, 59, 59, 999);
    return normalizedTransactions.filter(t => {
      const d = t._parsedDate;
      return d >= from && d <= to;
    });
  }, [normalizedTransactions, dateFrom, dateTo]);

  // ── Build monthly buckets from filtered transactions ──
  const monthlyBuckets = useMemo(() => {
    const map = {};
    filtered.forEach(t => {
      const d   = t._parsedDate;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      if (!map[key]) map[key] = { income: 0, expense: 0, expenseCategories: {}, incomeCategories: {} };
      const amt = t._normalizedAmount;
      const cat = t.category || "Other";

      if (t._normalizedType === "income") {
        map[key].income += amt;
        map[key].incomeCategories[cat] = (map[key].incomeCategories[cat] || 0) + amt;
      } else if (t._normalizedType === "expense") {
        map[key].expense += amt;
        map[key].expenseCategories[cat] = (map[key].expenseCategories[cat] || 0) + amt;
      }
    });

    // Fill every month in range even if empty
    const result = [];
    const from = new Date(dateFrom); from.setDate(1);
    const to   = new Date(dateTo);
    let cur = new Date(from);
    while (cur <= to) {
      const key   = `${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(2, "0")}`;
      const label = cur.toLocaleDateString("en-US", { month: "short", year: "2-digit" }).replace(" ", "'");
      const longLabel = cur.toLocaleDateString("en-US", { month: "long", year: "numeric" });
      result.push({ key, label, longLabel, ...(map[key] || { income: 0, expense: 0, expenseCategories: {}, incomeCategories: {} }) });
      cur.setMonth(cur.getMonth() + 1);
    }
    return result;
  }, [filtered, dateFrom, dateTo]);

  // ── Aggregate totals ──────────────────────────────────
  const totalIncome    = monthlyBuckets.reduce((s, m) => s + m.income, 0);
  const totalExpenses  = monthlyBuckets.reduce((s, m) => s + m.expense, 0);
  const netCashFlow    = totalIncome - totalExpenses;
  const avgCashFlow    = monthlyBuckets.length > 0 ? netCashFlow / monthlyBuckets.length : 0;
  const avgExpenses    = monthlyBuckets.length > 0 ? totalExpenses / monthlyBuckets.length : 0;
  const avgIncome      = monthlyBuckets.length > 0 ? totalIncome / monthlyBuckets.length : 0;

  // ── Chart data ────────────────────────────────────────
  const chartData = useMemo(() => {
    const now = new Date();
    const currentMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    return monthlyBuckets.map(m => ({
      key:       m.key,
      label:     m.label,
      month:     m.longLabel.split(" ")[0],
      longLabel: m.longLabel,
      income:    m.income,
      expense:   m.expense,
      net:       m.income - m.expense,
      expenseCategory: Object.entries(m.expenseCategories || {}).sort((a, b) => b[1] - a[1])[0]?.[0] || "General",
      incomeCategory: Object.entries(m.incomeCategories || {}).sort((a, b) => b[1] - a[1])[0]?.[0] || "General",
      isCurrentMonth: m.key === currentMonthKey,
      currentMonthExpense: m.key === currentMonthKey ? m.expense : null,
    }));
  }, [monthlyBuckets]);

  const expensesIncomeChartData = useMemo(() => {
    const byKey = new Map(chartData.map((row) => [row.key, row]));
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth() - 5, 1);
    const out = [];

    for (let i = 0; i < 6; i += 1) {
      const d = new Date(start.getFullYear(), start.getMonth() + i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const month = d.toLocaleDateString("en-US", { month: "short" });
      const longLabel = d.toLocaleDateString("en-US", { month: "long", year: "numeric" });
      const existing = byKey.get(key);

      out.push({
        key,
        month,
        longLabel,
        expense: existing?.expense || 0,
        income: existing?.income || 0,
        expenseCategory: existing?.expenseCategory || "General",
        incomeCategory: existing?.incomeCategory || "General",
      });
    }

    return out;
  }, [chartData]);

  const cashFlowChartData = useMemo(() => {
    const byKey = new Map(chartData.map((row) => [row.key, row]));
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth() - 5, 1);
    const out = [];

    for (let i = 0; i < 6; i += 1) {
      const d = new Date(start.getFullYear(), start.getMonth() + i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const month = d.toLocaleDateString("en-US", { month: "short" });
      const longLabel = d.toLocaleDateString("en-US", { month: "long", year: "numeric" });
      const existing = byKey.get(key);

      out.push({
        key,
        month,
        longLabel,
        income: existing?.income || 0,
        expense: existing?.expense || 0,
        net: existing?.net || 0,
        currentMonthExpense: existing?.currentMonthExpense ?? null,
      });
    }

    return out;
  }, [chartData]);

  // ── Month table rows ──────────────────────────────────
  const tableRows = useMemo(() => {
    return [...monthlyBuckets].reverse().map((m, i, arr) => {
      const prev     = arr[i + 1];
      const current  = reportTab === "income" ? m.income : reportTab === "expenses" ? m.expense : m.income - m.expense;
      const prevVal  = prev ? (reportTab === "income" ? prev.income : reportTab === "expenses" ? prev.expense : prev.income - prev.expense) : null;
      const changePct = prevVal != null && prevVal > 0 ? Math.round(((current - prevVal) / prevVal) * 100) : 0;
      return { key: m.key, longLabel: m.longLabel, current, prevVal, changePct };
    });
  }, [monthlyBuckets, reportTab]);

  // ── Date range label ──────────────────────────────────
  const dateRangeLabel = useMemo(() => {
    const f = new Date(dateFrom).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
    const t = new Date(dateTo).toLocaleDateString("en-US",   { month: "short", day: "numeric", year: "numeric" });
    return `${f} - ${t}`;
  }, [dateFrom, dateTo]);

  // ── Formatters ────────────────────────────────────────
  const fmt = n => {
    const abs = Math.abs(n || 0), s = n < 0 ? "-" : "";
    if (abs >= 1e6) return `${s}$${(abs / 1e6).toFixed(1)}M`;
    if (abs >= 1e3) return `${s}$${(abs / 1e3).toFixed(1)}k`;
    return `${s}$${abs.toLocaleString("en-US", { maximumFractionDigits: 0 })}`;
  };
  const fmtFull = n => {
    const abs = Math.abs(n || 0), s = n < 0 ? "-$" : "$";
    return `${s}${abs.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  // ── Has data check ────────────────────────────────────
  const hasRelevantData = reportTab === "income"    ? totalIncome > 0
    : reportTab === "expenses"   ? totalExpenses > 0
    : (totalIncome > 0 || totalExpenses > 0);

  // ── Save current filters as a report ─────────────────
  const handleSave = () => {
    const now = new Date();
    const fallbackName = `Report ${now.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "2-digit" })} ${now.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: false })}`;
    const inputName = saveName.trim() || fallbackName;

    const isDuplicate = savedReports.some((r) => r.name.toLowerCase() === inputName.toLowerCase());
    const finalName = isDuplicate ? `${inputName} (${savedReports.length + 1})` : inputName;

    setSavedReports(prev => [...prev, {
      id: Date.now(), name: finalName,
      tab: reportTab, dateFrom, dateTo
    }]);
    dedupToast.success("Report saved");
    setSaveName(""); setSaveOpen(false);
  };

  const loadReport = (r) => {
    setReportTab(r.tab); setDateFrom(r.dateFrom); setDateTo(r.dateTo);
    setDraftFrom(r.dateFrom); setDraftTo(r.dateTo);
  };

  // ── Sub-tab config ────────────────────────────────────
  const REPORT_TABS = [
    { id: "cashflow",  label: "Cash flow"  },
    { id: "expenses",  label: "Expenses"   },
    { id: "income",    label: "Income"     },
  ];

  // ── Empty state ───────────────────────────────────────
  const renderEmptyState = () => (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "64px 24px", gap: 12 }}>
      <div style={{ width: 40, height: 40, borderRadius: "50%", border: `1.5px solid ${C.border}`, display: "flex", alignItems: "center", justifyContent: "center", color: C.muted }}>
        <span style={{ fontSize: 18, lineHeight: 1 }}>!</span>
      </div>
      <div style={{ fontSize: 15, fontWeight: 600, color: C.text }}>Not enough data to create a report</div>
      <div style={{ fontSize: 13, color: C.muted, textAlign: "center" }}>Add transactions to create a report of your finances.</div>
    </div>
  );

  // ── Reports controls ───────────────────────────────────
  const renderReportsControls = (showViewBy = false) => (
    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
      {showViewBy && (
        <div ref={viewByRef} style={{ position: "relative" }}>
          <button type="button" onClick={() => setViewByOpen(v => !v)}
            style={{ display: "flex", alignItems: "center", gap: 5, padding: "5px 12px", border: `1px solid ${C.border}`, borderRadius: 8, background: C.white, fontSize: 12, color: C.text, cursor: "pointer", fontFamily: "inherit", fontWeight: 500 }}>
            View by <span style={{ fontWeight: 600 }}>{viewBy}</span> <ChevronDown size={11} />
          </button>
          {viewByOpen && (
            <div style={{ position: "absolute", right: 0, top: "calc(100% + 4px)", background: C.white, border: `1px solid ${C.border}`, borderRadius: 10, boxShadow: "0 8px 24px rgba(0,0,0,0.10)", zIndex: 100, minWidth: 150, overflow: "hidden" }}>
              {["Category", "Month", "Type"].map(v => (
                <button key={v} type="button" onClick={() => { setViewBy(v); setViewByOpen(false); }}
                  style={{ display: "block", width: "100%", textAlign: "left", padding: "9px 16px", border: "none", background: viewBy === v ? C.bg : "none", fontSize: 13, fontWeight: viewBy === v ? 600 : 400, color: C.text, cursor: "pointer", fontFamily: "inherit" }}>
                  {v}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );

  // ── Custom tooltip for expenses/income bars ───────────
  const renderExpenseIncomeTooltip = ({ active, payload }) => {
    if (!active || !payload?.length) return null;
    const row = payload[0]?.payload;
    const val = payload[0]?.value ?? 0;
    const isExpenses = reportTab === "expenses";
    const categoryLabel = isExpenses ? row?.expenseCategory : row?.incomeCategory;

    return (
      <div style={{ background: "#ffffff", border: "1px solid #e5e7eb", borderRadius: 12, padding: "10px 12px", boxShadow: "0 10px 24px rgba(15, 23, 42, 0.10)", minWidth: 170 }}>
        <div style={{ fontSize: 11, color: "#64748b", marginBottom: 6, fontWeight: 600 }}>{row?.longLabel}</div>
        <div style={{ fontSize: 12, color: "#334155", marginBottom: 4 }}>Month: <strong>{row?.month}</strong></div>
        <div style={{ fontSize: 12, color: "#334155", marginBottom: 4 }}>
          {isExpenses ? "Expense amount" : "Income amount"}: <strong style={{ color: isExpenses ? "#ea580c" : "#059669" }}>{fmtFull(val)}</strong>
        </div>
        <div style={{ fontSize: 12, color: "#334155" }}>Category: <strong>{categoryLabel || "General"}</strong></div>
      </div>
    );
  };

  // ── Custom tooltip for cash flow composed chart ──────
  const renderCashFlowTooltip = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null;

    const row = payload[0]?.payload;
    const income = row?.income || 0;
    const expense = row?.expense || 0;
    const net = row?.net || 0;

    return (
      <div style={{
        background: "#ffffff",
        border: "1px solid #e5e7eb",
        borderRadius: 12,
        padding: "10px 12px",
        boxShadow: "0 10px 25px rgba(15, 23, 42, 0.10)",
        minWidth: 170,
      }}>
        <div style={{ fontSize: 11, color: "#6b7280", marginBottom: 6, fontWeight: 600 }}>{row?.longLabel || label}</div>
        <div style={{ display: "grid", gap: 4 }}>
          <div style={{ fontSize: 12, color: "#334155", display: "flex", justifyContent: "space-between", gap: 12 }}>
            <span>Income</span><strong style={{ color: "#059669" }}>{fmtFull(income)}</strong>
          </div>
          <div style={{ fontSize: 12, color: "#334155", display: "flex", justifyContent: "space-between", gap: 12 }}>
            <span>Expenses</span><strong style={{ color: "#2563eb" }}>{fmtFull(expense)}</strong>
          </div>
          <div style={{ borderTop: "1px solid #eef2f7", marginTop: 4, paddingTop: 6, fontSize: 12.5, color: "#0f172a", display: "flex", justifyContent: "space-between", gap: 12 }}>
            <span>Net cash flow</span>
            <strong style={{ color: net >= 0 ? "#059669" : "#dc2626" }}>{fmtFull(net)}</strong>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div style={{ display: "flex", gap: 16, alignItems: "flex-start", animation: "fadeUp 0.3s ease" }}>

      {/* ── LEFT: main reports panel ── */}
      <div style={{ flex: 1, minWidth: 0, background: C.white, border: `1px solid ${C.border}`, borderRadius: 16, overflow: "hidden" }}>

        {/* Header row */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px 20px", borderBottom: `1px solid ${C.border}` }}>
          <span style={{ fontSize: 9, fontWeight: 700, color: C.muted, textTransform: "uppercase", letterSpacing: "0.12em" }}>Reports</span>
          {/* Filter icon */}
          <button type="button" onClick={() => setFilterOpen(v => !v)}
            style={{ width: 30, height: 30, borderRadius: 7, border: `1px solid ${filterOpen ? C.text : C.border}`, background: filterOpen ? C.text : C.white, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", transition: "all 0.12s" }}>
            <Filter size={13} style={{ color: filterOpen ? "#fff" : C.muted }} />
          </button>
        </div>

        {/* Filter date range panel */}
        {filterOpen && (
          <div style={{ padding: "14px 20px", background: "#f9f9f7", borderBottom: `1px solid ${C.border}`, display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <label style={{ fontSize: 11, fontWeight: 600, color: C.muted, textTransform: "uppercase", letterSpacing: "0.05em" }}>From</label>
              <input type="date" value={draftFrom} onChange={e => setDraftFrom(e.target.value)}
                style={{ border: `1px solid ${C.border}`, borderRadius: 8, padding: "6px 10px", fontSize: 12.5, color: C.text, background: C.white, outline: "none", fontFamily: "inherit" }} />
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <label style={{ fontSize: 11, fontWeight: 600, color: C.muted, textTransform: "uppercase", letterSpacing: "0.05em" }}>To</label>
              <input type="date" value={draftTo} onChange={e => setDraftTo(e.target.value)}
                style={{ border: `1px solid ${C.border}`, borderRadius: 8, padding: "6px 10px", fontSize: 12.5, color: C.text, background: C.white, outline: "none", fontFamily: "inherit" }} />
            </div>
            <button type="button" onClick={() => { setDateFrom(draftFrom); setDateTo(draftTo); setFilterOpen(false); }}
              style={{ padding: "7px 18px", borderRadius: 8, border: "none", background: "#111827", color: "#fff", fontSize: 12.5, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>
              Apply
            </button>
            <button type="button" onClick={() => { setDraftFrom(defaultFrom); setDraftTo(todayStr); setDateFrom(defaultFrom); setDateTo(todayStr); setFilterOpen(false); }}
              style={{ padding: "7px 14px", borderRadius: 8, border: `1px solid ${C.border}`, background: C.white, color: C.sub, fontSize: 12.5, fontWeight: 500, cursor: "pointer", fontFamily: "inherit" }}>
              Reset
            </button>
          </div>
        )}

        {/* Report sub-tabs */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", borderBottom: `1px solid ${C.border}` }}>
          {REPORT_TABS.map(t => (
            <button key={t.id} type="button" onClick={() => setReportTab(t.id)}
              style={{ padding: "14px 0", border: "none", background: "none", cursor: "pointer", fontFamily: "inherit", fontSize: 13.5, fontWeight: reportTab === t.id ? 700 : 400, color: reportTab === t.id ? C.text : C.muted, borderBottom: `2px solid ${reportTab === t.id ? C.text : "transparent"}`, marginBottom: -1, transition: "all 0.15s" }}>
              {t.label}
            </button>
          ))}
        </div>

        {/* Date label + controls */}
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", padding: "16px 20px 8px", flexWrap: "wrap", gap: 10 }}>
          <div>
            <div style={{ fontSize: 14, fontWeight: 600, color: C.text }}>Custom</div>
            <div style={{ fontSize: 12, color: C.muted, marginTop: 2 }}>{dateRangeLabel}</div>
          </div>
          {renderReportsControls(reportTab !== "cashflow")}
        </div>

        {/* ── CHART AREA ── */}
        {!hasRelevantData ? renderEmptyState() : (
          <>
            {/* Cash flow: composed chart with trend line + current month expense bar */}
            {reportTab === "cashflow" && (
              <ResponsiveContainer width="100%" height={262}>
                <ComposedChart
                  data={cashFlowChartData}
                  margin={{ top: 18, right: 26, bottom: 10, left: 4 }}
                  barCategoryGap="38%"
                >
                  <CartesianGrid vertical={false} stroke="#edf1f7" strokeDasharray="3 6" />
                  <XAxis
                    dataKey="month"
                    tick={{ fontSize: 11, fill: "#64748b" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    width={58}
                    tickFormatter={(v) => `$${Math.abs(v) >= 1000 ? `${Math.round(v / 1000)}k` : Math.round(v)}`}
                    tick={{ fontSize: 11, fill: "#64748b" }}
                  />
                  <Tooltip
                    content={renderCashFlowTooltip}
                    cursor={{ stroke: "#dbe7ff", strokeWidth: 1.5, strokeDasharray: "4 4" }}
                  />
                  <Bar
                    dataKey="currentMonthExpense"
                    name="Current month expenses"
                    radius={[8, 8, 0, 0]}
                    fill="#2563eb"
                    barSize={18}
                  />
                  <Line
                    type="monotone"
                    dataKey="net"
                    name="Cash flow trend"
                    stroke="#0f172a"
                    strokeWidth={2.25}
                    strokeDasharray="7 6"
                    dot={{ r: 3, fill: "#ffffff", stroke: "#0f172a", strokeWidth: 1.8 }}
                    activeDot={{ r: 4.5, fill: "#0f172a", stroke: "#ffffff", strokeWidth: 2 }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            )}

            {/* Expenses / Income: clean SaaS bar chart */}
            {reportTab !== "cashflow" && (
              <ResponsiveContainer width="100%" height={238}>
                <BarChart data={expensesIncomeChartData} margin={{ top: 14, right: 24, bottom: 10, left: 4 }} barCategoryGap="36%">
                  <CartesianGrid vertical={false} stroke="#edf1f7" strokeDasharray="3 6" />
                  <XAxis
                    dataKey="month"
                    tick={{ fontSize: 11, fill: "#64748b" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    domain={[0, 600]}
                    ticks={[0, 150, 300, 450, 600]}
                    axisLine={false}
                    tickLine={false}
                    width={58}
                    tickFormatter={(v) => `$${v}`}
                    tick={{ fontSize: 11, fill: "#64748b" }}
                  />
                  <Tooltip content={renderExpenseIncomeTooltip} cursor={{ fill: "rgba(37, 99, 235, 0.08)" }} />
                  <Bar
                    dataKey={reportTab === "expenses" ? "expense" : "income"}
                    fill={reportTab === "expenses" ? "#f97316" : "#10b981"}
                    radius={[10, 10, 0, 0]}
                    barSize={24}
                    animationDuration={340}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}

            {/* ── KPI stat bar / summary ── */}
            <div style={{ display: "grid", gridTemplateColumns: reportTab === "cashflow" ? "repeat(4,1fr)" : "repeat(2,1fr)", borderTop: `1px solid ${C.border}`, borderBottom: `1px solid ${C.border}` }}>
              {reportTab === "cashflow" && [
                { label: "Total income", value: fmtFull(totalIncome), color: "#059669", bg: "#f0fdf4", border: "#bbf7d0" },
                { label: "Total expenses", value: fmtFull(totalExpenses), color: "#1d4ed8", bg: "#eff6ff", border: "#bfdbfe" },
                { label: "Net cash flow", value: fmtFull(netCashFlow), color: netCashFlow >= 0 ? "#059669" : "#dc2626", bg: netCashFlow >= 0 ? "#f0fdf4" : "#fef2f2", border: netCashFlow >= 0 ? "#bbf7d0" : "#fecaca" },
                { label: "Avg cash flow / month", value: fmtFull(avgCashFlow), color: avgCashFlow >= 0 ? "#059669" : "#dc2626", bg: avgCashFlow >= 0 ? "#f0fdf4" : "#fef2f2", border: avgCashFlow >= 0 ? "#bbf7d0" : "#fecaca" },
              ].map((s, i) => (
                <div key={s.label} style={{ padding: "14px", borderRight: i < 3 ? `1px solid ${C.border}` : "none" }}>
                  <div style={{ border: `1px solid ${s.border}`, borderRadius: 12, background: s.bg, padding: "10px 12px", minHeight: 72, display: "flex", flexDirection: "column", justifyContent: "center" }}>
                    <div style={{ fontSize: 11, color: "#64748b", marginBottom: 4 }}>{s.label}</div>
                    <div style={{ fontSize: 16, fontWeight: 700, color: s.color, letterSpacing: "-0.02em" }}>{s.value}</div>
                  </div>
                </div>
              ))}
              {reportTab === "expenses" && [
                { label: "Total expenses",      value: fmt(totalExpenses)  },
                { label: "Avg expenses / mo",   value: fmt(avgExpenses)    },
              ].map((s, i) => (
                <div key={s.label} style={{ padding: "14px 18px", borderRight: i === 0 ? `1px solid ${C.border}` : "none", textAlign: "center" }}>
                  <div style={{ fontSize: 11.5, color: C.muted, marginBottom: 4 }}>{s.label}</div>
                  <div style={{ fontSize: 16, fontWeight: 700, color: C.text }}>{s.value}</div>
                </div>
              ))}
              {reportTab === "income" && [
                { label: "Total income",        value: fmt(totalIncome)    },
                { label: "Avg income / mo",     value: fmt(avgIncome)      },
              ].map((s, i) => (
                <div key={s.label} style={{ padding: "14px 18px", borderRight: i === 0 ? `1px solid ${C.border}` : "none", textAlign: "center" }}>
                  <div style={{ fontSize: 11.5, color: C.muted, marginBottom: 4 }}>{s.label}</div>
                  <div style={{ fontSize: 16, fontWeight: 700, color: C.text }}>{s.value}</div>
                </div>
              ))}
            </div>

            {/* ── Month-by-month table ── */}
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ borderBottom: `1px solid ${C.border}` }}>
                  <th style={{ padding: "11px 20px", textAlign: "left", fontSize: 11, fontWeight: 600, color: C.muted, cursor: "pointer", userSelect: "none" }}>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>Month <ArrowDownRight size={10} /></span>
                  </th>
                  {reportTab === "cashflow" ? (
                    <>
                      <th style={{ padding: "11px 20px", textAlign: "right", fontSize: 11, fontWeight: 600, color: C.muted }}>Income</th>
                      <th style={{ padding: "11px 20px", textAlign: "right", fontSize: 11, fontWeight: 600, color: C.muted }}>Expenses</th>
                      <th style={{ padding: "11px 20px", textAlign: "right", fontSize: 11, fontWeight: 600, color: C.muted }}>Net cash flow</th>
                    </>
                  ) : (
                    <>
                      <th style={{ padding: "11px 20px", textAlign: "right", fontSize: 11, fontWeight: 600, color: C.muted }}>
                        {reportTab === "expenses" ? "Expenses" : "Income"}
                      </th>
                      <th style={{ padding: "11px 20px", textAlign: "right", fontSize: 11, fontWeight: 600, color: C.muted }}>Monthly comparison</th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody>
                {tableRows.length === 0 ? (
                  <tr><td colSpan={4} style={{ padding: "32px 20px", textAlign: "center", color: C.muted, fontSize: 13 }}>No data for this period.</td></tr>
                ) : tableRows.map((row) => {
                  const bucket = monthlyBuckets.find(m => m.key === row.key);
                  return (
                    <tr key={row.key} style={{ borderBottom: `1px solid ${C.border}` }}
                      onMouseEnter={e => e.currentTarget.style.background = "#f9f9f7"}
                      onMouseLeave={e => e.currentTarget.style.background = "transparent"}>
                      <td style={{ padding: "13px 20px", fontSize: 13.5, fontWeight: 500, color: C.text }}>{row.longLabel}</td>
                      {reportTab === "cashflow" ? (
                        <>
                          <td style={{ padding: "13px 20px", textAlign: "right", fontSize: 13.5, color: C.text }}>{fmtFull(bucket?.income || 0)}</td>
                          <td style={{ padding: "13px 20px", textAlign: "right", fontSize: 13.5, color: C.text }}>{fmtFull(bucket?.expense || 0)}</td>
                          <td style={{ padding: "13px 20px", textAlign: "right", fontSize: 13.5, fontWeight: 600, color: row.current >= 0 ? "#10b981" : "#ef4444" }}>{fmtFull(row.current)}</td>
                        </>
                      ) : (
                        <>
                          <td style={{ padding: "13px 20px", textAlign: "right", fontSize: 13.5, color: C.text }}>{fmtFull(row.current)}</td>
                          <td style={{ padding: "13px 20px", textAlign: "right" }}>
                            <span style={{
                              fontSize: 12, fontWeight: 600, padding: "3px 9px", borderRadius: 7,
                              background: row.changePct === 0 ? C.bg : row.changePct > 0 ? (reportTab === "income" ? "#f0fdf4" : "#fef2f2") : (reportTab === "income" ? "#fef2f2" : "#f0fdf4"),
                              color: row.changePct === 0 ? C.muted : row.changePct > 0 ? (reportTab === "income" ? "#10b981" : "#ef4444") : (reportTab === "income" ? "#ef4444" : "#10b981"),
                              border: `1px solid ${row.changePct === 0 ? C.border : row.changePct > 0 ? (reportTab === "income" ? "#bbf7d0" : "#fecdd3") : (reportTab === "income" ? "#fecdd3" : "#bbf7d0")}`,
                            }}>
                              {row.changePct > 0 ? "+" : ""}{row.changePct}% {row.changePct > 0 ? "▲" : row.changePct < 0 ? "▼" : "•"}
                            </span>
                          </td>
                        </>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </>
        )}
      </div>

      {/* ── RIGHT: Saved Reports sidebar ── */}
      {!isMobile && (
        <div style={{ width: 220, flexShrink: 0, background: C.white, border: `1px solid ${C.border}`, borderRadius: 16, overflow: "hidden" }}>
          <div style={{ padding: "14px 18px", borderBottom: `1px solid ${C.border}` }}>
            <span style={{ fontSize: 9, fontWeight: 700, color: C.muted, textTransform: "uppercase", letterSpacing: "0.12em" }}>Saved Reports</span>
          </div>

          {savedReports.length === 0 ? (
            <div style={{ padding: "24px 18px", display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
              <div style={{ width: 28, height: 28, borderRadius: 6, border: `1.5px solid ${C.border}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke={C.muted} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>
                </svg>
              </div>
              <div style={{ fontSize: 12, color: C.muted, textAlign: "center", lineHeight: 1.55 }}>
                Save filters for quick access to your most used reports.
              </div>
            </div>
          ) : (
            <div style={{ padding: "10px 0" }}>
              {savedReports.map(r => (
                <div key={r.id}
                  style={{ width: "100%", display: "flex", alignItems: "center", gap: 8, padding: "9px 18px", transition: "background 0.12s" }}
                  onMouseEnter={e => e.currentTarget.style.background = C.bg}
                  onMouseLeave={e => e.currentTarget.style.background = "none"}>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke={C.muted} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
                    <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>
                  </svg>
                  <button type="button" onClick={() => loadReport(r)}
                    style={{ flex: 1, minWidth: 0, background: "none", border: "none", cursor: "pointer", textAlign: "left", padding: 0, fontFamily: "inherit" }}>
                    <span style={{ fontSize: 12.5, color: C.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", display: "block" }}>{r.name}</span>
                  </button>
                  <button type="button" onClick={e => { e.stopPropagation(); setSavedReports(p => p.filter(x => x.id !== r.id)); dedupToast.success("Report removed"); }}
                    style={{ marginLeft: "auto", background: "none", border: "none", cursor: "pointer", color: C.muted, flexShrink: 0, padding: 2, display: "flex" }}>
                    <X size={11} />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Save button */}
          <div style={{ padding: "12px 18px", borderTop: `1px solid ${C.border}` }}>
            {saveOpen ? (
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <input value={saveName} onChange={e => setSaveName(e.target.value)}
                  placeholder="Report name…"
                  onKeyDown={e => e.key === "Enter" && handleSave()}
                  autoFocus
                  style={{ border: `1px solid ${C.border}`, borderRadius: 8, padding: "7px 10px", fontSize: 12.5, color: C.text, background: C.bg, outline: "none", fontFamily: "inherit", width: "100%", boxSizing: "border-box" }}
                  onFocus={e => e.target.style.borderColor = "#6366f1"}
                  onBlur={e => e.target.style.borderColor = C.border} />
                <div style={{ display: "flex", gap: 6 }}>
                  <button type="button" onClick={handleSave}
                    style={{ flex: 2, padding: "7px 0", borderRadius: 8, border: "none", background: "#111827", color: "#fff", fontSize: 12, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>Save</button>
                  <button type="button" onClick={() => { setSaveOpen(false); setSaveName(""); }}
                    style={{ flex: 1, padding: "7px 0", borderRadius: 8, border: `1px solid ${C.border}`, background: C.white, color: C.sub, fontSize: 12, cursor: "pointer", fontFamily: "inherit" }}>✕</button>
                </div>
              </div>
            ) : (
              <button type="button" onClick={() => setSaveOpen(true)}
                style={{ width: "100%", padding: "9px 0", borderRadius: 9, border: `1px solid ${C.border}`, background: C.white, color: C.text, fontSize: 13, fontWeight: 500, cursor: "pointer", fontFamily: "inherit", transition: "background 0.12s" }}
                onMouseEnter={e => e.currentTarget.style.background = C.bg}
                onMouseLeave={e => e.currentTarget.style.background = C.white}>
                Save
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export { SpendingPage, MonthlyBudgetWidget, BreakdownTab, TransactionsPage, ReportsTab };
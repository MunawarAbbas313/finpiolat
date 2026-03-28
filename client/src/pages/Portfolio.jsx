import { useState, useMemo } from "react";
import { usePortfolio } from "../context/PortfolioContext";
import { cryptoService } from "../services/cryptoService";
import { toast } from "sonner";
import {
  Plus, X, Pencil, Trash2,
  Car, Home, Building2, Gem, DollarSign, Layers,
} from "lucide-react";

/* ── Design tokens ───────────────────────────────────────── */
const C = {
  bg: "var(--bg-primary)",
  white: "var(--bg-secondary)",
  border: "var(--border-subtle)",
  border2: "var(--border-subtle)",
  text: "var(--text-primary)",
  sub: "var(--text-secondary)",
  muted: "var(--text-secondary)",
  green: "var(--accent)",
  greenMid: "var(--accent)",
  greenBg: "var(--accent-transparent)",
  teal: "#2dd4bf",
  blue: "#60a5fa",
  red: "#ef4444",
  redBg: "rgba(248,113,113,0.12)",
  gold: "#d97706",
  goldBg: "rgba(251,191,36,0.12)",
  indigo: "#6366f1",
  sidebar: "var(--bg-secondary)",
};

const fmt = (n, d = 2) =>
  `$${Number(n ?? 0).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d })}`;

const fmtC = (n) => {
  const abs = Math.abs(n ?? 0);
  if (abs >= 1_000_000) return `$${(abs / 1_000_000).toFixed(2)}M`;
  if (abs >= 1_000) return `$${(abs / 1_000).toFixed(1)}k`;
  return fmt(abs);
};

/* ── Asset types ─────────────────────────────────────────── */
const ASSET_TYPES = [
  { value: "crypto", label: "Crypto", icon: Gem, color: "#f59e0b" },
  { value: "cash", label: "Cash", icon: DollarSign, color: "#16a34a" },
  { value: "vehicle", label: "Vehicle", icon: Car, color: "#6366f1" },
  { value: "property", label: "Property", icon: Home, color: "#0d9488" },
  { value: "private_equity", label: "Private Equity", icon: Building2, color: "#3b82f6" },
  { value: "other", label: "Other", icon: Layers, color: "#9ca3af" },
];
const getTC = (type) => ASSET_TYPES.find(t => t.value === type) || ASSET_TYPES[5];

function AssetIcon({ type, size = 32 }) {
  const cfg = getTC(type); const Icon = cfg.icon;
  return (
    <div style={{
      width: size, height: size, borderRadius: Math.round(size * 0.28),
      background: `${cfg.color}14`, border: `1px solid ${cfg.color}22`,
      display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0
    }}>
      <Icon size={size * 0.42} style={{ color: cfg.color }} strokeWidth={1.8} />
    </div>
  );
}

const inputSx = {
  width: "100%", border: `1px solid ${C.border}`, borderRadius: 8,
  padding: "8px 12px", fontSize: 13, color: C.text, background: C.bg,
  outline: "none", fontFamily: "Inter,system-ui,sans-serif", boxSizing: "border-box"
};
const labelSx = {
  fontSize: 10.5, fontWeight: 600, color: C.sub, marginBottom: 4,
  display: "block", textTransform: "uppercase", letterSpacing: "0.05em"
};

/* ── Confirm modal ───────────────────────────────────────── */
function ConfirmModal({ onConfirm, onCancel, loading }) {
  return (
    <div style={{
      position: "fixed", inset: 0, zIndex: 300, display: "flex", alignItems: "center",
      justifyContent: "center", background: "rgba(0,0,0,0.4)", padding: 16
    }} onClick={onCancel}>
      <div style={{
        background: C.white, borderRadius: 16, border: `1px solid ${C.border}`,
        boxShadow: "0 20px 60px rgba(0,0,0,0.16)", maxWidth: 360, width: "100%", padding: 24
      }}
        onClick={e => e.stopPropagation()}>
        <div style={{ fontSize: 15, fontWeight: 700, color: C.text, marginBottom: 6 }}>Remove asset?</div>
        <div style={{ fontSize: 12.5, color: C.sub, marginBottom: 20, lineHeight: 1.6 }}>
          This will permanently remove the asset. This cannot be undone.
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <button type="button" onClick={onConfirm} disabled={loading}
            style={{
              flex: 1, padding: "9px 0", borderRadius: 9, border: "none", background: C.red,
              color: C.white, fontSize: 13, fontWeight: 600, cursor: "pointer", opacity: loading ? 0.7 : 1, fontFamily: "inherit"
            }}>
            {loading ? "Removing…" : "Remove"}
          </button>
          <button type="button" onClick={onCancel}
            style={{
              flex: 1, padding: "9px 0", borderRadius: 9, border: `1px solid ${C.border}`,
              background: C.white, color: C.sub, fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit"
            }}>
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

/* ── Add/Edit modal ──────────────────────────────────────── */
function AssetModal({ initial, onSave, onClose, loading, isEdit }) {
  const def = {
    assetType: "crypto", coin: "", symbol: "", quantity: "",
    buyPrice: "", buyDate: "", name: "", buyingPrice: "", currentValue: "", notes: ""
  };
  const [form, setForm] = useState(initial || def);
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const isCrypto = form.assetType === "crypto";

  return (
    <div style={{
      position: "fixed", inset: 0, zIndex: 300, display: "flex", alignItems: "center",
      justifyContent: "center", background: "rgba(0,0,0,0.4)", padding: 16
    }} onClick={onClose}>
      <div style={{
        background: C.white, borderRadius: 16, border: `1px solid ${C.border}`,
        boxShadow: "0 20px 60px rgba(0,0,0,0.16)", maxWidth: 480, width: "100%", padding: 24,
        maxHeight: "90vh", overflowY: "auto"
      }} onClick={e => e.stopPropagation()}>

        {/* Header */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20 }}>
          <div>
            <div style={{ fontSize: 15, fontWeight: 700, color: C.text }}>{isEdit ? "Edit Asset" : "Add Asset"}</div>
            <div style={{ fontSize: 11.5, color: C.muted, marginTop: 2 }}>
              {isEdit ? "Update asset details" : "Add a new asset to your portfolio"}
            </div>
          </div>
          <button type="button" onClick={onClose}
            style={{ background: "none", border: "none", cursor: "pointer", color: C.muted, padding: 4, display: "flex" }}>
            <X size={17} />
          </button>
        </div>

        {/* Asset type — only on add */}
        {!isEdit && (
          <div style={{ marginBottom: 18 }}>
            <label style={labelSx}>Asset Type</label>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 6 }}>
              {ASSET_TYPES.map(t => {
                const Icon = t.icon; const active = form.assetType === t.value;
                return (
                  <button key={t.value} type="button" onClick={() => set("assetType", t.value)}
                    style={{
                      padding: "8px 6px", borderRadius: 9,
                      border: `1px solid ${active ? t.color : C.border}`,
                      background: active ? `${t.color}10` : C.bg,
                      cursor: "pointer", display: "flex", flexDirection: "column",
                      alignItems: "center", gap: 4, transition: "all 0.15s", fontFamily: "inherit"
                    }}>
                    <Icon size={15} style={{ color: active ? t.color : C.muted }} strokeWidth={1.8} />
                    <span style={{ fontSize: 10.5, fontWeight: active ? 600 : 400, color: active ? C.text : C.sub }}>
                      {t.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Fields */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 12 }}>
          {isCrypto ? (
            <>
              <div style={{ gridColumn: "1/-1" }}>
                <label style={labelSx}>Coin ID *</label>
                <input value={form.coin} onChange={e => set("coin", e.target.value)}
                  placeholder="e.g. bitcoin" style={inputSx} />
                <div style={{ fontSize: 10, color: C.muted, marginTop: 3 }}>CoinGecko ID — lowercase</div>
              </div>
              <div>
                <label style={labelSx}>Symbol *</label>
                <input value={form.symbol} onChange={e => set("symbol", e.target.value)}
                  placeholder="BTC" style={inputSx} />
              </div>
              <div>
                <label style={labelSx}>Quantity *</label>
                <input type="number" min="0" step="any" value={form.quantity}
                  onChange={e => set("quantity", e.target.value)} placeholder="0.00" style={inputSx} />
              </div>
              <div>
                <label style={labelSx}>Buy Price (USD) *</label>
                <input type="number" min="0" step="any" value={form.buyPrice}
                  onChange={e => set("buyPrice", e.target.value)} placeholder="0.00" style={inputSx} />
              </div>
              <div>
                <label style={labelSx}>Buy Date</label>
                <input type="date" value={form.buyDate}
                  onChange={e => set("buyDate", e.target.value)} style={inputSx} />
              </div>
            </>
          ) : (
            <>
              <div style={{ gridColumn: "1/-1" }}>
                <label style={labelSx}>Asset Name *</label>
                <input value={form.name} onChange={e => set("name", e.target.value)}
                  placeholder={
                    form.assetType === "vehicle" ? "e.g. Toyota Camry 2022" :
                      form.assetType === "property" ? "e.g. Downtown Apartment" :
                        form.assetType === "cash" ? "e.g. Savings Account" :
                          form.assetType === "private_equity" ? "e.g. Series A — Acme Inc." :
                            "Asset name"
                  } style={inputSx} />
              </div>
              <div>
                <label style={labelSx}>Purchase Price (USD) *</label>
                <input type="number" min="0" step="any" value={form.buyingPrice}
                  onChange={e => set("buyingPrice", e.target.value)} placeholder="0.00" style={inputSx} />
                <div style={{ fontSize: 10, color: C.muted, marginTop: 3 }}>Original amount paid</div>
              </div>
              <div>
                <label style={labelSx}>Current Value (USD)</label>
                <input type="number" min="0" step="any" value={form.currentValue || ""}
                  onChange={e => set("currentValue", e.target.value)} placeholder="Same as purchase" style={inputSx} />
                <div style={{ fontSize: 10, color: C.muted, marginTop: 3 }}>Update anytime — used in net worth</div>
              </div>
            </>
          )}
          <div style={{ gridColumn: "1/-1" }}>
            <label style={labelSx}>Notes</label>
            <input value={form.notes} onChange={e => set("notes", e.target.value)}
              placeholder="Optional note…" style={inputSx} />
          </div>
        </div>

        <div style={{ display: "flex", gap: 10, marginTop: 20 }}>
          <button type="button" onClick={() => onSave(form)} disabled={loading}
            style={{
              flex: 1, padding: "10px 0", borderRadius: 10, border: "none", background: C.sidebar,
              color: C.white, fontSize: 13, fontWeight: 600, cursor: loading ? "not-allowed" : "pointer",
              opacity: loading ? 0.7 : 1, fontFamily: "inherit"
            }}>
            {loading ? "Saving…" : isEdit ? "Save changes" : "Add Asset"}
          </button>
          <button type="button" onClick={onClose}
            style={{
              padding: "10px 20px", borderRadius: 10, border: `1px solid ${C.border}`,
              background: C.white, color: C.sub, fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit"
            }}>
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

/* ── Asset card (mobile) ─────────────────────────────────── */
function AssetCard({ a, idx, onEdit, onDelete }) {
  const isCrypto = a.assetType === "crypto";
  const cost = isCrypto ? (a.buyPrice || 0) * (a.quantity || 0) : (a.buyingPrice || 0);
  const value = a.currentValue || 0;
  const gain = isCrypto ? (a.gainLoss ?? (value - cost)) : null;
  const gainPct = gain != null && cost > 0 ? (gain / cost) * 100 : null;
  const up = gain != null && gain >= 0;
  const cfg = getTC(a.assetType);

  return (
    <div style={{
      background: C.white, border: `1px solid ${C.border}`, borderRadius: 12,
      padding: "14px 16px", display: "flex", flexDirection: "column", gap: 10
    }}>
      {/* Top row */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <AssetIcon type={a.assetType} size={36} />
          <div>
            <div style={{ fontSize: 13, fontWeight: 600, color: C.text }}>
              {isCrypto ? (a.coin?.charAt(0).toUpperCase() + a.coin?.slice(1)) : a.name}
            </div>
            <div style={{
              display: "inline-flex", alignItems: "center", marginTop: 3,
              padding: "1px 8px", borderRadius: 100, background: `${cfg.color}12`,
              fontSize: 10, fontWeight: 600, color: cfg.color
            }}>
              {cfg.label}{isCrypto && a.symbol ? ` · ${a.symbol.toUpperCase()}` : ""}
            </div>
          </div>
        </div>
        {/* Actions */}
        <div style={{ display: "flex", gap: 6 }}>
          <button type="button" onClick={() => onEdit(a)}
            style={{
              width: 28, height: 28, borderRadius: 7, border: `1px solid ${C.border}`,
              background: C.white, color: C.muted, cursor: "pointer", display: "flex",
              alignItems: "center", justifyContent: "center"
            }}>
            <Pencil size={11} strokeWidth={1.8} />
          </button>
          <button type="button" onClick={() => onDelete(a._id)}
            style={{
              width: 28, height: 28, borderRadius: 7, border: `1px solid ${C.border}`,
              background: C.white, color: C.muted, cursor: "pointer", display: "flex",
              alignItems: "center", justifyContent: "center"
            }}>
            <Trash2 size={11} strokeWidth={1.8} />
          </button>
        </div>
      </div>

      {/* Value row */}
      <div style={{
        display: "flex", justifyContent: "space-between",
        padding: "10px 12px", background: C.bg, borderRadius: 9
      }}>
        <div>
          <div style={{
            fontSize: 9.5, color: C.muted, fontWeight: 600,
            textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 3
          }}>
            {isCrypto ? "Market Value" : "Asset Value"}
          </div>
          <div style={{ fontSize: 15, fontWeight: 700, color: C.text }}>{fmtC(value)}</div>
        </div>
        <div style={{ textAlign: "right" }}>
          <div style={{
            fontSize: 9.5, color: C.muted, fontWeight: 600,
            textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 3
          }}>
            {isCrypto ? "Invested" : "Paid"}
          </div>
          <div style={{ fontSize: 13, fontWeight: 600, color: C.sub }}>{fmtC(cost)}</div>
        </div>
        {isCrypto && gain != null && (
          <div style={{ textAlign: "right" }}>
            <div style={{
              fontSize: 9.5, color: C.muted, fontWeight: 600,
              textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 3
            }}>P/L</div>
            <div style={{ fontSize: 13, fontWeight: 700, color: up ? C.greenMid : C.red }}>
              {up ? "+" : "-"}{fmtC(Math.abs(gain))}
            </div>
            {gainPct != null && (
              <div style={{ fontSize: 10, color: up ? C.greenMid : C.red }}>
                {up ? "▲" : "▼"}{Math.abs(gainPct).toFixed(1)}%
              </div>
            )}
          </div>
        )}
      </div>

      {isCrypto && a.currentPrice != null && (
        <div style={{ fontSize: 10.5, color: C.muted }}>
          Live price: <strong style={{ color: C.text }}>{fmt(a.currentPrice)}</strong> per {a.symbol?.toUpperCase()}
          {a.quantity && <span> · {a.quantity} held</span>}
        </div>
      )}
    </div>
  );
}

/* ── Main Portfolio ──────────────────────────────────────── */
export default function Portfolio() {
  const { assets, loading, refreshAssets } = usePortfolio();
  const [modal, setModal] = useState(null);
  const [editTarget, setEditTarget] = useState(null);
  const [confirmId, setConfirmId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [typeFilter, setTypeFilter] = useState("All");
  const [plFilter, setPlFilter] = useState("All");

  /* ── Aggregates ── */
  const agg = useMemo(() => {
    const totalPortfolioValue = assets.reduce((s, a) => {
      if (a.assetType === "crypto") return s + (a.currentValue || 0);
      return s + (a.currentValue || a.buyingPrice || 0);
    }, 0);
    const cryptoAssets = assets.filter(a => a.assetType === "crypto");
    const otherAssets = assets.filter(a => a.assetType !== "crypto");
    const cryptoValue = cryptoAssets.reduce((s, a) => s + (a.currentValue || 0), 0);
    const cryptoInvested = cryptoAssets.reduce((s, a) => s + (a.buyPrice || 0) * (a.quantity || 0), 0);
    const cryptoPL = cryptoAssets.reduce((s, a) => s + (a.gainLoss ?? 0), 0);
    const cryptoPLPct = cryptoInvested > 0 ? (cryptoPL / cryptoInvested) * 100 : 0;
    const otherValue = otherAssets.reduce((s, a) => s + (a.currentValue || a.buyingPrice || 0), 0);
    return {
      totalPortfolioValue, cryptoValue, cryptoInvested, cryptoPL, cryptoPLPct, otherValue,
      cryptoCount: cryptoAssets.length, otherCount: otherAssets.length
    };
  }, [assets]);

  /* ── Filter ── */
  const filtered = useMemo(() => {
    return assets.filter(a => {
      if (typeFilter !== "All" && a.assetType !== typeFilter) return false;
      if (plFilter === "Profit") {
        const g = a.gainLoss ?? 0; return g > 0;
      }
      if (plFilter === "Loss") {
        const g = a.gainLoss ?? 0; return g <= 0;
      }
      return true;
    });
  }, [assets, typeFilter, plFilter]);

  /* ── Handlers ── */
  const handleAdd = async (form) => {
    if (form.assetType === "crypto") {
      if (!form.coin || !form.symbol || !form.quantity || !form.buyPrice)
        return toast.error("Fill in all required fields");
    } else {
      if (!form.name || !form.buyingPrice) return toast.error("Name and value are required");
    }
    setSaving(true);
    try {
      await cryptoService.add({ ...form, assetType: form.assetType, currentValue: form.currentValue ? Number(form.currentValue) : undefined });
      toast.success("Asset added"); setModal(null); await refreshAssets();
    } catch { toast.error("Failed to add asset"); }
    setSaving(false);
  };

  const handleEdit = async (form) => {
    setSaving(true);
    try {
      if (typeof cryptoService.update === "function") await cryptoService.update(editTarget._id, form);
      else if (typeof cryptoService.patch === "function") await cryptoService.patch(editTarget._id, form);
      else { await cryptoService.delete(editTarget._id); await cryptoService.add(form); }
      toast.success("Asset updated"); setModal(null); setEditTarget(null); await refreshAssets();
    } catch { toast.error("Failed to update asset"); }
    setSaving(false);
  };

  const handleDelete = async () => {
    setRemoving(true);
    try {
      await cryptoService.delete(confirmId);
      toast.success("Asset removed"); setConfirmId(null); await refreshAssets();
    } catch { toast.error("Failed to remove asset"); }
    setRemoving(false);
  };

  const openEdit = (a) => {
    setEditTarget(a); setModal("edit");
  };

  const isUp = agg.cryptoPL >= 0;

  return (
    <div style={{
      fontFamily: "Inter,system-ui,sans-serif", color: C.text,
      display: "flex", flexDirection: "column", gap: 14, animation: "fadeUp 0.3s ease"
    }}>

      {/* ── CSS for responsive ── */}
      <style>{`
        .pf-stats{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}
        .pf-toolbar{display:flex;justify-content:space-between;align-items:center;
          padding:13px 18px;border-bottom:1px solid ${C.border2};gap:10px;flex-wrap:wrap}
        .pf-type-tabs{display:flex;gap:2px;background:${C.bg};border-radius:100px;
          padding:3px;overflow-x:auto;-webkit-overflow-scrolling:touch;
          scrollbar-width:none;max-width:100%}
        .pf-type-tabs::-webkit-scrollbar{display:none}
        .pf-header{display:flex;align-items:flex-start;justify-content:space-between;
          flex-wrap:wrap;gap:10px}
        @media(max-width:768px){
          .pf-stats{grid-template-columns:repeat(2,1fr)!important}
          .pf-toolbar{flex-direction:column;align-items:flex-start}
          .pf-header{flex-direction:column;align-items:flex-start}
          .pf-table-outer{overflow-x:auto;-webkit-overflow-scrolling:touch}
        }
        @media(max-width:400px){
          .pf-stats{grid-template-columns:1fr 1fr!important}
        }
      `}</style>

      {/* Modals */}
      {modal === "add" && <AssetModal onSave={handleAdd} onClose={() => setModal(null)} loading={saving} isEdit={false} />}
      {modal === "edit" && editTarget && (
        <AssetModal
          initial={editTarget.assetType === "crypto"
            ? {
              assetType: "crypto", coin: editTarget.coin, symbol: editTarget.symbol,
              quantity: editTarget.quantity, buyPrice: editTarget.buyPrice,
              buyDate: editTarget.buyDate || "", notes: editTarget.notes || ""
            }
            : {
              assetType: editTarget.assetType, name: editTarget.name,
              buyingPrice: editTarget.buyingPrice, currentValue: editTarget.currentValue || "", notes: editTarget.notes || ""
            }}
          onSave={handleEdit}
          onClose={() => { setModal(null); setEditTarget(null); }}
          loading={saving} isEdit={true} />
      )}
      {confirmId && <ConfirmModal onConfirm={handleDelete} onCancel={() => setConfirmId(null)} loading={removing} />}

      {/* ── Header ── */}
      <div className="pf-header">
        <div>
          <div style={{
            fontSize: 9, fontWeight: 700, color: C.muted, textTransform: "uppercase",
            letterSpacing: "0.09em", marginBottom: 4
          }}>
            {new Date().toLocaleString("default", { month: "long", year: "numeric" })} · Portfolio
          </div>
          <div style={{ fontSize: 18, fontWeight: 700, color: C.text, letterSpacing: "-0.3px" }}>Asset Portfolio</div>
          <div style={{ fontSize: 11.5, color: C.muted, marginTop: 2 }}>All holdings and net worth</div>
        </div>
        <button type="button" onClick={() => setModal("add")}
          style={{
            display: "flex", alignItems: "center", gap: 6, background: C.sidebar, color: C.white,
            border: "none", borderRadius: 100, padding: "8px 18px", fontSize: 12.5, fontWeight: 600,
            cursor: "pointer", transition: "opacity 0.15s", fontFamily: "inherit", whiteSpace: "nowrap"
          }}
          onMouseEnter={e => e.currentTarget.style.opacity = "0.85"}
          onMouseLeave={e => e.currentTarget.style.opacity = "1"}>
          <Plus size={14} strokeWidth={2.5} /> Add Asset
        </button>
      </div>

      {/* ── Stat cards ── */}
      <div className="pf-stats">
        {/* Total Portfolio Value */}
        <div style={{ background: C.white, border: `1px solid ${C.border}`, borderRadius: 14, padding: "14px 16px" }}>
          <div style={{
            fontSize: 9, fontWeight: 700, color: C.muted, textTransform: "uppercase",
            letterSpacing: "0.08em", marginBottom: 8
          }}>Total Portfolio Value</div>
          <div style={{ fontSize: 20, fontWeight: 800, color: C.text, letterSpacing: "-0.4px", marginBottom: 3 }}>
            {fmtC(agg.totalPortfolioValue)}
          </div>
          <div style={{ fontSize: 10.5, color: C.muted }}>
            {agg.cryptoCount} crypto + {agg.otherCount} other asset{agg.otherCount !== 1 ? "s" : ""}
          </div>
        </div>

        {/* Crypto holdings */}
        <div style={{ background: C.white, border: `1px solid ${C.border}`, borderRadius: 14, padding: "14px 16px" }}>
          <div style={{
            fontSize: 9, fontWeight: 700, color: C.muted, textTransform: "uppercase",
            letterSpacing: "0.08em", marginBottom: 8
          }}>Crypto Holdings</div>
          <div style={{ fontSize: 20, fontWeight: 800, color: C.text, letterSpacing: "-0.4px", marginBottom: 3 }}>
            {fmtC(agg.cryptoValue)}
          </div>
          <div style={{ fontSize: 10.5, color: C.muted }}>
            {agg.cryptoInvested > 0 ? `Invested ${fmtC(agg.cryptoInvested)}` : "No crypto assets"}
          </div>
        </div>

        {/* Crypto P/L */}
        <div style={{ background: C.white, border: `1px solid ${C.border}`, borderRadius: 14, padding: "14px 16px" }}>
          <div style={{
            fontSize: 9, fontWeight: 700, color: C.muted, textTransform: "uppercase",
            letterSpacing: "0.08em", marginBottom: 8
          }}>Crypto P / L</div>
          {agg.cryptoCount > 0 ? (
            <>
              <div style={{
                fontSize: 20, fontWeight: 800, letterSpacing: "-0.4px", marginBottom: 3,
                color: isUp ? C.greenMid : C.red
              }}>
                {isUp ? "+" : "-"}{fmtC(Math.abs(agg.cryptoPL))}
              </div>
              <div style={{ fontSize: 10.5, color: isUp ? C.greenMid : C.red }}>
                {isUp ? "▲" : "▼"} {Math.abs(agg.cryptoPLPct).toFixed(1)}% on crypto
              </div>
            </>
          ) : (
            <>
              <div style={{ fontSize: 20, fontWeight: 800, color: C.muted, letterSpacing: "-0.4px", marginBottom: 3 }}>—</div>
              <div style={{ fontSize: 10.5, color: C.muted }}>No crypto tracked</div>
            </>
          )}
        </div>

        {/* Other assets */}
        <div style={{ background: C.white, border: `1px solid ${C.border}`, borderRadius: 14, padding: "14px 16px" }}>
          <div style={{
            fontSize: 9, fontWeight: 700, color: C.muted, textTransform: "uppercase",
            letterSpacing: "0.08em", marginBottom: 8
          }}>Other Assets</div>
          <div style={{ fontSize: 20, fontWeight: 800, color: C.text, letterSpacing: "-0.4px", marginBottom: 3 }}>
            {fmtC(agg.otherValue)}
          </div>
          <div style={{ fontSize: 10.5, color: C.muted }}>
            Cash, property, vehicles, etc.
          </div>
        </div>
      </div>

      {/* ── Table / Cards ── */}
      <div style={{ background: C.white, border: `1px solid ${C.border}`, borderRadius: 14, overflow: "hidden" }}>

        {/* Toolbar */}
        <div className="pf-toolbar">
          <div className="pf-type-tabs">
            {["All", ...ASSET_TYPES.map(t => t.value)].map(t => {
              const cfg = t === "All" ? null : getTC(t);
              const active = typeFilter === t;
              return (
                <button key={t} type="button" onClick={() => setTypeFilter(t)}
                  style={{
                    padding: "4px 12px", borderRadius: 100, fontSize: 11,
                    fontWeight: active ? 600 : 400, border: "none", cursor: "pointer",
                    transition: "all 0.15s", whiteSpace: "nowrap",
                    background: active ? C.white : "transparent",
                    color: active ? C.text : C.muted,
                    boxShadow: active ? "0 1px 3px rgba(0,0,0,0.08)" : "none",
                    fontFamily: "inherit"
                  }}>
                  {t === "All" ? "All" : cfg.label}
                </button>
              );
            })}
          </div>
          <div style={{ display: "flex", gap: 2, background: C.bg, borderRadius: 100, padding: "3px", flexShrink: 0 }}>
            {["All", "Profit", "Loss"].map(f => (
              <button key={f} type="button" onClick={() => setPlFilter(f)}
                style={{
                  padding: "4px 12px", borderRadius: 100, fontSize: 11,
                  fontWeight: plFilter === f ? 600 : 400, border: "none", cursor: "pointer",
                  background: plFilter === f ? C.white : "transparent",
                  color: plFilter === f ? C.text : C.muted,
                  boxShadow: plFilter === f ? "0 1px 3px rgba(0,0,0,0.08)" : "none",
                  fontFamily: "inherit", transition: "all 0.15s"
                }}>{f}</button>
            ))}
          </div>
        </div>

        {/* ── Table ── */}
        <div className="pf-table-outer" style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 560 }}>
            <thead>
              <tr style={{ background: C.bg }}>
                {["Asset", "Type", "Current Value", "Invested / Paid", "Crypto P/L", ""].map((h, i) => (
                  <th key={i} style={{
                    padding: "9px 16px", textAlign: i === 5 ? "right" : "left",
                    fontSize: 9.5, fontWeight: 700, color: C.muted, textTransform: "uppercase",
                    letterSpacing: "0.07em", borderBottom: `1px solid ${C.border2}`, whiteSpace: "nowrap"
                  }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} style={{ textAlign: "center", padding: 60, color: C.muted, fontSize: 13 }}>Loading…</td></tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: "center", padding: 60, color: C.muted, fontSize: 13 }}>
                    {assets.length === 0
                      ? <span>No assets yet. <button type="button" onClick={() => setModal("add")}
                        style={{
                          color: C.teal, background: "none", border: "none", cursor: "pointer",
                          fontSize: 13, fontWeight: 600, fontFamily: "inherit"
                        }}>
                        Add your first asset →
                      </button></span>
                      : "No assets match this filter."}
                  </td>
                </tr>
              ) : filtered.map((a, idx) => {
                const isCrypto = a.assetType === "crypto";
                const cost = isCrypto ? (a.buyPrice || 0) * (a.quantity || 0) : (a.buyingPrice || 0);
                const value = a.currentValue || 0;
                const gain = isCrypto ? (a.gainLoss ?? (value - cost)) : null;
                const gainPct = gain != null && cost > 0 ? (gain / cost) * 100 : null;
                const up = gain != null && gain >= 0;
                const cfg = getTC(a.assetType);
                return (
                  <tr key={a._id}
                    style={{ borderBottom: `1px solid ${C.border2}`, transition: "background 0.12s" }}
                    onMouseEnter={e => e.currentTarget.style.background = "#fafaf8"}
                    onMouseLeave={e => e.currentTarget.style.background = "transparent"}>
                    {/* Asset */}
                    <td style={{ padding: "12px 16px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <AssetIcon type={a.assetType} size={32} />
                        <div>
                          <div style={{ fontSize: 13, fontWeight: 600, color: C.text }}>
                            {isCrypto ? (a.coin?.charAt(0).toUpperCase() + a.coin?.slice(1)) : a.name}
                          </div>
                          <div style={{ fontSize: 10, color: C.muted, marginTop: 1 }}>
                            {isCrypto ? a.symbol?.toUpperCase() : cfg.label}
                          </div>
                        </div>
                      </div>
                    </td>
                    {/* Type */}
                    <td style={{ padding: "12px 16px" }}>
                      <div style={{
                        display: "inline-flex", alignItems: "center", gap: 4,
                        padding: "2px 9px", borderRadius: 100, background: `${cfg.color}12`,
                        fontSize: 10.5, fontWeight: 600, color: cfg.color
                      }}>
                        {cfg.label}
                        {isCrypto && a.quantity != null && (
                          <span style={{ color: `${cfg.color}99`, fontWeight: 400 }}> · {a.quantity}</span>
                        )}
                      </div>
                    </td>
                    {/* Current value */}
                    <td style={{ padding: "12px 16px" }}>
                      <div style={{ fontSize: 13, fontWeight: 700, color: C.text }}>
                        {value ? fmtC(value) : <span style={{ color: C.muted }}>—</span>}
                      </div>
                      {isCrypto && a.currentPrice != null && (
                        <div style={{ fontSize: 10, color: C.muted, marginTop: 1 }}>
                          {fmt(a.currentPrice)} / coin
                        </div>
                      )}
                    </td>
                    {/* Cost */}
                    <td style={{ padding: "12px 16px" }}>
                      <div style={{ fontSize: 13, color: C.sub, fontWeight: 500 }}>{fmtC(cost)}</div>
                      {!isCrypto && (
                        <div style={{ fontSize: 10, color: C.muted, marginTop: 1 }}>Purchase price</div>
                      )}
                    </td>
                    {/* P/L */}
                    <td style={{ padding: "12px 16px" }}>
                      {gain != null ? (
                        <div>
                          <div style={{ fontSize: 13, fontWeight: 600, color: up ? C.greenMid : C.red }}>
                            {up ? "+" : "-"}{fmtC(Math.abs(gain))}
                          </div>
                          {gainPct != null && (
                            <div style={{ fontSize: 10, color: up ? C.greenMid : C.red, marginTop: 1 }}>
                              {up ? "▲" : "▼"} {Math.abs(gainPct).toFixed(1)}%
                            </div>
                          )}
                        </div>
                      ) : (
                        <span style={{ fontSize: 12, color: C.muted }}>—</span>
                      )}
                    </td>
                    {/* Actions */}
                    <td style={{ padding: "12px 16px", textAlign: "right" }}>
                      <div style={{ display: "flex", gap: 6, justifyContent: "flex-end" }}>
                        <button type="button" onClick={() => openEdit(a)}
                          style={{
                            width: 28, height: 28, borderRadius: 7, border: `1px solid ${C.border}`,
                            background: C.white, color: C.muted, cursor: "pointer", display: "flex",
                            alignItems: "center", justifyContent: "center", transition: "all 0.15s"
                          }}
                          onMouseEnter={e => { e.currentTarget.style.background = C.bg; e.currentTarget.style.color = C.text; }}
                          onMouseLeave={e => { e.currentTarget.style.background = C.white; e.currentTarget.style.color = C.muted; }}>
                          <Pencil size={11} strokeWidth={1.8} />
                        </button>
                        <button type="button" onClick={() => setConfirmId(a._id)}
                          style={{
                            width: 28, height: 28, borderRadius: 7, border: `1px solid ${C.border}`,
                            background: C.white, color: C.muted, cursor: "pointer", display: "flex",
                            alignItems: "center", justifyContent: "center", transition: "all 0.15s"
                          }}
                          onMouseEnter={e => { e.currentTarget.style.background = C.redBg; e.currentTarget.style.color = C.red; e.currentTarget.style.borderColor = `${C.red}30`; }}
                          onMouseLeave={e => { e.currentTarget.style.background = C.white; e.currentTarget.style.color = C.muted; e.currentTarget.style.borderColor = C.border; }}>
                          <Trash2 size={11} strokeWidth={1.8} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Footer */}
        {!loading && assets.length > 0 && (
          <div style={{
            display: "flex", justifyContent: "space-between", alignItems: "center",
            padding: "11px 18px", borderTop: `1px solid ${C.border2}`, background: C.bg,
            flexWrap: "wrap", gap: 8
          }}>
            <span style={{ fontSize: 11, color: C.muted }}>
              {filtered.length} asset{filtered.length !== 1 ? "s" : ""}
            </span>
            <div style={{ display: "flex", gap: 12, fontSize: 12, alignItems: "center", flexWrap: "wrap" }}>
              <span style={{ color: C.sub }}>
                Portfolio <strong style={{ color: C.text }}>{fmtC(agg.totalPortfolioValue)}</strong>
              </span>
              {agg.cryptoCount > 0 && (
                <span style={{ fontWeight: 700, color: isUp ? C.greenMid : C.red }}>
                  Crypto {isUp ? "+" : "-"}{fmtC(Math.abs(agg.cryptoPL))} ({isUp ? "+" : "-"}{Math.abs(agg.cryptoPLPct).toFixed(1)}%)
                </span>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
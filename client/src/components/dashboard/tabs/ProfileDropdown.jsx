// ─── src/components/dashboard/tabs/ProfileDropdown.jsx ───────
import { useState, useRef, useEffect } from "react";
import {
  User, Shield, Building2, Gem, Bell,
  SlidersHorizontal, BrainCircuit, Palette,
  Headphones, FileText, ChevronRight, ChevronDown,
  Sun, Moon, LogOut, Settings, HelpCircle, Plus, Gift
} from "lucide-react";
import { useDashboard } from "../DashboardContext";

function useTheme() {
  const [dark, setDark] = useState(() => {
    try { return localStorage.getItem("fp_theme") === "dark"; }
    catch { return false; }
  });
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

function SectionLabel({ label }) {
  return (
    <div style={{
      fontSize: 10, fontWeight: 700, color: "var(--text-secondary)",
      textTransform: "uppercase", letterSpacing: "0.08em",
      padding: "16px 16px 8px",
    }}>
      {label}
    </div>
  );
}

function Row({ icon: Icon, label, onClick, right, danger = false, isLast = false }) {
  const [hov, setHov] = useState(false);
  return (
    <button
      type="button"
      onClick={onClick}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        display: "flex", alignItems: "center", gap: 12, padding: "10px 14px",
        background: hov ? (danger ? "rgba(239, 68, 68, 0.08)" : "var(--border-subtle)") : "transparent",
        border: "none", borderBottom: !isLast ? "1px solid var(--border-subtle)" : "none",
        cursor: "pointer", fontFamily: "inherit", transition: "all 0.12s",
        width: "100%", textAlign: "left"
      }}
    >
      <Icon size={16} style={{ color: danger ? "#ef4444" : "var(--text-secondary)", strokeWidth: 2 }} />
      <span style={{ flex: 1, fontSize: 13, fontWeight: 500, color: danger ? "#ef4444" : "var(--text-primary)" }}>
        {label}
      </span>
      {right ?? <ChevronRight size={14} style={{ color: "var(--text-secondary)", opacity: 0.5 }} />}
    </button>
  );
}

export default function ProfileDropdown() {
  const { profileOpen, setProfileOpen, profileRef, navigate, logout, queryClient, ROUTES } = useDashboard();
  const { dark, toggle: toggleTheme } = useTheme();
  const [showThemeOptions, setShowThemeOptions] = useState(false);

  return (
    <div ref={profileRef} style={{ position: "relative" }}>
      {/* Trigger — The Gear icon circle */}
      <button
        type="button"
        onClick={() => setProfileOpen(v => !v)}
        style={{
          width: 34, height: 34, borderRadius: "50%",
          background: profileOpen ? "var(--accent-transparent)" : "var(--bg-secondary)",
          border: profileOpen ? "1px solid var(--accent)" : "1px solid var(--border-subtle)",
          display: "flex", alignItems: "center", justifyContent: "center",
          cursor: "pointer", color: profileOpen ? "var(--accent)" : "var(--text-secondary)",
          transition: "all 0.2s"
        }}
      >
        <Settings size={18} strokeWidth={profileOpen ? 2.5 : 2} />
      </button>

      {profileOpen && (
        <div style={{
          position: "absolute", top: 45, right: 0, width: 280,
          background: "var(--bg-primary)", border: "1px solid var(--border-subtle)",
          borderRadius: 16, boxShadow: "0 20px 50px rgba(0,0,0,0.25)",
          zIndex: 1000, overflow: "hidden", animation: "fadeUp 0.15s ease-out"
        }}>
          <div style={{ maxHeight: "85vh", overflowY: "auto" }}>

            {/* ACCOUNT */}
            <SectionLabel label="Account" />
            <div style={{ background: "var(--bg-secondary)", margin: "0 12px", borderRadius: 12, border: "1px solid var(--border-subtle)", overflow: "hidden" }}>
              <Row icon={User} label="Profile" onClick={() => { navigate("/profile"); setProfileOpen(false); }} />
              <Row icon={Bell} label="Notifications" onClick={() => setProfileOpen(false)} />
              <Row icon={Gem} label="Membership" onClick={() => { navigate(ROUTES.SUBSCRIPTION); setProfileOpen(false); }} />
              <Row icon={Shield} label="Security" onClick={() => { navigate("/profile?tab=security"); setProfileOpen(false); }} />
              <Row icon={Building2} label="Linked Accounts" isLast onClick={() => { navigate("/profile?tab=accounts"); setProfileOpen(false); }} />
            </div>

            {/* PREFERENCES */}
            <SectionLabel label="Preferences" />
            <div style={{ background: "var(--bg-secondary)", margin: "0 12px", borderRadius: 12, border: "1px solid var(--border-subtle)", overflow: "hidden", display: "flex", flexDirection: "column" }}>
              <Row icon={SlidersHorizontal} label="Spending Settings" onClick={() => setProfileOpen(false)} />
              <Row icon={BrainCircuit} label="AI Financial Profile" onClick={() => { navigate("/profile?tab=aiprofile"); setProfileOpen(false); }} />
              <div style={{ position: "relative" }}>
                <Row
                  icon={Palette} label="Appearance"
                  onClick={() => setShowThemeOptions(!showThemeOptions)}
                  right={<ChevronDown size={14} style={{ color: "var(--text-secondary)", transform: showThemeOptions ? "rotate(180deg)" : "rotate(0deg)", transition: "transform 0.2s" }} />}
                  isLast
                />
                {showThemeOptions && (
                  <div style={{ background: "var(--bg-primary)", padding: "4px 8px 8px", display: "flex", flexDirection: "column", gap: 4, animation: "fadeUp 0.1s ease-out" }}>
                    {[
                      { id: "light", label: "Light Mode", icon: Sun, active: !dark },
                      { id: "dark", label: "Dark Mode", icon: Moon, active: dark },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          if ((opt.id === "dark" && !dark) || (opt.id === "light" && dark)) toggleTheme();
                          setShowThemeOptions(false);
                        }}
                        style={{
                          display: "flex", alignItems: "center", gap: 10, padding: "8px 12px",
                          borderRadius: 8, background: opt.active ? "var(--accent-transparent)" : "transparent",
                          border: "none", cursor: "pointer", width: "100%", transition: "all 0.1s"
                        }}
                      >
                        <opt.icon size={14} style={{ color: opt.active ? "var(--accent)" : "var(--text-secondary)" }} />
                        <span style={{ fontSize: 12, fontWeight: opt.active ? 600 : 500, color: opt.active ? "var(--text-primary)" : "var(--text-secondary)" }}>
                          {opt.label}
                        </span>
                        {opt.active && <div style={{ marginLeft: "auto", width: 6, height: 6, borderRadius: "50%", background: "var(--accent)" }} />}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* RESOURCES */}
            <SectionLabel label="Resources" />
            <div style={{ background: "var(--bg-secondary)", margin: "0 12px", borderRadius: 12, border: "1px solid var(--border-subtle)", overflow: "hidden" }}>
              <Row icon={Headphones} label="Support" onClick={() => setProfileOpen(false)} />
              <Row icon={FileText} label="Documents" isLast onClick={() => setProfileOpen(false)} />
            </div>

            {/* Sign out */}
            <div style={{ padding: "12px 12px 16px" }}>
              <button
                onClick={async () => { setProfileOpen(false); queryClient.clear(); await logout(); }}
                style={{
                  width: "100%", display: "flex", alignItems: "center", gap: 10, padding: "10px 14px",
                  borderRadius: 10, background: "rgba(239, 68, 68, 0.08)", border: "none",
                  color: "#ef4444", fontSize: 13, fontWeight: 600, cursor: "pointer", transition: "all 0.15s"
                }}
                onMouseEnter={e => e.currentTarget.style.background = "rgba(239, 68, 68, 0.15)"}
                onMouseLeave={e => e.currentTarget.style.background = "rgba(239, 68, 68, 0.08)"}
              >
                <LogOut size={16} /> Log out
              </button>
            </div>

          </div>
        </div>
      )}
    </div>
  );
}
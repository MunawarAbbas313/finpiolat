import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Menu, X, TrendingUp, ArrowRight, ChevronDown, Sparkles } from "lucide-react";
import { ROUTES } from "../../constants/routes";

const NAV_LINKS = [
  { label: "Features", href: "#features" },
  { label: "How it Works", href: "#how-it-works" },
  { label: "Pricing", href: "#pricing" },
  { label: "Security", href: "#security" },
];

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [activeHash, setActiveHash] = useState("");

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const ids = NAV_LINKS.map((l) => l.href.replace("#", ""));
    const observers = ids.map((id) => {
      const el = document.getElementById(id);
      if (!el) return null;
      const obs = new IntersectionObserver(
        ([e]) => { if (e.isIntersecting) setActiveHash(`#${id}`); },
        { rootMargin: "-40% 0px -55% 0px" }
      );
      obs.observe(el);
      return obs;
    });
    return () => observers.forEach((o) => o?.disconnect());
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  return (
    <>
      <motion.nav
        initial={{ y: -80, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.5, ease: [0.4, 0, 0.2, 1] }}
        className="fixed top-0 left-0 right-0 z-[1000] transition-all duration-300"
        style={{
          background: scrolled
            ? "rgba(8, 10, 15, 0.88)"
            : "rgba(8, 10, 15, 0.0)",
          backdropFilter: scrolled ? "blur(24px)" : "none",
          WebkitBackdropFilter: scrolled ? "blur(24px)" : "none",
          borderBottom: scrolled
            ? "1px solid rgba(255,255,255,0.07)"
            : "1px solid transparent",
        }}
      >
        <div className="max-w-[1140px] mx-auto px-5 sm:px-8 h-[68px] flex items-center justify-between gap-8">

          {/* ── Logo ── */}
          <Link to={ROUTES.HOME} className="flex items-center gap-2.5 no-underline shrink-0 group">
            <div
              className="relative w-8 h-8 rounded-xl flex items-center justify-center transition-all duration-300 group-hover:scale-105 group-hover:shadow-lg"
              style={{
                background: "linear-gradient(135deg, #3b82f6 0%, #6366f1 60%, #a855f7 100%)",
                boxShadow: "0 0 0 1px rgba(99,102,241,0.4), 0 4px 12px rgba(99,102,241,0.3)",
              }}
            >
              <TrendingUp size={15} color="white" strokeWidth={2.5} />
              {/* Subtle inner shine */}
              <div className="absolute inset-0 rounded-xl"
                style={{ background: "linear-gradient(135deg, rgba(255, 255, 255, 1) 0%, transparent 60%)" }} />
            </div>
            <span className="text-[1.05rem] font-bold tracking-tight text-gray-500">
              Fin

              {" "}
              <span className="text-zinc-400 font-medium text-[0.9rem]">AI</span>
            </span>
          </Link>

          {/* ── Desktop nav ── */}
          <ul className="hidden md:flex items-center gap-0.5 list-none flex-1 justify-center">
            {NAV_LINKS.map((l) => {
              const isActive = activeHash === l.href;
              return (
                <li key={l.label}>
                  <a
                    href={l.href}
                    className="relative px-4 py-2 text-[0.85rem] font-medium no-underline transition-colors duration-200 rounded-lg block"
                    style={{ color: isActive ? "#e4e4e7" : "#71717a" }}
                    onMouseEnter={(e) => { if (!isActive) e.currentTarget.style.color = "#a1a1aa"; }}
                    onMouseLeave={(e) => { if (!isActive) e.currentTarget.style.color = "#71717a"; }}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="nav-indicator"
                        className="absolute inset-0 rounded-lg"
                        style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.08)" }}
                        transition={{ type: "spring", stiffness: 400, damping: 30 }}
                      />
                    )}
                    <span className="relative z-10">{l.label}</span>
                  </a>
                </li>
              );
            })}
          </ul>

          {/* ── Desktop CTA ── */}
          <div className="hidden md:flex items-center gap-2 shrink-0">
            {/* "Beta" pill */}
            <div
              className="hidden lg:flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[0.66rem] font-semibold tracking-wide"
              style={{
                background: "rgba(52,211,153,0.1)",
                border: "1px solid rgba(52,211,153,0.25)",
                color: "#34d399",
              }}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Beta — Free
            </div>

            <Link
              to={ROUTES.LOGIN}
              className="px-3 py-2 text-[0.83rem] font-medium text-zinc-500 no-underline hover:text-zinc-300 transition-colors duration-200 rounded-lg hover:bg-white/5"
            >
              Log in
            </Link>

            <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
              <Link
                to={ROUTES.REGISTER}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-[0.83rem] font-semibold no-underline text-white transition-all duration-200"
                style={{
                  background: "linear-gradient(135deg, #3b82f6 0%, #6366f1 100%)",
                  boxShadow: "0 0 20px rgba(99,102,241,0.35), 0 1px 0 rgba(255,255,255,0.1) inset",
                }}
                onMouseEnter={(e) => { e.currentTarget.style.boxShadow = "0 0 30px rgba(99,102,241,0.5), 0 1px 0 rgba(255,255,255,0.1) inset"; }}
                onMouseLeave={(e) => { e.currentTarget.style.boxShadow = "0 0 20px rgba(99,102,241,0.35), 0 1px 0 rgba(255,255,255,0.1) inset"; }}
              >
                Get Started
                <ArrowRight size={13} strokeWidth={2.5} />
              </Link>
            </motion.div>
          </div>

          {/* ── Mobile hamburger ── */}
          <motion.button
            whileTap={{ scale: 0.9 }}
            className="md:hidden w-10 h-10 rounded-xl flex items-center justify-center cursor-pointer transition-colors"
            style={{
              background: open ? "rgba(255,255,255,0.1)" : "rgba(255,255,255,0.05)",
              border: "1px solid rgba(255,255,255,0.1)",
            }}
            onClick={() => setOpen((o) => !o)}
            aria-label="Toggle menu"
          >
            <AnimatePresence mode="wait" initial={false}>
              {open
                ? <motion.span key="x" initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }} transition={{ duration: 0.2 }}>
                  <X size={18} className="text-white" />
                </motion.span>
                : <motion.span key="hb" initial={{ rotate: 90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: -90, opacity: 0 }} transition={{ duration: 0.2 }}>
                  <Menu size={18} className="text-zinc-400" />
                </motion.span>
              }
            </AnimatePresence>
          </motion.button>
        </div>
      </motion.nav>

      {/* ── Mobile menu ── */}
      <AnimatePresence>
        {open && (
          <>
            {/* Backdrop */}
            <motion.div
              key="backdrop"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 z-[998] md:hidden"
              style={{ background: "rgba(0,0,0,0.7)", backdropFilter: "blur(6px)" }}
              onClick={() => setOpen(false)}
            />

            {/* Drawer */}
            <motion.div
              key="drawer"
              initial={{ opacity: 0, y: -10, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.98 }}
              transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
              className="fixed top-[76px] left-4 right-4 z-[999] md:hidden rounded-2xl overflow-hidden"
              style={{
                background: "rgba(12, 13, 20, 0.97)",
                backdropFilter: "blur(24px)",
                border: "1px solid rgba(255,255,255,0.1)",
                boxShadow: "0 32px 64px rgba(0,0,0,0.6), 0 0 0 1px rgba(255,255,255,0.05)",
              }}
            >
              {/* Beta pill inside mobile */}
              <div className="px-4 pt-4 pb-2">
                <div className="flex items-center gap-2 px-3 py-2 rounded-xl mb-2"
                  style={{ background: "rgba(52,211,153,0.08)", border: "1px solid rgba(52,211,153,0.15)" }}>
                  <Sparkles size={12} className="text-emerald-400" />
                  <span className="text-xs text-emerald-400 font-semibold">Beta is live — join free, no credit card</span>
                </div>
              </div>

              <div className="px-4 pb-4 flex flex-col gap-1">
                {NAV_LINKS.map((l, i) => (
                  <motion.a
                    key={l.label}
                    href={l.href}
                    onClick={() => setOpen(false)}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.05, duration: 0.2 }}
                    className="flex items-center justify-between px-4 py-3 rounded-xl text-sm font-medium no-underline transition-all duration-150"
                    style={{
                      background: activeHash === l.href ? "rgba(99,102,241,0.12)" : "transparent",
                      color: activeHash === l.href ? "#c7d2fe" : "#a1a1aa",
                      border: activeHash === l.href ? "1px solid rgba(99,102,241,0.2)" : "1px solid transparent",
                    }}
                  >
                    <span>{l.label}</span>
                    {activeHash === l.href
                      ? <span className="w-1.5 h-1.5 rounded-full bg-indigo-400" />
                      : <ChevronDown size={14} className="text-zinc-700 rotate-[-90deg]" />
                    }
                  </motion.a>
                ))}

                {/* Divider */}
                <div className="my-2 h-px" style={{ background: "rgba(255,255,255,0.06)" }} />

                {/* Auth */}
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.22 }}
                  className="flex flex-col gap-2"
                >
                  <Link
                    to={ROUTES.LOGIN}
                    onClick={() => setOpen(false)}
                    className="text-center py-3 px-4 rounded-xl text-sm font-medium text-zinc-400 no-underline transition-colors hover:bg-white/5 hover:text-zinc-200"
                  >
                    Log in to your account
                  </Link>
                  <Link
                    to={ROUTES.REGISTER}
                    onClick={() => setOpen(false)}
                    className="flex items-center justify-center gap-2 py-3.5 px-4 rounded-xl text-sm font-bold text-white no-underline transition-all"
                    style={{
                      background: "linear-gradient(135deg, #3b82f6 0%, #6366f1 100%)",
                      boxShadow: "0 0 20px rgba(99,102,241,0.3)",
                    }}
                  >
                    Get Started Free <ArrowRight size={14} />
                  </Link>
                </motion.div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
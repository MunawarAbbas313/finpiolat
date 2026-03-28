import { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { motion, useInView } from "framer-motion";
import { ArrowRight, Twitter, Linkedin, Instagram, TrendingUp } from "lucide-react";
import Navbar from "../components/layout/Navbar";
import HeroSection from "../components/landing/HeroSection";
import StatsBar from "../components/landing/StatsBar";
import FeaturesSection from "../components/landing/FeaturesSection";
import HowItWorks from "../components/landing/HowItWorks";
import PricingSection from "../components/landing/PricingSection";
import Testimonials from "../components/landing/Testimonials";
import SecuritySection from "../components/landing/SecuritySection";
import ForecastSection from "../components/landing/ForecastSection";
import InsightsSection from "../components/landing/InsightsSection";
import FeatureCardsSection from "../components/landing/FeatureCardsSection";
import { ROUTES } from "../constants/routes";

/* ── Final CTA ── */
function FinalCTA() {
  const [email, setEmail] = useState("");
  const navigate = useNavigate();
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-80px" });

  const handleSubmit = (e) => {
    e.preventDefault();
    navigate(`${ROUTES.REGISTER}?email=${encodeURIComponent(email)}`);
  };

  return (
    <section ref={ref} className="py-28 px-4 sm:px-6 relative overflow-hidden"
      style={{ background: "#080A0F" }}>
      {/* Glow */}
      <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
        <div style={{
          width: 700, height: 400,
          background: "radial-gradient(ellipse, rgba(99,102,241,0.15) 0%, transparent 70%)",
          filter: "blur(40px)",
        }} />
      </div>

      {/* Top divider */}
      <div className="absolute top-0 inset-x-0 h-px"
        style={{ background: "linear-gradient(to right, transparent, rgba(255,255,255,0.08), transparent)" }} />

      <div className="max-w-[680px] mx-auto text-center relative z-10">
        <motion.h2
          initial={{ opacity: 0, y: 20 }} animate={inView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.5 }}
          className="text-4xl md:text-6xl font-bold tracking-tight text-white leading-tight mb-5"
          style={{ fontFamily: "'DM Serif Display', serif" }}
        >
          Ready to own your financial future?
        </motion.h2>

        <motion.p
          initial={{ opacity: 0, y: 16 }} animate={inView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.5, delay: 0.1 }}
          className="text-lg text-zinc-400 mb-10"
        >
          Join 2,400+ users already using FinPilot. Start free today — no credit card needed.
        </motion.p>

        <motion.form
          initial={{ opacity: 0, y: 14 }} animate={inView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.5, delay: 0.2 }}
          onSubmit={handleSubmit}
          className="flex flex-col sm:flex-row gap-2 max-w-[500px] mx-auto mb-5 p-1.5 rounded-[14px]"
          style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)" }}
        >
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)}
            placeholder="Enter your email address" required
            className="flex-1 py-3 px-4 bg-transparent border-none text-white text-sm outline-none placeholder:text-zinc-600" />
          <motion.button type="submit" whileTap={{ scale: 0.97 }}
            className="flex items-center justify-center gap-2 py-3 px-6 rounded-[10px] font-bold text-sm text-white cursor-pointer whitespace-nowrap shrink-0 btn-gradient">
            Start Free <ArrowRight size={14} />
          </motion.button>
        </motion.form>

        <motion.p
          initial={{ opacity: 0 }} animate={inView ? { opacity: 1 } : {}} transition={{ delay: 0.4 }}
          className="text-xs text-zinc-600">
          No credit card required · 3-minute setup · Cancel anytime
        </motion.p>
      </div>
    </section>
  );
}

/* ── Footer ── */
function LandingFooter() {
  return (
    <footer className="pt-16 pb-8 px-4 sm:px-6 text-white"
      style={{
        background: "#080A0F",
        borderTop: "1px solid rgba(255,255,255,0.06)",
      }}>
      <div className="max-w-[1100px] mx-auto grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-10 mb-12">
        <div className="sm:col-span-2 md:col-span-1">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center"
              style={{ background: "linear-gradient(135deg, #3b82f6, #6366f1)" }}>
              <TrendingUp size={16} color="white" />
            </div>
            <span className="text-lg font-bold text-white">
              Fin<span style={{ background: "linear-gradient(135deg,#3b82f6,#a855f7)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>Pilot</span> AI
            </span>
          </div>
          <p className="text-sm text-zinc-500 leading-relaxed mb-4">
            Your AI-powered personal finance co-pilot. Track everything, ask anything, save more.
          </p>
          <p className="text-xs text-zinc-700 leading-relaxed">
            <strong className="text-zinc-600">Disclaimer:</strong> FinPilot AI is not a licensed financial advisor. AI responses are informational only.
          </p>
        </div>

        {[
          { title: "Product", links: ["Features", "Pricing", "How it Works", "Security"] },
          { title: "Company", links: ["About", "Blog", "Careers", "Contact"] },
          { title: "Legal",   links: ["Privacy Policy", "Terms of Service", "GDPR", "Cookie Policy"] },
        ].map(({ title, links }) => (
          <div key={title}>
            <h4 className="text-sm font-semibold text-zinc-300 mb-4">{title}</h4>
            <ul className="flex flex-col gap-3">
              {links.map((item) => (
                <li key={item}>
                  <a href={item === "How it Works" ? "#how-it-works" : `#${item.toLowerCase().replace(/ /g, "-")}`}
                    className="text-sm text-zinc-500 no-underline hover:text-zinc-200 transition-colors">
                    {item}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="max-w-[1100px] mx-auto pt-8 flex flex-col sm:flex-row justify-between items-center gap-5"
        style={{ borderTop: "1px solid rgba(255,255,255,0.05)" }}>
        <p className="text-xs text-zinc-700">
          © {new Date().getFullYear()} FinPilot AI. All rights reserved.
        </p>
        <div className="flex gap-3">
          {[
            { icon: Twitter,   label: "Twitter" },
            { icon: Linkedin,  label: "LinkedIn" },
            { icon: Instagram, label: "Instagram" },
          ].map(({ icon: Icon, label }) => (
            <a key={label} href="#" aria-label={label}
              className="w-9 h-9 rounded-full flex items-center justify-center text-zinc-600 transition-all hover:bg-white/10 hover:text-zinc-300"
              style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.07)" }}>
              <Icon size={15} />
            </a>
          ))}
        </div>
      </div>
    </footer>
  );
}

/* ── Page ── */
export default function Landing() {
  return (
    <div className="min-h-screen" style={{ background: "#080A0F", color: "#fafafa" }}>
      <Navbar />
      <main>
        <HeroSection />
        <StatsBar />
        <ForecastSection />
        <InsightsSection />
        <FeatureCardsSection />
        <HowItWorks />
        <FeaturesSection />
        <Testimonials />
        <PricingSection />
        <SecuritySection />
        <FinalCTA />
      </main>
      <LandingFooter />
    </div>
  );
}

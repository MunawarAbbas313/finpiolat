import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, CreditCard } from "lucide-react";
import { ROUTES } from "../../constants/routes";
import DashboardPreview from "./DashboardPreveiw";

export default function HeroSection() {
  const [email, setEmail] = useState("");
  const navigate = useNavigate();

  const handleSubmit = (e) => {
    e.preventDefault();
    navigate(`${ROUTES.REGISTER}?email=${encodeURIComponent(email)}`);
  };

  return (
    <section
      className="min-h-screen flex flex-col pt-[100px] pb-0 overflow-hidden relative"
      style={{ background: "linear-gradient(180deg, #ffffff 0%, #f8fafc 60%, #f1f5f9 100%)" }}
    >
      {/* Background mesh blobs */}
      <div
        className="absolute pointer-events-none"
        style={{
          width: 700, height: 700,
          top: -200, right: -200,
          background: "radial-gradient(circle, rgba(16,185,129,0.07) 0%, transparent 65%)",
          borderRadius: "50%",
        }}
      />
      <div
        className="absolute pointer-events-none"
        style={{
          width: 500, height: 500,
          top: 100, left: -200,
          background: "radial-gradient(circle, rgba(99,102,241,0.05) 0%, transparent 65%)",
          borderRadius: "50%",
        }}
      />

      {/* Hero text block */}
      <div className="max-w-[720px] mx-auto text-center relative z-10 px-6 pb-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="inline-flex items-center gap-2 py-1.5 px-4 rounded-full text-sm font-semibold mb-7"
          style={{ background: "#d1fae5", color: "#059669" }}
        >
          <span
            className="w-2 h-2 rounded-full bg-[#10b981]"
            style={{ animation: "pulse 2s infinite" }}
          />
          AI-Powered Personal Finance
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.1 }}
          className="text-4xl md:text-5xl lg:text-[3.6rem] font-normal leading-[1.12] text-[#0f172a] mb-5 tracking-tight"
          style={{ fontFamily: "'DM Serif Display', serif", letterSpacing: "-1.5px" }}
        >
          Your money, finally{" "}
          <span className="text-gradient-primary">making sense.</span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="text-lg md:text-xl text-[#475569] mb-9 leading-[1.7] max-w-[560px] mx-auto"
        >
          FinPilot tracks your income, spots waste, and gives you personalized AI advice in seconds — so you always know where you stand.
        </motion.p>

        <motion.form
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          onSubmit={handleSubmit}
          className="flex flex-col sm:flex-row gap-2 max-w-[480px] mx-auto mb-6 bg-white border border-[#e2e8f0] rounded-[12px] p-1.5"
          style={{ boxShadow: "0 2px 12px rgba(0,0,0,0.06), 0 1px 3px rgba(0,0,0,0.04)" }}
        >
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Enter your email address"
            required
            className="flex-1 min-w-0 text-sm bg-transparent border-none text-[#0f172a] outline-none px-3 py-2.5 font-sans placeholder:text-[#94a3b8]"
          />
          <button
            type="submit"
            className="flex items-center justify-center gap-2 py-2.5 px-5 text-sm font-bold text-white bg-[#0f172a] border-none rounded-[9px] cursor-pointer whitespace-nowrap shrink-0 transition-all hover:bg-[#1e293b] active:scale-[0.98]"
          >
            Get Early Access <ArrowRight size={15} />
          </button>
        </motion.form>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.45 }}
          className="flex items-center justify-center gap-3 flex-wrap"
        >
          <div
            className="flex items-center gap-2 py-1.5 px-4 rounded-full text-xs font-semibold"
            style={{ background: "#fef9c3", color: "#a16207", border: "1px solid #fde68a" }}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-[#ca8a04]" style={{ animation: "pulse 2s infinite" }} />
            Now in Beta — Join Free
          </div>
          <span className="w-[3px] h-[3px] rounded-full bg-[#cbd5e1]" />
          <div className="flex items-center gap-1.5 text-xs text-[#64748b]">
            <CreditCard size={13} className="text-[#94a3b8]" />
            Free plan · No credit card required
          </div>
        </motion.div>
      </div>

      {/* Dashboard — full width, no crop */}
      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, delay: 0.5, ease: "easeOut" }}
        className="relative z-10 w-full max-w-[1100px] mx-auto px-4 sm:px-6 pb-0"
      >
        <DashboardPreview />
      </motion.div>
    </section>
  );
}
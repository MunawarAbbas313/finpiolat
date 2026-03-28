import { useState, useRef } from "react";
import { motion, useInView, AnimatePresence } from "framer-motion";
import { ChevronLeft, ChevronRight, Star } from "lucide-react";

const testimonials = [
  {
    name: "Sarah M.",
    role: "Freelance Designer",
    quote:
      "FinPilot makes spend tracking genuinely effortless. It's so good to finally see my net worth and all my finances in one centralized place. I've tried everything — this is the one that stuck.",
    gradient: "linear-gradient(135deg, #67e8f9 0%, #0d9488 50%, #0f766e 100%)",
    initials: "SM",
  },
  {
    name: "Mike K.",
    role: "Software Engineer",
    quote:
      "Everything is accurate and up to date. I love being able to ask the AI anything and get personalized advice instantly. Saved me $340 in subscriptions I'd forgotten about in the first week.",
    gradient: "linear-gradient(135deg, #93c5fd 0%, #6366f1 50%, #4f46e5 100%)",
    initials: "MK",
  },
  {
    name: "Emma R.",
    role: "Marketing Manager",
    quote:
      "FinPilot is a one-stop shop for everything financial. The AI categorization alone saves me hours every month. I finally feel like I'm in control of my money instead of chasing it.",
    gradient: "linear-gradient(135deg, #6ee7b7 0%, #38bdf8 50%, #818cf8 100%)",
    initials: "ER",
  },
];

function Stars() {
  return (
    <div className="flex gap-1 mb-5">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} size={15} fill="rgba(255,255,255,0.95)" color="transparent" />
      ))}
    </div>
  );
}

export default function Testimonials() {
  const [index, setIndex] = useState(0);
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-80px" });

  const prev = () => setIndex((i) => (i === 0 ? testimonials.length - 1 : i - 1));
  const next = () => setIndex((i) => (i === testimonials.length - 1 ? 0 : i + 1));

  return (
    <section id="testimonials" ref={ref} className="py-24 px-4 sm:px-6 bg-[#0f172a]">
      <div className="max-w-[680px] mx-auto text-center mb-14">
        <motion.h2
          initial={{ opacity: 0, y: 20 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.5 }}
          className="text-3xl md:text-4xl text-white tracking-tight"
          style={{ fontFamily: "'DM Serif Display', serif" }}
        >
          Loved by people who take their money seriously
        </motion.h2>
      </div>

      {/* Desktop: all 3 cards */}
      <div className="max-w-[1100px] mx-auto hidden md:grid grid-cols-3 gap-6">
        {testimonials.map((t, i) => (
          <motion.div
            key={t.name}
            initial={{ opacity: 0, y: 28 }}
            animate={inView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.5, delay: 0.1 + i * 0.12 }}
            whileHover={{ y: -5, transition: { duration: 0.2 } }}
            className="rounded-[24px] p-7 flex flex-col"
            style={{
              background: t.gradient,
              boxShadow: "0 24px 48px rgba(0,0,0,0.25)",
              minHeight: 280,
            }}
          >
            <Stars />
            <p className="text-white/90 text-[0.93rem] leading-relaxed flex-1 mb-6">
              "{t.quote}"
            </p>
            <div className="flex items-center gap-3">
              <div
                className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold text-white"
                style={{ background: "rgba(0,0,0,0.2)" }}
              >
                {t.initials}
              </div>
              <div>
                <p className="text-white font-semibold text-sm">{t.name}</p>
                <p className="text-white/70 text-xs">{t.role}</p>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Mobile: carousel */}
      <div className="md:hidden max-w-[500px] mx-auto">
        <AnimatePresence mode="wait">
          <motion.div
            key={index}
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -30 }}
            transition={{ duration: 0.3 }}
            className="rounded-[24px] p-6 flex flex-col"
            style={{
              background: testimonials[index].gradient,
              boxShadow: "0 24px 48px rgba(0,0,0,0.25)",
              minHeight: 260,
            }}
          >
            <Stars />
            <p className="text-white/90 text-[0.93rem] leading-relaxed flex-1 mb-6">
              "{testimonials[index].quote}"
            </p>
            <div className="flex items-center gap-3">
              <div
                className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold text-white"
                style={{ background: "rgba(0,0,0,0.2)" }}
              >
                {testimonials[index].initials}
              </div>
              <div>
                <p className="text-white font-semibold text-sm">{testimonials[index].name}</p>
                <p className="text-white/70 text-xs">{testimonials[index].role}</p>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>

        <div className="flex justify-center gap-3 mt-6">
          <button
            type="button"
            onClick={prev}
            className="w-11 h-11 rounded-full flex items-center justify-center border border-white/20 bg-white/10 text-white hover:bg-white/20 transition-all"
          >
            <ChevronLeft size={20} />
          </button>
          <div className="flex items-center gap-2">
            {testimonials.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setIndex(i)}
                className="rounded-full transition-all"
                style={{
                  width: i === index ? 20 : 6,
                  height: 6,
                  background: i === index ? "#10b981" : "rgba(255,255,255,0.3)",
                }}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={next}
            className="w-11 h-11 rounded-full flex items-center justify-center border border-white/20 bg-white/10 text-white hover:bg-white/20 transition-all"
          >
            <ChevronRight size={20} />
          </button>
        </div>
      </div>
    </section>
  );
}

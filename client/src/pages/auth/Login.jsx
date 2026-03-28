import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Link } from "react-router-dom";
import { Eye, EyeOff, Loader2, AlertCircle } from "lucide-react";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import AuthCard from "../../components/auth/AuthCard";
import AlertBanner from "../../components/ui/AlertBanner";
import { useAuth } from "../../hooks/useAuth";
import { ROUTES } from "../../constants/routes";

const schema = z.object({
  email:    z.string().email("Please enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

/* ── Dark-mode styled field ── */
function Field({ label, error, hint, children }) {
  return (
    <div>
      <label className="block text-sm font-medium mb-2 text-zinc-300">{label}</label>
      {children}
      <AnimatePresence>
        {error && (
          <motion.p
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="mt-1.5 flex items-center gap-1.5 text-[0.75rem] text-red-400"
          >
            <AlertCircle size={12} /> {error}
          </motion.p>
        )}
      </AnimatePresence>
      {hint && !error && <p className="mt-1 text-[0.72rem] text-zinc-600">{hint}</p>}
    </div>
  );
}

const baseInput = {
  background: "rgba(255,255,255,0.05)",
  color: "#f4f4f5",
};

export default function Login() {
  const [showPass, setShowPass]   = useState(false);
  const [serverErr, setServerErr] = useState(null);
  const { login, isLoggingIn }    = useAuth();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: zodResolver(schema) });

  const onSubmit = async (data) => {
    setServerErr(null);
    try {
      await login(data);
    } catch (err) {
      const msg = err?.response?.data?.message || "Invalid email or password";
      // Map common server messages to user-friendly ones
      const friendlyMap = {
        "User not found":         "No account found with that email. Did you mean to sign up?",
        "Invalid password":       "Incorrect password. Please try again or reset it.",
        "Invalid credentials":    "Email or password is incorrect. Please try again.",
        "Account not verified":   "Your account isn't verified yet. Check your inbox.",
        "Too many attempts":      "Too many failed attempts. Please wait a moment and try again.",
      };
      const friendly = Object.keys(friendlyMap).find((k) =>
        msg.toLowerCase().includes(k.toLowerCase())
      );
      setServerErr(friendlyMap[friendly] || msg);
    }
  };

  return (
    <AuthCard
      title="Welcome back"
      subtitle="Sign in to your FinPilot account to continue."
    >
      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5">

        {/* ── Server error banner ── */}
        <AnimatePresence>
          {serverErr && (
            <AlertBanner
              variant="error"
              title="Login failed"
              message={serverErr}
              onClose={() => setServerErr(null)}
            />
          )}
        </AnimatePresence>

        {/* ── Email ── */}
        <Field label="Email Address" error={errors.email?.message}>
          <input
            {...register("email")}
            type="email"
            placeholder="you@example.com"
            className="w-full px-4 py-3 rounded-xl text-sm outline-none transition-all text-zinc-100 placeholder:text-zinc-600"
            style={{
              ...baseInput,
              border: errors.email
                ? "1.5px solid rgba(239,68,68,0.6)"
                : "1.5px solid rgba(255,255,255,0.1)",
            }}
            onFocus={(e) => { if (!errors.email) e.target.style.borderColor = "rgba(99,102,241,0.6)"; }}
            onBlur={(e)  => { if (!errors.email) e.target.style.borderColor = "rgba(255,255,255,0.1)"; }}
          />
        </Field>

        {/* ── Password ── */}
        <Field label="Password" error={errors.password?.message}>
          <div className="flex items-center justify-between mb-2 -mt-1">
            <span />
            <Link
              to={ROUTES.FORGOT_PASSWORD}
              className="text-xs text-indigo-400 font-medium no-underline hover:text-indigo-300 transition-colors"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <input
              {...register("password")}
              type={showPass ? "text" : "password"}
              placeholder="Your password"
              className="w-full px-4 py-3 pr-11 rounded-xl text-sm outline-none transition-all text-zinc-100 placeholder:text-zinc-600"
              style={{
                ...baseInput,
                border: errors.password
                  ? "1.5px solid rgba(239,68,68,0.6)"
                  : "1.5px solid rgba(255,255,255,0.1)",
              }}
              onFocus={(e) => { if (!errors.password) e.target.style.borderColor = "rgba(99,102,241,0.6)"; }}
              onBlur={(e)  => { if (!errors.password) e.target.style.borderColor = "rgba(255,255,255,0.1)"; }}
            />
            <button
              type="button"
              onClick={() => setShowPass((p) => !p)}
              className="absolute right-3 top-1/2 -translate-y-1/2 bg-transparent border-none cursor-pointer text-zinc-500 hover:text-zinc-300 transition-colors"
            >
              {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </Field>

        {/* ── Submit ── */}
        <motion.button
          type="submit"
          disabled={isLoggingIn}
          whileTap={{ scale: 0.97 }}
          className="w-full py-3 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-all mt-1 border-none cursor-pointer text-white disabled:opacity-50 disabled:cursor-not-allowed"
          style={{
            background: "linear-gradient(135deg, #3b82f6 0%, #6366f1 100%)",
            boxShadow: "0 0 24px rgba(99,102,241,0.35)",
          }}
        >
          {isLoggingIn ? (
            <><Loader2 size={16} className="animate-spin" /> Signing in…</>
          ) : (
            "Sign In →"
          )}
        </motion.button>

        <div className="flex items-center gap-3">
          <div className="flex-1 h-px" style={{ background: "rgba(255,255,255,0.07)" }} />
          <span className="text-xs text-zinc-600">or</span>
          <div className="flex-1 h-px" style={{ background: "rgba(255,255,255,0.07)" }} />
        </div>

        <p className="text-center text-sm text-zinc-500">
          Don't have an account?{" "}
          <Link to={ROUTES.REGISTER} className="text-indigo-400 font-semibold no-underline hover:text-indigo-300 transition-colors">
            Create one free
          </Link>
        </p>
      </form>
    </AuthCard>
  );
}
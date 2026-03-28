import { useState, useEffect } from "react";
import { Link, useSearchParams, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  Check,
  Loader2,
  Sparkles,
  CreditCard,
  Bot,
  Zap,
  Shield,
  Crown,
} from "lucide-react";
import { useAuthContext } from "../hooks/useAuthContext";
import { subscriptionService } from "../services/subscriptionService";
import { ROUTES } from "../constants/routes";
import { toast } from "sonner";

const FREE_TX_LIMIT = 10;
const FREE_AI_LIMIT = 5;

const freeFeatures = [
  "10 transactions/month",
  "5 AI queries/month",
  "Basic dashboard",
  "Goal tracking",
];

const proFeatures = [
  "Unlimited transactions",
  "Unlimited AI queries",
  "AI auto-categorization",
  "Cash flow forecasting",
  "Advanced analytics",
  "Export data anytime",
];

const REDIRECT_DELAY = 3000; // ms — enough time to read the success message

export default function Subscription() {
  const { user, fetchMe } = useAuthContext();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [billingError, setBillingError] = useState(null);
  const [countdown, setCountdown] = useState(null); // seconds remaining shown in banner

  const { data: billingStatus } = useQuery({
    queryKey: ["billingStatus"],
    queryFn: () => subscriptionService.getBillingStatus(),
    retry: false,
  });

  const billingHint = billingStatus?.hint || null;
  const success = searchParams.get("success") === "true";
  const canceled = searchParams.get("canceled") === "true";

  // ── Handle Stripe success redirect ──────────────────────────────────────────
  useEffect(() => {
    if (!success) return;
    if (sessionStorage.getItem("pro-upgrade-toast-shown")) return;

    sessionStorage.setItem("pro-upgrade-toast-shown", "1");

    // 1. Re-fetch user so subscriptionTier updates to "pro" immediately
    fetchMe().then(() => {
      toast.success("You're now on Pro! Redirecting to your dashboard…", {
        id: "pro-upgrade",
        duration: REDIRECT_DELAY,
      });

      // 2. Start visible countdown
      let secs = Math.round(REDIRECT_DELAY / 1000);
      setCountdown(secs);
      const tick = setInterval(() => {
        secs -= 1;
        setCountdown(secs);
        if (secs <= 0) clearInterval(tick);
      }, 1000);

      // 3. Navigate to dashboard after delay — pro features already active
      const timer = setTimeout(() => {
        navigate(ROUTES.DASHBOARD, { replace: true });
      }, REDIRECT_DELAY);

      return () => {
        clearTimeout(timer);
        clearInterval(tick);
      };
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [success]);

  useEffect(() => {
    if (canceled) toast.info("Checkout canceled.");
  }, [canceled]);

  const handleUpgrade = async () => {
    setBillingError(null);
    setLoading(true);
    try {
      const { url } = await subscriptionService.createCheckoutSession();
      if (url) window.location.href = url;
      else toast.error("Could not start checkout");
    } catch (err) {
      const msg = err.response?.data?.message || "Checkout failed";
      const status = err.response?.status;
      setBillingError(
        status === 503 || (status === 400 && msg?.toLowerCase().includes("stripe")) ? msg : null
      );
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleManage = async () => {
    setLoading(true);
    try {
      const { url } = await subscriptionService.createPortalSession();
      if (url) window.location.href = url;
      else toast.error("Could not open billing portal");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to open portal");
    } finally {
      setLoading(false);
    }
  };

  const isPro = user?.subscriptionTier === "pro";
  const txUsed = user?.transactionsUsed ?? 0;
  const aiUsed = user?.aiQueriesUsed ?? 0;

  return (
    <div className="min-h-screen bg-[#f7f6f2] font-sans text-[#111827]">
      {/* Header */}
      <header className="bg-white border-b border-[#e6e3dc] px-6 py-4 flex items-center gap-4">
        <Link
          to={ROUTES.DASHBOARD}
          className="flex items-center justify-center w-9 h-9 rounded-lg text-[#6b7280] hover:bg-[#f3f4f6] transition-colors"
        >
          <ArrowLeft size={18} />
        </Link>
        <div>
          <h1 className="text-lg font-semibold" style={{ fontFamily: "'Instrument Serif', serif" }}>
            Plan & Billing
          </h1>
          <p className="text-xs text-[#9ca3af]">Manage your subscription and usage</p>
        </div>
        {isPro && (
          <span className="ml-auto flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#ecfdf5] border border-[#a7f3d0] text-[#059669] text-xs font-semibold">
            <Crown size={12} />
            Pro Active
          </span>
        )}
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8 space-y-6">

        {/* Success Banner — shows countdown and go-now button */}
        {success && (
          <div className="flex items-center gap-3 p-4 rounded-xl bg-[#ecfdf5] border border-[#a7f3d0]">
            <div className="w-8 h-8 rounded-full bg-[#10b981] flex items-center justify-center flex-shrink-0">
              <Check size={16} className="text-white" strokeWidth={3} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-[#059669]">You're now on Pro!</p>
              <p className="text-xs text-[#6ee7b7]">
                All limits lifted. Redirecting to dashboard
                {countdown !== null ? ` in ${countdown}s…` : "…"}
              </p>
            </div>
            {/* Let user skip the countdown */}
            <button
              onClick={() => navigate(ROUTES.DASHBOARD, { replace: true })}
              className="flex-shrink-0 px-3 py-1.5 rounded-lg bg-[#10b981] hover:bg-[#059669] text-white text-xs font-semibold transition-colors"
            >
              Go now
            </button>
          </div>
        )}

        {/* Billing Error */}
        {(billingError || (billingHint && !billingStatus?.billingConfigured)) && (
          <div className="p-4 rounded-xl bg-[#fef2f2] border border-[#fecaca]">
            <p className="text-sm font-semibold text-[#b91c1c] mb-1">Billing not configured</p>
            <p className="text-sm text-[#991b1b]">{billingError || billingHint}</p>
            <p className="mt-2 text-xs text-[#b91c1c]">
              In the <strong>server</strong> folder's{" "}
              <code className="bg-white/80 px-1 rounded">.env</code>, add{" "}
              <code className="bg-white/80 px-1 rounded">STRIPE_SECRET_KEY</code> and{" "}
              <code className="bg-white/80 px-1 rounded">STRIPE_PRICE_ID_PRO</code>, then restart the server.
            </p>
          </div>
        )}

        {/* Usage Stats */}
        <section className="bg-white rounded-2xl border border-[#e6e3dc] shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-[#f3f4f6]">
            <h2 className="text-sm font-semibold text-[#111827]">Current usage</h2>
            <p className="text-xs text-[#9ca3af] mt-0.5">Resets on the 1st of each month</p>
          </div>
          <div className="grid grid-cols-2 divide-x divide-[#f3f4f6]">
            <div className="px-6 py-5 flex items-center gap-4">
              <div className="w-10 h-10 rounded-xl bg-[#f0fdfa] flex items-center justify-center flex-shrink-0">
                <CreditCard size={18} className="text-[#0d9488]" />
              </div>
              <div>
                <p className="text-xs text-[#9ca3af] mb-0.5">Transactions</p>
                <p className="text-xl font-bold text-[#111827]">
                  {txUsed}
                  <span className="text-sm font-medium text-[#9ca3af] ml-1">
                    / {isPro ? "∞" : FREE_TX_LIMIT}
                  </span>
                </p>
                {!isPro && (
                  <div className="mt-2 h-1.5 w-32 bg-[#f3f4f6] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#0d9488] rounded-full"
                      style={{ width: `${Math.min((txUsed / FREE_TX_LIMIT) * 100, 100)}%` }}
                    />
                  </div>
                )}
              </div>
            </div>
            <div className="px-6 py-5 flex items-center gap-4">
              <div className="w-10 h-10 rounded-xl bg-[#eef2ff] flex items-center justify-center flex-shrink-0">
                <Bot size={18} className="text-[#6366f1]" />
              </div>
              <div>
                <p className="text-xs text-[#9ca3af] mb-0.5">AI queries</p>
                <p className="text-xl font-bold text-[#111827]">
                  {aiUsed}
                  <span className="text-sm font-medium text-[#9ca3af] ml-1">
                    / {isPro ? "∞" : FREE_AI_LIMIT}
                  </span>
                </p>
                {!isPro && (
                  <div className="mt-2 h-1.5 w-32 bg-[#f3f4f6] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#6366f1] rounded-full"
                      style={{ width: `${Math.min((aiUsed / FREE_AI_LIMIT) * 100, 100)}%` }}
                    />
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Plans */}
        <section className="grid md:grid-cols-2 gap-4">

          {/* Free Plan */}
          <div className="bg-white rounded-2xl border border-[#e6e3dc] shadow-sm overflow-hidden flex flex-col">
            <div className="px-6 pt-6 pb-5 border-b border-[#f3f4f6]">
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs font-semibold text-[#9ca3af] uppercase tracking-wide">Free</span>
                {!isPro && (
                  <span className="px-2.5 py-1 rounded-full bg-[#f3f4f6] text-[#6b7280] text-xs font-medium">
                    Current plan
                  </span>
                )}
              </div>
              <div className="flex items-end gap-1">
                <span className="text-3xl font-black text-[#111827]">$0</span>
                <span className="text-sm text-[#9ca3af] mb-1">/month</span>
              </div>
              <p className="text-sm text-[#6b7280] mt-1">Get started with the basics</p>
            </div>
            <div className="px-6 py-5 flex-1">
              <ul className="space-y-3">
                {freeFeatures.map((f) => (
                  <li key={f} className="flex items-center gap-2.5 text-sm text-[#374151]">
                    <Check size={15} className="text-[#10b981] flex-shrink-0" strokeWidth={3} />
                    {f}
                  </li>
                ))}
              </ul>
            </div>
            <div className="px-6 pb-6">
              <button
                disabled
                className="w-full py-3 rounded-xl bg-[#f3f4f6] text-[#9ca3af] text-sm font-medium cursor-not-allowed"
              >
                {isPro ? "Downgrade to Free" : "Current plan"}
              </button>
            </div>
          </div>

          {/* Pro Plan */}
          <div className="bg-white rounded-2xl border-2 border-[#10b981] shadow-lg overflow-hidden flex flex-col relative">
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#10b981] to-[#6366f1]" />
            <div className="px-6 pt-6 pb-5 border-b border-[#f3f4f6]">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-1.5">
                  <Sparkles size={14} className="text-[#10b981]" />
                  <span className="text-xs font-semibold text-[#10b981] uppercase tracking-wide">Pro</span>
                </div>
                {isPro ? (
                  <span className="px-2.5 py-1 rounded-full bg-[#ecfdf5] text-[#059669] text-xs font-semibold">
                    Active
                  </span>
                ) : (
                  <span className="px-2.5 py-1 rounded-full bg-gradient-to-r from-[#10b981] to-[#6366f1] text-white text-xs font-semibold">
                    Most popular
                  </span>
                )}
              </div>
              <div className="flex items-end gap-1">
                <span className="text-3xl font-black text-[#111827]">$12</span>
                <span className="text-sm text-[#9ca3af] mb-1">/month</span>
              </div>
              <p className="text-sm text-[#6b7280] mt-1">Unlimited access, full power</p>
            </div>
            <div className="px-6 py-5 flex-1">
              <ul className="space-y-3">
                {proFeatures.map((f) => (
                  <li key={f} className="flex items-center gap-2.5 text-sm text-[#374151]">
                    <Check size={15} className="text-[#10b981] flex-shrink-0" strokeWidth={3} />
                    {f}
                  </li>
                ))}
              </ul>
            </div>
            <div className="px-6 pb-6 space-y-3">
              {isPro ? (
                <button
                  onClick={handleManage}
                  disabled={loading}
                  className="w-full py-3 rounded-xl bg-[#f3f4f6] hover:bg-[#e5e7eb] text-[#374151] text-sm font-semibold flex items-center justify-center gap-2 transition-colors border border-[#e5e7eb]"
                >
                  {loading ? <Loader2 size={16} className="animate-spin" /> : <Zap size={16} />}
                  Manage subscription
                </button>
              ) : (
                <button
                  onClick={handleUpgrade}
                  disabled={loading}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-[#10b981] to-[#6366f1] hover:opacity-95 text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-md transition-opacity"
                >
                  {loading && <Loader2 size={16} className="animate-spin" />}
                  Upgrade to Pro
                </button>
              )}
              <div className="flex items-center justify-center gap-1.5 text-xs text-[#9ca3af]">
                <Shield size={12} />
                Secured by Stripe · Cancel anytime
              </div>
            </div>
          </div>
        </section>

      </main>
    </div>
  );
}
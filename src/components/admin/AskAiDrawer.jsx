import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, X, AlertTriangle, Clock, ShieldCheck, TrendingUp, ArrowRight } from 'lucide-react';

export default function AskAiDrawer({
  open,
  onClose,
  banks = [],
  fefoUnits = [],
  activeSOS = [],
  forecast = null,
  pendingApprovals = 0,
  onJumpTab,
}) {
  const [question, setQuestion] = useState('');
  const [customReply, setCustomReply] = useState('');

  const insights = useMemo(() => {
    const allInv = banks.flatMap((b) => b.inventory || []);
    const criticalBins = allInv.filter((i) => (Number(i.units_available) || 0) <= 3);
    const unverifiedSos = activeSOS.filter(
      (s) => !s.is_ai_verified && s.verification_tier !== 'HOSPITAL_VERIFIED'
    );
    const expiring48 = fefoUnits.filter((u) => {
      if (!u.expires_at) return false;
      const hrs = (new Date(u.expires_at).getTime() - Date.now()) / (1000 * 60 * 60);
      return hrs >= 0 && hrs <= 48;
    });

    return { criticalBins, unverifiedSos, expiring48 };
  }, [banks, fefoUnits, activeSOS]);

  const handleAsk = (promptText) => {
    const q = (promptText || question).trim().toLowerCase();
    if (!q) return;

    if (q.includes('expir') || q.includes('fefo') || q.includes('platelet')) {
      setCustomReply(
        insights.expiring48.length > 0
          ? `${insights.expiring48.length} serialized bag(s) are within the 48-hour FEFO window. Prioritize 15-minute atomic holds or inter-hospital transfer from the FEFO Stock tab.`
          : 'Zero bags are currently expiring within 48 hours. All tracked FEFO units are within safe shelf-life margins.'
      );
    } else if (q.includes('sos') || q.includes('verif') || q.includes('urgent')) {
      setCustomReply(
        insights.unverifiedSos.length > 0
          ? `${insights.unverifiedSos.length} active SOS request(s) still need 1-click Hospital Desk Verification. Verify them immediately to unlock Wave-2 priority dispatch.`
          : `All ${activeSOS.length} active SOS request(s) are verified and routed cleanly across Bhopal.`
      );
    } else if (q.includes('shortage') || q.includes('ml') || q.includes('forecast')) {
      setCustomReply(
        forecast?.advisory ||
          `Detected ${insights.criticalBins.length} low-stock bin(s) (≤3 units). Open ML Forecast to inspect the 14-day demand curve and 7-day risk heatmap.`
      );
    } else {
      setCustomReply(
        `Live Ops Brief: ${activeSOS.length} Active SOS, ${insights.criticalBins.length} critical stock bins, ${insights.expiring48.length} FEFO alerts, and ${pendingApprovals} pending responder approval(s).`
      );
    }
    setQuestion('');
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/45 backdrop-blur-xs"
          />

          <motion.aside
            initial={{ x: 420 }}
            animate={{ x: 0 }}
            exit={{ x: 420 }}
            transition={{ type: 'spring', stiffness: 360, damping: 34 }}
            className="relative z-10 w-full max-w-md h-full aurora-glass rounded-l-3xl p-5 flex flex-col justify-between"
          >
            <div className="space-y-4 overflow-y-auto aurora-scroll pr-1">
              <div className="flex items-center justify-between pb-3" style={{ borderBottom: '1px solid var(--a-border)' }}>
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-violet-500 to-cyan-400 text-white flex items-center justify-center shadow-lg shadow-violet-500/30">
                    <Sparkles size={17} />
                  </div>
                  <div>
                    <h2 className="text-sm font-extrabold" style={{ color: 'var(--a-text)' }}>
                      Drop4Life Ops Copilot
                    </h2>
                    <p className="text-[11px]" style={{ color: 'var(--a-text-muted)' }}>
                      Live Clinical Triage & ML Briefing
                    </p>
                  </div>
                </div>
                <button type="button" onClick={onClose} className="aurora-pill p-2 rounded-xl cursor-pointer">
                  <X size={15} />
                </button>
              </div>

              {/* Priority Action Cards */}
              <div className="space-y-2.5">
                <div
                  className="p-3.5 rounded-xl space-y-1.5"
                  style={{ background: 'var(--a-card-inner)', border: '1px solid var(--a-border)' }}
                >
                  <p className="text-xs font-extrabold flex items-center gap-1.5 text-rose-500">
                    <AlertTriangle size={14} /> Critical Stock Watch ({insights.criticalBins.length} bins)
                  </p>
                  <p className="text-[11px] leading-relaxed" style={{ color: 'var(--a-text-sub)' }}>
                    {insights.criticalBins.length > 0
                      ? `${insights.criticalBins.slice(0, 3).map((c) => `${c.blood_group} ${c.component} (${c.units_available}u)`).join(', ')} are below threshold.`
                      : 'All tracked blood groups are currently above critical stock levels.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      onJumpTab?.('fefo');
                      onClose();
                    }}
                    className="text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                    style={{ color: 'var(--a-cyan)' }}
                  >
                    Open Stock Controls <ArrowRight size={12} />
                  </button>
                </div>

                <div
                  className="p-3.5 rounded-xl space-y-1.5"
                  style={{ background: 'var(--a-card-inner)', border: '1px solid var(--a-border)' }}
                >
                  <p className="text-xs font-extrabold flex items-center gap-1.5 text-amber-500">
                    <Clock size={14} /> FEFO Expiry Guard ({insights.expiring48.length} bags ≤48h)
                  </p>
                  <p className="text-[11px] leading-relaxed" style={{ color: 'var(--a-text-sub)' }}>
                    Earliest-expiring non-reactive bags are prioritized automatically for 15-minute atomic soft holds.
                  </p>
                </div>

                <div
                  className="p-3.5 rounded-xl space-y-1.5"
                  style={{ background: 'var(--a-card-inner)', border: '1px solid var(--a-border)' }}
                >
                  <p className="text-xs font-extrabold flex items-center gap-1.5 text-emerald-500">
                    <ShieldCheck size={14} /> Pending Verifications
                  </p>
                  <p className="text-[11px] leading-relaxed" style={{ color: 'var(--a-text-sub)' }}>
                    {insights.unverifiedSos.length} unverified SOS • {pendingApprovals} Volunteer/Police role request(s) awaiting review.
                  </p>
                </div>

                {forecast?.advisory && (
                  <div
                    className="p-3.5 rounded-xl space-y-1"
                    style={{ background: 'var(--a-active-nav)', border: '1px solid var(--a-active-border)' }}
                  >
                    <p className="text-xs font-extrabold flex items-center gap-1.5" style={{ color: 'var(--a-cyan)' }}>
                      <TrendingUp size={14} /> ML Forecast Advisory
                    </p>
                    <p className="text-[11px] leading-relaxed" style={{ color: 'var(--a-text)' }}>
                      {forecast.advisory}
                    </p>
                  </div>
                )}
              </div>

              {/* Quick Prompts */}
              <div className="space-y-2 pt-1">
                <p className="text-[10px] font-extrabold uppercase tracking-wider" style={{ color: 'var(--a-text-muted)' }}>
                  Quick Queries
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {['Check FEFO expiring bags', 'Any unverified SOS?', '14-day shortage summary'].map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => handleAsk(chip)}
                      className="aurora-pill text-[11px] font-bold px-2.5 py-1.5 rounded-lg cursor-pointer"
                    >
                      {chip}
                    </button>
                  ))}
                </div>
              </div>

              {customReply && (
                <div
                  className="p-3.5 rounded-xl text-xs font-medium leading-relaxed"
                  style={{ background: 'var(--a-input-bg)', border: '1px solid var(--a-border-strong)', color: 'var(--a-text)' }}
                >
                  {customReply}
                </div>
              )}
            </div>

            {/* Bottom Prompt Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleAsk();
              }}
              className="pt-3 flex gap-2"
              style={{ borderTop: '1px solid var(--a-border)' }}
            >
              <input
                type="text"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Ask about shortages, SOS, FEFO..."
                className="flex-1 h-10 px-3 rounded-xl text-xs font-medium outline-none"
                style={{
                  background: 'var(--a-input-bg)',
                  border: '1px solid var(--a-border)',
                  color: 'var(--a-text)',
                }}
              />
              <button
                type="submit"
                className="h-10 px-4 rounded-xl bg-gradient-to-r from-violet-500 to-cyan-500 text-white text-xs font-extrabold cursor-pointer"
              >
                Ask
              </button>
            </form>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
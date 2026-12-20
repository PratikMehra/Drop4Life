import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip
} from 'recharts';
import {
  Clock, Lock, Plus, Minus, TrendingUp, UserCheck, Check, X, RefreshCw,
  Building2, MapPin, Phone, KeyRound, ShieldCheck, CheckCircle2, FileCheck2
} from 'lucide-react';
import { GlassCard } from './AuroraPrimitives';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'];
const COMPONENTS = ['Whole Blood', 'Platelets', 'Plasma'];

function hoursUntil(isoDate) {
  if (!isoDate) return null;
  return Math.round((new Date(isoDate).getTime() - Date.now()) / (1000 * 60 * 60));
}

// ======================================================
// 1. FEFO SERIALIZED BAGS + OPTIMISTIC +/- STOCK ADJUSTER
// ======================================================
export function FefoStockView({
  selectedBank,
  fefoUnits = [],
  reservingKey,
  updatingKey,
  onReserveBag,
  onAdjustStock,
}) {
  const [selectedComp, setSelectedComp] = useState('Whole Blood');

  const getUnits = (bg, comp) => {
    const found = (selectedBank?.inventory || []).find(
      (i) => i.blood_group === bg && i.component === comp
    );
    return found ? found.units_available : 0;
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
      {/* Left: FEFO Bag Queue (7 cols) */}
      <GlassCard delay={0.04} className="xl:col-span-7 p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-extrabold" style={{ color: 'var(--a-text)' }}>
              FEFO Serialized Bag Queue
            </h2>
            <p className="text-[11px] mt-0.5" style={{ color: 'var(--a-text-muted)' }}>
              First-Expired-First-Out priority • 15-min atomic PostgreSQL soft reserve
            </p>
          </div>
          <span className="text-[11px] font-extrabold px-2.5 py-1 rounded-lg bg-cyan-500/15 text-cyan-500 border border-cyan-500/25 tabular-nums">
            {fefoUnits.length} Bags
          </span>
        </div>

        {fefoUnits.length === 0 ? (
          <div
            className="p-8 rounded-xl text-center text-xs font-medium"
            style={{ background: 'var(--a-card-inner)', color: 'var(--a-text-muted)' }}
          >
            No serialized FEFO bags loaded for {selectedBank?.bank_name || 'this hub'}.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-[520px] overflow-y-auto aurora-scroll pr-1">
            {fefoUnits.map((unit, idx) => {
              const hrs = hoursUntil(unit.expires_at);
              const urgent = hrs !== null && hrs <= 48;
              const held = unit.unit_status === 'SOFT_RESERVED';

              return (
                <motion.div
                  key={unit.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(0.3, idx * 0.03) }}
                  className="p-3 rounded-xl flex items-center justify-between gap-2.5"
                  style={{
                    background: held
                      ? 'rgba(245, 158, 11, 0.12)'
                      : urgent
                      ? 'rgba(244, 63, 94, 0.10)'
                      : 'var(--a-card-inner)',
                    border: held
                      ? '1px solid rgba(245, 158, 11, 0.35)'
                      : urgent
                      ? '1px solid rgba(244, 63, 94, 0.32)'
                      : '1px solid var(--a-border)',
                  }}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-10 h-10 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-500 font-extrabold text-xs flex items-center justify-center shrink-0">
                      {unit.blood_group}
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold truncate" style={{ color: 'var(--a-text)' }}>
                        {unit.component}
                      </p>
                      <p className="text-[10px] font-mono truncate" style={{ color: 'var(--a-text-muted)' }}>
                        {unit.bag_barcode}
                      </p>
                      <p
                        className="text-[10px] font-bold flex items-center gap-1 mt-0.5 tabular-nums"
                        style={{ color: urgent ? '#f43f5e' : 'var(--a-emerald)' }}
                      >
                        <Clock size={10} />
                        {hrs !== null ? (hrs > 48 ? `${Math.round(hrs / 24)}d left` : `${hrs}h left`) : 'Valid'}
                      </p>
                    </div>
                  </div>

                  {held ? (
                    <span className="text-[10px] font-extrabold px-2.5 py-1.5 rounded-lg bg-amber-500/20 text-amber-500 flex items-center gap-1 shrink-0">
                      <Lock size={11} /> 15m Hold
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={reservingKey === unit.id}
                      onClick={() => onReserveBag?.(unit)}
                      className="text-[10px] font-extrabold px-2.5 py-1.5 rounded-lg bg-gradient-to-r from-indigo-500 to-cyan-500 text-white hover:brightness-110 disabled:opacity-40 transition shrink-0 cursor-pointer"
                    >
                      {reservingKey === unit.id ? '...' : 'Hold 15m'}
                    </button>
                  )}
                </motion.div>
              );
            })}
          </div>
        )}
      </GlassCard>

      {/* Right: Optimistic +/- Stock Grid (5 cols) */}
      <GlassCard delay={0.08} className="xl:col-span-5 p-5 space-y-4">
        <div>
          <h2 className="text-sm font-extrabold" style={{ color: 'var(--a-text)' }}>
            Optimistic Live Stock Control
          </h2>
          <p className="text-[11px] mt-0.5" style={{ color: 'var(--a-text-muted)' }}>
            {selectedBank?.bank_name || 'Selected Hub'} • Instant UI + automatic rollback on error
          </p>
        </div>

        <div
          className="p-1 rounded-xl grid grid-cols-3 gap-1"
          style={{ background: 'var(--a-card-inner)', border: '1px solid var(--a-border)' }}
        >
          {COMPONENTS.map((comp) => (
            <button
              key={comp}
              type="button"
              onClick={() => setSelectedComp(comp)}
              className="py-2 rounded-lg text-[11px] font-extrabold transition cursor-pointer"
              style={{
                background: selectedComp === comp ? 'var(--a-active-nav)' : 'transparent',
                border: selectedComp === comp ? '1px solid var(--a-active-border)' : '1px solid transparent',
                color: selectedComp === comp ? 'var(--a-text)' : 'var(--a-text-sub)',
              }}
            >
              {comp}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {BLOOD_GROUPS.map((bg) => {
            const units = getUnits(bg, selectedComp);
            const key = `${bg}-${selectedComp}`;
            const busy = updatingKey === key;
            const dot = units <= 1 ? 'bg-rose-500' : units <= 5 ? 'bg-amber-400' : 'bg-emerald-400';

            return (
              <div
                key={key}
                className="p-3 rounded-xl flex items-center justify-between gap-2"
                style={{ background: 'var(--a-card-inner)', border: '1px solid var(--a-border)' }}
              >
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className={`w-2 h-2 rounded-full ${dot}`} />
                    <span className="text-sm font-extrabold" style={{ color: 'var(--a-text)' }}>{bg}</span>
                  </div>
                  <span className="text-[11px] font-bold tabular-nums" style={{ color: 'var(--a-text-sub)' }}>
                    {units} units
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={busy || units === 0}
                    onClick={() => onAdjustStock?.(bg, selectedComp, -1)}
                    className="aurora-pill w-8 h-8 rounded-lg flex items-center justify-center disabled:opacity-35 cursor-pointer"
                  >
                    <Minus size={13} />
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => onAdjustStock?.(bg, selectedComp, 1)}
                    className="w-8 h-8 rounded-lg bg-rose-600 hover:bg-rose-500 text-white flex items-center justify-center disabled:opacity-40 transition cursor-pointer"
                  >
                    <Plus size={13} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </GlassCard>
    </div>
  );
}

// ======================================================
// 2. DEDICATED 14-DAY ML DEMAND & SHORTAGE FORECAST VIEW
// ======================================================
export function MlForecastView({
  theme = 'dark',
  forecast,
  mlBg,
  mlComp,
  mlLoading,
  onChangeMl,
}) {
  const isDark = theme === 'dark';
  const cCyan = isDark ? '#22d3ee' : '#0284c7';
  const cViolet = isDark ? '#a855f7' : '#7c3aed';

  const data = (forecast?.daily_forecast || []).map((d) => ({
    date: d.date,
    predicted: Number(d.predicted_units) || 0,
    weekend: d.is_weekend,
  }));

  return (
    <div className="space-y-4">
      <GlassCard delay={0.04} className="p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold flex items-center gap-2" style={{ color: 'var(--a-text)' }}>
              <TrendingUp size={17} style={{ color: cViolet }} />
              14-Day Scikit-Learn Blood Shortage Forecast
            </h2>
            <p className="text-xs mt-0.5" style={{ color: 'var(--a-text-sub)' }}>
              {forecast?.advisory || 'Predictive city-wide clinical demand modeling'}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={mlBg}
              onChange={(e) => onChangeMl?.(e.target.value, mlComp)}
              className="aurora-pill h-9 px-3 rounded-xl text-xs font-extrabold outline-none cursor-pointer text-rose-500"
            >
              {BLOOD_GROUPS.map((g) => (
                <option key={g} value={g} className="text-slate-900">{g}</option>
              ))}
            </select>
            <select
              value={mlComp}
              onChange={(e) => onChangeMl?.(mlBg, e.target.value)}
              className="aurora-pill h-9 px-3 rounded-xl text-xs font-bold outline-none cursor-pointer"
            >
              {COMPONENTS.map((c) => (
                <option key={c} value={c} className="text-slate-900">{c}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-3.5 rounded-xl" style={{ background: 'var(--a-card-inner)', border: '1px solid var(--a-border)' }}>
            <p className="text-[11px] font-bold" style={{ color: 'var(--a-text-muted)' }}>Current City Stock</p>
            <p className="text-2xl font-extrabold text-emerald-500 tabular-nums mt-0.5">
              {forecast?.current_city_stock ?? 0}u
            </p>
          </div>
          <div className="p-3.5 rounded-xl" style={{ background: 'var(--a-card-inner)', border: '1px solid var(--a-border)' }}>
            <p className="text-[11px] font-bold" style={{ color: 'var(--a-text-muted)' }}>14-Day Predicted Need</p>
            <p className="text-2xl font-extrabold text-rose-500 tabular-nums mt-0.5">
              {forecast?.total_predicted_demand ?? 0}u
            </p>
          </div>
          <div className="p-3.5 rounded-xl" style={{ background: 'var(--a-card-inner)', border: '1px solid var(--a-border)' }}>
            <p className="text-[11px] font-bold" style={{ color: 'var(--a-text-muted)' }}>Active Group / Component</p>
            <p className="text-lg font-extrabold mt-1" style={{ color: 'var(--a-text)' }}>
              {mlBg} • {mlComp}
            </p>
          </div>
        </div>

        <div className="h-[290px] w-full">
          {mlLoading ? (
            <div className="h-full rounded-xl animate-pulse" style={{ background: 'var(--a-card-inner)' }} />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data} margin={{ top: 10, right: 16, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="mlFullGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={cViolet} stopOpacity={0.42} />
                    <stop offset="100%" stopColor={cCyan} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 4" stroke="var(--a-chart-grid)" vertical={false} />
                <XAxis dataKey="date" tick={{ fill: isDark ? '#94a3b8' : '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: isDark ? '#94a3b8' : '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    borderRadius: 12,
                    border: '1px solid var(--a-border)',
                    background: isDark ? '#0f172a' : '#ffffff',
                    color: isDark ? '#f8fafc' : '#0f172a',
                    fontSize: 12,
                    fontWeight: 700,
                  }}
                />
                <Area type="monotone" dataKey="predicted" stroke={cCyan} strokeWidth={3} fill="url(#mlFullGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </GlassCard>

      {forecast?.heatmap && (
        <GlassCard delay={0.1} className="p-5 space-y-3">
          <h3 className="text-sm font-extrabold" style={{ color: 'var(--a-text)' }}>
            7-Day Blood Group Risk Matrix
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {forecast.heatmap.map((cell) => {
              const badge =
                cell.risk_level === 'CRITICAL'
                  ? 'bg-rose-500/20 text-rose-500 border-rose-500/35'
                  : cell.risk_level === 'WARNING'
                  ? 'bg-amber-500/20 text-amber-500 border-amber-500/35'
                  : 'bg-emerald-500/20 text-emerald-500 border-emerald-500/35';

              return (
                <div
                  key={cell.blood_group}
                  className="p-3.5 rounded-xl space-y-1.5"
                  style={{ background: 'var(--a-card-inner)', border: '1px solid var(--a-border)' }}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-base font-extrabold" style={{ color: 'var(--a-text)' }}>
                      {cell.blood_group}
                    </span>
                    <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full border ${badge}`}>
                      {cell.risk_level}
                    </span>
                  </div>
                  <p className="text-[11px] tabular-nums" style={{ color: 'var(--a-text-sub)' }}>
                    Stock: <b>{cell.current_stock}u</b> • 7d Need: <b>{cell.predicted_7d_demand}u</b>
                  </p>
                </div>
              );
            })}
          </div>
        </GlassCard>
      )}
    </div>
  );
}

// ======================================================
// 3. VOLUNTEER & POLICE ROLE APPROVALS (RBAC WORKFLOW)
// ======================================================
export function ApprovalsView({ requests = [], loading, busyId, onRefresh, onReview }) {
  return (
    <GlassCard delay={0.04} className="p-5 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-extrabold flex items-center gap-2" style={{ color: 'var(--a-text)' }}>
            <UserCheck size={18} style={{ color: 'var(--a-cyan)' }} />
            Responder Verification Queue ({requests.length})
          </h2>
          <p className="text-xs mt-0.5" style={{ color: 'var(--a-text-muted)' }}>
            Approve verified Student Volunteers & Police First Responders (RBAC Protected)
          </p>
        </div>
        <button type="button" onClick={onRefresh} className="aurora-pill px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer">
          <RefreshCw size={13} className={loading ? 'animate-spin' : ''} /> Refresh
        </button>
      </div>

      {requests.length === 0 ? (
        <div
          className="p-10 rounded-2xl text-center space-y-1.5"
          style={{ background: 'var(--a-card-inner)', border: '1px solid var(--a-border)' }}
        >
          <CheckCircle2 size={28} className="text-emerald-500 mx-auto" />
          <p className="text-sm font-extrabold" style={{ color: 'var(--a-text)' }}>All Applications Reviewed</p>
          <p className="text-xs" style={{ color: 'var(--a-text-muted)' }}>
            No pending volunteer or police role requests in the queue.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {requests.map((r) => (
            <div
              key={r.id}
              className="p-4 rounded-2xl space-y-3"
              style={{ background: 'var(--a-card-inner)', border: '1px solid var(--a-border)' }}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-extrabold truncate" style={{ color: 'var(--a-text)' }}>
                    {r.applicant?.full_name || 'Applicant'}
                  </p>
                  <p className="text-[11px] truncate" style={{ color: 'var(--a-text-muted)' }}>
                    {r.applicant?.email || r.applicant?.phone || 'Registered Member'}
                  </p>
                </div>
                <span className="px-2 py-1 rounded-lg bg-rose-500/15 text-rose-500 font-extrabold text-xs shrink-0">
                  {r.applicant?.blood_group || 'O+'}
                </span>
              </div>

              <div className="space-y-1 text-xs">
                <p className="font-bold" style={{ color: 'var(--a-cyan)' }}>
                  {r.requested_role === 'police' ? 'Police First Responder' : 'Student Volunteer'}
                </p>
                <p className="font-semibold" style={{ color: 'var(--a-text-sub)' }}>{r.organization}</p>
                {r.id_reference && (
                  <p className="text-[11px] font-mono" style={{ color: 'var(--a-text-muted)' }}>
                    ID Ref: {r.id_reference}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  disabled={busyId === r.id}
                  onClick={() => onReview?.(r.id, 'APPROVE')}
                  className="h-9 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold flex items-center justify-center gap-1 disabled:opacity-40 transition cursor-pointer"
                >
                  <Check size={14} /> Approve
                </button>
                <button
                  type="button"
                  disabled={busyId === r.id}
                  onClick={() => onReview?.(r.id, 'REJECT')}
                  className="h-9 rounded-xl bg-rose-500/15 hover:bg-rose-600 text-rose-500 hover:text-white border border-rose-500/30 text-xs font-extrabold flex items-center justify-center gap-1 disabled:opacity-40 transition cursor-pointer"
                >
                  <X size={14} /> Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </GlassCard>
  );
}

// ======================================================
// 4. LICENSED BLOOD BANKS DIRECTORY
// ======================================================
export function BanksDirectoryView({ banks = [], selectedBankId, onSelectBank, onJumpFefo }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
      {banks.map((b, idx) => {
        const total = (b.inventory || []).reduce((s, i) => s + (Number(i.units_available) || 0), 0);
        const active = b.id === selectedBankId;

        return (
          <GlassCard key={b.id} delay={idx * 0.05} className="p-5 flex flex-col justify-between space-y-4">
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="w-10 h-10 rounded-xl bg-indigo-500/15 text-indigo-400 flex items-center justify-center shrink-0">
                  <Building2 size={18} />
                </div>
                <span className="text-[10px] font-extrabold px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-500 border border-emerald-500/25">
                  {b.eraktkosh_code || 'e-RaktKosh Ready'}
                </span>
              </div>

              <h3 className="text-sm font-extrabold" style={{ color: 'var(--a-text)' }}>{b.bank_name}</h3>
              <p className="text-xs flex items-center gap-1.5" style={{ color: 'var(--a-text-sub)' }}>
                <MapPin size={12} className="shrink-0 text-rose-500" /> {b.address || 'Bhopal, Madhya Pradesh'}
              </p>
              {b.contact_number && (
                <p className="text-xs flex items-center gap-1.5 tabular-nums" style={{ color: 'var(--a-text-muted)' }}>
                  <Phone size={12} className="shrink-0" /> {b.contact_number}
                </p>
              )}
            </div>

            <div className="pt-3 flex items-center justify-between gap-2" style={{ borderTop: '1px solid var(--a-border)' }}>
              <div>
                <p className="text-[10px] font-bold" style={{ color: 'var(--a-text-muted)' }}>Total Units</p>
                <p className="text-xl font-extrabold tabular-nums" style={{ color: 'var(--a-text)' }}>{total}u</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  onSelectBank?.(b.id);
                  onJumpFefo?.();
                }}
                className={`h-9 px-3.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-indigo-500 to-cyan-500 text-white'
                    : 'aurora-pill'
                }`}
              >
                {active ? 'Active Hub • Manage' : 'Select & Manage'}
              </button>
            </div>
          </GlassCard>
        );
      })}
    </div>
  );
}

// ======================================================
// 5. ARRIVAL HANDSHAKE 4-DIGIT PIN CONSOLE
// ======================================================
export function ArrivalPinView({ activeSOS = [], selectedSos, onSelectSos, onVerifyPin }) {
  const [pin, setPin] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedSos || pin.length !== 4) return;
    setBusy(true);
    try {
      const ok = await onVerifyPin?.(pin);
      if (ok) setPin('');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      <GlassCard delay={0.04} className="lg:col-span-7 p-5 space-y-3">
        <h2 className="text-sm font-extrabold" style={{ color: 'var(--a-text)' }}>
          Select Active Mission for Desk Handshake
        </h2>
        <div className="space-y-2 max-h-[380px] overflow-y-auto aurora-scroll pr-1">
          {activeSOS.length === 0 ? (
            <p className="text-xs py-8 text-center" style={{ color: 'var(--a-text-muted)' }}>
              No active SOS missions awaiting arrival check-in.
            </p>
          ) : (
            activeSOS.map((s) => {
              const selected = selectedSos?.id === s.id;
              return (
                <div
                  key={s.id}
                  onClick={() => onSelectSos?.(s)}
                  className="p-3.5 rounded-xl flex items-center justify-between cursor-pointer transition"
                  style={{
                    background: selected ? 'var(--a-active-nav)' : 'var(--a-card-inner)',
                    border: selected ? '1px solid var(--a-active-border)' : '1px solid var(--a-border)',
                  }}
                >
                  <div className="flex items-center gap-3">
                    <span className="w-10 h-10 rounded-xl bg-rose-500/15 text-rose-500 font-extrabold text-sm flex items-center justify-center">
                      {s.required_blood_group}
                    </span>
                    <div>
                      <p className="text-xs font-extrabold" style={{ color: 'var(--a-text)' }}>{s.hospital_name}</p>
                      <p className="text-[11px]" style={{ color: 'var(--a-text-muted)' }}>
                        {s.units_needed}u {s.component} • {s.status}
                      </p>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-1 rounded-md" style={{ background: 'var(--a-pill-bg)' }}>
                    {selected ? 'Selected' : 'Pick'}
                  </span>
                </div>
              );
            })
          )}
        </div>
      </GlassCard>

      <GlassCard delay={0.08} className="lg:col-span-5 p-6 flex flex-col justify-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-indigo-500 to-cyan-400 text-white flex items-center justify-center shadow-lg shadow-cyan-500/25">
          <KeyRound size={22} />
        </div>
        <div>
          <h3 className="text-base font-extrabold" style={{ color: 'var(--a-text)' }}>
            4-Digit Arrival Handshake PIN
          </h3>
          <p className="text-xs mt-1 leading-relaxed" style={{ color: 'var(--a-text-sub)' }}>
            Enter the 4-digit PIN displayed on the patient or responder&apos;s Live Tracking screen to confirm physical arrival and start the Blood Journey timeline.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            type="text"
            maxLength={4}
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
            placeholder="0 0 0 0"
            className="w-full h-14 rounded-2xl text-center text-2xl font-extrabold tracking-[0.6em] outline-none tabular-nums"
            style={{
              background: 'var(--a-input-bg)',
              border: '1px solid var(--a-border-strong)',
              color: 'var(--a-text)',
            }}
          />
          <button
            type="submit"
            disabled={busy || !selectedSos || pin.length !== 4}
            className="w-full h-11 rounded-xl bg-gradient-to-r from-indigo-500 to-cyan-500 hover:brightness-110 disabled:opacity-40 text-white text-xs font-extrabold transition cursor-pointer"
          >
            {busy ? 'Verifying Handshake...' : 'Verify Arrival & Fulfill Mission'}
          </button>
        </form>
      </GlassCard>
    </div>
  );
}

// ======================================================
// 6. DPDP 2025 & CLINICAL SECURITY AUDIT VIEW
// ======================================================
export function DpdpAuditView() {
  const controls = [
    {
      title: 'JWT Rotation & Strict Secret Guard',
      status: 'ENFORCED',
      detail: 'HS256 signing rejects weak (<32 char) secrets on startup; Google OAuth aud/iss & verified email validated.',
    },
    {
      title: 'Role-Based Access Control (RBAC)',
      status: 'ACTIVE',
      detail: 'Public signup restricted to patient role; Student Volunteer & Police roles require admin review in role_requests.',
    },
    {
      title: 'DPDP Rules 2025 Consent Ledger',
      status: 'LOGGED',
      detail: 'Granular SOS, GPS, and WhatsApp consents are authenticated via JWT and recorded in consent_audit_logs.',
    },
    {
      title: 'Drugs & Cosmetics Rule 122-P Retention',
      status: 'COMPLIANT',
      detail: 'Statutory 5-year donation & blood bag traceability records preserved under DPDP Act Section 8(7).',
    },
  ];

  return (
    <GlassCard delay={0.04} className="p-5 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-extrabold flex items-center gap-2" style={{ color: 'var(--a-text)' }}>
            <ShieldCheck size={18} className="text-emerald-500" />
            DPDP 2025 & Clinical Governance Posture
          </h2>
          <p className="text-xs mt-0.5" style={{ color: 'var(--a-text-muted)' }}>
            Live security controls active across Drop4Life API & Blood Bank Command Center
          </p>
        </div>
        <span className="text-[11px] font-extrabold px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-500 border border-emerald-500/30 flex items-center gap-1">
          <FileCheck2 size={13} /> Audit Ready
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {controls.map((c) => (
          <div
            key={c.title}
            className="p-4 rounded-2xl space-y-1.5"
            style={{ background: 'var(--a-card-inner)', border: '1px solid var(--a-border)' }}
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-extrabold" style={{ color: 'var(--a-text)' }}>{c.title}</h3>
              <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-500">
                {c.status}
              </span>
            </div>
            <p className="text-[11px] leading-relaxed" style={{ color: 'var(--a-text-sub)' }}>{c.detail}</p>
          </div>
        ))}
      </div>
    </GlassCard>
  );
}
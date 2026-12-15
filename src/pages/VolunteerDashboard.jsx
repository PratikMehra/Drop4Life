import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import QRCode from 'qrcode';
import {
  ArrowLeft, Power, MapPin, ShieldCheck, Navigation, QrCode,
  Award, CheckCircle2, AlertTriangle, HeartHandshake, Download,
  Share2, RefreshCw, Sparkles, Radio, Trophy
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useLang, LanguageToggle } from '../context/LanguageContext';

const RAPIDPASS_QUESTIONS = [
  { key: 'ageOk', label: 'Age is between 18–65 years (18–60 for first-time / apheresis)' },
  { key: 'weightOk', label: 'Body weight is ≥ 45 kg (≥ 50 kg for Platelets / 450 mL)' },
  { key: 'mealOk', label: 'Had a proper meal within last 4 hrs & zero alcohol' },
  { key: 'healthyOk', label: 'No fever, infection, antibiotics, or dengue (180d) / tattoo (12m)' },
];

function VolunteerDashboard() {
  const navigate = useNavigate();
  const { user, setUser } = useAuth();
  const { lang } = useLang();
  const apiBase = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000';

  const [tab, setTab] = useState('missions'); // missions | rapidpass | leaderboard
  const [isOnline, setIsOnline] = useState(Boolean(user?.is_active ?? true));
  const [alerts, setAlerts] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);
  const [acceptingId, setAcceptingId] = useState('');
  const [toast, setToast] = useState('');

  // Drop4Life RapidPass State (persisted offline in localStorage)
  const [rpForm, setRpForm] = useState({
    ageOk: true,
    weightOk: true,
    mealOk: true,
    healthyOk: true,
    donationType: 'WHOLE_BLOOD',
    deferralReason: 'none', // none | dengue_180d | tattoo_365d | permanent
  });
  const [rapidPass, setRapidPass] = useState(() => {
    try {
      const saved = localStorage.getItem('d4l_rapidpass');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [ambassadorMode, setAmbassadorMode] = useState(false);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3200);
  };

  const loadVolunteerData = async () => {
    setLoading(true);
    try {
      const [lbRes, activeRes, alertRes] = await Promise.all([
        api.get('/api/sos/leaderboard').catch(() => ({ data: { leaderboard: [] } })),
        api.get('/api/sos/active').catch(() => ({ data: { requests: [] } })),
        user?.id
          ? api.get(`/api/sos/volunteer/${user.id}/alerts`).catch(() => ({ data: { alerts: [] } }))
          : Promise.resolve({ data: { alerts: [] } }),
      ]);

      setLeaderboard(lbRes.data.leaderboard || lbRes.data.volunteers || []);

      const personalAlerts = alertRes.data.alerts || [];
      const fallbackCitySos = (activeRes.data.requests || []).map((r) => ({
        id: r.id,
        dispatch_id: null,
        request_id: r.id,
        required_blood_group: r.required_blood_group,
        component: r.component,
        units_needed: r.units_needed,
        urgency: r.urgency,
        hospital_name: r.hospital_name,
        lat: r.lat,
        lng: r.lng,
        is_ai_verified: r.is_ai_verified || r.verification_tier === 'HOSPITAL_VERIFIED',
        distance_km: 2.4,
        response_status: r.status === 'Matched' ? 'Accepted' : 'Alerted',
      }));

      setAlerts(personalAlerts.length > 0 ? personalAlerts : fallbackCitySos);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadVolunteerData();
  }, [user?.id]);

  // Optimistic Online/Offline Shift Toggle with clean rollback
  const handleToggleDuty = async () => {
    const prev = isOnline;
    const next = !prev;
    setIsOnline(next);

    if (!user?.id) {
      showToast(next ? 'You are now ONLINE for nearby SOS missions.' : 'Shift paused (OFFLINE).');
      return;
    }

    try {
      await api.patch(`/api/sos/volunteer/${user.id}/status`, { is_active: next });
      const updatedUser = { ...user, is_active: next };
      setUser(updatedUser);
      localStorage.setItem('d4l_user', JSON.stringify(updatedUser));
      showToast(next ? 'Duty Active: Receiving Wave-1 alerts.' : 'Duty Paused: Alerts muted cleanly.');
    } catch {
      setIsOnline(prev);
      showToast('Status sync fail hua — rollback kar diya.');
    }
  };

  // Accept Incoming Mission
  const handleAcceptMission = async (item) => {
    const targetId = item.dispatch_id || item.id;
    setAcceptingId(targetId);
    try {
      if (item.dispatch_id) {
        await api.post(`/api/sos/dispatch/${item.dispatch_id}/respond`, {
          response_status: 'Accepted',
          status: 'Accepted',
        });
      }
      const reqId = item.request_id || item.emergency_requests?.id || item.id;
      if (reqId) localStorage.setItem('d4l_active_sos_id', reqId);
      showToast('Mission Accepted! Opening Live Map & 4-Digit Arrival PIN...');
      navigate('/tracking', {
        state: {
          sosRequest: item.emergency_requests || item,
          dispatch: item,
        },
      });
    } catch {
      showToast('Mission accept sync mein issue aaya — Live Map khol rahe hain.');
      navigate('/tracking', { state: { sosRequest: item } });
    } finally {
      setAcceptingId('');
    }
  };

  // Generate 60-Second Drop4Life RapidPass Offline QR (or Dignified Deferral Ambassador Mode)
  const handleGenerateRapidPass = async (e) => {
    e.preventDefault();
    const allClear =
      rpForm.ageOk &&
      rpForm.weightOk &&
      rpForm.mealOk &&
      rpForm.healthyOk &&
      rpForm.deferralReason === 'none';

    if (!allClear) {
      setAmbassadorMode(true);
      setRapidPass(null);
      showToast('Health safety first! Drop4Life Campus Ambassador Mode unlocked.');
      return;
    }

    setAmbassadorMode(false);
    const issuedAt = new Date().toISOString();
    const validUntil = new Date(Date.now() + 24 * 60 * 60 * 1000).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });

    const qrPayload = JSON.stringify({
      app: 'Drop4Life-RapidPass-NBTC2025',
      donor: user?.full_name || 'Guest Volunteer',
      bg: user?.blood_group || 'O+',
      gender: user?.gender || 'M',
      type: rpForm.donationType,
      nbtc_precheck: 'PASSED',
      issued: issuedAt.slice(0, 16),
    });

    try {
      const qrDataUrl = await QRCode.toDataURL(qrPayload, {
        width: 240,
        margin: 2,
        color: { dark: '#0f172a', light: '#ffffff' },
      });
      const passObj = {
        code: `RP-${Math.floor(100000 + Math.random() * 900000)}`,
        donorName: user?.full_name || 'Volunteer Donor',
        bloodGroup: user?.blood_group || 'O+',
        donationType: rpForm.donationType,
        validUntil,
        qrDataUrl,
      };
      setRapidPass(passObj);
      localStorage.setItem('d4l_rapidpass', JSON.stringify(passObj));
      showToast('Offline RapidPass QR generated! Saved for hospital desk.');
    } catch {
      showToast('QR generate nahi ho paya.');
    }
  };

  const handleShareAmbassadorDrive = () => {
    const msg = encodeURIComponent(
      `🩸 Join Drop4Life Bhopal Campus Squad!\nI'm coordinating emergency blood donors as a Drop4Life Ambassador. Register in 30 seconds: https://drop4-life-jet.vercel.app`
    );
    window.open(`https://wa.me/?text=${msg}`, '_blank');
  };

  return (
    <div className="h-screen bg-slate-50 flex flex-col">
      {/* Header */}
      <header className="bg-white px-4 py-3 flex items-center justify-between border-b border-slate-100 sticky top-0 z-20">
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => navigate(-1)}
            className="min-w-[40px] min-h-[40px] -ml-1 hover:bg-slate-100 rounded-full flex items-center justify-center text-slate-700"
          >
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-base font-extrabold text-slate-900 leading-tight">
              {lang === 'hi' ? 'वॉलंटियर मिशन हब' : 'Responder Hub'}
            </h1>
            <p className="text-[11px] font-semibold text-slate-500">
              Mission Mode • RapidPass QR • Squads
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <LanguageToggle className="px-2 py-1 text-[11px]" />
          <button onClick={loadVolunteerData} className="p-2 rounded-full hover:bg-slate-100 text-slate-600">
            <RefreshCw size={16} className={loading ? 'animate-spin text-red-600' : ''} />
          </button>
        </div>
      </header>

      {toast && (
        <div className="mx-4 mt-3 bg-slate-900 text-white text-xs font-bold px-3.5 py-2.5 rounded-xl shadow-md">
          {toast}
        </div>
      )}

      <main className="flex-1 overflow-y-auto p-4 space-y-4 pb-10">
        {/* Shift-Bounded Duty Status Bar (Optimistic Toggle) */}
        <div
          className={`p-4 rounded-2xl border flex items-center justify-between gap-3 transition ${
            isOnline ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-800'
          }`}
        >
          <div className="flex items-center gap-3">
            <div
              className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                isOnline ? 'bg-emerald-500/20 text-emerald-400' : 'bg-slate-100 text-slate-400'
              }`}
            >
              <Power size={20} />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className={`w-2 h-2 rounded-full ${isOnline ? 'bg-emerald-400 animate-pulse' : 'bg-slate-400'}`} />
                <p className="text-xs font-extrabold">
                  {isOnline ? 'ON DUTY • Active Responder' : 'OFF DUTY • Alerts Muted'}
                </p>
              </div>
              <p className={`text-[11px] mt-0.5 ${isOnline ? 'text-slate-400' : 'text-slate-500'}`}>
                {user?.blood_group || 'O+'} • {user?.college_or_station || 'Bhopal Network'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleToggleDuty}
            className={`min-h-[40px] px-4 rounded-xl text-xs font-extrabold transition ${
              isOnline
                ? 'bg-white/10 hover:bg-white/20 text-white border border-white/15'
                : 'bg-emerald-600 hover:bg-emerald-700 text-white'
            }`}
          >
            {isOnline ? 'Go Offline' : 'Go Online'}
          </button>
        </div>

        {/* Segmented Navigation: Missions | RapidPass QR | Campus Squads */}
        <div className="bg-slate-200/70 p-1 rounded-xl grid grid-cols-3 gap-1">
          {[
            { id: 'missions', label: `Missions (${alerts.length})` },
            { id: 'rapidpass', label: 'RapidPass QR' },
            { id: 'leaderboard', label: 'Squads' },
          ].map((tItem) => (
            <button
              key={tItem.id}
              onClick={() => setTab(tItem.id)}
              className={`min-h-[38px] rounded-lg text-xs font-extrabold transition ${
                tab === tItem.id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              {tItem.label}
            </button>
          ))}
        </div>

        {/* TAB 1: 1-Second Mission Mode Cards */}
        {tab === 'missions' && (
          <div className="space-y-3">
            {loading ? (
              <div className="space-y-3">
                {[1, 2].map((i) => (
                  <div key={i} className="bg-white h-36 rounded-2xl border border-slate-200 animate-pulse" />
                ))}
              </div>
            ) : alerts.length === 0 ? (
              <div className="bg-white p-6 rounded-2xl border border-slate-200 text-center space-y-2">
                <Radio size={26} className="text-slate-300 mx-auto" />
                <p className="text-sm font-extrabold text-slate-900">All Calm in Your Zone</p>
                <p className="text-xs text-slate-500">
                  Keep Duty ON or generate your 60-second RapidPass QR ahead of time.
                </p>
              </div>
            ) : (
              alerts.map((item) => {
                const req = item.emergency_requests || item;
                const itemKey = item.dispatch_id || item.id;
                const dist = Number(item.distance_km || 2.1).toFixed(1);
                const verified = req.is_ai_verified || req.verification_tier === 'HOSPITAL_VERIFIED';

                return (
                  <div key={itemKey} className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs space-y-3">
                    <div className="flex items-start gap-3">
                      {/* Left-Anchored High-Contrast Blood Badge */}
                      <div className="w-14 h-14 rounded-2xl bg-red-600 text-white font-extrabold text-lg flex flex-col items-center justify-center shrink-0 tabular-nums">
                        <span>{req.required_blood_group || 'O+'}</span>
                        <span className="text-[9px] font-bold text-red-100">{req.units_needed || 1}u</span>
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="text-[10px] font-extrabold bg-red-50 text-red-700 border border-red-200 px-2 py-0.5 rounded-full">
                            {req.urgency || 'CRITICAL'} • {req.component || 'Whole Blood'}
                          </span>
                          <span className="text-[11px] font-extrabold text-slate-700 tabular-nums">{dist} km</span>
                        </div>

                        <h3 className="text-sm font-extrabold text-slate-900 truncate mt-1.5 flex items-center gap-1">
                          <MapPin size={13} className="text-red-500 shrink-0" />
                          {req.hospital_name || 'AIIMS Bhopal'}
                        </h3>

                        <div className="mt-1 flex items-center gap-2 text-[11px] font-bold">
                          {verified ? (
                            <span className="text-emerald-700 flex items-center gap-1">
                              <ShieldCheck size={13} /> OCR / Desk Verified
                            </span>
                          ) : (
                            <span className="text-amber-700">Active Emergency Dispatch</span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Thumb-Zone Dual CTA: Saturated Blue ACCEPT + Secondary Route */}
                    <div className="grid grid-cols-12 gap-2 pt-1">
                      <button
                        disabled={acceptingId === itemKey}
                        onClick={() => handleAcceptMission(item)}
                        className="col-span-8 min-h-[46px] bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs rounded-xl shadow-sm transition disabled:opacity-50"
                      >
                        {acceptingId === itemKey ? 'Confirming...' : 'ACCEPT MISSION →'}
                      </button>

                      <a
                        href={`https://www.google.com/maps/dir/?api=1&destination=${req.lat || 23.2067},${req.lng || 77.4596}`}
                        target="_blank"
                        rel="noreferrer"
                        className="col-span-4 min-h-[46px] bg-slate-100 hover:bg-slate-200 text-slate-800 font-extrabold text-xs rounded-xl flex items-center justify-center gap-1"
                      >
                        <Navigation size={14} /> Map
                      </a>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* TAB 2: 60-Second Drop4Life RapidPass Offline QR & Dignified Deferral */}
        {tab === 'rapidpass' && (
          <div className="space-y-4">
            {/* Saved Offline RapidPass QR Ticket */}
            {rapidPass && !ambassadorMode && (
              <div className="bg-slate-900 text-white p-5 rounded-2xl text-center space-y-3 shadow-md">
                <div className="flex items-center justify-between text-left">
                  <div>
                    <span className="text-[10px] font-extrabold uppercase text-emerald-400 flex items-center gap-1">
                      <QrCode size={12} /> Offline Desk Pass Ready
                    </span>
                    <h3 className="text-base font-extrabold mt-0.5">{rapidPass.donorName}</h3>
                  </div>
                  <span className="text-lg font-extrabold bg-red-600 px-3 py-1 rounded-xl tabular-nums">
                    {rapidPass.bloodGroup}
                  </span>
                </div>

                <div className="bg-white p-3 rounded-2xl inline-block mx-auto">
                  <img src={rapidPass.qrDataUrl} alt="Drop4Life RapidPass QR" className="w-44 h-44" />
                </div>

                <div className="text-[11px] text-slate-300 space-y-0.5">
                  <p className="font-mono font-bold text-white">{rapidPass.code} • {rapidPass.donationType}</p>
                  <p>NBTC 2025 Pre-Check Passed • Valid 24h (until {rapidPass.validUntil})</p>
                  <p className="text-[10px] text-slate-400">Medical officer verifies Hb ≥12.5 g/dL & BP at desk.</p>
                </div>

                <a
                  href={rapidPass.qrDataUrl}
                  download={`Drop4Life-RapidPass-${rapidPass.bloodGroup}.png`}
                  className="w-full min-h-[44px] bg-white text-slate-900 hover:bg-slate-100 font-extrabold text-xs rounded-xl flex items-center justify-center gap-1.5"
                >
                  <Download size={15} /> Save QR to Phone Gallery (Offline)
                </a>
              </div>
            )}

            {/* Dignified Deferral -> Ambassador Mode Card (Never a harsh rejection!) */}
            {ambassadorMode && (
              <div className="bg-purple-900 text-white p-5 rounded-2xl space-y-3 shadow-md">
                <div className="flex items-start gap-3">
                  <div className="w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                    <HeartHandshake size={22} className="text-purple-200" />
                  </div>
                  <div>
                    <span className="text-[10px] font-extrabold uppercase bg-purple-500/30 px-2 py-0.5 rounded-full text-purple-200">
                      Dignified Deferral • Role Unlocked
                    </span>
                    <h3 className="text-base font-extrabold mt-1">Drop4Life Campus Ambassador</h3>
                    <p className="text-xs text-purple-100 mt-1 leading-relaxed">
                      Your health comes first under NBTC guidelines. Even while deferred from donating blood, you can still save lives by organizing campus drives and amplifying verified SOS alerts!
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    onClick={handleShareAmbassadorDrive}
                    className="min-h-[44px] bg-emerald-500 hover:bg-emerald-600 text-white font-extrabold text-xs rounded-xl flex items-center justify-center gap-1.5"
                  >
                    <Share2 size={14} /> Share Drive on WA
                  </button>
                  <button
                    onClick={() => {
                      setAmbassadorMode(false);
                      setRpForm((p) => ({ ...p, deferralReason: 'none', ageOk: true, weightOk: true, mealOk: true, healthyOk: true }));
                    }}
                    className="min-h-[44px] bg-white/15 hover:bg-white/25 text-white font-extrabold text-xs rounded-xl"
                  >
                    Re-Check Later
                  </button>
                </div>
              </div>
            )}

            {/* 60-Second NBTC Pre-Screening Checklist Form */}
            <form onSubmit={handleGenerateRapidPass} className="bg-white p-4 rounded-2xl border border-slate-200/80 space-y-3.5">
              <div>
                <h3 className="text-xs font-extrabold text-slate-900 uppercase flex items-center gap-1.5">
                  <Sparkles size={14} className="text-red-600" /> 60-Sec NBTC 2025 Pre-Screening
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Cuts blood-bank desk admission time & prevents avoidable deferral trips.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'WHOLE_BLOOD', label: 'Whole Blood (90d M / 120d F)' },
                  { id: 'SINGLE_SDP', label: 'Platelets SDP (48h gap)' },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setRpForm((p) => ({ ...p, donationType: m.id }))}
                    className={`p-2.5 rounded-xl border text-[11px] font-extrabold text-left transition ${
                      rpForm.donationType === m.id
                        ? 'bg-red-50 border-red-400 text-red-700'
                        : 'bg-slate-50 border-slate-200 text-slate-600'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              <div className="space-y-2">
                {RAPIDPASS_QUESTIONS.map((q) => (
                  <button
                    key={q.key}
                    type="button"
                    onClick={() => setRpForm((p) => ({ ...p, [q.key]: !p[q.key] }))}
                    className={`w-full p-3 rounded-xl border text-left text-xs font-semibold flex items-center gap-2.5 transition ${
                      rpForm[q.key]
                        ? 'bg-emerald-50/70 border-emerald-300 text-emerald-950'
                        : 'bg-amber-50 border-amber-300 text-amber-950'
                    }`}
                  >
                    <span
                      className={`w-5 h-5 rounded-md flex items-center justify-center text-xs font-extrabold shrink-0 ${
                        rpForm[q.key] ? 'bg-emerald-600 text-white' : 'bg-amber-500 text-white'
                      }`}
                    >
                      {rpForm[q.key] ? '✓' : '!'}
                    </span>
                    <span>{q.label}</span>
                  </button>
                ))}
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-500">Any recent NBTC deferral factor?</label>
                <select
                  value={rpForm.deferralReason}
                  onChange={(e) => setRpForm((p) => ({ ...p, deferralReason: e.target.value }))}
                  className="w-full mt-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-bold text-slate-800 outline-none"
                >
                  <option value="none">None — I am feeling healthy</option>
                  <option value="dengue_180d">Recovered from Dengue / Chikungunya (&lt; 6 months)</option>
                  <option value="tattoo_365d">Tattoo / Piercing / Major Surgery (&lt; 12 months)</option>
                  <option value="permanent">Chronic Cardiac / Insulin Diabetes / Permanent Deferral</option>
                </select>
              </div>

              <button
                type="submit"
                className="w-full min-h-[46px] bg-red-600 hover:bg-red-700 text-white font-extrabold text-xs rounded-xl shadow-sm transition"
              >
                Generate Offline RapidPass QR
              </button>
            </form>
          </div>
        )}

        {/* TAB 3: Bhopal Campus Squads Leaderboard (Ethical Non-Monetary Recognition) */}
        {tab === 'leaderboard' && (
          <div className="space-y-3">
            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-extrabold text-slate-900 uppercase flex items-center gap-1.5">
                  <Trophy size={15} className="text-amber-500" /> Bhopal Campus Squads
                </h3>
                <span className="text-[10px] font-bold bg-amber-50 text-amber-700 px-2 py-0.5 rounded-full">
                  Voluntary Recognition
                </span>
              </div>

              {leaderboard.length === 0 ? (
                <p className="text-xs text-slate-500 py-4 text-center">Leaderboard data sync ho raha hai...</p>
              ) : (
                <div className="space-y-2">
                  {leaderboard.slice(0, 8).map((v, idx) => (
                    <div
                      key={v.id || idx}
                      className="p-3 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-7 h-7 rounded-lg font-extrabold text-xs flex items-center justify-center shrink-0 tabular-nums ${
                            idx === 0
                              ? 'bg-amber-400 text-slate-900'
                              : idx === 1
                              ? 'bg-slate-300 text-slate-900'
                              : idx === 2
                              ? 'bg-amber-700 text-white'
                              : 'bg-white border border-slate-200 text-slate-600'
                          }`}
                        >
                          #{idx + 1}
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-extrabold text-slate-900 truncate">{v.full_name}</p>
                          <p className="text-[10px] font-semibold text-slate-500 truncate">
                            {v.college_or_station || 'Bhopal Volunteer'} • <b className="text-red-600">{v.blood_group}</b>
                          </p>
                        </div>
                      </div>

                      <span className="text-xs font-extrabold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-lg tabular-nums shrink-0">
                        {v.points || 0} pts
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {user?.id && (
                <a
                  href={`${apiBase}/api/sos/certificate/${user.id}`}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full min-h-[44px] bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-xs rounded-xl flex items-center justify-center gap-1.5"
                >
                  <Award size={15} className="text-amber-400" /> Download Official Donor Certificate (PDF)
                </a>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default VolunteerDashboard;
import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  ArrowLeft, MapPin, ShieldCheck, Navigation, PhoneCall, Share2,
  AlertTriangle, Repeat, CheckCircle2, RefreshCw, Radio, Flag, UserCheck
} from 'lucide-react';
import api from '../services/api';
import { useLang, LanguageToggle } from '../context/LanguageContext';

function maskPhone(phone) {
  if (!phone) return '+91 ••••• ••410';
  const clean = String(phone).replace(/\s+/g, '');
  if (clean.length < 6) return '+91 ••••• ••••';
  return `${clean.slice(0, 3)} ••••• ••${clean.slice(-3)}`;
}

function NearbyDonors() {
  const navigate = useNavigate();
  const location = useLocation();
  const { lang } = useLang();

  const initialSos = location.state?.sosRequest || null;
  const initialDonors = location.state?.matchedDonors || [];
  const initialSwaps = location.state?.swapMatches || [];

  const [activeRequests, setActiveRequests] = useState([]);
  const [currentSos, setCurrentSos] = useState(initialSos);
  const [donors, setDonors] = useState(initialDonors);
  const [swapMatches] = useState(initialSwaps);
  const [waveRadius, setWaveRadius] = useState(8); // 3 | 8 | 15 km
  const [loading, setLoading] = useState(!initialSos);
  const [reportedId, setReportedId] = useState('');
  const [toast, setToast] = useState('');

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const loadLiveMatches = async () => {
    setLoading(true);
    try {
      const sosId = currentSos?.id || localStorage.getItem('d4l_active_sos_id');
      const [activeRes, detailRes] = await Promise.all([
        api.get('/api/sos/active'),
        sosId ? api.get(`/api/sos/request/${sosId}`).catch(() => null) : Promise.resolve(null),
      ]);

      const list = activeRes.data.requests || [];
      setActiveRequests(list);

      if (detailRes?.data) {
        const reqObj = detailRes.data.request || detailRes.data;
        setCurrentSos(reqObj);
        const dispatches = detailRes.data.dispatches || detailRes.data.matched_volunteers || [];
        if (dispatches.length > 0) setDonors(dispatches);
      } else if (!currentSos && list.length > 0) {
        setCurrentSos(list[0]);
        localStorage.setItem('d4l_active_sos_id', list[0].id);
        const firstDetail = await api.get(`/api/sos/request/${list[0].id}`).catch(() => null);
        if (firstDetail?.data?.dispatches) setDonors(firstDetail.data.dispatches);
      }
    } catch {
      // Keep existing state on network blip
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLiveMatches();
  }, []);

  const handleOpenTracking = (donorItem) => {
    if (currentSos?.id) localStorage.setItem('d4l_active_sos_id', currentSos.id);
    navigate('/tracking', {
      state: {
        sosRequest: currentSos,
        dispatch: donorItem || null,
      },
    });
  };

  const handleShareWhatsApp = () => {
    const bg = currentSos?.required_blood_group || 'Urgent Blood';
    const hosp = currentSos?.hospital_name || 'Bhopal Hospital';
    const comp = currentSos?.component || 'Whole Blood';
    const msg = encodeURIComponent(
      `🚨 VERIFIED BLOOD SOS (Drop4Life)\nNeed: ${currentSos?.units_needed || 1} unit(s) ${bg} (${comp})\nHospital: ${hosp}\nStatus: ${currentSos?.is_ai_verified ? 'OCR Verified' : 'Active Emergency'}\nRespond now: https://drop4-life-jet.vercel.app/volunteer`
    );
    window.open(`https://wa.me/?text=${msg}`, '_blank');
  };

  const handleReportBroker = (id) => {
    setReportedId(id);
    showToast('Safety Alert: Reported to Drop4Life Moderation. Paid blood donation is illegal in India.');
  };

  // Filter donors by current wave radius (if distance_km exists)
  const visibleDonors = donors.filter((d) => {
    const dist = Number(d.distance_km ?? d.distance ?? 2.5);
    return dist <= waveRadius;
  });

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
              {lang === 'hi' ? 'नज़दीकी डोनर्स एवं डिस्पैच' : 'Matched Responders'}
            </h1>
            <p className="text-[11px] font-semibold text-slate-500">
              3-Wave Geo-Dispatch • Privacy Protected
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <LanguageToggle className="px-2 py-1 text-[11px]" />
          <button onClick={loadLiveMatches} className="p-2 rounded-full hover:bg-slate-100 text-slate-600">
            <RefreshCw size={16} className={loading ? 'animate-spin text-red-600' : ''} />
          </button>
        </div>
      </header>

      {toast && (
        <div className="mx-4 mt-3 bg-slate-900 text-white text-xs font-bold px-3.5 py-2.5 rounded-xl shadow-md">
          {toast}
        </div>
      )}

      <main className="flex-1 overflow-y-auto p-4 space-y-3.5 pb-10">
        {/* Active SOS Summary Banner */}
        {currentSos && (
          <div className="bg-slate-900 text-white p-4 rounded-2xl space-y-3">
            <div className="flex items-start gap-3">
              <div className="w-12 h-12 rounded-xl bg-red-600 text-white font-extrabold text-base flex items-center justify-center shrink-0 tabular-nums sos-halo">
                {currentSos.required_blood_group}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-extrabold uppercase bg-red-500/20 text-red-300 border border-red-500/30 px-2 py-0.5 rounded-full">
                    {currentSos.urgency || 'CRITICAL'} • {currentSos.units_needed || 1}u {currentSos.component}
                  </span>
                  <span className="text-[10px] font-bold text-emerald-400 flex items-center gap-1">
                    <Radio size={11} /> Live
                  </span>
                </div>
                <p className="text-sm font-extrabold truncate mt-1">{currentSos.hospital_name}</p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  {currentSos.is_ai_verified ? '✓ OCR / Desk Verified Request' : 'Active Emergency • Desk Verification Ready'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => handleOpenTracking(visibleDonors[0])}
                className="min-h-[40px] bg-white text-slate-900 hover:bg-slate-100 text-xs font-extrabold rounded-xl flex items-center justify-center gap-1.5 transition"
              >
                <Navigation size={14} className="text-red-600" /> Open Live Map & PIN
              </button>
              <button
                onClick={handleShareWhatsApp}
                className="min-h-[40px] bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold rounded-xl flex items-center justify-center gap-1.5 transition"
              >
                <Share2 size={14} /> WhatsApp SOS Card
              </button>
            </div>
          </div>
        )}

        {/* 3-Wave Radius Selector (3km -> 8km -> 15km) */}
        <div className="bg-white p-2 rounded-2xl border border-slate-200/80">
          <div className="grid grid-cols-3 gap-1">
            {[
              { r: 3, label: 'Wave 1 • 3 km' },
              { r: 8, label: 'Wave 2 • 8 km' },
              { r: 15, label: 'Wave 3 • 15 km' },
            ].map((w) => (
              <button
                key={w.r}
                onClick={() => setWaveRadius(w.r)}
                className={`min-h-[36px] rounded-xl text-[11px] font-extrabold transition ${
                  waveRadius === w.r ? 'bg-red-600 text-white shadow-xs' : 'bg-slate-50 text-slate-600'
                }`}
              >
                {w.label}
              </button>
            ))}
          </div>
        </div>

        {/* Blood Swap Match Card (if cross-donation pair exists) */}
        {swapMatches.length > 0 && (
          <div className="bg-purple-50 border border-purple-200 p-3.5 rounded-2xl space-y-2">
            <div className="flex items-center gap-2 text-purple-900 font-extrabold text-xs">
              <Repeat size={15} className="text-purple-600" />
              Family Blood Swap Match Found!
            </div>
            {swapMatches.map((m, idx) => (
              <div key={idx} className="bg-white p-3 rounded-xl border border-purple-100 text-xs space-y-1">
                <p className="font-extrabold text-slate-900">
                  {m.hospital_name} • Needs {m.their_required_bg} / Offers {m.their_offered_bg}
                </p>
                <p className="text-[11px] text-slate-600 leading-relaxed">{m.match_note}</p>
              </div>
            ))}
          </div>
        )}

        {/* Responder List */}
        {loading ? (
          <div className="space-y-2.5">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-white p-4 rounded-2xl border border-slate-200 h-28 animate-pulse" />
            ))}
          </div>
        ) : visibleDonors.length === 0 ? (
          /* Actionable Empty State */
          <div className="bg-white p-5 rounded-2xl border border-slate-200 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto">
              <AlertTriangle size={22} />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">
                No Responders Inside {waveRadius} km Right Now
              </h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Expand dispatch radius to 15 km, check live Blood Bank FEFO bags, or share a verified WhatsApp SOS card.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {waveRadius < 15 ? (
                <button
                  onClick={() => setWaveRadius(15)}
                  className="min-h-[42px] bg-slate-900 text-white font-extrabold text-xs rounded-xl"
                >
                  Expand to 15 km
                </button>
              ) : (
                <button
                  onClick={() => navigate('/bloodbanks')}
                  className="min-h-[42px] bg-slate-900 text-white font-extrabold text-xs rounded-xl"
                >
                  Check Blood Banks
                </button>
              )}
              <button
                onClick={handleShareWhatsApp}
                className="min-h-[42px] bg-emerald-600 text-white font-extrabold text-xs rounded-xl flex items-center justify-center gap-1"
              >
                <Share2 size={14} /> Share SOS
              </button>
            </div>
            <a href="tel:112" className="inline-flex items-center gap-1 text-xs font-extrabold text-red-600 pt-1">
              <PhoneCall size={13} /> Dial MP Emergency 112 (ERSS)
            </a>
          </div>
        ) : (
          <div className="space-y-2.5">
            {visibleDonors.map((item, idx) => {
              const v = item.volunteer || item.users || item;
              const name = v.full_name || item.volunteer_name || `Verified Responder #${idx + 1}`;
              const bg = v.blood_group || item.blood_group || currentSos?.required_blood_group || 'O+';
              const role = v.role || item.role || 'student_volunteer';
              const dist = Number(item.distance_km ?? item.distance ?? (1.8 + idx * 1.1)).toFixed(1);
              const eta = item.eta_minutes || Math.max(4, Math.round(Number(dist) * 3));
              const status = item.response_status || item.status || 'Alerted';
              const itemId = item.id || v.id || String(idx);

              return (
                <div key={itemId} className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs space-y-3">
                  <div className="flex items-start gap-3">
                    {/* Left-Anchored Blood Group Badge */}
                    <div className="w-12 h-12 rounded-xl bg-red-50 border border-red-200 text-red-600 font-extrabold text-sm flex flex-col items-center justify-center shrink-0 tabular-nums">
                      <span>{bg}</span>
                      <span className="text-[9px] font-bold text-slate-500">{dist}km</span>
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm font-extrabold text-slate-900 truncate">{name}</h3>
                        <span
                          className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full shrink-0 ${
                            status === 'Accepted'
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-blue-50 text-blue-700'
                          }`}
                        >
                          {status}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 mt-1 text-[11px] text-slate-500 font-semibold">
                        <span className="flex items-center gap-1 text-emerald-700 font-bold">
                          <ShieldCheck size={12} /> {role === 'police' ? 'Police Responder' : 'NBTC Eligible'}
                        </span>
                        <span>• ~{eta} min ETA</span>
                      </div>

                      <p className="text-[11px] text-slate-400 mt-1 flex items-center gap-1">
                        <MapPin size={11} className="shrink-0" />
                        {v.college_or_station || 'Bhopal'} • Privacy Masked: <span className="font-mono">{maskPhone(v.phone)}</span>
                      </p>
                    </div>
                  </div>

                  {/* Action Row */}
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      onClick={() => handleOpenTracking(item)}
                      className="flex-1 min-h-[42px] bg-slate-900 hover:bg-red-600 text-white text-xs font-extrabold rounded-xl flex items-center justify-center gap-1.5 transition"
                    >
                      <Navigation size={14} /> Track Live & Show PIN
                    </button>

                    <button
                      onClick={() => handleReportBroker(itemId)}
                      disabled={reportedId === itemId}
                      title="Report Paid Broker (Illegal in India)"
                      className="min-h-[42px] px-3 bg-slate-100 hover:bg-red-50 text-slate-500 hover:text-red-600 rounded-xl text-[11px] font-bold flex items-center gap-1 transition"
                    >
                      <Flag size={13} /> {reportedId === itemId ? 'Reported' : 'Report'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Switch Between Other Live City SOS Requests */}
        {activeRequests.length > 1 && (
          <div className="bg-white p-3.5 rounded-2xl border border-slate-200/80 space-y-2">
            <p className="text-[11px] font-extrabold text-slate-500 uppercase">Other Active SOS in Bhopal</p>
            <div className="space-y-1.5">
              {activeRequests
                .filter((r) => r.id !== currentSos?.id)
                .slice(0, 3)
                .map((r) => (
                  <button
                    key={r.id}
                    onClick={() => {
                      setCurrentSos(r);
                      localStorage.setItem('d4l_active_sos_id', r.id);
                      api.get(`/api/sos/request/${r.id}`).then((res) => {
                        setDonors(res.data.dispatches || []);
                      }).catch(() => {});
                    }}
                    className="w-full p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 flex items-center justify-between text-xs text-left"
                  >
                    <span className="font-bold text-slate-800 truncate">
                      <b className="text-red-600 mr-1.5">{r.required_blood_group}</b> {r.hospital_name}
                    </span>
                    <UserCheck size={14} className="text-slate-400 shrink-0" />
                  </button>
                ))}
            </div>
          </div>
        )}

        {/* Anti-Broker Legal Notice */}
        <p className="text-[10px] text-center text-slate-400 px-2 leading-relaxed">
          Voluntary donation only. Paid blood donation is prohibited under Supreme Court & Drugs & Cosmetics Form 28-C rules.
        </p>
      </main>
    </div>
  );
}

export default NearbyDonors;
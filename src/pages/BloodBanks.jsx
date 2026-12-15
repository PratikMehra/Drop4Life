import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Search, Building2, Navigation, PhoneCall, Clock,
  Lock, CheckCircle2, AlertTriangle, RefreshCw, Share2, ShieldCheck
} from 'lucide-react';
import api from '../services/api';
import { useLang, LanguageToggle } from '../context/LanguageContext';

const BLOOD_GROUPS = ['ALL', 'A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'];
const COMPONENTS = ['Whole Blood', 'PRBC', 'Platelets', 'Plasma'];

function getFreshnessInfo(isoDate) {
  if (!isoDate) return { label: 'Live Synced', stale: false };
  const diffHrs = Math.floor((Date.now() - new Date(isoDate).getTime()) / (1000 * 60 * 60));
  if (diffHrs <= 0) return { label: 'Updated just now', stale: false };
  if (diffHrs < 6) return { label: `Updated ${diffHrs}h ago`, stale: false };
  return { label: `Stale (${diffHrs}h ago — Call to confirm)`, stale: true };
}

function BloodBanks() {
  const navigate = useNavigate();
  const { lang } = useLang();

  const [banks, setBanks] = useState([]);
  const [query, setQuery] = useState('');
  const [selectedBg, setSelectedBg] = useState('ALL');
  const [selectedComp, setSelectedComp] = useState('Whole Blood');
  const [loading, setLoading] = useState(true);
  const [reservingId, setReservingId] = useState('');
  const [reservedInfo, setReservedInfo] = useState(null); // { bankName, barcode, expiresAt }
  const [errorMsg, setErrorMsg] = useState('');

  const loadBanks = async () => {
    setLoading(true);
    try {
      const res = await api.get('/api/bloodbanks');
      setBanks(res.data.blood_banks || []);
    } catch {
      setBanks([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBanks();
  }, []);

  const handleReserve15Min = async (bank, bg, comp) => {
    const key = `${bank.id}-${bg}`;
    setReservingId(key);
    setErrorMsg('');
    try {
      // Map 'Whole Blood' UI selection to 'PRBC' if needed for seeded FEFO bags
      const apiComp = comp === 'Whole Blood' ? 'PRBC' : comp;
      const res = await api.post('/api/bloodbanks/reserve', {
        bank_id: bank.id,
        blood_group: bg,
        component: apiComp,
        units: 1,
      });
      const bag = res.data.reserved_bags?.[0];
      setReservedInfo({
        bankName: bank.bank_name,
        bloodGroup: bg,
        component: apiComp,
        barcode: bag?.bag_barcode || 'FEFO-LOCKED',
        until: bag?.reserved_until ? new Date(bag.reserved_until).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '15 mins',
      });
    } catch (err) {
      setErrorMsg(
        err.response?.data?.detail ||
          `${bank.bank_name} mein abhi ${bg} (${comp}) ka serialized FEFO bag available nahi hai. Call karke ya SOS se donor dhundhein.`
      );
    } finally {
      setReservingId('');
    }
  };

  const handleShareWhatsApp = () => {
    const msg = encodeURIComponent(
      `URGENT BLOOD NEEDED via Drop4Life:\nBlood Group: ${selectedBg === 'ALL' ? 'Urgent' : selectedBg} (${selectedComp})\nCity: Bhopal, MP\nPlease help or share: https://drop4-life-jet.vercel.app/sos`
    );
    window.open(`https://wa.me/?text=${msg}`, '_blank');
  };

  const filteredBanks = banks.filter((b) => {
    const matchName =
      !query.trim() ||
      (b.bank_name || '').toLowerCase().includes(query.toLowerCase()) ||
      (b.address || '').toLowerCase().includes(query.toLowerCase());
    if (!matchName) return false;
    if (selectedBg === 'ALL') return true;
    const inv = (b.inventory || []).find(
      (i) =>
        i.blood_group === selectedBg &&
        (i.component === selectedComp || (selectedComp === 'PRBC' && i.component === 'Whole Blood'))
    );
    return inv && inv.units_available > 0;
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
              {lang === 'hi' ? 'लाइव ब्लड बैंक स्टॉक' : 'Live Blood Banks'}
            </h1>
            <p className="text-[11px] font-semibold text-slate-500">FEFO 15-Min Soft Reserve • Bhopal</p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <LanguageToggle className="px-2 py-1 text-[11px]" />
          <button onClick={loadBanks} className="p-2 rounded-full hover:bg-slate-100 text-slate-600">
            <RefreshCw size={16} className={loading ? 'animate-spin text-red-600' : ''} />
          </button>
        </div>
      </header>

      {/* Search + Component + Blood Group Filter Strip */}
      <div className="bg-white px-4 py-3 border-b border-slate-100 space-y-2.5">
        <div className="flex items-center bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 gap-2">
          <Search size={15} className="text-slate-400 shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={lang === 'hi' ? 'अस्पताल या ब्लड बैंक खोजें...' : 'Search AIIMS, Hamidia, Red Cross...'}
            className="flex-1 bg-transparent text-xs font-semibold text-slate-800 outline-none"
          />
        </div>

        <div className="bg-slate-100 p-1 rounded-xl grid grid-cols-4 gap-1">
          {COMPONENTS.map((c) => (
            <button
              key={c}
              onClick={() => setSelectedComp(c)}
              className={`py-1.5 rounded-lg text-[10px] font-extrabold transition ${
                selectedComp === c ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-0.5">
          {BLOOD_GROUPS.map((bg) => (
            <button
              key={bg}
              onClick={() => setSelectedBg(bg)}
              className={`min-h-[34px] px-3 rounded-xl text-xs font-extrabold border shrink-0 transition ${
                selectedBg === bg
                  ? 'bg-red-600 text-white border-red-600'
                  : 'bg-white text-slate-700 border-slate-200'
              }`}
            >
              {bg}
            </button>
          ))}
        </div>
      </div>

      {/* Main Feed */}
      <main className="flex-1 overflow-y-auto p-4 space-y-3 pb-10">
        {/* Active 15-Minute FEFO Reservation Confirmation Banner */}
        {reservedInfo && (
          <div className="bg-emerald-900 text-white p-4 rounded-2xl space-y-2 shadow-md">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold flex items-center gap-1.5 text-emerald-300">
                <Lock size={14} /> 15-Min Atomic Hold Active
              </span>
              <span className="text-[10px] font-bold bg-white/15 px-2 py-0.5 rounded-full tabular-nums">
                Until {reservedInfo.until}
              </span>
            </div>
            <p className="text-xs leading-relaxed">
              <b>{reservedInfo.bloodGroup} {reservedInfo.component}</b> reserved at <b>{reservedInfo.bankName}</b>.
            </p>
            <div className="bg-white/10 rounded-xl px-3 py-2 flex items-center justify-between text-[11px]">
              <span className="text-emerald-200">Counter Handshake Bag ID:</span>
              <span className="font-mono font-extrabold">{reservedInfo.barcode}</span>
            </div>
          </div>
        )}

        {errorMsg && (
          <div className="bg-amber-50 border border-amber-200 text-amber-900 p-3 rounded-xl text-xs font-semibold flex items-start gap-2">
            <AlertTriangle size={15} className="shrink-0 mt-0.5 text-amber-600" />
            <span>{errorMsg}</span>
          </div>
        )}

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-white p-4 rounded-2xl border border-slate-200 h-32 animate-pulse" />
            ))}
          </div>
        ) : filteredBanks.length === 0 ? (
          /* Actionable Empty State (Never a dead end!) */
          <div className="bg-white p-5 rounded-2xl border border-slate-200 text-center space-y-3 mt-2">
            <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto">
              <AlertTriangle size={22} />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">
                No Direct {selectedBg} {selectedComp} Stock Found
              </h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Don't panic — broadcast a 3-wave SOS to nearby verified donors, share a verified WhatsApp SOS card, or dial 112.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                onClick={() => navigate('/sos')}
                className="min-h-[42px] bg-red-600 text-white font-extrabold text-xs rounded-xl"
              >
                Broadcast Live SOS
              </button>
              <button
                onClick={handleShareWhatsApp}
                className="min-h-[42px] bg-emerald-600 text-white font-extrabold text-xs rounded-xl flex items-center justify-center gap-1.5"
              >
                <Share2 size={14} /> WhatsApp SOS
              </button>
            </div>
            <div className="flex justify-center gap-3 pt-1">
              <button onClick={() => setSelectedBg('ALL')} className="text-xs font-bold text-blue-600 underline">
                Show All Blood Groups
              </button>
              <a href="tel:112" className="text-xs font-bold text-red-600 underline">
                Dial 112 ERSS
              </a>
            </div>
          </div>
        ) : (
          filteredBanks.map((bank) => {
            const freshness = getFreshnessInfo(bank.last_stock_synced_at);
            const matchedInv = (bank.inventory || []).filter(
              (i) =>
                (selectedBg === 'ALL' || i.blood_group === selectedBg) &&
                (i.component === selectedComp || (selectedComp === 'PRBC' && i.component === 'Whole Blood'))
            );

            const reserveBg = selectedBg === 'ALL' ? matchedInv[0]?.blood_group || 'O-' : selectedBg;

            return (
              <div key={bank.id} className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs space-y-3">
                {/* Bank Top Row */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-red-50 text-red-600 flex items-center justify-center shrink-0">
                      <Building2 size={18} />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-extrabold text-slate-900 truncate">{bank.bank_name}</h3>
                      <p className="text-[11px] text-slate-500 truncate">{bank.address || 'Bhopal, Madhya Pradesh'}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <span
                          className={`text-[10px] font-bold flex items-center gap-1 ${
                            freshness.stale ? 'text-amber-600' : 'text-emerald-700'
                          }`}
                        >
                          <Clock size={11} /> {freshness.label}
                        </span>
                        <span className="text-[10px] font-bold text-slate-400">• UHI / e-RaktKosh</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Left-Anchored Stock Pills (Color-Coded Health Dots) */}
                <div className="flex flex-wrap gap-1.5">
                  {matchedInv.slice(0, 8).map((item, idx) => {
                    const u = item.units_available || 0;
                    const dot = u >= 6 ? 'bg-emerald-500' : u >= 2 ? 'bg-amber-500' : 'bg-red-500';
                    return (
                      <div
                        key={idx}
                        className="px-2.5 py-1.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center gap-1.5 text-xs"
                      >
                        <span className={`w-2 h-2 rounded-full ${dot}`} />
                        <span className="font-extrabold text-slate-900">{item.blood_group}</span>
                        <span className="font-bold text-slate-500 tabular-nums">{u}u</span>
                      </div>
                    );
                  })}
                </div>

                {/* Action Footer: 15-Min Reserve + Navigate + Call */}
                <div className="grid grid-cols-12 gap-2 pt-1">
                  <button
                    disabled={reservingId === `${bank.id}-${reserveBg}`}
                    onClick={() => handleReserve15Min(bank, reserveBg, selectedComp)}
                    className="col-span-6 min-h-[42px] bg-slate-900 hover:bg-red-600 text-white text-xs font-extrabold rounded-xl flex items-center justify-center gap-1.5 transition disabled:opacity-50"
                  >
                    <Lock size={13} />
                    {reservingId === `${bank.id}-${reserveBg}` ? 'Locking...' : `Reserve ${reserveBg} (15m)`}
                  </button>

                  <a
                    href={`https://www.google.com/maps/dir/?api=1&destination=${bank.lat},${bank.lng}`}
                    target="_blank"
                    rel="noreferrer"
                    className="col-span-3 min-h-[42px] bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-extrabold rounded-xl flex items-center justify-center gap-1"
                  >
                    <Navigation size={13} /> Map
                  </a>

                  <a
                    href={`tel:${bank.contact_number || '104'}`}
                    className="col-span-3 min-h-[42px] bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-extrabold rounded-xl flex items-center justify-center gap-1"
                  >
                    <PhoneCall size={13} /> Call
                  </a>
                </div>
              </div>
            );
          })
        )}

        {/* Mandatory Clinical Crossmatch & UHI Attribution Footer */}
        <div className="bg-slate-100 rounded-xl p-3 text-[10px] text-slate-500 flex items-start gap-2 leading-relaxed">
          <ShieldCheck size={14} className="text-slate-600 shrink-0 mt-0.5" />
          <span>
            Licensed Blood Centre crossmatch required before transfusion. Stock availability aligned with ABDM UHI / e-RaktKosh discovery standards.
          </span>
        </div>
      </main>
    </div>
  );
}

export default BloodBanks;
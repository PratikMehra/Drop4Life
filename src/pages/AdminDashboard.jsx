import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Building2, Plus, Minus, TrendingUp, AlertTriangle,
  RefreshCw, ShieldCheck, Package, AlertCircle, MapPin, Clock,
  KeyRound, CheckCircle2, Radio, Layers, Lock, ShieldAlert, LogIn
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useLang, LanguageToggle } from '../context/LanguageContext';
import AdminRoleApprovals from '../components/AdminRoleApprovals';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'];
const COMPONENTS = ['Whole Blood', 'Platelets', 'Plasma'];

function hoursUntil(isoDate) {
  if (!isoDate) return null;
  const diffMs = new Date(isoDate).getTime() - Date.now();
  return Math.round(diffMs / (1000 * 60 * 60));
}

function AdminDashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { t } = useLang();

  const isAdmin = user?.role === 'blood_bank_admin';

  const [banks, setBanks] = useState([]);
  const [selectedBankId, setSelectedBankId] = useState('');
  const [selectedComp, setSelectedComp] = useState('Whole Blood');
  const [fefoUnits, setFefoUnits] = useState([]);
  const [activeSOS, setActiveSOS] = useState([]);
  const [selectedSos, setSelectedSos] = useState(null);
  const [triageFilter, setTriageFilter] = useState('all'); // all | unverified | verified
  const [rightTab, setRightTab] = useState('fefo'); // fefo | stock | ml

  const [mlBg, setMlBg] = useState('O+');
  const [mlComp, setMlComp] = useState('Platelets');
  const [forecast, setForecast] = useState(null);

  const [loading, setLoading] = useState(true);
  const [mlLoading, setMlLoading] = useState(false);
  const [updatingKey, setUpdatingKey] = useState('');
  const [reservingKey, setReservingKey] = useState('');
  const [pinInput, setPinInput] = useState('');
  const [toast, setToast] = useState(null);

  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const layerGroupRef = useRef(null);

  const showToast = useCallback((msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  }, []);

  const loadFefoUnits = useCallback(async (bankId) => {
    if (!bankId) return;
    try {
      const res = await api.get(`/api/bloodbanks/units/${bankId}`);
      setFefoUnits(res.data.units || []);
    } catch {
      setFefoUnits([]);
    }
  }, []);

  const loadBaseData = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    try {
      const [bankRes, sosRes] = await Promise.all([
        api.get('/api/bloodbanks'),
        api.get('/api/sos/active'),
      ]);
      const bankList = bankRes.data.blood_banks || [];
      setBanks(bankList);

      const targetBankId = selectedBankId || bankList[0]?.id || '';
      if (!selectedBankId && targetBankId) setSelectedBankId(targetBankId);
      if (targetBankId) await loadFefoUnits(targetBankId);

      const sosList = sosRes.data.requests || [];
      setActiveSOS(sosList);
      setSelectedSos((prev) => prev || sosList[0] || null);
    } catch {
      showToast('Backend se data sync nahi ho paya.', 'error');
    } finally {
      setLoading(false);
    }
  }, [isAdmin, selectedBankId, loadFefoUnits, showToast]);

  const loadMLForecast = useCallback(async (bg = mlBg, comp = mlComp) => {
    if (!isAdmin) return;
    setMlLoading(true);
    try {
      const res = await api.get('/api/ml/predict-shortage', {
        params: { blood_group: bg, component: comp, days: 14 },
      });
      setForecast(res.data.forecast);
    } catch {
      setForecast(null);
    } finally {
      setMlLoading(false);
    }
  }, [isAdmin, mlBg, mlComp]);

  useEffect(() => {
    if (!isAdmin) return;
    loadBaseData();
    loadMLForecast();
  }, [isAdmin]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (isAdmin && selectedBankId) {
      loadFefoUnits(selectedBankId);
    }
  }, [isAdmin, selectedBankId, loadFefoUnits]);

  const selectedBank = banks.find((b) => b.id === selectedBankId) || banks[0];

  // --- Initialize & Update Free Leaflet Tactical Map with 3km / 8km / 15km Rings ---
  useEffect(() => {
    if (!isAdmin) return;
    const L = window.L;
    if (!L || !mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      mapInstanceRef.current = L.map(mapContainerRef.current, {
        center: [23.2599, 77.4126], // Bhopal Center
        zoom: 12,
        zoomControl: true,
      });
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 18,
      }).addTo(mapInstanceRef.current);
      layerGroupRef.current = L.layerGroup().addTo(mapInstanceRef.current);
    }

    const map = mapInstanceRef.current;
    const group = layerGroupRef.current;
    group.clearLayers();

    const focusLat = Number(selectedSos?.lat || selectedBank?.lat || 23.2599);
    const focusLng = Number(selectedSos?.lng || selectedBank?.lng || 77.4126);

    // 3-Wave Concentric Dispatch Rings (3km, 8km, 15km)
    [
      { radius: 15000, color: '#64748b', fillOpacity: 0.03, dashArray: '6, 8' },
      { radius: 8000, color: '#d97706', fillOpacity: 0.05, dashArray: '6, 6' },
      { radius: 3000, color: '#dc2626', fillOpacity: 0.09, dashArray: '4, 4' },
    ].forEach((ring) => {
      L.circle([focusLat, focusLng], {
        radius: ring.radius,
        color: ring.color,
        weight: 1.5,
        dashArray: ring.dashArray,
        fillColor: ring.color,
        fillOpacity: ring.fillOpacity,
      }).addTo(group);
    });

    // Blood Bank Hub Markers
    banks.forEach((b) => {
      if (!b.lat || !b.lng) return;
      const isActive = b.id === selectedBank?.id;
      L.circleMarker([Number(b.lat), Number(b.lng)], {
        radius: isActive ? 9 : 7,
        color: '#ffffff',
        weight: 2,
        fillColor: isActive ? '#2563eb' : '#0f172a',
        fillOpacity: 1,
      })
        .bindPopup(`<b>${b.bank_name}</b><br/>${b.eraktkosh_code || 'Licensed Blood Centre'}`)
        .addTo(group);
    });

    // Active SOS Markers
    activeSOS.forEach((req) => {
      const lat = Number(req.lat || 23.2156);
      const lng = Number(req.lng || 77.4565);
      const isSelected = selectedSos?.id === req.id;
      L.circleMarker([lat, lng], {
        radius: isSelected ? 11 : 8,
        color: '#ffffff',
        weight: 2.5,
        fillColor: '#dc2626',
        fillOpacity: 0.95,
      })
        .bindPopup(
          `<b>SOS: ${req.required_blood_group} (${req.units_needed}u ${req.component})</b><br/>${req.hospital_name}`
        )
        .on('click', () => setSelectedSos(req))
        .addTo(group);
    });

    map.flyTo([focusLat, focusLng], 12, { duration: 0.6 });
  }, [isAdmin, banks, activeSOS, selectedBank, selectedSos]);

  useEffect(() => {
    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // --- Strict RBAC Guard Screen for Non-Admin / Logged-Out Users ---
  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-3xl border border-slate-200 shadow-sm p-8 text-center space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mx-auto">
            <ShieldAlert size={32} />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-xl font-extrabold text-slate-900">Admin Access Required</h1>
            <p className="text-xs text-slate-500 leading-relaxed">
              Blood Bank Command Center sirf verified <b>Blood Bank Admin</b> accounts ke liye restricted hai.
              {user ? ` Aap abhi "${user.role}" account se logged in hain.` : ' Kripya apne admin account se login karein.'}
            </p>
          </div>
          <div className="flex gap-2.5 pt-2">
            <button
              onClick={() => navigate('/home')}
              className="flex-1 min-h-[44px] bg-slate-100 hover:bg-slate-200 text-slate-800 font-extrabold text-xs rounded-xl flex items-center justify-center gap-1.5 transition cursor-pointer"
            >
              <ArrowLeft size={15} /> Go Home
            </button>
            <button
              onClick={() => navigate('/login')}
              className="flex-1 min-h-[44px] bg-red-600 hover:bg-red-700 text-white font-extrabold text-xs rounded-xl flex items-center justify-center gap-1.5 transition cursor-pointer"
            >
              <LogIn size={15} /> Admin Login
            </button>
          </div>
        </div>
      </div>
    );
  }

  const getUnits = (bg, comp) => {
    const found = (selectedBank?.inventory || []).find(
      (i) => i.blood_group === bg && i.component === comp
    );
    return found ? found.units_available : 0;
  };

  // Optimistic UI +/- Stock Adjustment with Rollback
  const handleAdjustStock = async (bg, comp, delta) => {
    if (!selectedBank) return;
    const current = getUnits(bg, comp);
    const nextUnits = Math.max(0, current + delta);
    const key = `${bg}-${comp}`;
    setUpdatingKey(key);

    const previousBanks = banks;
    setBanks((prev) =>
      prev.map((b) => {
        if (b.id !== selectedBank.id) return b;
        const exists = (b.inventory || []).some((i) => i.blood_group === bg && i.component === comp);
        const updatedInv = exists
          ? b.inventory.map((i) =>
              i.blood_group === bg && i.component === comp ? { ...i, units_available: nextUnits } : i
            )
          : [...(b.inventory || []), { blood_group: bg, component: comp, units_available: nextUnits }];
        return { ...b, inventory: updatedInv };
      })
    );

    try {
      await api.patch('/api/bloodbanks/inventory', {
        bank_id: selectedBank.id,
        blood_group: bg,
        component: comp,
        units_available: nextUnits,
      });
    } catch (err) {
      setBanks(previousBanks);
      showToast(err.response?.data?.detail || 'Stock update sync fail hua — rollback kar diya.', 'error');
    } finally {
      setUpdatingKey('');
    }
  };

  // 1-Click Hospital Desk Verification
  const handleDeskVerify = async (requestId) => {
    try {
      await api.patch(`/api/clinical/desk-verify/${requestId}`, {
        verification_tier: 'HOSPITAL_VERIFIED',
      });
      showToast('SOS Request Hospital Desk se verify ho gaya!');
      await loadBaseData();
    } catch (err) {
      showToast(err.response?.data?.detail || 'Desk verification fail hua.', 'error');
    }
  };

  // 4-Digit Arrival Handshake PIN Verification
  const handleVerifyPin = async (e) => {
    e.preventDefault();
    if (!selectedSos || pinInput.trim().length !== 4) return;
    try {
      const res = await api.post('/api/clinical/verify-arrival-pin', {
        request_id: selectedSos.id,
        pin: pinInput.trim(),
        bank_id: selectedBank?.id,
      });
      showToast(res.data.message || 'Arrival PIN Verified!');
      setPinInput('');
      await loadBaseData();
    } catch (err) {
      showToast(err.response?.data?.detail || 'Invalid 4-digit PIN.', 'error');
    }
  };

  // 15-Minute Atomic FEFO Soft Reserve
  const handleReserveBag = async (unit) => {
    setReservingKey(unit.id);
    try {
      const res = await api.post('/api/bloodbanks/reserve', {
        bank_id: unit.bank_id,
        blood_group: unit.blood_group,
        component: unit.component,
        units: 1,
        request_id: selectedSos?.id || null,
      });
      const heldBag = res.data.reserved_bags?.[0]?.bag_barcode || unit.bag_barcode;
      showToast(`15-Min Atomic Hold Locked: ${heldBag}`);
      await loadFefoUnits(selectedBankId);
    } catch (err) {
      showToast(err.response?.data?.detail || 'Bag reserve nahi ho paya.', 'error');
    } finally {
      setReservingKey('');
    }
  };

  // Live KPI Metrics
  const allInventory = banks.flatMap((b) => b.inventory || []);
  const totalCityUnits = allInventory.reduce((sum, i) => sum + (i.units_available || 0), 0);
  const lowStockCount = allInventory.filter((i) => (i.units_available || 0) <= 3).length;
  const expiringSoonCount = fefoUnits.filter((u) => {
    const hrs = hoursUntil(u.expires_at);
    return hrs !== null && hrs <= 48;
  }).length;

  const filteredSOS = activeSOS.filter((req) => {
    if (triageFilter === 'verified') return req.is_ai_verified || req.verification_tier === 'HOSPITAL_VERIFIED';
    if (triageFilter === 'unverified') return !req.is_ai_verified && req.verification_tier !== 'HOSPITAL_VERIFIED';
    return true;
  });

  const maxPred = Math.max(1, ...(forecast?.daily_forecast || []).map((d) => d.predicted_units));

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Top Operations Header Bar */}
      <header className="bg-white border-b border-slate-200 px-4 lg:px-6 py-3 sticky top-0 z-30">
        <div className="max-w-[1600px] mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate('/home')}
              className="min-h-[40px] px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
            >
              <ArrowLeft size={16} />
              <span className="hidden sm:inline">{t('backHome')}</span>
            </button>
            <div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-red-600 sos-halo shrink-0" />
                <h1 className="text-base lg:text-lg font-extrabold text-slate-900 leading-tight">
                  {t('commandCenter')}
                </h1>
              </div>
              <p className="text-[11px] font-medium text-slate-500">{t('liveOps')}</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5">
              <Building2 size={14} className="text-red-600 shrink-0" />
              <select
                value={selectedBankId}
                onChange={(e) => setSelectedBankId(e.target.value)}
                className="bg-transparent text-xs font-bold text-slate-800 outline-none max-w-[190px]"
              >
                {banks.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.bank_name}
                  </option>
                ))}
              </select>
            </div>

            <LanguageToggle />

            <button
              onClick={() => {
                loadBaseData();
                loadMLForecast();
              }}
              className="min-h-[38px] min-w-[38px] rounded-xl bg-slate-900 hover:bg-slate-800 text-white flex items-center justify-center transition cursor-pointer"
              title="Refresh Live Feed"
            >
              <RefreshCw size={15} className={loading || mlLoading ? 'animate-spin' : ''} />
            </button>
          </div>
        </div>
      </header>

      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl shadow-lg text-xs font-bold text-white flex items-center gap-2 ${
            toast.type === 'error' ? 'bg-red-600' : 'bg-slate-900'
          }`}
        >
          {toast.type === 'error' ? <AlertTriangle size={15} /> : <CheckCircle2 size={15} className="text-green-400" />}
          {toast.msg}
        </div>
      )}

      {/* Main Content Wrapper */}
      <div className="max-w-[1600px] w-full mx-auto p-4 lg:p-5 space-y-4 flex-1 flex flex-col">
        {/* 4-Card Live Operations KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="bg-white p-3.5 rounded-2xl border border-slate-200/80 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-bold text-slate-500">{t('cityUnits')}</p>
              <p className="text-2xl font-extrabold text-slate-900 tabular-nums mt-0.5">{totalCityUnits}</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <Package size={19} />
            </div>
          </div>

          <div className="bg-white p-3.5 rounded-2xl border border-slate-200/80 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-bold text-slate-500">{t('criticalBins')}</p>
              <p className="text-2xl font-extrabold text-amber-600 tabular-nums mt-0.5">{lowStockCount}</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <AlertTriangle size={19} />
            </div>
          </div>

          <div className="bg-white p-3.5 rounded-2xl border border-slate-200/80 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-bold text-slate-500">{t('expiringSoon')}</p>
              <p className="text-2xl font-extrabold text-orange-600 tabular-nums mt-0.5">{expiringSoonCount}</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center">
              <Clock size={19} />
            </div>
          </div>

          <div className="bg-white p-3.5 rounded-2xl border border-red-200/80 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-bold text-red-600">{t('activeSos')}</p>
              <p className="text-2xl font-extrabold text-red-600 tabular-nums mt-0.5">{activeSOS.length}</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-red-50 text-red-600 flex items-center justify-center">
              <AlertCircle size={19} />
            </div>
          </div>
        </div>

        {/* Pending Volunteer / Police Role Approval Queue (auto-hides when empty) */}
        <AdminRoleApprovals onToast={showToast} />

        {/* 3-Pane Desktop Command Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 flex-1">
          {/* LEFT PANE (3 cols): Live SOS Triage Queue + Desk Verification + PIN Check-In */}
          <section className="lg:col-span-3 bg-white rounded-2xl border border-slate-200/80 flex flex-col overflow-hidden">
            <div className="p-3.5 border-b border-slate-100 space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
                  <Radio size={14} className="text-red-600" />
                  {t('triageQueue')}
                </h2>
                <span className="text-[11px] font-bold bg-red-50 text-red-600 px-2 py-0.5 rounded-full tabular-nums">
                  {filteredSOS.length}
                </span>
              </div>

              <div className="bg-slate-100 p-1 rounded-xl grid grid-cols-3 gap-1">
                {[
                  { id: 'all', label: t('all') },
                  { id: 'unverified', label: t('needsVerify') },
                  { id: 'verified', label: t('verified') },
                ].map((f) => (
                  <button
                    key={f.id}
                    onClick={() => setTriageFilter(f.id)}
                    className={`py-1.5 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                      triageFilter === f.id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-2.5 max-h-[430px] lg:max-h-[470px]">
              {filteredSOS.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-400">{t('noActiveSos')}</div>
              ) : (
                filteredSOS.map((req) => {
                  const isSel = selectedSos?.id === req.id;
                  const verified = req.is_ai_verified || req.verification_tier === 'HOSPITAL_VERIFIED';

                  return (
                    <div
                      key={req.id}
                      onClick={() => setSelectedSos(req)}
                      className={`p-3 rounded-xl border transition cursor-pointer space-y-2 ${
                        isSel
                          ? 'bg-red-50/50 border-red-400 ring-1 ring-red-200'
                          : 'bg-slate-50/70 border-slate-200/70 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        <div className="w-11 h-11 rounded-xl bg-white border border-red-200 text-red-600 font-extrabold text-sm flex items-center justify-center shrink-0 tabular-nums">
                          {req.required_blood_group}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-[10px] font-extrabold bg-red-600 text-white px-2 py-0.5 rounded-full">
                              {req.urgency} • {req.units_needed}u
                            </span>
                            <span className="text-[10px] font-bold text-slate-500">{req.component}</span>
                          </div>
                          <p className="text-xs font-bold text-slate-900 truncate mt-1 flex items-center gap-1">
                            <MapPin size={11} className="text-red-500 shrink-0" />
                            {req.hospital_name}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-1 border-t border-slate-200/60">
                        {verified ? (
                          <span className="text-[10px] font-bold text-green-700 flex items-center gap-1">
                            <ShieldCheck size={12} /> {t('deskVerified')}
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeskVerify(req.id);
                            }}
                            className="text-[10px] font-extrabold bg-slate-900 hover:bg-slate-800 text-white px-2.5 py-1 rounded-lg transition cursor-pointer"
                          >
                            {t('verifyAtDesk')}
                          </button>
                        )}
                        <span className="text-[10px] font-bold text-slate-400">{req.status}</span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Bottom 4-Digit Arrival Handshake PIN Desk Verifier */}
            <form onSubmit={handleVerifyPin} className="p-3.5 bg-slate-900 text-white space-y-2 border-t border-slate-800">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-extrabold flex items-center gap-1.5">
                  <KeyRound size={13} className="text-amber-400" />
                  {t('pinTitle')}
                </span>
                {selectedSos && (
                  <span className="text-[10px] font-bold text-slate-400">
                    {selectedSos.required_blood_group} • {selectedSos.hospital_name?.slice(0, 14)}
                  </span>
                )}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  maxLength={4}
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ''))}
                  placeholder={t('pinPlaceholder')}
                  className="flex-1 bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs font-bold tracking-widest text-white placeholder-slate-400 outline-none focus:border-amber-400 tabular-nums"
                />
                <button
                  type="submit"
                  disabled={!selectedSos || pinInput.length !== 4}
                  className="bg-red-600 hover:bg-red-700 disabled:opacity-40 text-white text-xs font-extrabold px-3.5 py-2 rounded-xl transition cursor-pointer"
                >
                  {t('verifyPin')}
                </button>
              </div>
            </form>
          </section>

          {/* CENTER PANE (5 cols): Live Bhopal Tactical Dispatch Map */}
          <section className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 flex flex-col overflow-hidden min-h-[420px]">
            <div className="px-4 py-3 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
                  <Layers size={14} className="text-blue-600" />
                  {t('tacticalMap')}
                </h2>
                <p className="text-[10px] font-semibold text-slate-500">{t('waveLegend')}</p>
              </div>

              <div className="flex items-center gap-3 text-[10px] font-bold text-slate-600">
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-red-600" /> SOS
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-blue-600" /> Hub
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full border border-dashed border-amber-600 bg-amber-100" /> 3/8/15km
                </span>
              </div>
            </div>

            <div ref={mapContainerRef} className="flex-1 w-full min-h-[360px] z-10" />

            <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-600">
              <span className="font-semibold truncate">
                {selectedSos
                  ? `Focused SOS: ${selectedSos.required_blood_group} at ${selectedSos.hospital_name}`
                  : `Hub: ${selectedBank?.bank_name || 'Bhopal Network'}`}
              </span>
              <span className="text-[10px] font-bold text-slate-400 shrink-0">OSM + PostGIS ₹0</span>
            </div>
          </section>

          {/* RIGHT PANE (4 cols): FEFO Bag Expiry + Optimistic Stock +/- + 14-Day ML Forecast */}
          <section className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/80 flex flex-col overflow-hidden">
            <div className="p-3 border-b border-slate-100">
              <div className="bg-slate-100 p-1 rounded-xl grid grid-cols-3 gap-1">
                <button
                  onClick={() => setRightTab('fefo')}
                  className={`py-2 rounded-lg text-[11px] font-extrabold transition cursor-pointer ${
                    rightTab === 'fefo' ? 'bg-white text-red-600 shadow-xs' : 'text-slate-500'
                  }`}
                >
                  {t('fefoBags')}
                </button>
                <button
                  onClick={() => setRightTab('stock')}
                  className={`py-2 rounded-lg text-[11px] font-extrabold transition cursor-pointer ${
                    rightTab === 'stock' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
                  }`}
                >
                  {t('quickStock')}
                </button>
                <button
                  onClick={() => setRightTab('ml')}
                  className={`py-2 rounded-lg text-[11px] font-extrabold flex items-center justify-center gap-1 transition cursor-pointer ${
                    rightTab === 'ml' ? 'bg-white text-purple-600 shadow-xs' : 'text-slate-500'
                  }`}
                >
                  <TrendingUp size={12} /> {t('mlForecast')}
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3.5 max-h-[540px]">
              {rightTab === 'fefo' ? (
                <div className="space-y-2.5">
                  {fefoUnits.length === 0 ? (
                    <div className="p-6 text-center text-xs text-slate-400 bg-slate-50 rounded-xl border border-slate-100">
                      {t('noFefoBags')}
                    </div>
                  ) : (
                    fefoUnits.map((unit) => {
                      const hrs = hoursUntil(unit.expires_at);
                      const isCriticalExpiry = hrs !== null && hrs <= 48;
                      const isReserved = unit.unit_status === 'SOFT_RESERVED';

                      return (
                        <div
                          key={unit.id}
                          className={`p-3 rounded-xl border flex items-center justify-between gap-2.5 ${
                            isReserved
                              ? 'bg-amber-50/70 border-amber-200'
                              : isCriticalExpiry
                              ? 'bg-red-50/60 border-red-200'
                              : 'bg-slate-50 border-slate-200/80'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 font-extrabold text-red-600 text-xs flex items-center justify-center shrink-0">
                              {unit.blood_group}
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-extrabold text-slate-900 truncate">
                                {unit.component} • <span className="font-mono text-[10px] text-slate-500">{unit.bag_barcode}</span>
                              </p>
                              <div className="flex items-center gap-2 mt-0.5 text-[10px] font-bold">
                                <span className={`tabular-nums flex items-center gap-0.5 ${isCriticalExpiry ? 'text-red-600' : 'text-emerald-700'}`}>
                                  <Clock size={11} />
                                  {hrs !== null ? (hrs > 48 ? `${Math.round(hrs / 24)}d left` : `${hrs}h left`) : 'Valid'}
                                </span>
                                <span className="text-slate-400">• {unit.bag_type}</span>
                              </div>
                            </div>
                          </div>

                          {isReserved ? (
                            <span className="text-[10px] font-extrabold bg-amber-100 text-amber-800 px-2.5 py-1.5 rounded-lg flex items-center gap-1 shrink-0">
                              <Lock size={11} /> Held 15m
                            </span>
                          ) : (
                            <button
                              disabled={reservingKey === unit.id}
                              onClick={() => handleReserveBag(unit)}
                              className="text-[10px] font-extrabold bg-slate-900 hover:bg-red-600 text-white px-2.5 py-1.5 rounded-lg transition shrink-0 disabled:opacity-40 cursor-pointer"
                            >
                              {reservingKey === unit.id ? '...' : t('reserve15m')}
                            </button>
                          )}
                        </div>
                      );
                    })
                  )}

                  <p className="text-[10px] text-slate-400 pt-1 leading-relaxed">
                    {t('crossmatchNote')}
                  </p>
                </div>
              ) : rightTab === 'stock' ? (
                <div className="space-y-3">
                  <div className="bg-slate-100 p-1 rounded-xl grid grid-cols-3 gap-1">
                    {COMPONENTS.map((comp) => (
                      <button
                        key={comp}
                        onClick={() => setSelectedComp(comp)}
                        className={`py-1.5 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                          selectedComp === comp ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
                        }`}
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
                      const statusDot =
                        units <= 1 ? 'bg-red-500' : units <= 5 ? 'bg-amber-500' : 'bg-emerald-500';

                      return (
                        <div
                          key={key}
                          className="p-3 rounded-xl border border-slate-200/80 bg-slate-50/70 flex items-center justify-between"
                        >
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className={`w-2 h-2 rounded-full ${statusDot}`} />
                              <span className="font-extrabold text-slate-900 text-sm">{bg}</span>
                            </div>
                            <span className="text-[11px] font-bold text-slate-500 tabular-nums mt-0.5 block">
                              {units} units
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <button
                              disabled={busy || units === 0}
                              onClick={() => handleAdjustStock(bg, selectedComp, -1)}
                              className="w-8 h-8 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-700 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                            >
                              <Minus size={14} />
                            </button>
                            <button
                              disabled={busy}
                              onClick={() => handleAdjustStock(bg, selectedComp, 1)}
                              className="w-8 h-8 rounded-lg bg-red-600 text-white flex items-center justify-center hover:bg-red-700 disabled:opacity-40 cursor-pointer"
                            >
                              <Plus size={14} />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="space-y-3.5">
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={mlBg}
                      onChange={(e) => {
                        setMlBg(e.target.value);
                        loadMLForecast(e.target.value, mlComp);
                      }}
                      className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-extrabold text-red-600 outline-none"
                    >
                      {BLOOD_GROUPS.map((g) => (
                        <option key={g} value={g}>{g}</option>
                      ))}
                    </select>
                    <select
                      value={mlComp}
                      onChange={(e) => {
                        setMlComp(e.target.value);
                        loadMLForecast(mlBg, e.target.value);
                      }}
                      className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 outline-none"
                    >
                      {COMPONENTS.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>

                  {mlLoading ? (
                    <div className="h-40 rounded-xl bg-slate-100 animate-pulse" />
                  ) : forecast && (
                    <>
                      <div className="bg-slate-900 text-white p-3.5 rounded-xl space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-extrabold text-purple-300 flex items-center gap-1.5">
                            <TrendingUp size={13} /> 14-Day Clinical Demand Advisory
                          </span>
                          <span className="text-[10px] font-bold bg-white/10 px-2 py-0.5 rounded-full">
                            ML Engine
                          </span>
                        </div>
                        <p className="text-xs text-slate-200 leading-relaxed">{forecast.advisory}</p>
                        <div className="flex gap-4 pt-1 text-[11px] font-bold tabular-nums">
                          <span>Stock: <b className="text-emerald-400">{forecast.current_city_stock}u</b></span>
                          <span>14d Need: <b className="text-red-400">{forecast.total_predicted_demand}u</b></span>
                        </div>
                      </div>

                      <div className="flex items-end justify-between gap-1 h-36 bg-slate-50 p-3 rounded-xl border border-slate-100">
                        {forecast.daily_forecast.map((day) => {
                          const heightPct = Math.max(14, Math.round((day.predicted_units / maxPred) * 100));
                          return (
                            <div key={day.iso_date} className="flex-1 flex flex-col items-center h-full justify-end">
                              <span className="text-[9px] font-extrabold text-slate-600 tabular-nums mb-1">
                                {day.predicted_units}
                              </span>
                              <div
                                style={{ height: `${heightPct}%` }}
                                className={`w-full rounded-t-md ${day.is_weekend ? 'bg-red-500' : 'bg-purple-600'}`}
                                title={`${day.date}: ${day.predicted_units} units`}
                              />
                              <span className="text-[8px] font-semibold text-slate-400 mt-1">
                                {day.date.split(' ')[0]}
                              </span>
                            </div>
                          );
                        })}
                      </div>

                      {forecast.heatmap && (
                        <div className="grid grid-cols-2 gap-2">
                          {forecast.heatmap.map((cell) => {
                            const styles =
                              cell.risk_level === 'CRITICAL'
                                ? 'bg-red-50 border-red-200 text-red-900'
                                : cell.risk_level === 'WARNING'
                                ? 'bg-amber-50 border-amber-200 text-amber-900'
                                : 'bg-emerald-50 border-emerald-200 text-emerald-900';

                            return (
                              <div key={cell.blood_group} className={`p-2.5 rounded-xl border text-xs ${styles}`}>
                                <div className="flex justify-between items-center font-extrabold">
                                  <span>{cell.blood_group}</span>
                                  <span className="text-[9px] px-1.5 py-0.5 rounded bg-white/80">{cell.risk_level}</span>
                                </div>
                                <p className="text-[10px] mt-1 tabular-nums">
                                  Stock: <b>{cell.current_stock}u</b> • 7d: <b>{cell.predicted_7d_demand}u</b>
                                </p>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

export default AdminDashboard;
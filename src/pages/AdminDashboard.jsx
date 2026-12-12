import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Building2, Plus, Minus, TrendingUp, AlertTriangle,
  Activity, RefreshCw, ShieldCheck, Package, AlertCircle, MapPin
} from 'lucide-react';
import api from '../services/api';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'];
const COMPONENTS = ['Whole Blood', 'Platelets', 'Plasma'];

function AdminDashboard() {
  const navigate = useNavigate();
  const [tab, setTab] = useState('inventory');
  const [banks, setBanks] = useState([]);
  const [selectedBankId, setSelectedBankId] = useState('');
  const [selectedComp, setSelectedComp] = useState('Whole Blood');
  const [activeSOS, setActiveSOS] = useState([]);
  const [updatingKey, setUpdatingKey] = useState('');

  const [mlBg, setMlBg] = useState('O+');
  const [mlComp, setMlComp] = useState('Platelets');
  const [forecast, setForecast] = useState(null);
  const [loading, setLoading] = useState(true);
  const [mlLoading, setMlLoading] = useState(false);

  const loadBaseData = async () => {
    setLoading(true);
    try {
      const [bankRes, sosRes] = await Promise.all([
        api.get('/api/bloodbanks'),
        api.get('/api/sos/active'),
      ]);
      const bankList = bankRes.data.blood_banks || [];
      setBanks(bankList);
      if (!selectedBankId && bankList.length > 0) {
        setSelectedBankId(bankList[0].id);
      }
      setActiveSOS(sosRes.data.requests || []);
    } catch {
      // Silent fallback
    } finally {
      setLoading(false);
    }
  };

  const loadMLForecast = async (bg = mlBg, comp = mlComp) => {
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
  };

  useEffect(() => {
    loadBaseData();
    loadMLForecast();
  }, []);

  const selectedBank = banks.find((b) => b.id === selectedBankId) || banks[0];

  const getUnits = (bg, comp) => {
    const found = (selectedBank?.inventory || []).find(
      (i) => i.blood_group === bg && i.component === comp
    );
    return found ? found.units_available : 0;
  };

  const handleAdjustStock = async (bg, comp, delta) => {
    if (!selectedBank) return;
    const current = getUnits(bg, comp);
    const nextUnits = Math.max(0, current + delta);
    const key = `${bg}-${comp}`;
    setUpdatingKey(key);

    try {
      await api.patch('/api/bloodbanks/inventory', {
        bank_id: selectedBank.id,
        blood_group: bg,
        component: comp,
        units_available: nextUnits,
      });
      await loadBaseData();
    } catch {
      alert('Stock update fail hua.');
    } finally {
      setUpdatingKey('');
    }
  };

  // KPI calculations
  const allInventory = banks.flatMap((b) => b.inventory || []);
  const totalCityUnits = allInventory.reduce((sum, i) => sum + (i.units_available || 0), 0);
  const lowStockCount = allInventory.filter((i) => (i.units_available || 0) <= 3).length;

  const maxPred = Math.max(
    1,
    ...(forecast?.daily_forecast || []).map((d) => d.predicted_units)
  );

  return (
    <div className="h-screen bg-gray-50 flex flex-col">
      {/* Header */}
      <header className="bg-white px-4 py-3 flex items-center justify-between border-b border-gray-100 sticky top-0 z-20">
        <div className="flex items-center gap-1.5">
          <button onClick={() => navigate(-1)} className="p-2 -ml-1 hover:bg-gray-100 rounded-full text-gray-700">
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-base font-extrabold text-gray-900 leading-tight">Blood Bank Admin</h1>
            <p className="text-[11px] text-purple-600 font-semibold">Live Stock + Scikit-learn ML</p>
          </div>
        </div>
        <button
          onClick={() => {
            loadBaseData();
            loadMLForecast();
          }}
          className="p-2 rounded-full hover:bg-gray-100 text-gray-600"
        >
          <RefreshCw size={17} className={loading || mlLoading ? 'animate-spin text-red-600' : ''} />
        </button>
      </header>

      <main className="flex-1 overflow-y-auto p-4 space-y-4 pb-10">
        {/* Top 3-KPI Overview Strip */}
        <div className="grid grid-cols-3 gap-2.5">
          <div className="bg-white p-3 rounded-2xl border border-gray-100 shadow-xs">
            <div className="flex items-center justify-between text-blue-600 mb-1">
              <Package size={15} />
              <span className="text-[9px] font-bold uppercase text-gray-400">Stock</span>
            </div>
            <p className="text-xl font-extrabold text-gray-900 leading-none">{totalCityUnits}</p>
            <p className="text-[10px] text-gray-500 mt-1">City Units</p>
          </div>

          <div className="bg-white p-3 rounded-2xl border border-gray-100 shadow-xs">
            <div className="flex items-center justify-between text-amber-500 mb-1">
              <AlertTriangle size={15} />
              <span className="text-[9px] font-bold uppercase text-gray-400">Low</span>
            </div>
            <p className="text-xl font-extrabold text-amber-600 leading-none">{lowStockCount}</p>
            <p className="text-[10px] text-gray-500 mt-1">Critical Bins</p>
          </div>

          <div className="bg-white p-3 rounded-2xl border border-gray-100 shadow-xs">
            <div className="flex items-center justify-between text-red-600 mb-1">
              <AlertCircle size={15} />
              <span className="text-[9px] font-bold uppercase text-gray-400">Live</span>
            </div>
            <p className="text-xl font-extrabold text-red-600 leading-none">{activeSOS.length}</p>
            <p className="text-[10px] text-gray-500 mt-1">Active SOS</p>
          </div>
        </div>

        {/* Segmented Navigation Tabs */}
        <div className="bg-gray-100 p-1 rounded-xl grid grid-cols-3 gap-1">
          <button
            onClick={() => setTab('inventory')}
            className={`py-2 rounded-lg text-xs font-extrabold transition ${
              tab === 'inventory' ? 'bg-white text-red-600 shadow-xs' : 'text-gray-500'
            }`}
          >
            Inventory
          </button>
          <button
            onClick={() => setTab('ml')}
            className={`py-2 rounded-lg text-xs font-extrabold flex items-center justify-center gap-1 transition ${
              tab === 'ml' ? 'bg-white text-purple-600 shadow-xs' : 'text-gray-500'
            }`}
          >
            <TrendingUp size={13} /> ML Forecast
          </button>
          <button
            onClick={() => setTab('sos')}
            className={`py-2 rounded-lg text-xs font-extrabold transition ${
              tab === 'sos' ? 'bg-white text-gray-900 shadow-xs' : 'text-gray-500'
            }`}
          >
            SOS ({activeSOS.length})
          </button>
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-white p-4 rounded-2xl border border-gray-100 animate-pulse h-24" />
            ))}
          </div>
        ) : tab === 'inventory' ? (
          <>
            {/* Blood Bank Picker */}
            <div className="bg-white p-3.5 rounded-2xl border border-gray-100 shadow-xs space-y-2.5">
              <label className="text-[11px] font-bold text-gray-500 uppercase flex items-center gap-1.5">
                <Building2 size={13} className="text-red-600" /> Active Blood Bank
              </label>
              <select
                value={selectedBankId}
                onChange={(e) => setSelectedBankId(e.target.value)}
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-xs font-bold text-gray-900 outline-none focus:border-red-400"
              >
                {banks.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.bank_name} ({b.eraktkosh_code || 'Bhopal'})
                  </option>
                ))}
              </select>

              {/* Component Switcher */}
              <div className="bg-gray-100 p-1 rounded-xl grid grid-cols-3 gap-1">
                {COMPONENTS.map((comp) => (
                  <button
                    key={comp}
                    onClick={() => setSelectedComp(comp)}
                    className={`py-1.5 rounded-lg text-[11px] font-bold transition ${
                      selectedComp === comp ? 'bg-white text-gray-900 shadow-xs' : 'text-gray-500'
                    }`}
                  >
                    {comp}
                  </button>
                ))}
              </div>
            </div>

            {/* 8 Blood Groups Live +/- Grid */}
            <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-extrabold text-gray-800 uppercase">{selectedComp} Units</h3>
                <span className="text-[10px] font-semibold text-gray-400">Tap + / − to sync DB</span>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {BLOOD_GROUPS.map((bg) => {
                  const units = getUnits(bg, selectedComp);
                  const key = `${bg}-${selectedComp}`;
                  const busy = updatingKey === key;
                  const low = units <= 3;

                  return (
                    <div
                      key={key}
                      className={`p-3 rounded-xl border flex items-center justify-between transition ${
                        low ? 'bg-red-50/70 border-red-200' : 'bg-gray-50 border-gray-200/80'
                      }`}
                    >
                      <div>
                        <span className="font-extrabold text-red-600 text-sm block leading-none">{bg}</span>
                        <span className={`text-[11px] font-bold mt-1 block ${low ? 'text-red-700' : 'text-gray-600'}`}>
                          {units} {units === 1 ? 'unit' : 'units'}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          disabled={busy || units === 0}
                          onClick={() => handleAdjustStock(bg, selectedComp, -1)}
                          className="w-7 h-7 rounded-lg bg-white border border-gray-200 flex items-center justify-center text-gray-700 hover:bg-gray-100 disabled:opacity-40"
                        >
                          <Minus size={13} />
                        </button>
                        <button
                          disabled={busy}
                          onClick={() => handleAdjustStock(bg, selectedComp, 1)}
                          className="w-7 h-7 rounded-lg bg-red-600 text-white flex items-center justify-center hover:bg-red-700 disabled:opacity-40 shadow-xs"
                        >
                          <Plus size={13} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        ) : tab === 'ml' ? (
          <>
            {/* ML Selector + 14-Day Chart */}
            <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-xs space-y-3.5">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[11px] font-bold text-gray-500">Blood Group</label>
                  <select
                    value={mlBg}
                    onChange={(e) => {
                      setMlBg(e.target.value);
                      loadMLForecast(e.target.value, mlComp);
                    }}
                    className="w-full mt-1 bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs font-extrabold text-red-600 outline-none"
                  >
                    {BLOOD_GROUPS.map((g) => (
                      <option key={g} value={g}>{g}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-bold text-gray-500">Component</label>
                  <select
                    value={mlComp}
                    onChange={(e) => {
                      setMlComp(e.target.value);
                      loadMLForecast(mlBg, e.target.value);
                    }}
                    className="w-full mt-1 bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs font-bold text-gray-800 outline-none"
                  >
                    {COMPONENTS.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>

              {mlLoading ? (
                <div className="h-44 rounded-xl bg-gray-100 animate-pulse" />
              ) : forecast && (
                <>
                  {/* Advisory Alert Banner */}
                  <div className="bg-purple-50 border border-purple-200/80 p-3.5 rounded-xl space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-extrabold text-purple-900 flex items-center gap-1.5">
                        <TrendingUp size={14} className="text-purple-600" />
                        RandomForest 14-Day Forecast
                      </span>
                      <span className="text-[10px] font-bold bg-white text-purple-700 px-2 py-0.5 rounded-full">
                        Scikit-learn
                      </span>
                    </div>
                    <p className="text-xs text-purple-900/90 leading-relaxed">{forecast.advisory}</p>
                    <div className="flex gap-4 pt-1 text-[11px] font-bold">
                      <span className="text-gray-700">Stock: <b className="text-green-700">{forecast.current_city_stock}u</b></span>
                      <span className="text-gray-700">14d Need: <b className="text-red-600">{forecast.total_predicted_demand}u</b></span>
                    </div>
                  </div>

                  {/* Clean 14-Day Bar Chart */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="text-xs font-extrabold text-gray-800">Daily Demand ({forecast.blood_group})</h4>
                      <div className="flex items-center gap-2.5 text-[10px] font-bold text-gray-500">
                        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-xs bg-purple-600" /> Weekday</span>
                        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-xs bg-red-500" /> Weekend</span>
                      </div>
                    </div>

                    <div className="flex items-end justify-between gap-1 h-40 bg-gray-50 p-3 rounded-xl border border-gray-100">
                      {forecast.daily_forecast.map((day) => {
                        const heightPct = Math.max(14, Math.round((day.predicted_units / maxPred) * 100));
                        return (
                          <div key={day.iso_date} className="flex-1 flex flex-col items-center h-full justify-end">
                            <span className="text-[9px] font-extrabold text-gray-600 mb-1">{day.predicted_units}</span>
                            <div
                              style={{ height: `${heightPct}%` }}
                              className={`w-full rounded-t-md transition-all ${
                                day.is_weekend ? 'bg-red-500' : 'bg-purple-600'
                              }`}
                              title={`${day.date}: ${day.predicted_units} units`}
                            />
                            <span className="text-[8px] font-semibold text-gray-400 mt-1">
                              {day.date.split(' ')[0]}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* 7-Day Shortage Heatmap */}
            {forecast?.heatmap && (
              <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-xs space-y-2.5">
                <h3 className="text-xs font-extrabold text-gray-800 uppercase">
                  7-Day City Risk Heatmap ({forecast.component})
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  {forecast.heatmap.map((cell) => {
                    const styles =
                      cell.risk_level === 'CRITICAL'
                        ? 'bg-red-50 border-red-200 text-red-900'
                        : cell.risk_level === 'WARNING'
                        ? 'bg-amber-50 border-amber-200 text-amber-900'
                        : 'bg-green-50 border-green-200 text-green-900';

                    return (
                      <div key={cell.blood_group} className={`p-3 rounded-xl border text-xs ${styles}`}>
                        <div className="flex justify-between items-center font-extrabold">
                          <span className="text-sm">{cell.blood_group}</span>
                          <span className="text-[9px] px-1.5 py-0.5 rounded-md bg-white/85">{cell.risk_level}</span>
                        </div>
                        <p className="text-[11px] mt-1.5">
                          Stock: <b>{cell.current_stock}u</b> • 7d Need: <b>{cell.predicted_7d_demand}u</b>
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        ) : (
          /* Live Active SOS Feed */
          <div className="space-y-2.5">
            {activeSOS.length === 0 ? (
              <div className="bg-white p-8 rounded-2xl text-center border border-gray-100 text-xs text-gray-500">
                Abhi koi active SOS request nahi hai.
              </div>
            ) : (
              activeSOS.map((req) => (
                <div
                  key={req.id}
                  onClick={() => navigate('/donors')}
                  className="bg-white p-4 rounded-2xl border border-gray-100 shadow-xs flex items-start gap-3 cursor-pointer hover:border-red-200 transition"
                >
                  <div className="w-11 h-11 rounded-xl bg-red-50 border border-red-100 flex items-center justify-center font-extrabold text-red-600 text-sm shrink-0">
                    {req.required_blood_group}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-center gap-2">
                      <span className="bg-red-100 text-red-700 text-[10px] font-extrabold px-2 py-0.5 rounded-full">
                        {req.urgency} • {req.units_needed}u {req.component}
                      </span>
                      <span className="text-[10px] font-bold text-gray-500">{req.status}</span>
                    </div>
                    <h4 className="font-bold text-gray-900 text-xs mt-1.5 truncate flex items-center gap-1">
                      <MapPin size={11} className="text-red-500 shrink-0" /> {req.hospital_name}
                    </h4>
                    <div className="flex items-center gap-2 text-[11px] text-gray-500 mt-1">
                      {req.is_ai_verified ? (
                        <span className="text-green-600 font-bold flex items-center gap-1">
                          <ShieldCheck size={12} /> OCR Verified ({req.ocr_confidence}%)
                        </span>
                      ) : (
                        <span className="flex items-center gap-1">
                          <Activity size={12} /> Active Emergency
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </main>
    </div>
  );
}

export default AdminDashboard;
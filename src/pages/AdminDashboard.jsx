import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Building2, Plus, Minus, TrendingUp, AlertTriangle,
  Activity, RefreshCw, Loader2, ShieldCheck
} from 'lucide-react';
import api from '../services/api';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'];
const COMPONENTS = ['Whole Blood', 'Platelets', 'Plasma'];

function AdminDashboard() {
  const navigate = useNavigate();
  const [tab, setTab] = useState('inventory'); // inventory | ml | sos
  const [banks, setBanks] = useState([]);
  const [selectedBankId, setSelectedBankId] = useState('');
  const [activeSOS, setActiveSOS] = useState([]);
  const [updatingKey, setUpdatingKey] = useState('');

  // ML Forecast states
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
      // Ignore error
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

  const maxPred = Math.max(
    1,
    ...((forecast?.daily_forecast || []).map((d) => d.predicted_units))
  );

  return (
    <div className="h-screen bg-gray-50 flex flex-col">
      {/* Header */}
      <header className="bg-white p-4 flex items-center justify-between shadow-sm sticky top-0 z-20">
        <div className="flex items-center">
          <button onClick={() => navigate(-1)} className="p-2 hover:bg-gray-100 rounded-full mr-2">
            <ArrowLeft className="text-gray-700 w-6 h-6" />
          </button>
          <div>
            <h1 className="text-lg font-extrabold text-gray-900">Blood Bank Admin</h1>
            <p className="text-[11px] text-purple-600 font-semibold">Live Inventory + Scikit-learn ML</p>
          </div>
        </div>
        <button
          onClick={() => {
            loadBaseData();
            loadMLForecast();
          }}
          className="p-2 rounded-full hover:bg-gray-100 text-gray-600"
        >
          <RefreshCw size={18} className={loading || mlLoading ? 'animate-spin text-red-600' : ''} />
        </button>
      </header>

      {/* Tabs */}
      <div className="bg-white px-4 pb-3 border-b border-gray-100 flex gap-2">
        <button
          onClick={() => setTab('inventory')}
          className={`flex-1 py-2 rounded-xl text-xs font-extrabold transition ${
            tab === 'inventory' ? 'bg-red-600 text-white shadow-sm' : 'bg-gray-100 text-gray-600'
          }`}
        >
          Inventory
        </button>
        <button
          onClick={() => setTab('ml')}
          className={`flex-1 py-2 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1 transition ${
            tab === 'ml' ? 'bg-purple-600 text-white shadow-sm' : 'bg-gray-100 text-gray-600'
          }`}
        >
          <TrendingUp size={13} /> ML Forecast
        </button>
        <button
          onClick={() => setTab('sos')}
          className={`flex-1 py-2 rounded-xl text-xs font-extrabold transition ${
            tab === 'sos' ? 'bg-gray-900 text-white shadow-sm' : 'bg-gray-100 text-gray-600'
          }`}
        >
          SOS ({activeSOS.length})
        </button>
      </div>

      {/* Body */}
      <main className="flex-1 overflow-y-auto p-4 space-y-4 pb-10">
        {loading ? (
          <div className="py-16 flex justify-center">
            <Loader2 size={30} className="animate-spin text-red-600" />
          </div>
        ) : tab === 'inventory' ? (
          <>
            {/* Blood Bank Selector */}
            <div className="bg-white p-3.5 rounded-2xl shadow-sm border border-gray-100">
              <label className="text-[11px] font-bold text-gray-500 uppercase flex items-center gap-1 mb-1.5">
                <Building2 size={13} className="text-red-600" /> Select Blood Bank
              </label>
              <select
                value={selectedBankId}
                onChange={(e) => setSelectedBankId(e.target.value)}
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-sm font-bold text-gray-800 outline-none"
              >
                {banks.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.bank_name} ({b.eraktkosh_code || 'Bhopal'})
                  </option>
                ))}
              </select>
            </div>

            {/* Live Stock Controls (Whole Blood & Platelets) */}
            {['Whole Blood', 'Platelets'].map((comp) => (
              <div key={comp} className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 space-y-3">
                <h3 className="text-xs font-extrabold text-gray-700 uppercase tracking-wide">{comp} Stock</h3>
                <div className="grid grid-cols-2 gap-2.5">
                  {BLOOD_GROUPS.map((bg) => {
                    const units = getUnits(bg, comp);
                    const key = `${bg}-${comp}`;
                    const busy = updatingKey === key;

                    return (
                      <div
                        key={key}
                        className={`p-3 rounded-xl border flex items-center justify-between ${
                          units <= 3 ? 'bg-red-50 border-red-200' : 'bg-gray-50 border-gray-200'
                        }`}
                      >
                        <div>
                          <span className="font-extrabold text-red-600 text-sm block">{bg}</span>
                          <span className="text-[10px] font-bold text-gray-500">{units} units</span>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            disabled={busy || units === 0}
                            onClick={() => handleAdjustStock(bg, comp, -1)}
                            className="w-7 h-7 rounded-lg bg-white border border-gray-200 flex items-center justify-center text-gray-700 hover:bg-red-100 disabled:opacity-40"
                          >
                            <Minus size={13} />
                          </button>
                          <button
                            disabled={busy}
                            onClick={() => handleAdjustStock(bg, comp, 1)}
                            className="w-7 h-7 rounded-lg bg-red-600 text-white flex items-center justify-center hover:bg-red-700 disabled:opacity-40"
                          >
                            <Plus size={13} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </>
        ) : tab === 'ml' ? (
          <>
            {/* ML Controls */}
            <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 space-y-3">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[11px] font-bold text-gray-500">Blood Group</label>
                  <select
                    value={mlBg}
                    onChange={(e) => {
                      setMlBg(e.target.value);
                      loadMLForecast(e.target.value, mlComp);
                    }}
                    className="w-full mt-1 bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-sm font-extrabold text-red-600"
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
                    className="w-full mt-1 bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-sm font-bold text-gray-800"
                  >
                    {COMPONENTS.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>

              {mlLoading ? (
                <div className="py-10 flex justify-center">
                  <Loader2 size={26} className="animate-spin text-purple-600" />
                </div>
              ) : forecast && (
                <>
                  {/* Advisory Alert */}
                  <div className="bg-purple-50 border border-purple-200 p-3 rounded-xl text-xs text-purple-900 space-y-1">
                    <p className="font-extrabold flex items-center gap-1.5">
                      <AlertTriangle size={14} className="text-purple-700" />
                      {forecast.model}
                    </p>
                    <p>{forecast.advisory}</p>
                    <div className="flex gap-4 pt-1 font-bold text-[11px]">
                      <span>City Stock: <b className="text-green-700">{forecast.current_city_stock}u</b></span>
                      <span>14-Day Demand: <b className="text-red-600">{forecast.total_predicted_demand}u</b></span>
                    </div>
                  </div>

                  {/* 14-Day Bar Chart */}
                  <div className="pt-2">
                    <h4 className="text-xs font-extrabold text-gray-700 mb-3">
                      14-Day Predicted Demand ({forecast.blood_group} • {forecast.component})
                    </h4>
                    <div className="flex items-end justify-between gap-1 h-36 bg-gray-50 p-3 rounded-xl border border-gray-100">
                      {forecast.daily_forecast.map((day) => {
                        const heightPct = Math.max(12, Math.round((day.predicted_units / maxPred) * 100));
                        return (
                          <div key={day.iso_date} className="flex-1 flex flex-col items-center h-full justify-end">
                            <span className="text-[9px] font-bold text-gray-600 mb-1">{day.predicted_units}</span>
                            <div
                              style={{ height: `${heightPct}%` }}
                              className={`w-full rounded-t-md transition-all ${
                                day.is_weekend ? 'bg-red-500' : 'bg-purple-600'
                              }`}
                              title={`${day.date}: ${day.predicted_units} units`}
                            />
                            <span className="text-[8px] text-gray-400 mt-1 truncate w-full text-center">
                              {day.date.split(' ')[0]}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                    <p className="text-[10px] text-gray-400 mt-1.5 text-right">
                      Red bars = Weekend emergency surge
                    </p>
                  </div>
                </>
              )}
            </div>

            {/* 7-Day Shortage Risk Heatmap */}
            {forecast?.heatmap && (
              <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 space-y-2.5">
                <h3 className="text-xs font-extrabold text-gray-700 uppercase">
                  Bhopal 7-Day Shortage Heatmap ({forecast.component})
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  {forecast.heatmap.map((cell) => (
                    <div
                      key={cell.blood_group}
                      className={`p-3 rounded-xl border text-xs ${
                        cell.risk_level === 'CRITICAL'
                          ? 'bg-red-50 border-red-200 text-red-900'
                          : cell.risk_level === 'WARNING'
                          ? 'bg-amber-50 border-amber-200 text-amber-900'
                          : 'bg-green-50 border-green-200 text-green-900'
                      }`}
                    >
                      <div className="flex justify-between items-center font-extrabold">
                        <span className="text-sm">{cell.blood_group}</span>
                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-white/80">{cell.risk_level}</span>
                      </div>
                      <p className="text-[11px] mt-1">
                        Stock: <b>{cell.current_stock}u</b> • Need: <b>{cell.predicted_7d_demand}u</b>
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        ) : (
          /* Active SOS Feed */
          <div className="space-y-3">
            {activeSOS.length === 0 ? (
              <div className="bg-white p-6 rounded-2xl text-center text-xs text-gray-500 border">
                Abhi koi active SOS request nahi hai.
              </div>
            ) : (
              activeSOS.map((req) => (
                <div key={req.id} className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 space-y-1.5">
                  <div className="flex justify-between items-center">
                    <span className="bg-red-100 text-red-700 text-[10px] font-extrabold px-2.5 py-0.5 rounded-full">
                      {req.urgency} • {req.units_needed}u {req.required_blood_group} ({req.component})
                    </span>
                    <span className="text-[10px] font-bold text-gray-500">{req.status}</span>
                  </div>
                  <h4 className="font-bold text-gray-900 text-sm">{req.hospital_name}</h4>
                  <div className="flex items-center gap-2 text-[11px] text-gray-500">
                    {req.is_ai_verified ? (
                      <span className="text-green-600 font-bold flex items-center gap-1">
                        <ShieldCheck size={13} /> OCR Verified ({req.ocr_confidence}%)
                      </span>
                    ) : (
                      <span className="flex items-center gap-1">
                        <Activity size={12} /> Standard SOS
                      </span>
                    )}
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
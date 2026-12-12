import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Award, Download, Power, Shield, Trophy,
  CheckCircle2, XCircle, MapPin, RefreshCw, Heart
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

function VolunteerDashboard() {
  const navigate = useNavigate();
  const { user, setUser } = useAuth();

  const [tab, setTab] = useState('alerts');
  const [alerts, setAlerts] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [isOnline, setIsOnline] = useState(user?.is_active ?? true);
  const [loading, setLoading] = useState(true);

  const apiBase = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000';

  const loadData = async () => {
    setLoading(true);
    try {
      const [lbRes, alertRes] = await Promise.all([
        api.get('/api/sos/leaderboard'),
        user?.id ? api.get(`/api/sos/volunteer/${user.id}/alerts`) : api.get('/api/sos/active'),
      ]);
      setLeaderboard(lbRes.data.leaderboard || []);
      setAlerts(user?.id ? (alertRes.data.alerts || []) : (alertRes.data.requests || []));
    } catch {
      // Silent fallback
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [user?.id]);

  const handleToggleOnline = async () => {
    if (!user?.id) {
      navigate('/login');
      return;
    }
    const nextState = !isOnline;
    setIsOnline(nextState);
    try {
      const res = await api.patch(`/api/sos/volunteer/${user.id}/status`, { is_active: nextState });
      setUser(res.data.user);
      localStorage.setItem('d4l_user', JSON.stringify(res.data.user));
    } catch {
      setIsOnline(!nextState);
    }
  };

  const handleRespond = async (dispatchId, action) => {
    try {
      await api.post(`/api/sos/dispatch/${dispatchId}/respond`, { action });
      loadData();
    } catch {
      alert('Response update nahi ho paya.');
    }
  };

  return (
    <div className="h-screen bg-gray-50 flex flex-col">
      {/* Header */}
      <header className="bg-white px-4 py-3 flex items-center justify-between border-b border-gray-100 sticky top-0 z-20">
        <div className="flex items-center gap-1.5">
          <button onClick={() => navigate(-1)} className="p-2 -ml-1 hover:bg-gray-100 rounded-full text-gray-700">
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-base font-extrabold text-gray-900 leading-tight">Volunteer Hub</h1>
            <p className="text-[11px] text-gray-500 font-medium">Alerts, Rank & Official Certificate</p>
          </div>
        </div>
        <button onClick={loadData} className="p-2 rounded-full hover:bg-gray-100 text-gray-600">
          <RefreshCw size={17} className={loading ? 'animate-spin text-red-600' : ''} />
        </button>
      </header>

      <main className="flex-1 overflow-y-auto p-4 space-y-4 pb-8">
        {/* Clean Red-White Volunteer Status Card */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-xs p-4 space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-2xl bg-red-50 text-red-600 font-extrabold text-sm flex items-center justify-center shrink-0">
                {user?.blood_group || 'O+'}
              </div>
              <div className="min-w-0">
                <h2 className="text-sm font-extrabold text-gray-900 truncate">
                  {user ? user.full_name : 'Guest Volunteer'}
                </h2>
                <p className="text-[11px] text-gray-500 flex items-center gap-1.5 mt-0.5">
                  <span className={`w-2 h-2 rounded-full ${isOnline ? 'bg-green-500 animate-pulse' : 'bg-gray-400'}`} />
                  {isOnline ? 'Available for SOS alerts' : 'Currently Offline'}
                </p>
              </div>
            </div>

            <button
              onClick={handleToggleOnline}
              className={`px-3.5 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition shrink-0 ${
                isOnline
                  ? 'bg-green-600 text-white shadow-sm shadow-green-100'
                  : 'bg-gray-100 text-gray-600 border border-gray-200'
              }`}
            >
              <Power size={13} /> {isOnline ? 'ONLINE' : 'OFFLINE'}
            </button>
          </div>

          {/* Mini Stats + PDF Certificate Row */}
          <div className="flex items-center justify-between pt-3 border-t border-gray-100 gap-2">
            <div className="flex items-center gap-4 text-xs">
              <span className="flex items-center gap-1 font-bold text-gray-700">
                <Award size={14} className="text-amber-500" /> {user?.points || 0} pts
              </span>
              <span className="flex items-center gap-1 font-bold text-gray-700">
                <Heart size={14} className="text-red-500" /> {user?.total_donations || 0} lives
              </span>
            </div>

            {user?.id ? (
              <a
                href={`${apiBase}/api/sos/certificate/${user.id}`}
                target="_blank"
                rel="noreferrer"
                className="bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 text-xs font-extrabold px-3 py-1.5 rounded-xl flex items-center gap-1.5 transition"
              >
                <Download size={13} /> Certificate PDF
              </a>
            ) : (
              <button
                onClick={() => navigate('/login')}
                className="bg-red-600 text-white text-xs font-bold px-3 py-1.5 rounded-xl"
              >
                Login for Cert
              </button>
            )}
          </div>
        </div>

        {/* Segmented Tabs */}
        <div className="bg-gray-100 p-1 rounded-xl grid grid-cols-2 gap-1">
          <button
            onClick={() => setTab('alerts')}
            className={`py-2 rounded-lg text-xs font-extrabold transition ${
              tab === 'alerts' ? 'bg-white text-red-600 shadow-xs' : 'text-gray-500'
            }`}
          >
            SOS Alerts ({alerts.length})
          </button>
          <button
            onClick={() => setTab('leaderboard')}
            className={`py-2 rounded-lg text-xs font-extrabold flex items-center justify-center gap-1.5 transition ${
              tab === 'leaderboard' ? 'bg-white text-red-600 shadow-xs' : 'text-gray-500'
            }`}
          >
            <Trophy size={13} /> Bhopal Heroes
          </button>
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-white p-4 rounded-2xl border border-gray-100 animate-pulse h-24" />
            ))}
          </div>
        ) : tab === 'alerts' ? (
          <div className="space-y-3">
            {alerts.length === 0 ? (
              <div className="bg-white p-8 rounded-2xl text-center border border-gray-100 space-y-1">
                <p className="text-sm font-bold text-gray-800">No pending alerts right now</p>
                <p className="text-xs text-gray-400">Online rahein — aas-paas koi emergency aate hi alert yahan dikhega.</p>
              </div>
            ) : (
              alerts.map((item) => {
                const req = item.emergency_requests || item;
                const dispatchId = item.emergency_requests ? item.id : null;
                const status = item.response_status || item.status;

                return (
                  <div key={item.id} className="bg-white p-4 rounded-2xl border border-gray-100 shadow-xs space-y-3">
                    <div className="flex items-start gap-3">
                      <div className="w-11 h-11 rounded-xl bg-red-50 border border-red-100 flex items-center justify-center font-extrabold text-red-600 text-sm shrink-0">
                        {req.required_blood_group}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="bg-red-100 text-red-700 text-[10px] font-extrabold px-2 py-0.5 rounded-full">
                            {req.urgency || 'CRITICAL'} • {req.component}
                          </span>
                          <span className="text-[10px] font-bold bg-gray-100 text-gray-600 px-2 py-0.5 rounded-md">
                            {status}
                          </span>
                        </div>
                        <h3 className="font-bold text-gray-900 text-sm mt-1 truncate flex items-center gap-1">
                          <MapPin size={12} className="text-red-500 shrink-0" /> {req.hospital_name}
                        </h3>
                        <p className="text-[11px] text-gray-500 mt-0.5">
                          {req.units_needed} unit needed {item.distance_km ? `• ${item.distance_km} km away` : ''}
                        </p>
                      </div>
                    </div>

                    {dispatchId && status === 'Notified' && (
                      <div className="flex gap-2 pt-1 border-t border-gray-50">
                        <button
                          onClick={() => handleRespond(dispatchId, 'Accepted')}
                          className="flex-1 bg-green-600 hover:bg-green-700 text-white text-xs font-bold py-2.5 rounded-xl flex items-center justify-center gap-1 transition"
                        >
                          <CheckCircle2 size={14} /> Accept SOS
                        </button>
                        <button
                          onClick={() => handleRespond(dispatchId, 'Rejected')}
                          className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold py-2.5 rounded-xl flex items-center justify-center gap-1 transition"
                        >
                          <XCircle size={14} /> Skip
                        </button>
                      </div>
                    )}

                    {dispatchId && status === 'Accepted' && (
                      <button
                        onClick={() => handleRespond(dispatchId, 'Completed')}
                        className="w-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold py-2.5 rounded-xl transition"
                      >
                        Mark Donation Completed (+100 pts)
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {/* Top 3 Podium */}
            {leaderboard.length >= 3 && (
              <div className="grid grid-cols-3 gap-2 items-end pt-2">
                {[leaderboard[1], leaderboard[0], leaderboard[2]].map((hero, pos) => {
                  const rank = pos === 1 ? 1 : pos === 0 ? 2 : 3;
                  const isFirst = rank === 1;
                  return (
                    <div
                      key={hero.id}
                      className={`bg-white rounded-2xl border text-center p-3 flex flex-col items-center ${
                        isFirst ? 'border-amber-300 shadow-sm pb-4 -mt-2' : 'border-gray-100'
                      }`}
                    >
                      <span
                        className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full mb-2 ${
                          isFirst
                            ? 'bg-amber-100 text-amber-700'
                            : rank === 2
                            ? 'bg-gray-100 text-gray-700'
                            : 'bg-orange-100 text-orange-700'
                        }`}
                      >
                        #{rank}
                      </span>
                      <img
                        src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(hero.full_name)}`}
                        alt={hero.full_name}
                        className="w-11 h-11 rounded-full bg-red-50 border border-gray-100 mb-1.5"
                      />
                      <p className="text-[11px] font-extrabold text-gray-900 truncate w-full">
                        {hero.full_name.split(' ')[0]}
                      </p>
                      <p className="text-[10px] font-extrabold text-amber-600 mt-0.5">{hero.points} pts</p>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Full Ranked List */}
            <div className="space-y-2">
              {leaderboard.map((hero, idx) => (
                <div
                  key={hero.id}
                  className="bg-white p-3.5 rounded-2xl border border-gray-100 flex items-center justify-between"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center font-extrabold text-xs shrink-0 ${
                        idx === 0
                          ? 'bg-amber-100 text-amber-700'
                          : idx === 1
                          ? 'bg-gray-100 text-gray-700'
                          : idx === 2
                          ? 'bg-orange-100 text-orange-700'
                          : 'bg-gray-50 text-gray-500'
                      }`}
                    >
                      #{idx + 1}
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-bold text-gray-900 text-xs flex items-center gap-1 truncate">
                        {hero.full_name}
                        {hero.role === 'police' && <Shield size={11} className="text-indigo-600 shrink-0" />}
                      </h3>
                      <p className="text-[11px] text-gray-500 truncate">
                        {hero.college_or_station || 'Bhopal'} • <b className="text-red-600">{hero.blood_group}</b>
                      </p>
                    </div>
                  </div>

                  <div className="text-right shrink-0 pl-2">
                    <span className="font-extrabold text-amber-600 text-xs flex items-center gap-0.5 justify-end">
                      <Award size={12} /> {hero.points}
                    </span>
                    <span className="text-[10px] text-gray-400">{hero.total_donations} lives</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default VolunteerDashboard;
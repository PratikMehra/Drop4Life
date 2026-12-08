import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Award, Download, Power, Shield, Trophy,
  CheckCircle2, XCircle, MapPin, Loader2, RefreshCw
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

function VolunteerDashboard() {
  const navigate = useNavigate();
  const { user, setUser } = useAuth();

  const [tab, setTab] = useState('alerts'); // alerts | leaderboard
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
      // Ignore error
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
      <header className="bg-white p-4 flex items-center justify-between shadow-sm sticky top-0 z-20">
        <div className="flex items-center">
          <button onClick={() => navigate(-1)} className="p-2 hover:bg-gray-100 rounded-full mr-2">
            <ArrowLeft className="text-gray-700 w-6 h-6" />
          </button>
          <div>
            <h1 className="text-lg font-extrabold text-gray-900">Volunteer Hub</h1>
            <p className="text-[11px] text-gray-500 font-semibold">Alerts, Leaderboard & Certificate</p>
          </div>
        </div>
        <button onClick={loadData} className="p-2 rounded-full hover:bg-gray-100 text-gray-600">
          <RefreshCw size={18} className={loading ? 'animate-spin text-red-600' : ''} />
        </button>
      </header>

      <main className="flex-1 overflow-y-auto p-4 space-y-4 pb-10">
        {/* Online/Offline Status & Certificate Card */}
        <div className="bg-gradient-to-br from-gray-900 to-gray-800 text-white p-4 rounded-2xl shadow-md space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-gray-400">Availability Status</p>
              <h2 className="text-base font-extrabold">
                {user ? user.full_name : 'Guest Volunteer'} ({user?.blood_group || 'O+'})
              </h2>
            </div>
            <button
              onClick={handleToggleOnline}
              className={`px-3.5 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition ${
                isOnline ? 'bg-green-500 text-white' : 'bg-gray-600 text-gray-200'
              }`}
            >
              <Power size={14} /> {isOnline ? 'ONLINE' : 'OFFLINE'}
            </button>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-white/10">
            <div className="flex gap-4 text-xs">
              <span><b className="text-amber-400">{user?.points || 0}</b> pts</span>
              <span><b className="text-red-400">{user?.total_donations || 0}</b> donations</span>
            </div>

            {user?.id ? (
              <a
                href={`${apiBase}/api/sos/certificate/${user.id}`}
                target="_blank"
                rel="noreferrer"
                className="bg-red-600 hover:bg-red-700 text-white text-xs font-bold px-3 py-1.5 rounded-xl flex items-center gap-1.5"
              >
                <Download size={13} /> PDF Certificate
              </a>
            ) : (
              <button
                onClick={() => navigate('/login')}
                className="bg-white/15 text-xs font-bold px-3 py-1.5 rounded-xl"
              >
                Login for Certificate
              </button>
            )}
          </div>
        </div>

        {/* Tabs */}
        <div className="bg-gray-200/80 p-1 rounded-xl flex">
          <button
            onClick={() => setTab('alerts')}
            className={`flex-1 py-2 rounded-lg text-xs font-extrabold transition ${
              tab === 'alerts' ? 'bg-white text-red-600 shadow-sm' : 'text-gray-600'
            }`}
          >
            SOS Alerts ({alerts.length})
          </button>
          <button
            onClick={() => setTab('leaderboard')}
            className={`flex-1 py-2 rounded-lg text-xs font-extrabold flex items-center justify-center gap-1 transition ${
              tab === 'leaderboard' ? 'bg-white text-red-600 shadow-sm' : 'text-gray-600'
            }`}
          >
            <Trophy size={13} /> Bhopal Leaderboard
          </button>
        </div>

        {loading ? (
          <div className="py-12 flex justify-center">
            <Loader2 size={28} className="animate-spin text-red-600" />
          </div>
        ) : tab === 'alerts' ? (
          <div className="space-y-3">
            {alerts.length === 0 ? (
              <div className="bg-white p-6 rounded-2xl text-center text-xs text-gray-500 border">
                Abhi aapke liye koi pending SOS alert nahi hai. Online rahein!
              </div>
            ) : (
              alerts.map((item) => {
                const req = item.emergency_requests || item;
                const dispatchId = item.emergency_requests ? item.id : null;
                const status = item.response_status || item.status;

                return (
                  <div key={item.id} className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 space-y-2.5">
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="bg-red-100 text-red-700 text-[10px] font-extrabold px-2 py-0.5 rounded-full">
                          {req.urgency || 'CRITICAL'} • {req.required_blood_group} ({req.component})
                        </span>
                        <h3 className="font-bold text-gray-900 text-sm mt-1.5 flex items-center gap-1">
                          <MapPin size={13} className="text-red-500" /> {req.hospital_name}
                        </h3>
                        <p className="text-xs text-gray-500 mt-0.5">
                          {req.units_needed} unit needed {item.distance_km ? `• ${item.distance_km} km away` : ''}
                        </p>
                      </div>
                      <span className="text-[10px] font-bold bg-gray-100 text-gray-700 px-2 py-1 rounded-lg">
                        {status}
                      </span>
                    </div>

                    {dispatchId && status === 'Notified' && (
                      <div className="flex gap-2 pt-1">
                        <button
                          onClick={() => handleRespond(dispatchId, 'Accepted')}
                          className="flex-1 bg-green-600 text-white text-xs font-bold py-2.5 rounded-xl flex items-center justify-center gap-1"
                        >
                          <CheckCircle2 size={14} /> Accept SOS
                        </button>
                        <button
                          onClick={() => handleRespond(dispatchId, 'Rejected')}
                          className="flex-1 bg-gray-100 text-gray-700 text-xs font-bold py-2.5 rounded-xl flex items-center justify-center gap-1"
                        >
                          <XCircle size={14} /> Reject
                        </button>
                      </div>
                    )}

                    {dispatchId && status === 'Accepted' && (
                      <button
                        onClick={() => handleRespond(dispatchId, 'Completed')}
                        className="w-full bg-blue-600 text-white text-xs font-bold py-2.5 rounded-xl"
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
          <div className="space-y-2.5">
            {leaderboard.map((hero, idx) => (
              <div
                key={hero.id}
                className="bg-white p-3.5 rounded-2xl shadow-sm border border-gray-100 flex items-center justify-between"
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center font-extrabold text-xs ${
                      idx === 0
                        ? 'bg-amber-100 text-amber-700'
                        : idx === 1
                        ? 'bg-gray-200 text-gray-700'
                        : idx === 2
                        ? 'bg-orange-100 text-orange-700'
                        : 'bg-gray-50 text-gray-500'
                    }`}
                  >
                    #{idx + 1}
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-900 text-sm flex items-center gap-1">
                      {hero.full_name}
                      {hero.role === 'police' && <Shield size={12} className="text-indigo-600" />}
                    </h3>
                    <p className="text-[11px] text-gray-500">
                      {hero.college_or_station || 'Bhopal'} • <b className="text-red-600">{hero.blood_group}</b>
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="font-extrabold text-amber-600 text-sm flex items-center gap-0.5 justify-end">
                    <Award size={14} /> {hero.points}
                  </span>
                  <span className="text-[10px] text-gray-400">{hero.total_donations} donations</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

export default VolunteerDashboard;
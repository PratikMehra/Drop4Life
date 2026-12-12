import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft, AlertCircle, CheckCircle2, Building2, Calendar,
  CheckCheck, BellOff, RefreshCw, ArrowRight
} from 'lucide-react';
import api from '../services/api';

const BASE_UPDATES = [
  {
    id: 'sys-1',
    category: 'update',
    title: 'Blood Bank Stock Synced',
    desc: 'AIIMS Bhopal, Hamidia & Red Cross inventories are live.',
    time: 'Live Sync',
    route: '/bloodbanks',
    iconType: 'bank',
    unread: false,
  },
  {
    id: 'sys-2',
    category: 'update',
    title: '90-Day NBTC Medical Rule Active',
    desc: 'Recent donors are automatically shielded for 90 days of safe recovery.',
    time: 'Safety Notice',
    route: '/awareness',
    iconType: 'reminder',
    unread: false,
  },
];

function Notifications() {
  const navigate = useNavigate();
  const [filter, setFilter] = useState('all'); // all | sos | update
  const [items, setItems] = useState(BASE_UPDATES);
  const [loading, setLoading] = useState(true);

  const loadNotifications = async () => {
    setLoading(true);
    try {
      const res = await api.get('/api/sos/active');
      const liveAlerts = (res.data.requests || []).slice(0, 6).map((req) => ({
        id: req.id,
        category: 'sos',
        title: `${req.urgency} SOS: ${req.units_needed}u ${req.required_blood_group} (${req.component})`,
        desc: `${req.hospital_name}${req.is_ai_verified ? ' • OCR Verified' : ''}`,
        time: req.status === 'Matched' ? 'Matched' : 'Active Now',
        route: '/donors',
        iconType: req.status === 'Matched' ? 'success' : 'sos',
        unread: req.status !== 'Matched',
      }));
      setItems([...liveAlerts, ...BASE_UPDATES]);
    } catch {
      setItems(BASE_UPDATES);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  const markAllRead = () => {
    setItems((prev) => prev.map((n) => ({ ...n, unread: false })));
  };

  const filtered = items.filter((n) => (filter === 'all' ? true : n.category === filter));
  const unreadCount = items.filter((n) => n.unread).length;

  const renderIcon = (type) => {
    if (type === 'sos') return { bg: 'bg-red-50 text-red-600', icon: <AlertCircle size={19} /> };
    if (type === 'success') return { bg: 'bg-green-50 text-green-600', icon: <CheckCircle2 size={19} /> };
    if (type === 'bank') return { bg: 'bg-purple-50 text-purple-600', icon: <Building2 size={19} /> };
    return { bg: 'bg-amber-50 text-amber-600', icon: <Calendar size={19} /> };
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
            <h1 className="text-base font-extrabold text-gray-900 leading-tight">Notifications</h1>
            <p className="text-[11px] text-gray-500 font-medium">
              {unreadCount > 0 ? `${unreadCount} active unread` : 'All caught up'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          {unreadCount > 0 && (
            <button
              onClick={markAllRead}
              className="text-[11px] font-bold text-red-600 bg-red-50 px-2.5 py-1.5 rounded-lg flex items-center gap-1 hover:bg-red-100"
            >
              <CheckCheck size={13} /> Read All
            </button>
          )}
          <button onClick={loadNotifications} className="p-2 rounded-full hover:bg-gray-100 text-gray-600">
            <RefreshCw size={16} className={loading ? 'animate-spin text-red-600' : ''} />
          </button>
        </div>
      </header>

      {/* Filter Tabs */}
      <div className="bg-white px-4 py-2.5 border-b border-gray-100">
        <div className="bg-gray-100 p-1 rounded-xl grid grid-cols-3 gap-1">
          {[
            { key: 'all', label: `All (${items.length})` },
            { key: 'sos', label: 'Urgent SOS' },
            { key: 'update', label: 'Updates' },
          ].map((t) => (
            <button
              key={t.key}
              onClick={() => setFilter(t.key)}
              className={`py-1.5 rounded-lg text-xs font-bold transition ${
                filter === t.key ? 'bg-white text-red-600 shadow-xs' : 'text-gray-500'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Feed */}
      <main className="flex-1 overflow-y-auto p-4 space-y-2.5 pb-8">
        {loading ? (
          <div className="space-y-2.5">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-white p-4 rounded-2xl border border-gray-100 animate-pulse h-20" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white p-10 rounded-2xl border border-gray-100 text-center space-y-2 mt-4">
            <BellOff size={28} className="text-gray-300 mx-auto" />
            <p className="text-sm font-bold text-gray-800">No notifications here</p>
            <p className="text-xs text-gray-400">Naye SOS alerts aur stock updates yahan real-time dikhenge.</p>
          </div>
        ) : (
          filtered.map((notif) => {
            const { bg, icon } = renderIcon(notif.iconType);
            return (
              <div
                key={notif.id}
                onClick={() => navigate(notif.route)}
                className={`bg-white p-4 rounded-2xl border flex gap-3 items-start cursor-pointer transition hover:border-red-200 ${
                  notif.unread ? 'border-red-100 shadow-xs' : 'border-gray-100'
                }`}
              >
                <div className={`${bg} w-10 h-10 rounded-xl flex items-center justify-center shrink-0`}>
                  {icon}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-extrabold text-gray-900 text-xs leading-snug">{notif.title}</h3>
                    {notif.unread && <span className="w-2 h-2 bg-red-600 rounded-full shrink-0 mt-1" />}
                  </div>
                  <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">{notif.desc}</p>
                  <div className="flex items-center justify-between mt-2">
                    <span className="text-[10px] font-bold text-gray-400">{notif.time}</span>
                    <span className="text-[10px] font-bold text-red-600 flex items-center gap-0.5">
                      Open <ArrowRight size={11} />
                    </span>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </main>
    </div>
  );
}

export default Notifications;
import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft, MapPin, Phone, Droplet, Mail, LogOut,
  Award, Heart, ShieldCheck, ChevronRight, Download, CalendarCheck
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

function getEligibilityInfo(lastDonatedDate) {
  if (!lastDonatedDate) {
    return { eligible: true, label: 'Eligible to Donate Now', sub: 'No active 90-day cooldown' };
  }
  const last = new Date(lastDonatedDate);
  if (Number.isNaN(last.getTime())) {
    return { eligible: true, label: 'Eligible to Donate Now', sub: 'Ready for SOS alerts' };
  }
  const daysPassed = Math.floor((Date.now() - last.getTime()) / (1000 * 60 * 60 * 24));
  if (daysPassed >= 90) {
    return { eligible: true, label: 'Eligible to Donate Now', sub: `Last donated ${daysPassed} days ago` };
  }
  const remaining = 90 - daysPassed;
  return {
    eligible: false,
    label: `90-Day Rest (${remaining}d left)`,
    sub: `Last donated ${daysPassed} days ago`,
  };
}

function Profile() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const apiBase = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000';

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  if (!user) {
    return (
      <div className="h-screen bg-gray-50 flex flex-col">
        <header className="bg-white px-4 py-3 flex items-center border-b border-gray-100">
          <button onClick={() => navigate(-1)} className="p-2 -ml-1 hover:bg-gray-100 rounded-full text-gray-700">
            <ArrowLeft size={20} />
          </button>
          <h1 className="text-base font-extrabold text-gray-900 ml-1">My Profile</h1>
        </header>
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-3">
          <div className="w-16 h-16 rounded-full bg-red-50 text-red-600 flex items-center justify-center">
            <Droplet size={28} />
          </div>
          <h2 className="text-lg font-extrabold text-gray-900">Login Required</h2>
          <p className="text-xs text-gray-500 max-w-xs leading-relaxed">
            Apna Blood Group, 90-day eligibility status, Hero Points aur PDF Certificate dekhne ke liye login karein.
          </p>
          <button
            onClick={() => navigate('/login')}
            className="bg-red-600 hover:bg-red-700 text-white font-bold px-7 py-3 rounded-xl text-sm shadow-md shadow-red-100 transition"
          >
            Login / Create Account
          </button>
        </div>
      </div>
    );
  }

  const roleLabels = {
    patient: 'Patient / Member',
    student_volunteer: 'Student Volunteer',
    police: 'Police First Responder',
    blood_bank_admin: 'Blood Bank Admin',
  };

  const eligibility = getEligibilityInfo(user.last_donated_date);

  return (
    <div className="h-screen bg-gray-50 flex flex-col">
      {/* Header */}
      <header className="bg-white px-4 py-3 flex items-center justify-between border-b border-gray-100 sticky top-0 z-20">
        <div className="flex items-center gap-1.5">
          <button onClick={() => navigate(-1)} className="p-2 -ml-1 hover:bg-gray-100 rounded-full text-gray-700">
            <ArrowLeft size={20} />
          </button>
          <h1 className="text-base font-extrabold text-gray-900">My Profile</h1>
        </div>
        <span className="text-[11px] font-bold bg-red-50 text-red-600 border border-red-100 px-2.5 py-1 rounded-full">
          {user.blood_group || 'O+'}
        </span>
      </header>

      <main className="flex-1 overflow-y-auto p-4 space-y-4 pb-8">
        {/* Identity Hero Card */}
        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-xs flex items-center gap-4">
          <div className="relative shrink-0">
            <div className="w-18 h-18 rounded-2xl bg-red-50 border-2 border-white shadow-sm overflow-hidden">
              <img
                src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(user.full_name)}`}
                alt={user.full_name}
                className="w-full h-full"
              />
            </div>
            <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 bg-green-500 rounded-full border-2 border-white" />
          </div>

          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-extrabold text-gray-900 truncate">{user.full_name}</h2>
            <span className="inline-block mt-1 bg-green-50 text-green-700 text-[11px] font-bold px-2.5 py-0.5 rounded-full">
              {roleLabels[user.role] || user.role}
            </span>
            <p className="text-[11px] text-gray-400 truncate mt-1">
              {user.college_or_station || 'Bhopal, Madhya Pradesh'}
            </p>
          </div>
        </div>

        {/* 90-Day Medical Eligibility Banner */}
        <div
          className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 ${
            eligibility.eligible
              ? 'bg-green-50/80 border-green-200 text-green-800'
              : 'bg-amber-50 border-amber-200 text-amber-800'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <CalendarCheck size={18} className="shrink-0" />
            <div>
              <p className="text-xs font-extrabold">{eligibility.label}</p>
              <p className="text-[11px] opacity-80">{eligibility.sub}</p>
            </div>
          </div>
          <span className="text-[10px] font-extrabold bg-white/80 px-2 py-1 rounded-lg shrink-0">
            NBTC Rule
          </span>
        </div>

        {/* Impact Stats Grid */}
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-xs flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-red-50 text-red-600 flex items-center justify-center shrink-0">
              <Heart size={20} />
            </div>
            <div>
              <h3 className="text-2xl font-extrabold text-gray-900 leading-none">{user.total_donations || 0}</h3>
              <p className="text-[11px] font-bold text-gray-400 mt-1">Donations</p>
            </div>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-xs flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
              <Award size={20} />
            </div>
            <div>
              <h3 className="text-2xl font-extrabold text-gray-900 leading-none">{user.points || 0}</h3>
              <p className="text-[11px] font-bold text-gray-400 mt-1">Hero Points</p>
            </div>
          </div>
        </div>

        {/* Contact Details List */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-xs divide-y divide-gray-50 px-4">
          <div className="py-3.5 flex items-center justify-between text-xs">
            <span className="text-gray-500 font-medium flex items-center gap-2.5">
              <Phone size={15} className="text-blue-500" /> Phone
            </span>
            <span className="font-bold text-gray-800">{user.phone}</span>
          </div>
          <div className="py-3.5 flex items-center justify-between text-xs">
            <span className="text-gray-500 font-medium flex items-center gap-2.5">
              <Mail size={15} className="text-purple-500" /> Email
            </span>
            <span className="font-bold text-gray-800 truncate max-w-[200px]">{user.email}</span>
          </div>
          <div className="py-3.5 flex items-center justify-between text-xs">
            <span className="text-gray-500 font-medium flex items-center gap-2.5">
              <MapPin size={15} className="text-red-500" /> Location / Org
            </span>
            <span className="font-bold text-gray-800 text-right">{user.college_or_station || 'Bhopal, MP'}</span>
          </div>
        </div>

        {/* Quick Action Links */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-xs divide-y divide-gray-50 overflow-hidden">
          <button
            onClick={() => navigate('/volunteer')}
            className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-gray-50 transition"
          >
            <span className="text-xs font-extrabold text-gray-800 flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-green-50 text-green-600 flex items-center justify-center">
                <Award size={16} />
              </div>
              Volunteer Hub & Bhopal Leaderboard
            </span>
            <ChevronRight size={16} className="text-gray-400" />
          </button>

          <a
            href={`${apiBase}/api/sos/certificate/${user.id}`}
            target="_blank"
            rel="noreferrer"
            className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-gray-50 transition"
          >
            <span className="text-xs font-extrabold text-gray-800 flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-red-50 text-red-600 flex items-center justify-center">
                <Download size={16} />
              </div>
              Download Donor Certificate (PDF)
            </span>
            <ChevronRight size={16} className="text-gray-400" />
          </a>

          <button
            onClick={() => navigate('/admin')}
            className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-gray-50 transition"
          >
            <span className="text-xs font-extrabold text-gray-800 flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center">
                <ShieldCheck size={16} />
              </div>
              Blood Bank Admin & ML Forecast
            </span>
            <ChevronRight size={16} className="text-gray-400" />
          </button>
        </div>

        {/* Logout */}
        <button
          onClick={handleLogout}
          className="w-full bg-red-50 hover:bg-red-100 text-red-600 font-bold py-3.5 rounded-2xl flex items-center justify-center gap-2 text-sm transition"
        >
          <LogOut size={18} /> Log Out
        </button>
      </main>
    </div>
  );
}

export default Profile;
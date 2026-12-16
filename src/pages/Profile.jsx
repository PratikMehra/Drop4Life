import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft, MapPin, Phone, Droplet, Mail, LogOut, Award, Heart,
  ShieldCheck, ChevronRight, Download, CalendarCheck, Activity,
  Lock, FileDown, HeartHandshake
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useLang, LanguageToggle } from '../context/LanguageContext';
import VolunteerApplyCard from '../components/VolunteerApplyCard';

const JOURNEY_STAGES = [
  { key: 'COLLECTED', label: 'Collected' },
  { key: 'SCREENED', label: 'Screened' },
  { key: 'SEPARATED', label: 'Separated' },
  { key: 'ISSUED_TO_HOSPITAL', label: 'Issued' },
];

function getNbtcEligibility(user) {
  if (user?.eligibility_status === 'PERM_DEFERRED') {
    return {
      eligible: false,
      ambassador: true,
      label: 'Campus Ambassador Mode',
      sub: 'NBTC permanent safety deferral active',
      ruleTag: 'Ambassador',
    };
  }

  const requiredDays = (user?.gender || 'M').toUpperCase() === 'F' ? 120 : 90;
  const ruleTag = requiredDays === 120 ? 'NBTC 120d (F)' : 'NBTC 90d (M)';

  if (!user?.last_donated_date) {
    return {
      eligible: true,
      ambassador: false,
      label: 'Eligible to Donate Whole Blood & SDP',
      sub: `No active ${requiredDays}-day cooldown • 48h Apheresis ready`,
      ruleTag,
    };
  }

  const last = new Date(user.last_donated_date);
  if (Number.isNaN(last.getTime())) {
    return { eligible: true, ambassador: false, label: 'Eligible to Donate Now', sub: 'Ready for SOS alerts', ruleTag };
  }

  const daysPassed = Math.floor((Date.now() - last.getTime()) / (1000 * 60 * 60 * 24));
  if (daysPassed >= requiredDays) {
    return {
      eligible: true,
      ambassador: false,
      label: 'Eligible to Donate Now',
      sub: `Last donated ${daysPassed} days ago (${requiredDays}d rule met)`,
      ruleTag,
    };
  }

  const remaining = requiredDays - daysPassed;
  return {
    eligible: false,
    ambassador: true,
    label: `Recovery Window (${remaining}d left)`,
    sub: `Last donated ${daysPassed}d ago • Ambassador role unlocked`,
    ruleTag,
  };
}

function Profile() {
  const navigate = useNavigate();
  const { user, logout, updateProfile } = useAuth();
  const { lang } = useLang();
  const apiBase = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000';

  const [donations, setDonations] = useState([]);
  const [genderInput, setGenderInput] = useState(user?.gender || 'M');
  const [weightInput, setWeightInput] = useState(user?.weight_kg || '');
  const [savingClinical, setSavingClinical] = useState(false);

  // DPDP Rules 2025 Granular Consent State
  const [consents, setConsents] = useState({
    SOS_DISPATCH: true,
    LOCATION_TRACKING: true,
    WHATSAPP_ALERTS: false,
  });
  const [toast, setToast] = useState('');

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  useEffect(() => {
    if (!user?.id) return;
    setGenderInput(user.gender || 'M');
    setWeightInput(user.weight_kg || '');
    api
      .get(`/api/clinical/blood-journey/${user.id}`)
      .then((res) => setDonations(res.data.donations || []))
      .catch(() => setDonations([]));
  }, [user?.id, user?.gender, user?.weight_kg]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleSaveClinical = async () => {
    setSavingClinical(true);
    try {
      await updateProfile({
        gender: genderInput,
        weight_kg: weightInput ? Number(weightInput) : null,
      });
      showToast('NBTC clinical profile updated!');
    } catch {
      showToast('Profile update fail hua.');
    } finally {
      setSavingClinical(false);
    }
  };

  const handleToggleConsent = async (purposeCode) => {
    const nextVal = !consents[purposeCode];
    setConsents((prev) => ({ ...prev, [purposeCode]: nextVal }));
    try {
      // Backend logged-in JWT se user_id leta hai
      await api.post('/api/clinical/consent', {
        purpose_code: purposeCode,
        action: nextVal ? 'GRANTED' : 'WITHDRAWN',
      });
      showToast(`DPDP Consent ${nextVal ? 'GRANTED' : 'WITHDRAWN'} logged.`);
    } catch {
      showToast('Consent sync fail hua — please retry.');
    }
  };

  const handleExportMyData = () => {
    const exportObj = {
      exported_at: new Date().toISOString(),
      compliance: 'DPDP Rules 2025 Data Principal Summary',
      profile: user,
      donations,
      consents,
    };
    const blob = new Blob([JSON.stringify(exportObj, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Drop4Life-MyData-${user?.blood_group || 'User'}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('DPDP Data Summary exported (JSON).');
  };

  if (!user) {
    return (
      <div className="h-screen bg-slate-50 flex flex-col">
        <header className="bg-white px-4 py-3 flex items-center justify-between border-b border-slate-100">
          <div className="flex items-center">
            <button onClick={() => navigate(-1)} className="p-2 -ml-1 hover:bg-slate-100 rounded-full text-slate-700">
              <ArrowLeft size={20} />
            </button>
            <h1 className="text-base font-extrabold text-slate-900 ml-1">My Profile</h1>
          </div>
          <LanguageToggle className="px-2 py-1 text-[11px]" />
        </header>
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-3">
          <div className="w-16 h-16 rounded-full bg-red-50 text-red-600 flex items-center justify-center">
            <Droplet size={28} />
          </div>
          <h2 className="text-lg font-extrabold text-slate-900">Login Required</h2>
          <p className="text-xs text-slate-500 max-w-xs leading-relaxed">
            Apna Blood Group, NBTC 90/120-day eligibility, Blood Journey, aur DPDP Privacy Controls dekhne ke liye login karein.
          </p>
          <button
            onClick={() => navigate('/login')}
            className="min-h-[46px] bg-red-600 hover:bg-red-700 text-white font-bold px-7 py-3 rounded-xl text-sm shadow-md shadow-red-100 transition"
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

  const eligibility = getNbtcEligibility(user);

  return (
    <div className="h-screen bg-slate-50 flex flex-col">
      {/* Header */}
      <header className="bg-white px-4 py-3 flex items-center justify-between border-b border-slate-100 sticky top-0 z-20">
        <div className="flex items-center gap-1.5">
          <button onClick={() => navigate(-1)} className="p-2 -ml-1 hover:bg-slate-100 rounded-full text-slate-700">
            <ArrowLeft size={20} />
          </button>
          <h1 className="text-base font-extrabold text-slate-900">
            {lang === 'hi' ? 'मेरी प्रोफ़ाइल' : 'My Profile'}
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <LanguageToggle className="px-2 py-1 text-[11px]" />
          <span className="text-[11px] font-extrabold bg-red-50 text-red-600 border border-red-100 px-2.5 py-1 rounded-full">
            {user.blood_group || 'O+'}
          </span>
        </div>
      </header>

      {toast && (
        <div className="mx-4 mt-3 bg-slate-900 text-white text-xs font-bold px-3.5 py-2.5 rounded-xl shadow-md">
          {toast}
        </div>
      )}

      <main className="flex-1 overflow-y-auto p-4 space-y-4 pb-10">
        {/* Identity Hero Card */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 flex items-center gap-3.5">
          <div className="relative shrink-0">
            <div className="w-16 h-16 rounded-2xl bg-red-50 border-2 border-white shadow-sm overflow-hidden">
              <img
                src={
                  user.avatar_url ||
                  `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(user.full_name)}`
                }
                alt={user.full_name}
                className="w-full h-full object-cover"
              />
            </div>
            <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 bg-emerald-500 rounded-full border-2 border-white" />
          </div>

          <div className="min-w-0 flex-1">
            <h2 className="text-base font-extrabold text-slate-900 truncate">{user.full_name}</h2>
            <span className="inline-block mt-1 bg-emerald-50 text-emerald-700 text-[11px] font-bold px-2.5 py-0.5 rounded-full">
              {roleLabels[user.role] || user.role}
            </span>
            <p className="text-[11px] text-slate-400 truncate mt-1">
              {user.college_or_station || 'Bhopal, Madhya Pradesh'}
            </p>
          </div>
        </div>

        {/* NBTC 2025 Gender & Modality Eligibility Banner */}
        <div
          className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 ${
            eligibility.eligible
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-purple-50 border-purple-200 text-purple-900'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {eligibility.eligible ? (
              <CalendarCheck size={18} className="shrink-0 text-emerald-600" />
            ) : (
              <HeartHandshake size={18} className="shrink-0 text-purple-600" />
            )}
            <div>
              <p className="text-xs font-extrabold">{eligibility.label}</p>
              <p className="text-[11px] opacity-85">{eligibility.sub}</p>
            </div>
          </div>
          <span className="text-[10px] font-extrabold bg-white px-2 py-1 rounded-lg shrink-0">
            {eligibility.ruleTag}
          </span>
        </div>

        {/* Apply for Verified Volunteer / Police Role (Sirf 'patient' users ko dikhega) */}
        <VolunteerApplyCard />

        {/* Clinical NBTC Settings (Gender + Weight kg) */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 space-y-2.5">
          <p className="text-[11px] font-extrabold text-slate-500 uppercase">NBTC Clinical Profile</p>
          <div className="grid grid-cols-12 gap-2 items-end">
            <div className="col-span-5">
              <label className="text-[10px] font-bold text-slate-500">Gender (90d / 120d)</label>
              <select
                value={genderInput}
                onChange={(e) => setGenderInput(e.target.value)}
                className="w-full mt-1 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2 text-xs font-bold text-slate-800 outline-none"
              >
                <option value="M">Male (90d)</option>
                <option value="F">Female (120d)</option>
                <option value="O">Other (90d)</option>
              </select>
            </div>
            <div className="col-span-4">
              <label className="text-[10px] font-bold text-slate-500">Weight (kg)</label>
              <input
                type="number"
                min="35"
                max="180"
                placeholder="≥ 50 kg"
                value={weightInput}
                onChange={(e) => setWeightInput(e.target.value)}
                className="w-full mt-1 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2 text-xs font-bold text-slate-800 outline-none tabular-nums"
              />
            </div>
            <button
              type="button"
              disabled={savingClinical}
              onClick={handleSaveClinical}
              className="col-span-3 min-h-[36px] bg-slate-900 hover:bg-red-600 text-white text-xs font-extrabold rounded-xl transition"
            >
              {savingClinical ? '...' : 'Save'}
            </button>
          </div>
        </div>

        {/* Impact Stats Grid */}
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-white p-4 rounded-2xl border border-slate-200/80 flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-red-50 text-red-600 flex items-center justify-center shrink-0">
              <Heart size={20} />
            </div>
            <div>
              <h3 className="text-2xl font-extrabold text-slate-900 leading-none tabular-nums">
                {donations.length || user.total_donations || 0}
              </h3>
              <p className="text-[11px] font-bold text-slate-400 mt-1">Donations</p>
            </div>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-slate-200/80 flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
              <Award size={20} />
            </div>
            <div>
              <h3 className="text-2xl font-extrabold text-slate-900 leading-none tabular-nums">{user.points || 0}</h3>
              <p className="text-[11px] font-bold text-slate-400 mt-1">Hero Points</p>
            </div>
          </div>
        </div>

        {/* Blood Journey Timeline & Personal Mini-Physical Vitals Log */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-extrabold text-slate-900 uppercase flex items-center gap-1.5">
              <Activity size={14} className="text-red-600" /> Blood Journey & Vitals Log
            </h3>
            <span className="text-[10px] font-bold text-slate-400">Anonymized Tracking</span>
          </div>

          {donations.length === 0 ? (
            <div className="bg-slate-50 border border-slate-200/70 rounded-xl p-3.5 space-y-2">
              <p className="text-xs font-bold text-slate-700">No donations recorded yet</p>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                Complete a verified mission using your 4-Digit Arrival PIN to track your unit from <b>Collected → Screened → Issued to Hospital</b> alongside your Hb & BP vitals.
              </p>
            </div>
          ) : (
            donations.slice(0, 3).map((don) => {
              const stageIndex = Math.max(
                0,
                JOURNEY_STAGES.findIndex((s) => s.key === don.journey_stage)
              );
              return (
                <div key={don.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-extrabold text-slate-900">
                      {don.blood_banks?.bank_name || 'Licensed Blood Centre'}
                    </span>
                    <span className="text-[10px] font-bold text-slate-500 tabular-nums">
                      {don.donated_at ? new Date(don.donated_at).toLocaleDateString() : 'Recent'}
                    </span>
                  </div>

                  {/* 4-Stage Blood Journey Bar */}
                  <div className="grid grid-cols-4 gap-1">
                    {JOURNEY_STAGES.map((st, idx) => (
                      <div key={st.key} className="space-y-1">
                        <div className={`h-1.5 rounded-full ${idx <= stageIndex ? 'bg-emerald-600' : 'bg-slate-200'}`} />
                        <p className={`text-[9px] font-bold text-center ${idx <= stageIndex ? 'text-emerald-700' : 'text-slate-400'}`}>
                          {st.label}
                        </p>
                      </div>
                    ))}
                  </div>

                  {/* Mini-Physical Vitals (Hb & BP) */}
                  <div className="flex items-center gap-3 text-[11px] font-bold text-slate-600 pt-0.5 tabular-nums">
                    <span>Type: <b className="text-slate-900">{don.donation_type}</b></span>
                    {don.hb_level && <span>Hb: <b className="text-emerald-700">{don.hb_level} g/dL</b></span>}
                    {don.bp_reading && <span>BP: <b className="text-slate-900">{don.bp_reading}</b></span>}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Contact Details */}
        <div className="bg-white rounded-2xl border border-slate-200/80 divide-y divide-slate-100 px-4">
          <div className="py-3 flex items-center justify-between text-xs">
            <span className="text-slate-500 font-medium flex items-center gap-2.5">
              <Phone size={15} className="text-blue-500" /> Phone
            </span>
            <span className="font-bold text-slate-800 tabular-nums">{user.phone || 'Not linked'}</span>
          </div>
          <div className="py-3 flex items-center justify-between text-xs">
            <span className="text-slate-500 font-medium flex items-center gap-2.5">
              <Mail size={15} className="text-purple-500" /> Email
            </span>
            <span className="font-bold text-slate-800 truncate max-w-[200px]">{user.email}</span>
          </div>
          <div className="py-3 flex items-center justify-between text-xs">
            <span className="text-slate-500 font-medium flex items-center gap-2.5">
              <MapPin size={15} className="text-red-500" /> Location / Org
            </span>
            <span className="font-bold text-slate-800 text-right">{user.college_or_station || 'Bhopal, MP'}</span>
          </div>
        </div>

        {/* DPDP Rules 2025 Privacy & Consent Center */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-extrabold text-slate-900 uppercase flex items-center gap-1.5">
              <Lock size={14} className="text-blue-600" /> DPDP 2025 Privacy & Consent
            </h3>
            <span className="text-[10px] font-bold bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full">
              Audit Logged
            </span>
          </div>

          <div className="space-y-2">
            {[
              { code: 'SOS_DISPATCH', label: 'Emergency SOS Matching Alerts' },
              { code: 'LOCATION_TRACKING', label: 'Live GPS Only During Active Mission' },
              { code: 'WHATSAPP_ALERTS', label: 'Optional WhatsApp Utility Notifications' },
            ].map((item) => (
              <button
                key={item.code}
                type="button"
                onClick={() => handleToggleConsent(item.code)}
                className="w-full p-2.5 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-between text-xs"
              >
                <span className="font-bold text-slate-800 text-left">{item.label}</span>
                <span
                  className={`w-10 h-5 rounded-full p-0.5 transition flex items-center shrink-0 ${
                    consents[item.code] ? 'bg-emerald-600 justify-end' : 'bg-slate-300 justify-start'
                  }`}
                >
                  <span className="w-4 h-4 rounded-full bg-white shadow-xs" />
                </span>
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleExportMyData}
            className="w-full min-h-[40px] bg-slate-100 hover:bg-slate-200 text-slate-800 font-extrabold text-xs rounded-xl flex items-center justify-center gap-1.5"
          >
            <FileDown size={14} /> Export My Data Summary (JSON)
          </button>

          <p className="text-[10px] text-slate-400 leading-relaxed">
            DPDP Act Section 8(7): Statutory blood-bank donation records are retained for 5 years under Drugs & Cosmetics Rule 122-P.
          </p>
        </div>

        {/* Quick Action Links */}
        <div className="bg-white rounded-2xl border border-slate-200/80 divide-y divide-slate-100 overflow-hidden">
          <button
            onClick={() => navigate('/volunteer')}
            className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-slate-50 transition"
          >
            <span className="text-xs font-extrabold text-slate-800 flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <Award size={16} />
              </div>
              Responder Hub, RapidPass QR & Squads
            </span>
            <ChevronRight size={16} className="text-slate-400" />
          </button>

          <a
            href={`${apiBase}/api/sos/certificate/${user.id}`}
            target="_blank"
            rel="noreferrer"
            className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-slate-50 transition"
          >
            <span className="text-xs font-extrabold text-slate-800 flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-red-50 text-red-600 flex items-center justify-center">
                <Download size={16} />
              </div>
              Download Donor Certificate (PDF)
            </span>
            <ChevronRight size={16} className="text-slate-400" />
          </a>

          {user.role === 'blood_bank_admin' && (
            <button
              onClick={() => navigate('/admin')}
              className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-slate-50 transition"
            >
              <span className="text-xs font-extrabold text-slate-800 flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center">
                  <ShieldCheck size={16} />
                </div>
                Widescreen Blood Bank Command Center
              </span>
              <ChevronRight size={16} className="text-slate-400" />
            </button>
          )}
        </div>

        {/* Logout */}
        <button
          onClick={handleLogout}
          className="w-full min-h-[46px] bg-red-50 hover:bg-red-100 text-red-600 font-bold py-3 rounded-2xl flex items-center justify-center gap-2 text-sm transition"
        >
          <LogOut size={18} /> Log Out
        </button>
      </main>
    </div>
  );
}

export default Profile;
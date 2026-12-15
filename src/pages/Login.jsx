import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { GoogleLogin } from '@react-oauth/google';
import {
  Droplets, Mail, Lock, User, Phone, Loader2, ShieldCheck, CheckCircle2
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'];

function Login() {
  const navigate = useNavigate();
  const { login, signup, phoneLogin, phoneSignup, googleLogin, updateProfile } = useAuth();

  const [isSignup, setIsSignup] = useState(false);
  const [authMethod, setAuthMethod] = useState('phone'); // 'phone' | 'email'
  const [onboardingMode, setOnboardingMode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    password: '',
    role: 'patient',
    blood_group: 'O+',
    gender: 'M',
    college_or_station: '',
  });

  const hasGoogleClientId = Boolean(import.meta.env.VITE_GOOGLE_CLIENT_ID);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (authMethod === 'phone') {
        if (isSignup) {
          await phoneSignup({
            full_name: form.full_name,
            phone: form.phone,
            password: form.password,
            role: form.role,
            blood_group: form.blood_group,
            gender: form.gender,
            college_or_station: form.college_or_station,
          });
        } else {
          await phoneLogin(form.phone, form.password);
        }
      } else {
        if (isSignup) {
          await signup(form);
        } else {
          await login(form.email, form.password);
        }
      }
      navigate('/home');
    } catch (err) {
      setError(err.response?.data?.detail || 'Server se connect nahi ho paya. Backend chalu hai na?');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSuccess = async (credentialResponse) => {
    setError('');
    setLoading(true);
    try {
      const data = await googleLogin(credentialResponse.credential);
      if (data.needs_onboarding) {
        setForm((prev) => ({
          ...prev,
          full_name: data.user?.full_name || prev.full_name,
          blood_group: data.user?.blood_group || 'O+',
          role: data.user?.role || 'patient',
          gender: data.user?.gender || 'M',
        }));
        setOnboardingMode(true);
      } else {
        navigate('/home');
      }
    } catch (err) {
      setError(err.response?.data?.detail || 'Google sign-in failed. Retry karein.');
    } finally {
      setLoading(false);
    }
  };

  const handleOnboardingSave = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await updateProfile({
        phone: form.phone,
        role: form.role,
        blood_group: form.blood_group,
        gender: form.gender,
        college_or_station: form.college_or_station || 'Bhopal',
      });
      navigate('/home');
    } catch (err) {
      setError(err.response?.data?.detail || 'Profile save nahi ho payi.');
    } finally {
      setLoading(false);
    }
  };

  // --- First-Time Google User Quick Onboarding ---
  if (onboardingMode) {
    return (
      <div className="h-screen bg-white px-6 py-8 flex flex-col items-center overflow-y-auto pb-12">
        <div className="text-center mb-6">
          <div className="bg-green-50 w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-3">
            <CheckCircle2 className="text-green-600 w-8 h-8" />
          </div>
          <h1 className="text-2xl font-extrabold text-gray-900">Complete Your Profile</h1>
          <p className="text-gray-500 text-xs mt-1">
            Emergency matching & NBTC eligibility ke liye 10-second setup
          </p>
        </div>

        {error && (
          <div className="w-full max-w-sm bg-red-50 border border-red-200 text-red-600 text-xs font-semibold px-4 py-3 rounded-xl mb-4">
            {error}
          </div>
        )}

        <form onSubmit={handleOnboardingSave} className="w-full max-w-sm space-y-3.5">
          <div className="flex items-center bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-3">
            <Phone size={18} className="text-gray-400 mr-2.5" />
            <input
              type="tel"
              name="phone"
              required
              placeholder="10-Digit Mobile Number (+91)"
              value={form.phone}
              onChange={handleChange}
              className="w-full bg-transparent outline-none text-sm text-gray-800"
            />
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="text-[11px] font-bold text-gray-500 ml-1">Blood Group</label>
              <select
                name="blood_group"
                value={form.blood_group}
                onChange={handleChange}
                className="w-full mt-1 bg-gray-50 border border-gray-200 rounded-xl px-2.5 py-2.5 text-sm font-bold text-red-600 outline-none"
              >
                {BLOOD_GROUPS.map((bg) => (
                  <option key={bg} value={bg}>{bg}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-[11px] font-bold text-gray-500 ml-1">Gender</label>
              <select
                name="gender"
                value={form.gender}
                onChange={handleChange}
                className="w-full mt-1 bg-gray-50 border border-gray-200 rounded-xl px-2.5 py-2.5 text-sm font-semibold text-gray-700 outline-none"
              >
                <option value="M">Male</option>
                <option value="F">Female</option>
                <option value="O">Other</option>
              </select>
            </div>

            <div>
              <label className="text-[11px] font-bold text-gray-500 ml-1">Role</label>
              <select
                name="role"
                value={form.role}
                onChange={handleChange}
                className="w-full mt-1 bg-gray-50 border border-gray-200 rounded-xl px-2 py-2.5 text-xs font-semibold text-gray-700 outline-none"
              >
                <option value="patient">Patient</option>
                <option value="student_volunteer">Volunteer</option>
                <option value="police">Police</option>
                <option value="blood_bank_admin">Bank Admin</option>
              </select>
            </div>
          </div>

          {(form.role === 'student_volunteer' || form.role === 'police') && (
            <div className="flex items-center bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-3">
              <ShieldCheck size={18} className="text-gray-400 mr-2.5" />
              <input
                type="text"
                name="college_or_station"
                placeholder={form.role === 'police' ? 'Police Station (e.g., MP Nagar)' : 'College (e.g., RGPV Bhopal)'}
                value={form.college_or_station}
                onChange={handleChange}
                className="w-full bg-transparent outline-none text-sm text-gray-800"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-red-600 text-white font-bold py-3.5 rounded-xl shadow-lg shadow-red-200 hover:bg-red-700 transition flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {loading ? <Loader2 size={18} className="animate-spin" /> : 'Save & Enter Drop4Life'}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="h-screen bg-white px-6 py-6 flex flex-col items-center overflow-y-auto pb-12">
      {/* Brand Header (Existing Red-White Theme) */}
      <div className="text-center mb-5">
        <div className="bg-red-50 w-15 h-15 rounded-full flex items-center justify-center mx-auto mb-2.5">
          <Droplets className="text-red-600 w-8 h-8" />
        </div>
        <h1 className="text-3xl font-extrabold text-red-600">Drop4Life</h1>
        <p className="text-gray-500 text-xs mt-1">Be a Hero. Save a Life.</p>
      </div>

      {/* Login / Create Account Switcher */}
      <div className="w-full max-w-sm bg-gray-100 p-1 rounded-xl flex mb-4">
        <button
          type="button"
          onClick={() => { setIsSignup(false); setError(''); }}
          className={`flex-1 py-2 rounded-lg text-sm font-bold transition ${
            !isSignup ? 'bg-white text-red-600 shadow-sm' : 'text-gray-500'
          }`}
        >
          Login
        </button>
        <button
          type="button"
          onClick={() => { setIsSignup(true); setError(''); }}
          className={`flex-1 py-2 rounded-lg text-sm font-bold transition ${
            isSignup ? 'bg-white text-red-600 shadow-sm' : 'text-gray-500'
          }`}
        >
          Create Account
        </button>
      </div>

      {/* Phone vs Email Pill Switcher */}
      <div className="w-full max-w-sm flex gap-2 mb-4">
        <button
          type="button"
          onClick={() => { setAuthMethod('phone'); setError(''); }}
          className={`flex-1 py-2 rounded-xl text-xs font-bold border flex items-center justify-center gap-1.5 transition ${
            authMethod === 'phone'
              ? 'bg-red-50 border-red-300 text-red-600'
              : 'bg-white border-gray-200 text-gray-500'
          }`}
        >
          <Phone size={14} /> Mobile Number
        </button>
        <button
          type="button"
          onClick={() => { setAuthMethod('email'); setError(''); }}
          className={`flex-1 py-2 rounded-xl text-xs font-bold border flex items-center justify-center gap-1.5 transition ${
            authMethod === 'email'
              ? 'bg-red-50 border-red-300 text-red-600'
              : 'bg-white border-gray-200 text-gray-500'
          }`}
        >
          <Mail size={14} /> Email
        </button>
      </div>

      {error && (
        <div className="w-full max-w-sm bg-red-50 border border-red-200 text-red-600 text-xs font-semibold px-4 py-3 rounded-xl mb-3">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="w-full max-w-sm space-y-3">
        {isSignup && (
          <div className="flex items-center bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-3">
            <User size={18} className="text-gray-400 mr-2.5 shrink-0" />
            <input
              type="text"
              name="full_name"
              required
              placeholder="Full Name (e.g., Pratik Mehra)"
              value={form.full_name}
              onChange={handleChange}
              className="w-full bg-transparent outline-none text-sm text-gray-800"
            />
          </div>
        )}

        {/* Phone Input (shown when Phone mode OR Email Signup) */}
        {(authMethod === 'phone' || isSignup) && (
          <div className="flex items-center bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-3">
            <Phone size={18} className="text-gray-400 mr-2.5 shrink-0" />
            <span className="text-xs font-bold text-gray-500 mr-2">+91</span>
            <input
              type="tel"
              name="phone"
              required
              placeholder="10-Digit Mobile Number"
              value={form.phone}
              onChange={handleChange}
              className="w-full bg-transparent outline-none text-sm text-gray-800"
            />
          </div>
        )}

        {/* Email Input (shown when Email mode) */}
        {authMethod === 'email' && (
          <div className="flex items-center bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-3">
            <Mail size={18} className="text-gray-400 mr-2.5 shrink-0" />
            <input
              type="email"
              name="email"
              required
              placeholder="Email Address"
              value={form.email}
              onChange={handleChange}
              className="w-full bg-transparent outline-none text-sm text-gray-800"
            />
          </div>
        )}

        {/* Role, Blood Group & Gender (for Signup) */}
        {isSignup && (
          <>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="text-[11px] font-bold text-gray-500 ml-1">Role</label>
                <select
                  name="role"
                  value={form.role}
                  onChange={handleChange}
                  className="w-full mt-1 bg-gray-50 border border-gray-200 rounded-xl px-2 py-2.5 text-xs font-semibold text-gray-700 outline-none"
                >
                  <option value="patient">Patient</option>
                  <option value="student_volunteer">Volunteer</option>
                  <option value="police">Police</option>
                  <option value="blood_bank_admin">Admin</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] font-bold text-gray-500 ml-1">Blood</label>
                <select
                  name="blood_group"
                  value={form.blood_group}
                  onChange={handleChange}
                  className="w-full mt-1 bg-gray-50 border border-gray-200 rounded-xl px-2.5 py-2.5 text-sm font-bold text-red-600 outline-none"
                >
                  {BLOOD_GROUPS.map((bg) => (
                    <option key={bg} value={bg}>{bg}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[11px] font-bold text-gray-500 ml-1">Gender</label>
                <select
                  name="gender"
                  value={form.gender}
                  onChange={handleChange}
                  className="w-full mt-1 bg-gray-50 border border-gray-200 rounded-xl px-2.5 py-2.5 text-sm font-semibold text-gray-700 outline-none"
                >
                  <option value="M">Male</option>
                  <option value="F">Female</option>
                  <option value="O">Other</option>
                </select>
              </div>
            </div>

            {(form.role === 'student_volunteer' || form.role === 'police') && (
              <div className="flex items-center bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-3">
                <ShieldCheck size={18} className="text-gray-400 mr-2.5 shrink-0" />
                <input
                  type="text"
                  name="college_or_station"
                  placeholder={form.role === 'police' ? 'Police Station (e.g., MP Nagar)' : 'College (e.g., RGPV Bhopal)'}
                  value={form.college_or_station}
                  onChange={handleChange}
                  className="w-full bg-transparent outline-none text-sm text-gray-800"
                />
              </div>
            )}
          </>
        )}

        <div className="flex items-center bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-3">
          <Lock size={18} className="text-gray-400 mr-2.5 shrink-0" />
          <input
            type="password"
            name="password"
            required
            placeholder={authMethod === 'phone' ? 'Password / 4-Digit PIN' : 'Password'}
            value={form.password}
            onChange={handleChange}
            className="w-full bg-transparent outline-none text-sm text-gray-800"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-red-600 text-white font-bold py-3.5 rounded-xl shadow-lg shadow-red-200 hover:bg-red-700 transition flex items-center justify-center gap-2 disabled:opacity-60"
        >
          {loading ? (
            <Loader2 size={18} className="animate-spin" />
          ) : isSignup ? (
            'Create Account & Continue'
          ) : (
            `Login with ${authMethod === 'phone' ? 'Mobile' : 'Email'}`
          )}
        </button>
      </form>

      {/* Divider + Google Sign-In */}
      <div className="w-full max-w-sm flex items-center gap-3 my-4">
        <div className="flex-1 h-px bg-gray-200" />
        <span className="text-[11px] font-bold text-gray-400 uppercase">OR</span>
        <div className="flex-1 h-px bg-gray-200" />
      </div>

      <div className="w-full max-w-sm flex flex-col items-center">
        {hasGoogleClientId ? (
          <GoogleLogin
            onSuccess={handleGoogleSuccess}
            onError={() => setError('Google Login cancel ya fail hua.')}
            theme="outline"
            size="large"
            width="340"
            text={isSignup ? 'signup_with' : 'signin_with'}
          />
        ) : (
          <button
            type="button"
            onClick={() =>
              setError('Google Login activate karne ke liye .env mein VITE_GOOGLE_CLIENT_ID add karein (free Google Cloud Console se).')
            }
            className="w-full bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 font-bold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-2 transition"
          >
            <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="G" className="w-4 h-4" />
            Continue with Google
          </button>
        )}
      </div>

      <button
        onClick={() => navigate('/sos')}
        className="mt-5 text-xs font-bold text-red-600 hover:underline transition"
      >
        Medical Emergency? Send SOS without Login →
      </button>
    </div>
  );
}

export default Login;
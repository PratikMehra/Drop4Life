import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Droplets, Mail, Lock, User, Phone, Loader2, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

function Login() {
  const navigate = useNavigate();
  const { login, signup } = useAuth();

  const [isSignup, setIsSignup] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    password: '',
    role: 'patient',
    blood_group: 'O+',
    college_or_station: '',
  });

  const bloodGroups = ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'];

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (isSignup) {
        await signup(form);
      } else {
        await login(form.email, form.password);
      }
      navigate('/home');
    } catch (err) {
      setError(err.response?.data?.detail || 'Server se connect nahi ho paya. Backend chalu hai na?');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-screen bg-white px-6 py-6 flex flex-col items-center overflow-y-auto pb-12">
      <div className="text-center mb-6">
        <div className="bg-red-50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-3">
          <Droplets className="text-red-600 w-9 h-9" />
        </div>
        <h1 className="text-4xl font-extrabold text-red-600">Drop4Life</h1>
        <p className="text-gray-500 text-sm mt-1">Be a Hero. Save a Life.</p>
      </div>

      {/* Login / Signup Switch Tabs */}
      <div className="w-full max-w-sm bg-gray-100 p-1 rounded-xl flex mb-5">
        <button
          type="button"
          onClick={() => { setIsSignup(false); setError(''); }}
          className={`flex-1 py-2 rounded-lg text-sm font-bold transition ${!isSignup ? 'bg-white text-red-600 shadow-sm' : 'text-gray-500'}`}
        >
          Login
        </button>
        <button
          type="button"
          onClick={() => { setIsSignup(true); setError(''); }}
          className={`flex-1 py-2 rounded-lg text-sm font-bold transition ${isSignup ? 'bg-white text-red-600 shadow-sm' : 'text-gray-500'}`}
        >
          Create Account
        </button>
      </div>

      {error && (
        <div className="w-full max-w-sm bg-red-50 border border-red-200 text-red-600 text-xs font-semibold px-4 py-3 rounded-xl mb-4">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="w-full max-w-sm space-y-3.5">
        {isSignup && (
          <>
            <div className="flex items-center bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-3">
              <User size={18} className="text-gray-400 mr-2.5" />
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

            <div className="flex items-center bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-3">
              <Phone size={18} className="text-gray-400 mr-2.5" />
              <input
                type="tel"
                name="phone"
                required
                placeholder="Mobile Number (+91 ...)"
                value={form.phone}
                onChange={handleChange}
                className="w-full bg-transparent outline-none text-sm text-gray-800"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-bold text-gray-500 ml-1">Role</label>
                <select
                  name="role"
                  value={form.role}
                  onChange={handleChange}
                  className="w-full mt-1 bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-sm font-semibold text-gray-700 outline-none"
                >
                  <option value="patient">Patient / User</option>
                  <option value="student_volunteer">Student Volunteer</option>
                  <option value="police">Police Responder</option>
                  <option value="blood_bank_admin">Blood Bank Admin</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] font-bold text-gray-500 ml-1">Blood Group</label>
                <select
                  name="blood_group"
                  value={form.blood_group}
                  onChange={handleChange}
                  className="w-full mt-1 bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-sm font-bold text-red-600 outline-none"
                >
                  {bloodGroups.map((bg) => (
                    <option key={bg} value={bg}>{bg}</option>
                  ))}
                </select>
              </div>
            </div>

            {(form.role === 'student_volunteer' || form.role === 'police') && (
              <div className="flex items-center bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-3">
                <ShieldCheck size={18} className="text-gray-400 mr-2.5" />
                <input
                  type="text"
                  name="college_or_station"
                  placeholder={form.role === 'police' ? 'Police Station (e.g., MP Nagar Thana)' : 'College Name (e.g., MANIT Bhopal)'}
                  value={form.college_or_station}
                  onChange={handleChange}
                  className="w-full bg-transparent outline-none text-sm text-gray-800"
                />
              </div>
            )}
          </>
        )}

        <div className="flex items-center bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-3">
          <Mail size={18} className="text-gray-400 mr-2.5" />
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

        <div className="flex items-center bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-3">
          <Lock size={18} className="text-gray-400 mr-2.5" />
          <input
            type="password"
            name="password"
            required
            placeholder="Password"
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
          {loading ? <Loader2 size={20} className="animate-spin" /> : (isSignup ? 'Sign Up & Continue' : 'Login to Drop4Life')}
        </button>
      </form>

      <button
        onClick={() => navigate('/home')}
        className="mt-5 text-xs font-semibold text-gray-400 hover:text-red-600 transition"
      >
        Skip for Emergency Guest Access →
      </button>
    </div>
  );
}

export default Login;
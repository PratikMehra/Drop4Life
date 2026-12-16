import { useState, useEffect } from 'react';
import { ShieldPlus, Clock, CheckCircle2, XCircle } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function VolunteerApplyCard() {
  const { user, logout } = useAuth();
  const [myReq, setMyReq] = useState(null);
  const [role, setRole] = useState('student_volunteer');
  const [organization, setOrganization] = useState(user?.college_or_station || '');
  const [idRef, setIdRef] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => {
    if (!user || user.role !== 'patient') return;
    api.get('/api/roles/my-request')
      .then((res) => setMyReq(res.data.request))
      .catch(() => {});
  }, [user]);

  if (!user || user.role !== 'patient') return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setErr('');
    setMsg('');
    try {
      const res = await api.post('/api/roles/apply', {
        requested_role: role,
        organization,
        id_reference: idRef,
      });
      setMyReq(res.data.request);
      setMsg(res.data.message);
    } catch (error) {
      setErr(error.response?.data?.detail || 'Application submit nahi ho payi.');
    } finally {
      setSubmitting(false);
    }
  };

  if (myReq?.status === 'PENDING') {
    return (
      <div className="bg-amber-50 border border-amber-200 p-4 rounded-2xl space-y-1.5">
        <div className="flex items-center gap-2 text-amber-900 font-extrabold text-xs">
          <Clock size={15} className="text-amber-600 shrink-0" />
          Responder Verification Pending
        </div>
        <p className="text-[11px] text-amber-800 leading-relaxed">
          Role: <b>{myReq.requested_role === 'police' ? 'Police Responder' : 'Student Volunteer'}</b> ({myReq.organization}). Blood Bank Admin approve karte hi aapka responder access unlock ho jayega.
        </p>
      </div>
    );
  }

  if (myReq?.status === 'APPROVED') {
    return (
      <div className="bg-emerald-50 border border-emerald-200 p-4 rounded-2xl space-y-2">
        <div className="flex items-center gap-2 text-emerald-900 font-extrabold text-xs">
          <CheckCircle2 size={15} className="text-emerald-600 shrink-0" />
          Application Approved!
        </div>
        <p className="text-[11px] text-emerald-800">
          Naya role activate karne ke liye ek baar logout karke dobara login karein.
        </p>
        <button
          onClick={logout}
          className="bg-emerald-700 text-white text-xs font-extrabold px-3.5 py-2 rounded-xl"
        >
          Refresh Session (Re-Login)
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="bg-white p-4 rounded-2xl border border-slate-200/80 space-y-3">
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
          <ShieldPlus size={16} />
        </div>
        <div>
          <h3 className="text-xs font-extrabold text-slate-900">Become a Verified Responder</h3>
          <p className="text-[11px] text-slate-500">Student Volunteer ya Police First Responder ke liye apply karein</p>
        </div>
      </div>

      {myReq?.status === 'REJECTED' && (
        <p className="text-[11px] font-bold text-red-600 flex items-center gap-1">
          <XCircle size={13} /> Pichli request reject hui thi — sahi details ke saath dobara apply karein.
        </p>
      )}
      {err && <p className="text-[11px] font-bold text-red-600">{err}</p>}
      {msg && <p className="text-[11px] font-bold text-emerald-700">{msg}</p>}

      <div className="grid grid-cols-2 gap-2">
        {[
          { id: 'student_volunteer', label: 'Student Volunteer' },
          { id: 'police', label: 'Police Responder' },
        ].map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => setRole(opt.id)}
            className={`py-2 rounded-xl text-xs font-extrabold border transition ${
              role === opt.id
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-slate-50 text-slate-600 border-slate-200'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      <input
        type="text"
        required
        value={organization}
        onChange={(e) => setOrganization(e.target.value)}
        placeholder={role === 'police' ? 'Police Station / Thana Name' : 'College / University Name (e.g., SoIT RGPV)'}
        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 outline-none"
      />

      <input
        type="text"
        value={idRef}
        onChange={(e) => setIdRef(e.target.value)}
        placeholder={role === 'police' ? 'Badge / Belt No. (Optional)' : 'Enrollment / Roll No. (Optional)'}
        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 outline-none"
      />

      <button
        type="submit"
        disabled={submitting}
        className="w-full min-h-[40px] bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-extrabold rounded-xl transition"
      >
        {submitting ? 'Submitting...' : 'Submit for Admin Approval'}
      </button>
    </form>
  );
}
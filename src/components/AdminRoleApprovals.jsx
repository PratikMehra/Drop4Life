import { useState, useEffect } from 'react';
import { UserCheck, Check, X, RefreshCw } from 'lucide-react';
import api from '../services/api';

export default function AdminRoleApprovals({ onToast }) {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');

  const loadPending = async () => {
    setLoading(true);
    try {
      const res = await api.get('/api/roles/pending');
      setRequests(res.data.requests || []);
    } catch {
      setRequests([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPending();
  }, []);

  const handleReview = async (id, action) => {
    setBusyId(id);
    try {
      await api.post(`/api/roles/${id}/review`, { action });
      setRequests((prev) => prev.filter((r) => r.id !== id));
      onToast?.(action === 'APPROVE' ? 'Responder approved & activated!' : 'Request rejected.');
    } catch (err) {
      onToast?.(err.response?.data?.detail || 'Review fail hua.', 'error');
    } finally {
      setBusyId('');
    }
  };

  if (!loading && requests.length === 0) return null;

  return (
    <div className="bg-white rounded-2xl border border-blue-200 p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
          <UserCheck size={15} className="text-blue-600" />
          Pending Volunteer / Police Approvals ({requests.length})
        </h2>
        <button onClick={loadPending} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer">
          <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
        {requests.map((r) => (
          <div key={r.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs font-extrabold text-slate-900 truncate">
                {r.applicant?.full_name || 'Applicant'}{' '}
                <span className="text-red-600">({r.applicant?.blood_group || 'O+'})</span>
              </p>
              <p className="text-[11px] font-bold text-blue-700">
                {r.requested_role === 'police' ? 'Police Responder' : 'Student Volunteer'} • {r.organization}
              </p>
              {r.id_reference && (
                <p className="text-[10px] text-slate-500 font-mono">ID: {r.id_reference}</p>
              )}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                disabled={busyId === r.id}
                onClick={() => handleReview(r.id, 'APPROVE')}
                className="w-8 h-8 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white flex items-center justify-center disabled:opacity-40 cursor-pointer"
                title="Approve"
              >
                <Check size={15} />
              </button>
              <button
                disabled={busyId === r.id}
                onClick={() => handleReview(r.id, 'REJECT')}
                className="w-8 h-8 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 flex items-center justify-center disabled:opacity-40 cursor-pointer"
                title="Reject"
              >
                <X size={15} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
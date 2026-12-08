import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  ArrowLeft, Phone, Share2, MapPin, Shield, Navigation,
  RefreshCw, Repeat, CheckCircle2, Loader2, UserCheck
} from 'lucide-react';
import api from '../services/api';

function NearbyDonors() {
  const navigate = useNavigate();
  const location = useLocation();

  const [sosData, setSosData] = useState(location.state?.sosResult || null);
  const [volunteers, setVolunteers] = useState(location.state?.sosResult?.matched_volunteers || []);
  const [loading, setLoading] = useState(false);
  const [acceptingId, setAcceptingId] = useState(null);

  // Agar user Home se direct /donors par aaye toh latest active SOS load karein
  const loadLatestSOS = async () => {
    setLoading(true);
    try {
      const activeRes = await api.get('/api/sos/active');
      const latest = activeRes.data.requests?.[0];
      if (!latest) {
        setLoading(false);
        return;
      }
      const detailRes = await api.get(`/api/sos/request/${latest.id}`);
      const mapped = (detailRes.data.dispatches || []).map((d) => ({
        dispatch_id: d.id,
        volunteer_id: d.volunteer_id,
        full_name: d.users?.full_name || 'Volunteer',
        phone: d.users?.phone || '',
        role: d.users?.role || 'student_volunteer',
        blood_group: d.users?.blood_group || latest.required_blood_group,
        college_or_station: d.users?.college_or_station || 'Bhopal',
        match_type: d.users?.blood_group === latest.required_blood_group ? 'Exact Match' : 'Compatible Fallback',
        distance_km: d.distance_km || 2.5,
        eta_mins: Math.max(3, Math.round((d.distance_km || 2.5) * 3)),
        priority_score: d.priority_score || 50,
        live_lat: d.live_lat,
        live_lng: d.live_lng,
        response_status: d.response_status,
      }));

      setSosData({
        request: detailRes.data.request,
        matched_volunteers: mapped,
        skipped_90_day_rule: 0,
        compatible_groups_searched: [latest.required_blood_group],
        swap_matches: [],
      });
      setVolunteers(mapped);
    } catch {
      // Ignore if none
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!sosData) {
      loadLatestSOS();
    }
  }, []);

  const handleDispatchAndTrack = async (donor) => {
    setAcceptingId(donor.dispatch_id);
    try {
      if (donor.response_status !== 'Accepted') {
        await api.post(`/api/sos/dispatch/${donor.dispatch_id}/respond`, {
          action: 'Accepted',
          live_lat: donor.live_lat,
          live_lng: donor.live_lng,
        });
      }
      navigate('/tracking', {
        state: {
          request: sosData.request,
          dispatch: { ...donor, response_status: 'Accepted' },
        },
      });
    } catch {
      alert('Tracking start karne mein error aaya.');
    } finally {
      setAcceptingId(null);
    }
  };

  const handleWhatsAppShare = () => {
    const req = sosData?.request;
    if (!req) return;
    const verifiedTag = req.is_ai_verified ? '✅ OCR Verified' : '⚠️ Urgent SOS';
    const msg = `🚨 *DROP4LIFE BLOOD SOS* (${verifiedTag})%0A` +
      `Blood Needed: *${req.units_needed} unit ${req.required_blood_group} (${req.component})*%0A` +
      `Hospital: ${req.hospital_name}%0A` +
      `Map: https://maps.google.com/?q=${req.lat},${req.lng}`;
    window.open(`https://wa.me/?text=${msg}`, '_blank');
  };

  const req = sosData?.request;

  return (
    <div className="h-screen bg-gray-50 flex flex-col">
      {/* Header */}
      <header className="bg-white p-4 flex items-center justify-between shadow-sm sticky top-0 z-20">
        <div className="flex items-center">
          <button onClick={() => navigate(-1)} className="p-2 hover:bg-gray-100 rounded-full mr-2">
            <ArrowLeft className="text-gray-700 w-6 h-6" />
          </button>
          <div>
            <h1 className="text-lg font-extrabold text-gray-900">AI Matched Donors</h1>
            <p className="text-[11px] text-blue-600 font-semibold">Haversine + Compatibility + Police Priority</p>
          </div>
        </div>
        <button onClick={loadLatestSOS} className="p-2 rounded-full hover:bg-gray-100 text-gray-600">
          <RefreshCw size={18} className={loading ? 'animate-spin text-red-600' : ''} />
        </button>
      </header>

      <main className="flex-1 overflow-y-auto p-4 space-y-4 pb-10">
        {loading ? (
          <div className="py-16 flex flex-col items-center text-gray-400">
            <Loader2 size={32} className="animate-spin text-red-600 mb-2" />
            <p className="text-sm font-semibold">Scanning nearby volunteers...</p>
          </div>
        ) : !req ? (
          <div className="bg-white p-6 rounded-2xl text-center border border-gray-100 space-y-3">
            <p className="font-bold text-gray-800">Koi active SOS request nahi hai</p>
            <p className="text-xs text-gray-500">Nayi SOS request bhej kar 10 km radar scan shuru karein.</p>
            <button
              onClick={() => navigate('/sos')}
              className="bg-red-600 text-white font-bold px-6 py-3 rounded-xl text-sm"
            >
              Create SOS Request
            </button>
          </div>
        ) : (
          <>
            {/* Active SOS Radar Summary */}
            <div className="bg-blue-50 border border-blue-100 p-4 rounded-2xl space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="relative flex h-11 w-11 items-center justify-center">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-8 w-8 bg-blue-600 text-white items-center justify-center font-extrabold text-sm">
                      {volunteers.length}
                    </span>
                  </div>
                  <div>
                    <h3 className="font-extrabold text-blue-950 text-sm">
                      {req.units_needed}u {req.required_blood_group} • {req.component}
                    </h3>
                    <p className="text-xs text-blue-700">{req.hospital_name}</p>
                  </div>
                </div>
                <button
                  onClick={handleWhatsAppShare}
                  className="bg-green-600 text-white text-xs font-bold px-3 py-2 rounded-xl flex items-center gap-1 shadow-sm"
                >
                  <Share2 size={13} /> Share
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5 text-[10px] font-bold">
                <span className="bg-white text-blue-700 px-2.5 py-1 rounded-full">
                  Compatible: {(sosData.compatible_groups_searched || []).join(', ')}
                </span>
                {sosData.skipped_90_day_rule > 0 && (
                  <span className="bg-amber-100 text-amber-800 px-2.5 py-1 rounded-full">
                    {sosData.skipped_90_day_rule} skipped (90-Day Rule)
                  </span>
                )}
                {req.is_ai_verified && (
                  <span className="bg-green-100 text-green-800 px-2.5 py-1 rounded-full">
                    OCR Verified ({req.ocr_confidence}%)
                  </span>
                )}
              </div>
            </div>

            {/* Cross-Donation Blood Swap Matches */}
            {sosData.swap_matches?.length > 0 && (
              <div className="bg-purple-50 border border-purple-200 p-4 rounded-2xl space-y-2">
                <div className="flex items-center gap-2 text-purple-800 font-extrabold text-xs uppercase">
                  <Repeat size={15} /> Blood Swap Match Found!
                </div>
                {sosData.swap_matches.map((sw) => (
                  <div key={sw.swap_request_id} className="bg-white p-3 rounded-xl text-xs border border-purple-100">
                    <p className="font-bold text-gray-900">{sw.hospital_name}</p>
                    <p className="text-purple-700 font-semibold mt-0.5">{sw.match_note}</p>
                  </div>
                ))}
              </div>
            )}

            {/* Matched Volunteers List */}
            <div className="space-y-3">
              {volunteers.length === 0 ? (
                <div className="bg-white p-6 rounded-2xl text-center text-sm text-gray-500 border">
                  Is radius mein koi eligible volunteer nahi mila. Blood Banks check karein ya WhatsApp par share karein.
                </div>
              ) : (
                volunteers.map((donor) => (
                  <div
                    key={donor.dispatch_id}
                    className={`bg-white p-4 rounded-2xl border-2 transition ${
                      donor.response_status === 'Accepted'
                        ? 'border-green-400 shadow-md'
                        : donor.role === 'police'
                        ? 'border-indigo-200 shadow-sm'
                        : 'border-gray-100 shadow-sm'
                    }`}
                  >
                    <div className="flex justify-between items-start gap-2">
                      <div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <h3 className="font-extrabold text-gray-900 text-base">{donor.full_name}</h3>
                          {donor.role === 'police' && (
                            <span className="bg-indigo-100 text-indigo-700 text-[10px] font-extrabold px-2 py-0.5 rounded-full flex items-center gap-0.5">
                              <Shield size={10} /> Police Priority
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-gray-500 mt-0.5">{donor.college_or_station}</p>

                        <div className="flex flex-wrap items-center gap-2 mt-2 text-xs font-bold">
                          <span className="bg-red-50 text-red-600 px-2 py-0.5 rounded-lg">{donor.blood_group}</span>
                          <span className="text-gray-600 flex items-center gap-0.5">
                            <MapPin size={12} className="text-red-500" /> {donor.distance_km} km (~{donor.eta_mins} min)
                          </span>
                          <span
                            className={`text-[10px] px-2 py-0.5 rounded-full ${
                              donor.match_type === 'Exact Match'
                                ? 'bg-green-100 text-green-700'
                                : 'bg-amber-100 text-amber-700'
                            }`}
                          >
                            {donor.match_type}
                          </span>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <span className="text-[10px] font-bold text-gray-400 block">AI Score</span>
                        <span className="text-sm font-extrabold text-blue-600">{donor.priority_score}</span>
                      </div>
                    </div>

                    <div className="flex gap-2 mt-3.5">
                      <a
                        href={`tel:${donor.phone}`}
                        className="flex-1 bg-red-50 text-red-600 font-bold py-2.5 rounded-xl flex justify-center items-center gap-1.5 text-sm hover:bg-red-100"
                      >
                        <Phone size={16} /> Call
                      </a>
                      <button
                        onClick={() => handleDispatchAndTrack(donor)}
                        disabled={acceptingId === donor.dispatch_id}
                        className={`flex-1 font-bold py-2.5 rounded-xl flex justify-center items-center gap-1.5 text-sm text-white shadow-sm ${
                          donor.response_status === 'Accepted'
                            ? 'bg-green-600 hover:bg-green-700'
                            : 'bg-blue-600 hover:bg-blue-700'
                        }`}
                      >
                        {acceptingId === donor.dispatch_id ? (
                          <Loader2 size={16} className="animate-spin" />
                        ) : donor.response_status === 'Accepted' ? (
                          <>
                            <Navigation size={15} /> Track Live
                          </>
                        ) : (
                          <>
                            <UserCheck size={15} /> Dispatch & Track
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </>
        )}
      </main>
    </div>
  );
}

export default NearbyDonors;
import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  ArrowLeft, Phone, Share2, MapPin, Shield, Navigation,
  RefreshCw, Repeat, Loader2, UserCheck, ShieldCheck, Clock
} from 'lucide-react';
import api from '../services/api';

function NearbyDonors() {
  const navigate = useNavigate();
  const location = useLocation();

  const [sosData, setSosData] = useState(location.state?.sosResult || null);
  const [volunteers, setVolunteers] = useState(location.state?.sosResult?.matched_volunteers || []);
  const [loading, setLoading] = useState(false);
  const [acceptingId, setAcceptingId] = useState(null);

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
        match_type: d.users?.blood_group === latest.required_blood_group ? 'Exact Match' : 'Compatible',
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
      // Silent fallback
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!sosData) loadLatestSOS();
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
    const msg =
      `🚨 *DROP4LIFE BLOOD SOS* (${verifiedTag})%0A` +
      `Blood Needed: *${req.units_needed}u ${req.required_blood_group} (${req.component})*%0A` +
      `Hospital: ${req.hospital_name}%0A` +
      `Map: https://maps.google.com/?q=${req.lat},${req.lng}`;
    window.open(`https://wa.me/?text=${msg}`, '_blank');
  };

  const req = sosData?.request;

  return (
    <div className="h-screen bg-gray-50 flex flex-col">
      {/* Clean Sticky Header */}
      <header className="bg-white px-4 py-3 flex items-center justify-between border-b border-gray-100 sticky top-0 z-20">
        <div className="flex items-center gap-1.5">
          <button onClick={() => navigate(-1)} className="p-2 -ml-1 hover:bg-gray-100 rounded-full text-gray-700">
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-base font-extrabold text-gray-900 leading-tight">Matched Donors</h1>
            <p className="text-[11px] text-gray-500 font-medium">10 km Smart Radar • Priority Ranked</p>
          </div>
        </div>
        <button onClick={loadLatestSOS} className="p-2 rounded-full hover:bg-gray-100 text-gray-600">
          <RefreshCw size={17} className={loading ? 'animate-spin text-red-600' : ''} />
        </button>
      </header>

      <main className="flex-1 overflow-y-auto p-4 space-y-4 pb-8">
        {loading ? (
          <div className="space-y-3 pt-2">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-white p-4 rounded-2xl border border-gray-100 animate-pulse space-y-3">
                <div className="flex gap-3 items-center">
                  <div className="w-12 h-12 rounded-xl bg-gray-200" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3.5 bg-gray-200 rounded w-1/2" />
                    <div className="h-2.5 bg-gray-100 rounded w-2/3" />
                  </div>
                </div>
                <div className="h-9 bg-gray-100 rounded-xl" />
              </div>
            ))}
          </div>
        ) : !req ? (
          <div className="bg-white p-8 rounded-3xl text-center border border-gray-100 shadow-xs mt-6 space-y-3">
            <div className="w-14 h-14 bg-red-50 text-red-600 rounded-full flex items-center justify-center mx-auto">
              <MapPin size={26} />
            </div>
            <h3 className="font-extrabold text-gray-900 text-base">No Active SOS Request</h3>
            <p className="text-xs text-gray-500 max-w-xs mx-auto leading-relaxed">
              Send an SOS request to scan verified student volunteers & police responders nearby.
            </p>
            <button
              onClick={() => navigate('/sos')}
              className="bg-red-600 text-white font-bold px-6 py-3 rounded-xl text-sm shadow-md shadow-red-100 hover:bg-red-700 transition"
            >
              Send SOS Request
            </button>
          </div>
        ) : (
          <>
            {/* Active SOS Summary Banner */}
            <div className="bg-white rounded-2xl border border-red-100 shadow-xs overflow-hidden">
              <div className="bg-red-50/70 px-4 py-3 flex items-center justify-between gap-2 border-b border-red-100/80">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="relative flex h-10 w-10 items-center justify-center shrink-0">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-40" />
                    <span className="relative inline-flex rounded-xl h-10 w-10 bg-red-600 text-white items-center justify-center font-extrabold text-sm shadow-xs">
                      {req.required_blood_group}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-gray-900 truncate">
                      {req.units_needed}u {req.component} • {req.urgency}
                    </p>
                    <p className="text-[11px] text-gray-600 truncate flex items-center gap-1 mt-0.5">
                      <MapPin size={11} className="text-red-500 shrink-0" /> {req.hospital_name}
                    </p>
                  </div>
                </div>

                <button
                  onClick={handleWhatsAppShare}
                  className="bg-green-600 hover:bg-green-700 text-white text-xs font-bold px-3 py-2 rounded-xl flex items-center gap-1 shrink-0 transition"
                >
                  <Share2 size={13} /> Share
                </button>
              </div>

              {/* Compact AI Audit Chips */}
              <div className="px-4 py-2.5 flex flex-wrap items-center gap-1.5 text-[10px] font-bold">
                <span className="bg-blue-50 text-blue-700 px-2.5 py-1 rounded-full">
                  {volunteers.length} Eligible Nearby
                </span>
                <span className="bg-gray-100 text-gray-600 px-2.5 py-1 rounded-full">
                  Matches: {(sosData.compatible_groups_searched || []).join(', ')}
                </span>
                {sosData.skipped_90_day_rule > 0 && (
                  <span className="bg-amber-50 text-amber-700 px-2.5 py-1 rounded-full">
                    {sosData.skipped_90_day_rule} on 90d Rest
                  </span>
                )}
                {req.is_ai_verified && (
                  <span className="bg-green-50 text-green-700 px-2.5 py-1 rounded-full flex items-center gap-1">
                    <ShieldCheck size={11} /> OCR {req.ocr_confidence}%
                  </span>
                )}
              </div>
            </div>

            {/* Cross-Donation Blood Swap Match Card */}
            {sosData.swap_matches?.length > 0 && (
              <div className="bg-purple-50 border border-purple-200/80 p-3.5 rounded-2xl space-y-2">
                <div className="flex items-center gap-1.5 text-purple-800 font-extrabold text-xs">
                  <Repeat size={14} /> Blood Swap Match Found!
                </div>
                {sosData.swap_matches.map((sw) => (
                  <div key={sw.swap_request_id} className="bg-white p-3 rounded-xl border border-purple-100">
                    <p className="font-bold text-gray-900 text-xs">{sw.hospital_name}</p>
                    <p className="text-[11px] text-purple-700 font-medium mt-0.5 leading-snug">{sw.match_note}</p>
                  </div>
                ))}
              </div>
            )}

            {/* Matched Volunteers List */}
            <div className="space-y-3">
              {volunteers.length === 0 ? (
                <div className="bg-white p-6 rounded-2xl text-center border border-gray-100 space-y-2">
                  <p className="text-sm font-bold text-gray-800">No nearby volunteers right now</p>
                  <p className="text-xs text-gray-500">Check live Blood Bank stock or share this SOS on WhatsApp.</p>
                  <button
                    onClick={() => navigate('/bloodbanks')}
                    className="mt-2 bg-purple-50 text-purple-700 font-bold text-xs px-4 py-2 rounded-xl"
                  >
                    Check Blood Banks →
                  </button>
                </div>
              ) : (
                volunteers.map((donor, index) => {
                  const isAccepted = donor.response_status === 'Accepted';
                  const isPolice = donor.role === 'police';

                  return (
                    <div
                      key={donor.dispatch_id}
                      className={`bg-white p-4 rounded-2xl border transition ${
                        isAccepted
                          ? 'border-green-400 ring-2 ring-green-50 shadow-sm'
                          : isPolice
                          ? 'border-indigo-200 shadow-xs'
                          : 'border-gray-100 shadow-xs'
                      }`}
                    >
                      {/* Top Row: Blood Anchor + Name + Score */}
                      <div className="flex items-start gap-3">
                        <div className="w-12 h-12 rounded-2xl bg-red-50 border border-red-100 flex flex-col items-center justify-center shrink-0">
                          <span className="text-base font-extrabold text-red-600 leading-none">{donor.blood_group}</span>
                          <span className="text-[9px] font-bold text-red-400 mt-0.5">#{index + 1}</span>
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <h3 className="font-extrabold text-gray-900 text-sm truncate">{donor.full_name}</h3>
                            {isPolice && (
                              <span className="bg-indigo-50 text-indigo-700 text-[10px] font-extrabold px-2 py-0.5 rounded-full flex items-center gap-0.5">
                                <Shield size={10} /> Police
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-gray-500 truncate mt-0.5">{donor.college_or_station}</p>

                          <div className="flex flex-wrap items-center gap-2 mt-2 text-[11px] font-bold">
                            <span className="text-gray-700 flex items-center gap-1">
                              <MapPin size={12} className="text-red-500" /> {donor.distance_km} km
                            </span>
                            <span className="text-gray-500 flex items-center gap-1">
                              <Clock size={12} className="text-blue-500" /> ~{donor.eta_mins} min
                            </span>
                            <span
                              className={`text-[10px] px-2 py-0.5 rounded-full ${
                                donor.match_type === 'Exact Match'
                                  ? 'bg-green-50 text-green-700'
                                  : 'bg-amber-50 text-amber-700'
                              }`}
                            >
                              {donor.match_type}
                            </span>
                          </div>
                        </div>

                        <div className="text-right shrink-0 bg-blue-50/70 px-2.5 py-1 rounded-xl">
                          <span className="text-[9px] font-bold text-blue-500 block leading-none">AI Rank</span>
                          <span className="text-xs font-extrabold text-blue-700">{donor.priority_score}</span>
                        </div>
                      </div>

                      {/* Thumb-Zone Action Buttons */}
                      <div className="flex gap-2.5 mt-3.5 pt-3 border-t border-gray-50">
                        <a
                          href={`tel:${donor.phone}`}
                          className="w-24 bg-gray-100 hover:bg-gray-200 text-gray-800 font-bold py-2.5 rounded-xl flex justify-center items-center gap-1.5 text-xs transition"
                        >
                          <Phone size={14} /> Call
                        </a>
                        <button
                          onClick={() => handleDispatchAndTrack(donor)}
                          disabled={acceptingId === donor.dispatch_id}
                          className={`flex-1 font-bold py-2.5 rounded-xl flex justify-center items-center gap-1.5 text-xs text-white shadow-xs transition ${
                            isAccepted ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700'
                          }`}
                        >
                          {acceptingId === donor.dispatch_id ? (
                            <Loader2 size={15} className="animate-spin" />
                          ) : isAccepted ? (
                            <>
                              <Navigation size={14} /> Track Live on Map
                            </>
                          ) : (
                            <>
                              <UserCheck size={14} /> Dispatch & Track Live
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </>
        )}
      </main>
    </div>
  );
}

export default NearbyDonors;
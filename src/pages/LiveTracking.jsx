import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { ArrowLeft, Phone, Navigation, Clock, CheckCircle2, Play, Award, MapPin } from 'lucide-react';
import LiveMap from '../components/LiveMap';
import api from '../services/api';

function haversineKm(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return Number((2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(2));
}

function LiveTracking() {
  const navigate = useNavigate();
  const location = useLocation();

  const [request] = useState(
    location.state?.request || {
      id: null,
      hospital_name: 'AIIMS Bhopal, Saket Nagar',
      required_blood_group: 'O+',
      lat: 23.2067,
      lng: 77.4590,
      status: 'Matched',
    }
  );

  const [dispatch, setDispatch] = useState(
    location.state?.dispatch || {
      dispatch_id: null,
      full_name: 'Inspector Rajesh Verma',
      phone: '+91-9826011101',
      blood_group: 'O-',
      college_or_station: 'Habibganj Police Station',
      live_lat: 23.2295,
      live_lng: 77.4385,
      response_status: 'Accepted',
    }
  );

  const [simulating, setSimulating] = useState(false);
  const [completed, setCompleted] = useState(false);

  useEffect(() => {
    if (!request?.id || !dispatch?.dispatch_id || completed) return;
    const interval = setInterval(async () => {
      try {
        const res = await api.get(`/api/sos/request/${request.id}`);
        const latest = (res.data.dispatches || []).find((d) => d.id === dispatch.dispatch_id);
        if (latest) {
          setDispatch((prev) => ({
            ...prev,
            live_lat: latest.live_lat ?? prev.live_lat,
            live_lng: latest.live_lng ?? prev.live_lng,
            response_status: latest.response_status,
          }));
          if (latest.response_status === 'Completed') setCompleted(true);
        }
      } catch {
        // Silent retry
      }
    }, 5000);
    return () => clearInterval(interval);
  }, [request?.id, dispatch?.dispatch_id, completed]);

  const handleMoveStep = async () => {
    setSimulating(true);
    const nextLat = Number((dispatch.live_lat + (request.lat - dispatch.live_lat) * 0.35).toFixed(5));
    const nextLng = Number((dispatch.live_lng + (request.lng - dispatch.live_lng) * 0.35).toFixed(5));
    setDispatch((prev) => ({ ...prev, live_lat: nextLat, live_lng: nextLng }));

    if (dispatch.dispatch_id) {
      try {
        await api.patch(`/api/sos/dispatch/${dispatch.dispatch_id}/location`, {
          live_lat: nextLat,
          live_lng: nextLng,
        });
      } catch {
        // Local pin already updated
      }
    }
    setSimulating(false);
  };

  const handleMarkCompleted = async () => {
    if (dispatch.dispatch_id) {
      try {
        await api.post(`/api/sos/dispatch/${dispatch.dispatch_id}/respond`, {
          action: 'Completed',
          live_lat: request.lat,
          live_lng: request.lng,
        });
      } catch {
        // Ignore error
      }
    }
    setCompleted(true);
    setDispatch((prev) => ({ ...prev, live_lat: request.lat, live_lng: request.lng, response_status: 'Completed' }));
  };

  const distanceKm = haversineKm(dispatch.live_lat, dispatch.live_lng, request.lat, request.lng);
  const etaMins = completed ? 0 : Math.max(1, Math.round(distanceKm * 3));

  return (
    <div className="h-screen bg-gray-50 flex flex-col relative overflow-hidden">
      {/* Floating Header Over Full-Bleed Map */}
      <div className="absolute top-3 left-3 right-3 z-20 flex items-center justify-between gap-2">
        <button
          onClick={() => navigate(-1)}
          className="bg-white/95 backdrop-blur-md p-2.5 rounded-full shadow-md border border-gray-100 text-gray-800 hover:bg-white"
        >
          <ArrowLeft size={20} />
        </button>

        <div className="bg-white/95 backdrop-blur-md px-3.5 py-2 rounded-full shadow-md border border-gray-100 flex items-center gap-2 min-w-0">
          <span className={`w-2 h-2 rounded-full shrink-0 ${completed ? 'bg-green-500' : 'bg-red-500 animate-pulse'}`} />
          <span className="text-xs font-extrabold text-gray-900 truncate">
            {completed ? 'Arrived at Hospital' : `${etaMins} min away • ${distanceKm} km`}
          </span>
        </div>

        {!completed ? (
          <button
            onClick={handleMoveStep}
            disabled={simulating}
            className="bg-blue-600 text-white text-[11px] font-bold px-3 py-2.5 rounded-full shadow-md flex items-center gap-1 hover:bg-blue-700 shrink-0"
          >
            <Play size={11} /> Move Pin
          </button>
        ) : (
          <div className="w-10" />
        )}
      </div>

      {/* Full-Height Interactive Map */}
      <div className="flex-1 relative z-0">
        <LiveMap
          hospitalCoords={{ lat: request.lat, lng: request.lng }}
          volunteerCoords={{ lat: dispatch.live_lat, lng: dispatch.live_lng }}
          hospitalName={request.hospital_name?.split(',')[0] || 'Hospital'}
          volunteerName={dispatch.full_name?.split(' ')[0] || 'Volunteer'}
        />
      </div>

      {/* Uber-Style Bottom Tracking Sheet */}
      <div className="bg-white rounded-t-3xl shadow-[0_-8px_24px_rgba(0,0,0,0.10)] border-t border-gray-100 p-5 z-20 space-y-4">
        {/* Drag Handle */}
        <div className="w-10 h-1 bg-gray-200 rounded-full mx-auto -mt-1" />

        {/* 3-Step Live Progress Bar */}
        <div className="flex items-center justify-between text-[10px] font-bold">
          <div className="flex items-center gap-1.5 text-green-600">
            <span className="w-5 h-5 rounded-full bg-green-100 flex items-center justify-center">✓</span>
            Matched
          </div>
          <div className={`flex-1 h-0.5 mx-2 rounded ${completed ? 'bg-green-500' : 'bg-blue-500'}`} />
          <div className={`flex items-center gap-1.5 ${completed ? 'text-green-600' : 'text-blue-600'}`}>
            <span className={`w-5 h-5 rounded-full flex items-center justify-center ${completed ? 'bg-green-100' : 'bg-blue-100'}`}>
              {completed ? '✓' : '2'}
            </span>
            En Route
          </div>
          <div className={`flex-1 h-0.5 mx-2 rounded ${completed ? 'bg-green-500' : 'bg-gray-200'}`} />
          <div className={`flex items-center gap-1.5 ${completed ? 'text-green-600' : 'text-gray-400'}`}>
            <span className={`w-5 h-5 rounded-full flex items-center justify-center ${completed ? 'bg-green-100' : 'bg-gray-100'}`}>
              {completed ? '✓' : '3'}
            </span>
            Arrived
          </div>
        </div>

        {/* Volunteer Identity + Call */}
        <div className="flex items-center justify-between bg-gray-50 p-3 rounded-2xl border border-gray-100">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-red-50 border border-red-100 overflow-hidden shrink-0">
              <img
                src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(dispatch.full_name)}`}
                alt={dispatch.full_name}
                className="w-full h-full"
              />
            </div>
            <div className="min-w-0">
              <h3 className="font-extrabold text-gray-900 text-sm truncate">{dispatch.full_name}</h3>
              <p className="text-xs font-bold text-red-600">
                {dispatch.blood_group} Donor • <span className="font-medium text-gray-500">{dispatch.college_or_station}</span>
              </p>
              <p className="text-[11px] text-gray-400 truncate flex items-center gap-1 mt-0.5">
                <MapPin size={10} /> To: {request.hospital_name}
              </p>
            </div>
          </div>

          <a
            href={`tel:${dispatch.phone}`}
            className="w-11 h-11 rounded-2xl bg-green-600 text-white flex items-center justify-center shadow-sm hover:bg-green-700 shrink-0 transition"
          >
            <Phone size={18} />
          </a>
        </div>

        {/* Bottom CTA */}
        {!completed ? (
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <div className="bg-blue-50 text-blue-600 p-2.5 rounded-xl">
                <Clock size={18} />
              </div>
              <div>
                <p className="text-[10px] font-bold text-gray-400 uppercase">Live ETA</p>
                <p className="text-base font-extrabold text-gray-900 leading-tight">{etaMins} mins</p>
              </div>
            </div>
            <button
              onClick={handleMarkCompleted}
              className="flex-1 bg-green-600 hover:bg-green-700 text-white font-bold py-3.5 px-4 rounded-xl text-xs shadow-md shadow-green-100 flex items-center justify-center gap-1.5 transition"
            >
              <CheckCircle2 size={16} /> Mark Donation Done (+100 pts)
            </button>
          </div>
        ) : (
          <div className="space-y-2.5">
            <div className="bg-green-50 border border-green-200 text-green-800 px-3.5 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2">
              <Award size={16} className="text-green-600 shrink-0" />
              Life Saved! +100 Hero Points credited to donor profile.
            </div>
            <button
              onClick={() => navigate('/volunteer')}
              className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-3.5 rounded-xl text-sm shadow-md shadow-red-100 flex items-center justify-center gap-2 transition"
            >
              <Navigation size={16} /> Open Leaderboard & Certificate
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default LiveTracking;
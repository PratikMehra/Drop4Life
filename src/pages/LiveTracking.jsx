import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { ArrowLeft, Phone, Navigation, Clock, CheckCircle2, Play, Award } from 'lucide-react';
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

  const [request, setRequest] = useState(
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

  // Live backend polling (har 5 sec mein donor ka updated GPS fetch karega)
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

  // Demo Helper: Volunteer ko real database GPS ke saath hospital ki taraf move karwana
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
        // Local state already updated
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
    <div className="h-screen bg-gray-50 flex flex-col">
      {/* Header */}
      <header className="bg-white p-4 flex items-center justify-between shadow-sm z-20">
        <div className="flex items-center">
          <button onClick={() => navigate(-1)} className="p-2 hover:bg-gray-100 rounded-full mr-2">
            <ArrowLeft className="text-gray-700 w-6 h-6" />
          </button>
          <div>
            <h1 className="text-lg font-extrabold text-gray-900">
              {completed ? 'Donation Completed!' : 'Live Volunteer Tracking'}
            </h1>
            <p className="text-[11px] text-green-600 font-semibold">● OpenStreetMap + OSRM Route</p>
          </div>
        </div>
        {!completed && (
          <button
            onClick={handleMoveStep}
            disabled={simulating}
            className="bg-blue-50 text-blue-700 text-[11px] font-bold px-3 py-1.5 rounded-full flex items-center gap-1 hover:bg-blue-100"
          >
            <Play size={11} /> Move Pin
          </button>
        )}
      </header>

      {/* Volunteer Info Card */}
      <div className="bg-white px-4 py-3 border-b border-gray-100 flex justify-between items-center z-10">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 bg-blue-100 rounded-full flex items-center justify-center border-2 border-blue-500 overflow-hidden">
            <img
              src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(dispatch.full_name)}`}
              alt={dispatch.full_name}
              className="w-full h-full"
            />
          </div>
          <div>
            <h3 className="font-bold text-gray-900 text-sm">{dispatch.full_name}</h3>
            <p className="text-xs font-semibold text-red-600">
              {dispatch.blood_group} Donor • <span className="text-gray-500">{dispatch.college_or_station}</span>
            </p>
          </div>
        </div>
        <a
          href={`tel:${dispatch.phone}`}
          className="bg-green-50 p-2.5 rounded-full text-green-600 hover:bg-green-100 transition"
        >
          <Phone size={20} />
        </a>
      </div>

      {/* Real Interactive Leaflet Map */}
      <div className="flex-1 relative">
        <LiveMap
          hospitalCoords={{ lat: request.lat, lng: request.lng }}
          volunteerCoords={{ lat: dispatch.live_lat, lng: dispatch.live_lng }}
          hospitalName={request.hospital_name?.split(',')[0] || 'Hospital'}
          volunteerName={dispatch.full_name?.split(' ')[0] || 'Volunteer'}
        />
      </div>

      {/* Bottom ETA & Action Card */}
      <div className="bg-white p-5 rounded-t-3xl shadow-[0_-10px_20px_rgba(0,0,0,0.08)] z-20 space-y-3">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className={`p-3 rounded-2xl ${completed ? 'bg-green-50 text-green-600' : 'bg-blue-50 text-blue-600'}`}>
              {completed ? <Award size={26} /> : <Clock size={26} />}
            </div>
            <div>
              <p className="text-xs font-semibold text-gray-500">
                {completed ? 'Life Saved • +100 Hero Points Awarded' : 'Estimated Arrival'}
              </p>
              <div className="flex items-baseline gap-2">
                <h2 className="text-2xl font-extrabold text-gray-900">
                  {completed ? 'Arrived' : `${etaMins} mins`}
                </h2>
                <span className="text-xs font-bold text-gray-400">({distanceKm} km)</span>
              </div>
            </div>
          </div>

          <span className="bg-green-100 text-green-700 text-xs font-extrabold px-3 py-1 rounded-full flex items-center gap-1">
            {completed ? <CheckCircle2 size={13} /> : <Navigation size={13} />}
            {completed ? 'Fulfilled' : 'En Route'}
          </span>
        </div>

        {!completed ? (
          <button
            onClick={handleMarkCompleted}
            className="w-full bg-green-600 text-white font-bold py-3 rounded-2xl hover:bg-green-700 transition text-sm"
          >
            Mark Donation Completed (+100 Points)
          </button>
        ) : (
          <button
            onClick={() => navigate('/volunteer')}
            className="w-full bg-red-600 text-white font-bold py-3 rounded-2xl hover:bg-red-700 transition text-sm"
          >
            View Leaderboard & Download Certificate
          </button>
        )}
      </div>
    </div>
  );
}

export default LiveTracking;
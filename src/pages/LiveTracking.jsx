import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  ArrowLeft, Navigation, KeyRound, CheckCircle2, ShieldCheck,
  ChevronUp, ChevronDown, MessageSquare, Clock, PhoneCall,
  Send, Activity, Copy
} from 'lucide-react';
import api from '../services/api';

const MILESTONES = [
  { id: 0, label: 'Matched' },
  { id: 1, label: 'En Route' },
  { id: 2, label: 'At Blood Bank' },
  { id: 3, label: 'Complete' },
];

const QUICK_REPLIES = [
  'On the way — 5 mins',
  'At Blood Bank Gate',
  'Stuck in traffic (+3m)',
  'Reached Reception Desk',
];

function LiveTracking() {
  const navigate = useNavigate();
  const location = useLocation();

  const initialSos = location.state?.sosRequest || null;
  const initialDispatch = location.state?.dispatch || null;

  const [sos, setSos] = useState(initialSos);
  const [dispatch, setDispatch] = useState(initialDispatch);
  const [arrivalPin, setArrivalPin] = useState(initialSos?.arrival_pin || '');
  const [detent, setDetent] = useState('half'); // 'peek' | 'half' | 'full'
  const [stageIdx, setStageIdx] = useState(1); // 0..3
  const [quickLogs, setQuickLogs] = useState([]);
  const [copied, setCopied] = useState(false);

  // Live coordinates (Hospital destination + Responder live GPS)
  const destLat = Number(sos?.lat || 23.2067);
  const destLng = Number(sos?.lng || 77.4596);
  const [donorPos, setDonorPos] = useState({
    lat: Number(initialDispatch?.current_lat || destLat + 0.018),
    lng: Number(initialDispatch?.current_lng || destLng - 0.015),
  });
  const [etaMins, setEtaMins] = useState(initialDispatch?.eta_minutes || 7);

  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const markersRef = useRef(null);

  // --- 1. Load Active SOS & Generate 4-Digit Arrival Handshake PIN ---
  useEffect(() => {
    const loadMission = async () => {
      let targetSos = sos;
      const savedId = targetSos?.id || localStorage.getItem('d4l_active_sos_id');

      try {
        if (savedId) {
          const detail = await api.get(`/api/sos/request/${savedId}`);
          targetSos = detail.data.request || detail.data;
          setSos(targetSos);
          if (!dispatch && detail.data.dispatches?.length > 0) {
            setDispatch(detail.data.dispatches[0]);
          }
        } else {
          const active = await api.get('/api/sos/active');
          if (active.data.requests?.length > 0) {
            targetSos = active.data.requests[0];
            setSos(targetSos);
            localStorage.setItem('d4l_active_sos_id', targetSos.id);
          }
        }

        if (targetSos?.status === 'Fulfilled') setStageIdx(3);

        // Fetch or generate 4-digit Arrival PIN
        if (targetSos?.id) {
          const pinRes = await api.post(`/api/clinical/arrival-pin/${targetSos.id}`);
          if (pinRes.data?.arrival_pin) setArrivalPin(pinRes.data.arrival_pin);
        }
      } catch {
        // Offline / fallback mode keeps demo map running cleanly
      }
    };

    loadMission();
  }, []);

  // --- 2. 5-Second Lightweight Live GPS Sync (80% lower load than 1s pings) ---
  useEffect(() => {
    if (!sos?.id) return;
    const interval = setInterval(async () => {
      try {
        const res = await api.get(`/api/sos/request/${sos.id}`);
        const reqObj = res.data.request || res.data;
        if (reqObj?.status === 'Fulfilled') setStageIdx(3);
        const activeDisp = res.data.dispatches?.[0];
        if (activeDisp?.current_lat && activeDisp?.current_lng) {
          setDonorPos({ lat: Number(activeDisp.current_lat), lng: Number(activeDisp.current_lng) });
        }
      } catch {
        // Silent retry next 5s tick
      }
    }, 5000);
    return () => clearInterval(interval);
  }, [sos?.id]);

  // --- 3. Initialize & Update Full-Bleed Leaflet Map ---
  useEffect(() => {
    const L = window.L;
    if (!L || !mapContainerRef.current) return;

    if (!mapRef.current) {
      mapRef.current = L.map(mapContainerRef.current, {
        center: [destLat, destLng],
        zoom: 13,
        zoomControl: false,
      });
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap',
        maxZoom: 18,
      }).addTo(mapRef.current);
      markersRef.current = L.layerGroup().addTo(mapRef.current);
    }

    const group = markersRef.current;
    group.clearLayers();

    // Route Line (Responder -> Hospital)
    L.polyline(
      [
        [donorPos.lat, donorPos.lng],
        [destLat, destLng],
      ],
      { color: '#0f172a', weight: 4, dashArray: '8, 8', opacity: 0.85 }
    ).addTo(group);

    // Hospital Marker (Red)
    L.circleMarker([destLat, destLng], {
      radius: 10,
      color: '#ffffff',
      weight: 3,
      fillColor: '#dc2626',
      fillOpacity: 1,
    })
      .bindPopup(`<b>${sos?.hospital_name || 'AIIMS Bhopal'}</b><br/>Destination Blood Bank`)
      .addTo(group);

    // Donor Live Marker (Blue)
    L.circleMarker([donorPos.lat, donorPos.lng], {
      radius: 9,
      color: '#ffffff',
      weight: 3,
      fillColor: '#2563eb',
      fillOpacity: 1,
    })
      .bindPopup('<b>Verified Responder</b><br/>Live 5s GPS')
      .addTo(group);

    mapRef.current.fitBounds(
      [
        [donorPos.lat, donorPos.lng],
        [destLat, destLng],
      ],
      { paddingTopLeft: [40, 70], paddingBottomRight: [40, 260], maxZoom: 15 }
    );
  }, [donorPos, destLat, destLng, sos?.hospital_name]);

  useEffect(() => {
    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  // Demo Viva Helper: Move responder 30% closer to hospital + update ETA
  const handleSimulateStep = () => {
    setDonorPos((prev) => {
      const nextLat = prev.lat + (destLat - prev.lat) * 0.35;
      const nextLng = prev.lng + (destLng - prev.lng) * 0.35;
      if (dispatch?.id) {
        api.patch(`/api/sos/dispatch/${dispatch.id}/location`, {
          current_lat: nextLat,
          current_lng: nextLng,
        }).catch(() => {});
      }
      return { lat: nextLat, lng: nextLng };
    });
    setEtaMins((prev) => {
      const next = Math.max(1, prev - 2);
      if (next <= 2 && stageIdx < 2) setStageIdx(2);
      return next;
    });
  };

  const handleSendQuickReply = (text) => {
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setQuickLogs((prev) => [{ text, time }, ...prev].slice(0, 3));
    if (text.includes('Gate') || text.includes('Reception')) setStageIdx(2);
  };

  const handleCopyPin = () => {
    if (!arrivalPin) return;
    navigator.clipboard?.writeText(arrivalPin);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const responderName =
    dispatch?.volunteer?.full_name || dispatch?.users?.full_name || dispatch?.volunteer_name || 'Verified Volunteer';
  const responderBg =
    dispatch?.volunteer?.blood_group || dispatch?.blood_group || sos?.required_blood_group || 'O+';

  const sheetHeight =
    detent === 'peek' ? 'max-h-[150px]' : detent === 'half' ? 'max-h-[48vh]' : 'max-h-[78vh]';

  return (
    <div className="h-screen w-full relative bg-slate-100 overflow-hidden flex flex-col">
      {/* Full-Bleed Live Map */}
      <div ref={mapContainerRef} className="absolute inset-0 z-0" />

      {/* Top Floating Overlay Controls */}
      <div className="relative z-20 px-4 pt-3 flex items-center justify-between pointer-events-none">
        <button
          onClick={() => navigate(-1)}
          className="pointer-events-auto min-w-[44px] min-h-[44px] rounded-2xl bg-white/95 backdrop-blur-md shadow-md border border-slate-200 flex items-center justify-center text-slate-800"
        >
          <ArrowLeft size={20} />
        </button>

        {/* Live Lock-Screen Style Status Pill */}
        <div className="pointer-events-auto bg-slate-900/95 backdrop-blur-md text-white px-3.5 py-2 rounded-2xl shadow-lg flex items-center gap-2 text-xs font-extrabold">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="tabular-nums">
            {stageIdx === 3 ? 'Mission Fulfilled' : `LIVE: Donor En Route — ${etaMins} min`}
          </span>
        </div>

        <button
          onClick={handleSimulateStep}
          title="Demo: Move GPS Closer"
          className="pointer-events-auto min-h-[44px] px-3 rounded-2xl bg-white/95 backdrop-blur-md shadow-md border border-slate-200 text-[11px] font-extrabold text-blue-600 flex items-center gap-1"
        >
          <Activity size={14} /> Step
        </button>
      </div>

      {/* Uber-Style 3-Detent Bottom Sheet (WCAG Single-Tap Controlled) */}
      <section
        className={`mt-auto relative z-20 bg-white rounded-t-3xl shadow-[0_-10px_35px_rgba(15,23,42,0.16)] border-t border-slate-200 transition-all duration-300 flex flex-col ${sheetHeight}`}
      >
        {/* Sheet Handle + 3-Detent Tap Controls */}
        <div className="px-4 pt-2.5 pb-2 border-b border-slate-100 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wide">
              {MILESTONES[stageIdx]?.label}
            </span>
            <span className="text-[10px] font-bold bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full">
              5s GPS Sync
            </span>
          </div>

          <div className="flex items-center gap-1">
            {detent !== 'peek' && (
              <button
                onClick={() => setDetent(detent === 'full' ? 'half' : 'peek')}
                className="min-w-[36px] min-h-[32px] rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-700"
                title="Collapse Sheet"
              >
                <ChevronDown size={16} />
              </button>
            )}
            {detent !== 'full' && (
              <button
                onClick={() => setDetent(detent === 'peek' ? 'half' : 'full')}
                className="min-w-[36px] min-h-[32px] rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-700"
                title="Expand Sheet"
              >
                <ChevronUp size={16} />
              </button>
            )}
          </div>
        </div>

        {/* Scrollable Sheet Content */}
        <div className="overflow-y-auto p-4 space-y-4">
          {/* Row 1 (Always Visible in Peek): Responder Badge + ETA + Directions */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-12 h-12 rounded-2xl bg-red-600 text-white font-extrabold text-base flex items-center justify-center shrink-0 tabular-nums">
                {responderBg}
              </div>
              <div className="min-w-0">
                <h2 className="text-sm font-extrabold text-slate-900 truncate">{responderName}</h2>
                <p className="text-xs text-slate-500 font-semibold truncate">
                  To: {sos?.hospital_name || 'AIIMS Bhopal'}
                </p>
              </div>
            </div>

            <a
              href={`https://www.google.com/maps/dir/?api=1&destination=${destLat},${destLng}`}
              target="_blank"
              rel="noreferrer"
              className="min-h-[44px] px-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold flex items-center gap-1.5 shrink-0"
            >
              <Navigation size={14} /> Route
            </a>
          </div>

          {/* 4-Stage Progress Milestone Stepper */}
          <div className="grid grid-cols-4 gap-1.5">
            {MILESTONES.map((m) => {
              const done = m.id <= stageIdx;
              return (
                <div key={m.id} className="space-y-1">
                  <div className={`h-1.5 rounded-full ${done ? 'bg-red-600' : 'bg-slate-200'}`} />
                  <p className={`text-[10px] font-bold text-center ${done ? 'text-slate-900' : 'text-slate-400'}`}>
                    {m.label}
                  </p>
                </div>
              );
            })}
          </div>

          {/* 4-Digit Arrival Handshake PIN Card */}
          <div className="bg-slate-900 text-white p-4 rounded-2xl flex items-center justify-between gap-3">
            <div className="space-y-0.5">
              <p className="text-[11px] font-extrabold text-amber-300 flex items-center gap-1.5">
                <KeyRound size={13} /> 4-Digit Arrival Handshake PIN
              </p>
              <p className="text-[11px] text-slate-400">
                Share at Blood Bank Desk (`/admin`) to confirm arrival & start Blood Journey.
              </p>
            </div>
            <button
              onClick={handleCopyPin}
              className="bg-white/10 hover:bg-white/20 border border-white/15 rounded-xl px-3.5 py-2.5 flex items-center gap-2 shrink-0"
            >
              <span className="text-xl font-extrabold tracking-widest tabular-nums text-white">
                {arrivalPin || '----'}
              </span>
              <Copy size={13} className="text-slate-300" />
            </button>
          </div>
          {copied && <p className="text-[11px] text-emerald-600 font-bold text-right -mt-2">PIN Copied!</p>}

          {/* 1-Tap Silent Quick-Replies (Zero-cost coordination) */}
          <div className="space-y-2">
            <p className="text-[11px] font-extrabold text-slate-500 uppercase flex items-center gap-1.5">
              <MessageSquare size={12} /> 1-Tap Silent Status Update
            </p>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_REPLIES.map((txt) => (
                <button
                  key={txt}
                  type="button"
                  onClick={() => handleSendQuickReply(txt)}
                  className="min-h-[36px] px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-900 hover:text-white text-slate-800 text-[11px] font-bold transition flex items-center gap-1"
                >
                  <Send size={10} /> {txt}
                </button>
              ))}
            </div>

            {quickLogs.length > 0 && (
              <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-2.5 space-y-1">
                {quickLogs.map((log, i) => (
                  <div key={i} className="flex items-center justify-between text-[11px]">
                    <span className="font-bold text-slate-800 flex items-center gap-1">
                      <CheckCircle2 size={12} className="text-emerald-600" /> {log.text}
                    </span>
                    <span className="text-[10px] text-slate-400 tabular-nums">{log.time}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Emergency Desk / 112 Escalation Footer */}
          <div className="grid grid-cols-2 gap-2 pt-1">
            <a
              href="tel:104"
              className="min-h-[44px] bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-extrabold rounded-xl flex items-center justify-center gap-1.5"
            >
              <PhoneCall size={14} /> Blood Helpline 104
            </a>
            <a
              href="tel:112"
              className="min-h-[44px] bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-extrabold rounded-xl flex items-center justify-center gap-1.5"
            >
              <ShieldCheck size={14} /> MP Dial-112 ERSS
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}

export default LiveTracking;
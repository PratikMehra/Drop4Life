import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Mic, MicOff, Sparkles, MapPin, Upload, ShieldCheck,
  AlertTriangle, CheckCircle2, Minus, Plus, Repeat, Loader2,
  Camera, Info, Hand, PhoneCall
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useLang, LanguageToggle } from '../context/LanguageContext';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'];
const COMPONENTS = ['Whole Blood', 'Platelets', 'Plasma'];
const URGENCIES = [
  { id: 'CRITICAL', label: 'Critical', sub: 'Immediate', cls: 'bg-red-600 text-white border-red-600' },
  { id: 'HIGH', label: 'High', sub: '< 2 hrs', cls: 'bg-amber-500 text-white border-amber-500' },
  { id: 'NORMAL', label: 'Normal', sub: 'Scheduled', cls: 'bg-slate-800 text-white border-slate-800' },
];
const BHOPAL_HOSPITALS = [
  { name: 'AIIMS Bhopal', lat: 23.2067, lng: 77.4596 },
  { name: 'Hamidia Hospital', lat: 23.2646, lng: 77.3911 },
  { name: 'Red Cross Blood Bank', lat: 23.2313, lng: 77.4326 },
  { name: 'Bansal Hospital', lat: 23.2089, lng: 77.4202 },
];

function SOS() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { lang } = useLang();

  // Voice & AI Fill
  const [aiText, setAiText] = useState('');
  const [listening, setListening] = useState(false);
  const [parsingAI, setParsingAI] = useState(false);
  const [needsVoiceConfirm, setNeedsVoiceConfirm] = useState(false);

  // Core Form State
  const [bloodGroup, setBloodGroup] = useState(user?.blood_group || 'O+');
  const [component, setComponent] = useState('Whole Blood');
  const [units, setUnits] = useState(1);
  const [urgency, setUrgency] = useState('CRITICAL');
  const [hospitalName, setHospitalName] = useState('AIIMS Bhopal');
  const [coords, setCoords] = useState({ lat: 23.2067, lng: 77.4596 });
  const [locLoading, setLocLoading] = useState(false);

  // Family Blood Swap
  const [swapEnabled, setSwapEnabled] = useState(false);
  const [swapOfferedBg, setSwapOfferedBg] = useState('B+');

  // Prescription OCR + Anti-Fraud
  const [ocrLoading, setOcrLoading] = useState(false);
  const [ocrResult, setOcrResult] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');

  // Hold-to-Broadcast state (WCAG 2.2 safe + single-tap accessibility toggle)
  const [holdProgress, setHoldProgress] = useState(0);
  const [singleTapMode, setSingleTapMode] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const holdIntervalRef = useRef(null);

  // --- 1. Browser Voice Capture (Hinglish) ---
  const handleVoiceToggle = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setError('Is browser mein mic voice capture supported nahi hai — niche text box mein Hinglish likh kar AI Fill dabayein.');
      return;
    }

    if (listening) {
      setListening(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'en-IN';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    setListening(true);
    setError('');

    recognition.onresult = (event) => {
      const spoken = event.results[0][0].transcript;
      setAiText(spoken);
      setListening(false);
      handleParseAI(spoken);
    };
    recognition.onerror = () => {
      setListening(false);
      setError('Awaz saaf nahi sunai di. Kripya dobara bolein ya type karein.');
    };
    recognition.onend = () => setListening(false);
    recognition.start();
  };

  // --- 2. NLP Auto-Fill with Mandatory Visual Confirmation ---
  const handleParseAI = async (overrideText) => {
    const textToParse = (typeof overrideText === 'string' ? overrideText : aiText).trim();
    if (!textToParse) return;
    setParsingAI(true);
    setError('');
    try {
      const res = await api.post('/api/ai/parse-sos', { text: textToParse });
      const parsed = res.data.parsed || {};
      if (parsed.blood_group && BLOOD_GROUPS.includes(parsed.blood_group)) setBloodGroup(parsed.blood_group);
      if (parsed.component && COMPONENTS.includes(parsed.component)) setComponent(parsed.component);
      if (parsed.units_needed) setUnits(Math.max(1, Math.min(6, Number(parsed.units_needed))));
      if (parsed.urgency) setUrgency(parsed.urgency.toUpperCase());
      if (parsed.hospital_name) setHospitalName(parsed.hospital_name);
      // Blueprint guardrail: always require visual confirmation after STT/NLP fill
      setNeedsVoiceConfirm(true);
    } catch {
      setError('AI parser connect nahi ho paya — manually pills select kar lein.');
    } finally {
      setParsingAI(false);
    }
  };

  // --- 3. Live GPS Capture ---
  const handleUseGPS = () => {
    if (!navigator.geolocation) {
      setError('Device GPS supported nahi hai.');
      return;
    }
    setLocLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setHospitalName((prev) => prev || 'Current Accident / GPS Spot');
        setLocLoading(false);
      },
      () => {
        setLocLoading(false);
        setError('GPS permission allow karein ya niche se Bhopal hospital chip chunein.');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  // --- 4. Prescription OCR + Anti-Fraud Check ---
  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPreviewUrl(URL.createObjectURL(file));
    setOcrLoading(true);
    setOcrResult(null);
    setError('');

    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await api.post('/api/ai/verify-prescription', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const ocr = res.data.ocr || {};
      setOcrResult(ocr);
      if (ocr.detected_blood_group && BLOOD_GROUPS.includes(ocr.detected_blood_group)) {
        setBloodGroup(ocr.detected_blood_group);
      }
    } catch (err) {
      setError(err.response?.data?.detail || 'Prescription scan fail hua — request phir bhi Hospital Desk verify queue mein ja sakti hai.');
    } finally {
      setOcrLoading(false);
    }
  };

  // --- 5. Broadcast SOS Request ---
  const broadcastSOS = async () => {
    if (submitting) return;
    if (ocrResult?.fraud_flag) {
      setError('Recycled/Duplicate prescription blocked. Kripya nayi original hospital slip upload karein ya bina slip ke trauma escalation chunein.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const payload = {
        patient_id: user?.id || null,
        required_blood_group: bloodGroup,
        component,
        units_needed: units,
        urgency,
        hospital_name: hospitalName || 'AIIMS Bhopal',
        lat: coords.lat,
        lng: coords.lng,
        is_ai_verified: Boolean(ocrResult?.is_ai_verified),
        ocr_confidence: Number(ocrResult?.ocr_confidence || 0),
        swap_offered_blood_group: swapEnabled ? swapOfferedBg : null,
      };
      const res = await api.post('/api/sos', payload);
      const created = res.data.request || res.data;

      // Generate 4-digit Arrival Handshake PIN immediately (non-blocking)
      if (created?.id) {
        api.post(`/api/clinical/arrival-pin/${created.id}`).catch(() => {});
        localStorage.setItem('d4l_active_sos_id', created.id);
      }

      navigate('/donors', {
        state: {
          sosRequest: created,
          matchedDonors: res.data.matched_volunteers || res.data.donors || [],
          swapMatches: res.data.swap_matches || [],
        },
      });
    } catch (err) {
      setError(err.response?.data?.detail || 'SOS broadcast fail hua. Backend server check karein.');
      setHoldProgress(0);
    } finally {
      setSubmitting(false);
    }
  };

  // Hold-to-Broadcast Handlers (1.2s hold)
  const startHold = () => {
    if (submitting || needsVoiceConfirm) return;
    if (singleTapMode) {
      broadcastSOS();
      return;
    }
    clearInterval(holdIntervalRef.current);
    const start = Date.now();
    const duration = 1200;
    holdIntervalRef.current = setInterval(() => {
      const pct = Math.min(100, Math.round(((Date.now() - start) / duration) * 100));
      setHoldProgress(pct);
      if (pct >= 100) {
        clearInterval(holdIntervalRef.current);
        broadcastSOS();
      }
    }, 30);
  };

  const cancelHold = () => {
    clearInterval(holdIntervalRef.current);
    if (!submitting) setHoldProgress(0);
  };

  return (
    <div className="h-screen bg-slate-50 flex flex-col">
      {/* Slim Calm Frosted Header */}
      <header className="bg-white/95 backdrop-blur-md px-4 py-3 flex items-center justify-between border-b border-slate-100 sticky top-0 z-20">
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => navigate(-1)}
            className="min-w-[40px] min-h-[40px] -ml-1 hover:bg-slate-100 rounded-full flex items-center justify-center text-slate-700"
          >
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-base font-extrabold text-slate-900 leading-tight">
              {lang === 'hi' ? 'इमरजेंसी SOS अनुरोध' : 'Emergency Blood SOS'}
            </h1>
            <p className="text-[11px] font-semibold text-slate-500">
              {lang === 'hi' ? '2-टैप त्वरित डिस्पैच • गेस्ट एक्सेस' : '2-Tap Rapid Dispatch • Guest Ready'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <a
            href="tel:112"
            className="min-h-[36px] px-2.5 rounded-xl bg-red-50 text-red-600 border border-red-200 text-[11px] font-extrabold flex items-center gap-1"
          >
            <PhoneCall size={12} /> 112
          </a>
          <LanguageToggle className="px-2 py-1 text-[11px]" />
        </div>
      </header>

      <main className="flex-1 overflow-y-auto p-4 space-y-4 pb-32">
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-xl text-xs font-semibold flex items-start gap-2">
            <AlertTriangle size={16} className="shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* 1. Dark-Slate Voice & Hinglish AI Smart Fill Card */}
        <section className="bg-slate-900 text-white p-4 rounded-2xl shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold flex items-center gap-1.5 text-amber-300">
              <Sparkles size={14} /> {lang === 'hi' ? 'बोलें या हिंग्लिश में लिखें (AI फिल)' : 'Voice & Hinglish AI Smart Fill'}
            </span>
            <span className="text-[10px] font-bold bg-white/10 px-2 py-0.5 rounded-full text-slate-300">
              NLP Assisted
            </span>
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              value={aiText}
              onChange={(e) => setAiText(e.target.value)}
              placeholder={lang === 'hi' ? 'जैसे: AIIMS में 2 यूनिट O- प्लेटलेट्स चाहिए...' : 'e.g., Need 2 units O- platelets at AIIMS urgent'}
              className="flex-1 bg-slate-800 border border-slate-700 rounded-xl px-3 py-2.5 text-xs text-white placeholder-slate-400 outline-none focus:border-amber-400"
            />
            <button
              type="button"
              onClick={handleVoiceToggle}
              className={`min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center transition ${
                listening ? 'bg-red-600 sos-halo text-white' : 'bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700'
              }`}
              title="Speak Hinglish SOS"
            >
              {listening ? <MicOff size={18} /> : <Mic size={18} />}
            </button>
          </div>

          <button
            type="button"
            disabled={parsingAI || !aiText.trim()}
            onClick={() => handleParseAI()}
            className="w-full min-h-[40px] bg-white text-slate-900 hover:bg-slate-100 disabled:opacity-40 font-extrabold text-xs rounded-xl flex items-center justify-center gap-1.5 transition"
          >
            {parsingAI ? <Loader2 size={15} className="animate-spin" /> : <Sparkles size={14} className="text-red-600" />}
            {lang === 'hi' ? 'AI से फॉर्म ऑटो-फिल करें' : 'Auto-Fill Form with AI'}
          </button>
        </section>

        {/* Mandatory Visual Confirmation Card after Voice/AI Fill */}
        {needsVoiceConfirm && (
          <div className="bg-amber-50 border-2 border-amber-400 p-3.5 rounded-2xl space-y-2.5">
            <div className="flex items-start gap-2">
              <Info size={16} className="text-amber-700 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-extrabold text-amber-950">
                  {lang === 'hi' ? 'कृपया ब्लड ग्रुप और यूनिट्स की पुष्टि करें' : 'Confirm AI-Filled Blood Group & Units'}
                </p>
                <p className="text-[11px] text-amber-800 mt-0.5">
                  Detected: <b>{units} unit(s)</b> of <b>{bloodGroup} {component}</b> at <b>{hospitalName}</b>. Verify before broadcasting.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setNeedsVoiceConfirm(false)}
              className="w-full min-h-[40px] bg-amber-600 hover:bg-amber-700 text-white font-extrabold text-xs rounded-xl transition"
            >
              ✓ {lang === 'hi' ? 'हाँ, विवरण सही है — आगे बढ़ें' : 'Looks Correct — Unlock SOS Trigger'}
            </button>
          </div>
        )}

        {/* 2. Blood Group Grid + Component Segmented Control */}
        <section className="bg-white p-4 rounded-2xl border border-slate-200/80 space-y-4">
          <div>
            <label className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wide">
              {lang === 'hi' ? 'ब्लड ग्रुप चुनें' : 'Required Blood Group'}
            </label>
            <div className="grid grid-cols-4 gap-2 mt-2">
              {BLOOD_GROUPS.map((bg) => (
                <button
                  key={bg}
                  type="button"
                  onClick={() => setBloodGroup(bg)}
                  className={`min-h-[44px] rounded-xl font-extrabold text-sm border transition tabular-nums ${
                    bloodGroup === bg
                      ? 'bg-red-600 text-white border-red-600 shadow-sm'
                      : 'bg-slate-50 text-slate-800 border-slate-200 hover:border-red-300'
                  }`}
                >
                  {bg}
                </button>
              ))}
            </div>
          </div>

          {/* Component Segmented Bar */}
          <div>
            <label className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wide">
              {lang === 'hi' ? 'ब्लड कॉम्पोनेंट' : 'Blood Component'}
            </label>
            <div className="bg-slate-100 p-1 rounded-xl grid grid-cols-3 gap-1 mt-1.5">
              {COMPONENTS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setComponent(c)}
                  className={`min-h-[38px] rounded-lg text-xs font-extrabold transition ${
                    component === c ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>

            {component === 'Plasma' && (
              <p className="text-[11px] font-semibold text-blue-700 bg-blue-50 border border-blue-100 rounded-xl px-3 py-2 mt-2">
                Clinical Note: Plasma uses reversed compatibility — <b>AB</b> is the universal plasma donor, and Group O plasma is only for Group O recipients.
              </p>
            )}
          </div>

          {/* Units Stepper & Urgency Pills */}
          <div className="grid grid-cols-12 gap-3 items-end">
            <div className="col-span-5">
              <label className="text-[11px] font-extrabold text-slate-500 uppercase">
                {lang === 'hi' ? 'यूनिट्स' : 'Units'}
              </label>
              <div className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-xl p-1 mt-1.5">
                <button
                  type="button"
                  onClick={() => setUnits((u) => Math.max(1, u - 1))}
                  className="w-9 h-9 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-700"
                >
                  <Minus size={15} />
                </button>
                <span className="text-base font-extrabold text-slate-900 tabular-nums">{units}</span>
                <button
                  type="button"
                  onClick={() => setUnits((u) => Math.min(6, u + 1))}
                  className="w-9 h-9 rounded-lg bg-slate-900 text-white flex items-center justify-center"
                >
                  <Plus size={15} />
                </button>
              </div>
            </div>

            <div className="col-span-7">
              <label className="text-[11px] font-extrabold text-slate-500 uppercase">
                {lang === 'hi' ? 'प्राथमिकता' : 'Urgency'}
              </label>
              <div className="grid grid-cols-3 gap-1.5 mt-1.5">
                {URGENCIES.map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => setUrgency(u.id)}
                    className={`min-h-[44px] rounded-xl border text-[11px] font-extrabold flex flex-col items-center justify-center transition ${
                      urgency === u.id ? u.cls : 'bg-slate-50 text-slate-600 border-slate-200'
                    }`}
                  >
                    <span>{u.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 3. Hospital Location + Inline GPS + Bhopal Chips */}
        <section className="bg-white p-4 rounded-2xl border border-slate-200/80 space-y-2.5">
          <label className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wide">
            {lang === 'hi' ? 'अस्पताल या दुर्घटना स्थल' : 'Hospital / Accident Location'}
          </label>
          <div className="flex items-center bg-slate-50 border border-slate-200 rounded-xl pl-3 pr-1.5 py-1.5 gap-2">
            <MapPin size={16} className="text-red-600 shrink-0" />
            <input
              type="text"
              value={hospitalName}
              onChange={(e) => setHospitalName(e.target.value)}
              placeholder="Hospital Name or Landmark"
              className="flex-1 bg-transparent text-xs font-bold text-slate-800 outline-none"
            />
            <button
              type="button"
              onClick={handleUseGPS}
              className="min-h-[34px] px-2.5 rounded-lg bg-slate-900 text-white text-[10px] font-extrabold flex items-center gap-1 shrink-0"
            >
              {locLoading ? <Loader2 size={12} className="animate-spin" /> : <MapPin size={12} />} GPS
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {BHOPAL_HOSPITALS.map((h) => (
              <button
                key={h.name}
                type="button"
                onClick={() => {
                  setHospitalName(h.name);
                  setCoords({ lat: h.lat, lng: h.lng });
                }}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition ${
                  hospitalName === h.name
                    ? 'bg-red-50 border-red-300 text-red-700'
                    : 'bg-slate-50 border-slate-200 text-slate-600'
                }`}
              >
                {h.name}
              </button>
            ))}
          </div>
        </section>

        {/* 4. Guided Prescription Camera Dropzone + Anti-Fraud Shield */}
        <section className="bg-white p-4 rounded-2xl border border-slate-200/80 space-y-2.5">
          <div className="flex items-center justify-between">
            <label className="text-[11px] font-extrabold text-slate-500 uppercase flex items-center gap-1.5">
              <Camera size={13} className="text-slate-700" />
              {lang === 'hi' ? 'डॉक्टर पर्ची स्कैन (वैकल्पिक)' : 'Prescription Scan (Optional)'}
            </label>
            <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
              EXIF Scrubbed
            </span>
          </div>

          <label className="relative block border-2 border-dashed border-slate-300 hover:border-red-400 rounded-2xl p-4 text-center cursor-pointer bg-slate-50/70 transition overflow-hidden">
            {/* Corner Document Framing Overlay */}
            <span className="absolute top-2 left-2 w-4 h-4 border-t-2 border-l-2 border-red-500/70 rounded-tl-md" />
            <span className="absolute top-2 right-2 w-4 h-4 border-t-2 border-r-2 border-red-500/70 rounded-tr-md" />
            <span className="absolute bottom-2 left-2 w-4 h-4 border-b-2 border-l-2 border-red-500/70 rounded-bl-md" />
            <span className="absolute bottom-2 right-2 w-4 h-4 border-b-2 border-r-2 border-red-500/70 rounded-br-md" />

            <input type="file" accept="image/*" capture="environment" onChange={handleFileUpload} className="hidden" />

            {ocrLoading ? (
              <div className="py-3 flex flex-col items-center gap-1.5">
                <Loader2 size={22} className="animate-spin text-red-600" />
                <p className="text-xs font-extrabold text-slate-700">Scrubbing EXIF & Scanning Prescription...</p>
              </div>
            ) : previewUrl ? (
              <div className="space-y-2">
                <img src={previewUrl} alt="Slip preview" className="max-h-28 mx-auto rounded-lg object-contain border border-slate-200" />
                <p className="text-[11px] font-bold text-slate-500">Tap to retake flat & well-lit photo</p>
              </div>
            ) : (
              <div className="py-2 space-y-1">
                <Upload size={20} className="mx-auto text-slate-400" />
                <p className="text-xs font-extrabold text-slate-800">
                  {lang === 'hi' ? 'पर्ची की सीधी फोटो लें या अपलोड करें' : 'Align Hospital Slip Inside Frame'}
                </p>
                <p className="text-[10px] text-slate-500">
                  Keep camera flat (&lt;35° tilt). Roadside trauma without slip routes to Hospital Desk Verify.
                </p>
              </div>
            )}
          </label>

          {ocrResult && (
            <div
              className={`p-3 rounded-xl border text-xs font-semibold flex items-start gap-2 ${
                ocrResult.fraud_flag
                  ? 'bg-red-50 border-red-300 text-red-800'
                  : ocrResult.is_ai_verified
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-amber-50 border-amber-200 text-amber-900'
              }`}
            >
              {ocrResult.fraud_flag ? (
                <AlertTriangle size={16} className="shrink-0 mt-0.5 text-red-600" />
              ) : ocrResult.is_ai_verified ? (
                <ShieldCheck size={16} className="shrink-0 mt-0.5 text-emerald-600" />
              ) : (
                <Info size={16} className="shrink-0 mt-0.5 text-amber-600" />
              )}
              <div>
                <p className="font-extrabold">
                  {ocrResult.fraud_flag
                    ? 'Anti-Fraud Shield: Duplicate Slip Blocked'
                    : ocrResult.is_ai_verified
                    ? `OCR Verified (${ocrResult.ocr_confidence || 85}% confidence)`
                    : 'Non-Blocking Escalation: Queued for Hospital Desk Verify'}
                </p>
                {ocrResult.reason && <p className="text-[11px] opacity-90 mt-0.5">{ocrResult.reason}</p>}
              </div>
            </div>
          )}
        </section>

        {/* 5. Collapsible Family Blood Swap (Cross-Donation) */}
        <section className="bg-white p-4 rounded-2xl border border-slate-200/80 space-y-3">
          <button
            type="button"
            onClick={() => setSwapEnabled((v) => !v)}
            className="w-full flex items-center justify-between text-left"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                <Repeat size={16} />
              </div>
              <div>
                <p className="text-xs font-extrabold text-slate-900">Family Blood Swap (Cross-Donation)</p>
                <p className="text-[11px] text-slate-500">Have a relative with a different blood group?</p>
              </div>
            </div>
            <span
              className={`w-11 h-6 rounded-full p-0.5 transition flex items-center ${
                swapEnabled ? 'bg-purple-600 justify-end' : 'bg-slate-200 justify-start'
              }`}
            >
              <span className="w-5 h-5 rounded-full bg-white shadow-xs" />
            </span>
          </button>

          {swapEnabled && (
            <div className="pt-2 border-t border-slate-100 space-y-2">
              <p className="text-[11px] font-bold text-slate-600">Your Relative's Blood Group (Simultaneous Blood-Centre Check-in):</p>
              <div className="grid grid-cols-4 gap-1.5">
                {BLOOD_GROUPS.map((bg) => (
                  <button
                    key={bg}
                    type="button"
                    onClick={() => setSwapOfferedBg(bg)}
                    className={`min-h-[38px] rounded-lg text-xs font-extrabold border ${
                      swapOfferedBg === bg
                        ? 'bg-purple-600 text-white border-purple-600'
                        : 'bg-slate-50 text-slate-700 border-slate-200'
                    }`}
                  >
                    {bg}
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>
      </main>

      {/* Frosted Bottom Action Bar with Hold-to-Broadcast + WCAG Single-Tap Toggle */}
      <div className="bg-white/95 backdrop-blur-md border-t border-slate-200 px-4 py-3 absolute bottom-0 inset-x-0 z-30 space-y-2">
        <div className="flex items-center justify-between text-[11px]">
          <span className="font-extrabold text-slate-800 tabular-nums">
            {units}u • <span className="text-red-600">{bloodGroup}</span> {component}
          </span>
          <button
            type="button"
            onClick={() => setSingleTapMode((v) => !v)}
            className="text-[10px] font-bold text-slate-500 hover:text-slate-800 underline"
          >
            {singleTapMode ? 'Switch to Hold-to-Send' : 'Accessible 1-Tap Mode'}
          </button>
        </div>

        <button
          type="button"
          disabled={submitting || needsVoiceConfirm}
          onMouseDown={startHold}
          onMouseUp={cancelHold}
          onMouseLeave={cancelHold}
          onTouchStart={startHold}
          onTouchEnd={cancelHold}
          className="relative w-full min-h-[52px] rounded-2xl bg-red-600 hover:bg-red-700 disabled:opacity-45 text-white font-extrabold text-sm overflow-hidden select-none shadow-md shadow-red-200 flex items-center justify-center gap-2 transition"
        >
          {/* Progress Fill Bar during 1.2s Hold */}
          <span
            style={{ width: `${holdProgress}%` }}
            className="absolute inset-y-0 left-0 bg-red-900/40 transition-all duration-75"
          />
          <span className="relative z-10 flex items-center gap-2">
            {submitting ? (
              <>
                <Loader2 size={18} className="animate-spin" /> Alerting Nearest Verified Donors...
              </>
            ) : singleTapMode ? (
              <>
                <CheckCircle2 size={18} /> Tap Once to Broadcast SOS
              </>
            ) : (
              <>
                <Hand size={17} /> {holdProgress > 0 ? `Holding (${holdProgress}%)...` : 'Hold 1.2s to Broadcast SOS'}
              </>
            )}
          </span>
        </button>
      </div>
    </div>
  );
}

export default SOS;
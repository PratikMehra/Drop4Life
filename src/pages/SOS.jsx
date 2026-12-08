import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Mic, MicOff, MapPin, Upload, Sparkles,
  AlertCircle, Loader2, ShieldCheck, ShieldAlert, CheckCircle2
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

function SOS() {
  const { user } = useAuth();
  const [broadcasting, setBroadcasting] = useState(false);
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [rawText, setRawText] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [parsingAI, setParsingAI] = useState(false);
  const [aiMessage, setAiMessage] = useState('');

  const [bloodGroup, setBloodGroup] = useState('O+');
  const [component, setComponent] = useState('Whole Blood');
  const [units, setUnits] = useState(1);
  const [urgency, setUrgency] = useState('CRITICAL');
  const [hospital, setHospital] = useState('AIIMS Bhopal, Saket Nagar');
  const [coords, setCoords] = useState({ lat: 23.2067, lng: 77.4590 });
  const [swapBloodGroup, setSwapBloodGroup] = useState('');
  const [gettingGPS, setGettingGPS] = useState(false);

  const [ocrLoading, setOcrLoading] = useState(false);
  const [ocrResult, setOcrResult] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);

  const bloodGroups = ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'];
  const components = ['Whole Blood', 'Platelets', 'Plasma'];

  // 1. Real NLP API Call
  const runNLPParser = async (textToParse) => {
    const query = (textToParse ?? rawText).trim();
    if (!query) return;
    setParsingAI(true);
    setAiMessage('');
    try {
      const res = await api.post('/api/ai/parse-sos', { text: query });
      const data = res.data.parsed;
      if (data.blood_group) setBloodGroup(data.blood_group);
      if (data.units_needed) setUnits(data.units_needed);
      if (data.component) setComponent(data.component);
      if (data.urgency) setUrgency(data.urgency);
      if (data.hospital_name) setHospital(data.hospital_name);
      if (data.lat && data.lng) setCoords({ lat: data.lat, lng: data.lng });

      setAiMessage(`AI Extracted: ${data.units_needed}u ${data.blood_group} (${data.component}) • ${data.urgency}`);
    } catch (err) {
      setAiMessage('AI parse fail hua. Backend server check karein.');
    } finally {
      setParsingAI(false);
    }
  };

  // 2. Real Browser Voice Input (Web Speech API)
  const handleVoiceSOS = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setAiMessage('Aapke browser mein Voice Mic supported nahi hai (Chrome use karein).');
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'en-IN';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    setIsListening(true);
    setAiMessage('Sun raha hoon... boliye (e.g., "Need 2 units O negative at Hamidia Hospital")');

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setRawText(transcript);
      setIsListening(false);
      runNLPParser(transcript);
    };

    recognition.onerror = () => {
      setIsListening(false);
      setAiMessage('Mic permission deny hui ya awaaz clear nahi aayi. Dobara try karein.');
    };

    recognition.onend = () => setIsListening(false);
    recognition.start();
  };

  // 3. Real Browser GPS
  const handleGetGPS = () => {
    if (!navigator.geolocation) {
      setAiMessage('Is device mein GPS available nahi hai.');
      return;
    }
    setGettingGPS(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(5));
        const lng = Number(pos.coords.longitude.toFixed(5));
        setCoords({ lat, lng });
        setHospital(`Live GPS (${lat}, ${lng})`);
        setGettingGPS(false);
      },
      () => {
        setGettingGPS(false);
        setAiMessage('Location permission allow karein ya hospital manually likhein.');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  // 4. Real OpenCV + Tesseract OCR Prescription Upload
  const handlePrescriptionUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setPreviewUrl(URL.createObjectURL(file));
    setOcrLoading(true);
    setOcrResult(null);

    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await api.post('/api/ai/verify-prescription', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const ocr = res.data.ocr;
      setOcrResult(ocr);

      if (ocr.detected_blood_group) setBloodGroup(ocr.detected_blood_group);
      if (ocr.detected_component) setComponent(ocr.detected_component);
    } catch (err) {
      setOcrResult({
        is_ai_verified: false,
        ocr_confidence: 0,
        reason: err.response?.data?.detail || 'OCR scan fail hua. Backend chalu hai na?',
      });
    } finally {
      setOcrLoading(false);
    }
  };

  const handleBroadcast = async () => {
    setBroadcasting(true);
    setAiMessage('');
    const sosPayload = {
      patient_id: user?.id || null,
      raw_sos_text: rawText || `Need ${units} unit ${bloodGroup} ${component} at ${hospital}`,
      required_blood_group: bloodGroup,
      component,
      units_needed: Number(units),
      urgency,
      hospital_name: hospital,
      lat: coords.lat,
      lng: coords.lng,
      is_ai_verified: Boolean(ocrResult?.is_ai_verified),
      ocr_confidence: ocrResult?.ocr_confidence || 0,
      swap_offered_blood_group: swapBloodGroup || null,
      radius_km: 15.0,
    };

    try {
      const res = await api.post('/api/sos', sosPayload);
      navigate('/donors', { state: { sosResult: res.data } });
    } catch (err) {
      setAiMessage(err.response?.data?.detail || 'SOS broadcast fail hua. Backend server check karein.');
    } finally {
      setBroadcasting(false);
    }
  };

  return (
    <div className="h-screen bg-gray-50 flex flex-col">
      {/* Header */}
      <header className="bg-white p-4 flex items-center justify-between shadow-sm sticky top-0 z-20">
        <div className="flex items-center">
          <button onClick={() => navigate(-1)} className="p-2 hover:bg-gray-100 rounded-full mr-2">
            <ArrowLeft className="text-gray-700 w-6 h-6" />
          </button>
          <div>
            <h1 className="text-lg font-extrabold text-gray-900">AI Smart SOS</h1>
            <p className="text-[11px] text-red-600 font-semibold">Voice NLP + OCR Verification</p>
          </div>
        </div>
        <a
          href="tel:112"
          className="bg-red-100 text-red-700 text-xs font-extrabold px-3 py-1.5 rounded-full"
        >
          Call 112
        </a>
      </header>

      {/* Scrollable Form */}
      <main className="flex-1 overflow-y-auto p-4 space-y-4 pb-24">
        {/* AI Voice & NLP Box */}
        <div className="bg-gradient-to-br from-red-600 to-rose-700 p-4 rounded-2xl text-white shadow-lg">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles size={14} /> Speak or Type Emergency
            </span>
            <button
              type="button"
              onClick={handleVoiceSOS}
              className={`px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 transition ${
                isListening ? 'bg-yellow-400 text-gray-900 animate-pulse' : 'bg-white/20 hover:bg-white/30'
              }`}
            >
              {isListening ? <MicOff size={14} /> : <Mic size={14} />}
              {isListening ? 'Listening...' : 'Voice Mic'}
            </button>
          </div>

          <textarea
            rows={2}
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            placeholder='e.g. "Hamidia Hospital mein urgent 2 unit O negative platelets chahiye"'
            className="w-full bg-white text-gray-800 rounded-xl p-3 text-sm outline-none placeholder-gray-400"
          />

          <div className="flex items-center justify-between mt-2.5 gap-2">
            <p className="text-[11px] text-red-100 flex-1">
              {aiMessage || 'Boliye ya likhiye — AI sab fields auto-fill kar dega.'}
            </p>
            <button
              type="button"
              onClick={() => runNLPParser()}
              disabled={parsingAI || !rawText.trim()}
              className="bg-gray-900 text-white text-xs font-bold px-3.5 py-2 rounded-xl flex items-center gap-1.5 disabled:opacity-50"
            >
              {parsingAI ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
              AI Auto-Fill
            </button>
          </div>
        </div>

        {/* Blood Group Grid */}
        <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100">
          <label className="text-xs font-bold text-gray-500 uppercase">Blood Group Needed</label>
          <div className="grid grid-cols-4 gap-2 mt-2.5">
            {bloodGroups.map((bg) => (
              <button
                key={bg}
                type="button"
                onClick={() => setBloodGroup(bg)}
                className={`py-2.5 rounded-xl font-extrabold text-sm border transition ${
                  bloodGroup === bg
                    ? 'bg-red-600 text-white border-red-600 shadow-md'
                    : 'bg-gray-50 text-gray-700 border-gray-200 hover:border-red-300'
                }`}
              >
                {bg}
              </button>
            ))}
          </div>

          {/* Component & Units */}
          <div className="grid grid-cols-3 gap-2 mt-4">
            {components.map((comp) => (
              <button
                key={comp}
                type="button"
                onClick={() => setComponent(comp)}
                className={`py-2 rounded-xl text-xs font-bold border transition ${
                  component === comp
                    ? 'bg-gray-900 text-white border-gray-900'
                    : 'bg-gray-50 text-gray-600 border-gray-200'
                }`}
              >
                {comp}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3 mt-4">
            <div>
              <label className="text-[11px] font-bold text-gray-500">Units Needed</label>
              <input
                type="number"
                min={1}
                max={10}
                value={units}
                onChange={(e) => setUnits(e.target.value)}
                className="w-full mt-1 bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-sm font-bold"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold text-gray-500">Urgency Level</label>
              <select
                value={urgency}
                onChange={(e) => setUrgency(e.target.value)}
                className="w-full mt-1 bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-sm font-bold text-red-600"
              >
                <option value="CRITICAL">CRITICAL (Immediate)</option>
                <option value="HIGH">HIGH (Today)</option>
                <option value="NORMAL">NORMAL</option>
              </select>
            </div>
          </div>
        </div>

        {/* Location + GPS */}
        <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 space-y-2.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-gray-500 uppercase">Hospital / Accident Location</label>
            <button
              type="button"
              onClick={handleGetGPS}
              className="text-xs font-bold text-blue-600 flex items-center gap-1 hover:underline"
            >
              {gettingGPS ? <Loader2 size={13} className="animate-spin" /> : <MapPin size={13} />}
              Use Live GPS
            </button>
          </div>
          <input
            type="text"
            value={hospital}
            onChange={(e) => setHospital(e.target.value)}
            className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-gray-800 outline-none"
          />
          <p className="text-[10px] text-gray-400">Coordinates: {coords.lat}, {coords.lng}</p>
        </div>

        {/* OCR Prescription Verification */}
        <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-xs font-bold text-gray-700 uppercase">Prescription OCR Scanner</h3>
              <p className="text-[11px] text-gray-400">Doctor slip upload karein (Fake request filter)</p>
            </div>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="bg-blue-50 text-blue-700 px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 hover:bg-blue-100"
            >
              <Upload size={14} /> Upload Slip
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handlePrescriptionUpload}
              className="hidden"
            />
          </div>

          {previewUrl && (
            <img
              src={previewUrl}
              alt="Prescription Preview"
              className="w-full h-36 object-cover rounded-xl border border-gray-200"
            />
          )}

          {ocrLoading && (
            <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 bg-blue-50 p-3 rounded-xl">
              <Loader2 size={16} className="animate-spin" />
              OpenCV + Tesseract OCR slip scan kar raha hai...
            </div>
          )}

          {ocrResult && !ocrLoading && (
            <div
              className={`p-3 rounded-xl border text-xs space-y-1.5 ${
                ocrResult.is_ai_verified
                  ? 'bg-green-50 border-green-200 text-green-800'
                  : 'bg-amber-50 border-amber-200 text-amber-800'
              }`}
            >
              <div className="flex items-center justify-between font-extrabold">
                <span className="flex items-center gap-1.5">
                  {ocrResult.is_ai_verified ? <ShieldCheck size={16} /> : <ShieldAlert size={16} />}
                  {ocrResult.is_ai_verified ? 'AI VERIFIED PRESCRIPTION' : 'LOW CONFIDENCE / UNVERIFIED'}
                </span>
                <span>{ocrResult.ocr_confidence}%</span>
              </div>
              <p>{ocrResult.reason}</p>
              {ocrResult.matched_keywords?.length > 0 && (
                <p className="text-[10px] opacity-80">
                  Keywords: {ocrResult.matched_keywords.join(', ')}
                </p>
              )}
              {ocrResult.engine && (
                <p className="text-[10px] font-semibold opacity-70">Engine: {ocrResult.engine}</p>
              )}
            </div>
          )}
        </div>

        {/* Optional Blood Swap (Cross-Donation) */}
        <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100">
          <label className="text-xs font-bold text-gray-700">Family Donor Blood Swap (Optional)</label>
          <p className="text-[11px] text-gray-400 mb-2">
            Agar aapke family mein koi alag blood group donate kar sakta hai, toh cross-swap match milega.
          </p>
          <select
            value={swapBloodGroup}
            onChange={(e) => setSwapBloodGroup(e.target.value)}
            className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-sm font-semibold"
          >
            <option value="">No Swap Donor</option>
            {bloodGroups.map((bg) => (
              <option key={bg} value={bg}>Can Donate {bg} in Exchange</option>
            ))}
          </select>
        </div>
      </main>

      {/* Fixed Bottom Broadcast Button */}
      <div className="bg-white border-t border-gray-200 p-4 sticky bottom-0">
        <button
          onClick={handleBroadcast}
          disabled={broadcasting}
          className="w-full bg-red-600 text-white font-bold py-3.5 rounded-2xl shadow-lg shadow-red-200 hover:bg-red-700 transition flex items-center justify-center gap-2 text-base disabled:opacity-60"
        >
          {broadcasting ? <Loader2 size={20} className="animate-spin" /> : (ocrResult?.is_ai_verified ? <CheckCircle2 size={20} /> : <AlertCircle size={20} />)}
          {broadcasting ? 'Matching Nearby Volunteers...' : `Broadcast SOS (${units}u ${bloodGroup})`}
        </button>
      </div>
    </div>
  );
}

export default SOS;
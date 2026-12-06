import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Mic, MapPin, Upload, AlertCircle } from 'lucide-react';

function SOS() {
  const navigate = useNavigate();
  const [selectedBlood, setSelectedBlood] = useState('');

  const bloodGroups = ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'];

  return (
    <div className="h-screen bg-gray-50 flex flex-col relative pb-6">
      {/* Top Header */}
      <header className="bg-white p-4 flex items-center shadow-sm sticky top-0 z-10">
        <button onClick={() => navigate(-1)} className="p-2 hover:bg-gray-100 rounded-full mr-3 transition">
          <ArrowLeft className="text-gray-700 w-6 h-6" />
        </button>
        <h1 className="text-xl font-extrabold text-gray-800">Send SOS Request</h1>
      </header>

      {/* Form Area */}
      <main className="flex-1 overflow-y-auto p-5 space-y-7">
        
        {/* 1. Blood Group Grid */}
        <div>
          <label className="block text-sm font-bold text-gray-700 mb-3">Blood Group Needed <span className="text-red-500">*</span></label>
          <div className="grid grid-cols-4 gap-3">
            {bloodGroups.map((bg) => (
              <button
                key={bg}
                onClick={() => setSelectedBlood(bg)}
                className={`py-3 rounded-xl font-bold border-2 transition ${
                  selectedBlood === bg 
                    ? 'bg-red-100 border-red-600 text-red-700' 
                    : 'bg-white border-gray-200 text-gray-600 hover:border-red-300'
                }`}
              >
                {bg}
              </button>
            ))}
          </div>
        </div>

        {/* 2. Voice Input / Smart Text (NLP Idea) */}
        <div>
          <label className="block text-sm font-bold text-gray-700 mb-2">Smart Voice Input</label>
          <div className="flex items-center bg-white border-2 border-gray-200 rounded-xl p-1.5 focus-within:border-red-500 transition shadow-sm">
            <input 
              type="text" 
              placeholder="E.g., Need 2 units at AIIMS..."
              className="flex-1 px-3 outline-none text-gray-700 text-sm bg-transparent"
            />
            <button className="bg-red-50 p-3 rounded-lg text-red-600 hover:bg-red-100 transition flex-shrink-0">
              <Mic size={20} className="animate-pulse" />
            </button>
          </div>
          <p className="text-[11px] text-gray-400 mt-1.5 ml-1">Tap the mic and speak your emergency directly.</p>
        </div>

        {/* 3. GPS Location Feature */}
        <div>
          <label className="block text-sm font-bold text-gray-700 mb-2">Hospital/Accident Location <span className="text-red-500">*</span></label>
          <div className="flex gap-2">
            <input 
              type="text" 
              placeholder="Search location..."
              className="flex-1 bg-white border-2 border-gray-200 rounded-xl px-4 py-3 text-sm text-gray-700 outline-none focus:border-red-500 transition shadow-sm"
            />
            <button className="bg-gray-100 text-gray-700 px-4 rounded-xl border-2 border-gray-200 hover:bg-gray-200 flex flex-col items-center justify-center gap-1 transition shadow-sm">
              <MapPin size={18} className="text-red-600" />
              <span className="text-[10px] font-extrabold tracking-wide">GPS</span>
            </button>
          </div>
        </div>

        {/* 4. Prescription OCR Upload */}
        <div>
          <label className="block text-sm font-bold text-gray-700 mb-2">Upload Prescription (Optional)</label>
          <div className="bg-white border-2 border-dashed border-gray-300 rounded-xl p-6 flex flex-col items-center justify-center text-center cursor-pointer hover:bg-gray-50 transition">
            <div className="bg-blue-50 p-3 rounded-full mb-3">
              <Upload className="text-blue-500 w-6 h-6" />
            </div>
            <span className="text-sm font-bold text-gray-700">Tap to upload photo</span>
            <span className="text-xs text-gray-400 mt-1 font-medium">To be verified by AI Scanner</span>
          </div>
        </div>
      </main>

      <div className="px-5 pt-2">
        <button onClick={() => navigate('/donors')} className="w-full bg-red-600 text-white font-bold py-4 rounded-2xl shadow-xl shadow-red-200 hover:bg-red-700 transition flex items-center justify-center gap-2 text-lg animate-bounce">
          <AlertCircle size={22} />
          Broadcast SOS Now
        </button>
      </div>
    </div>
  );
}

export default SOS;
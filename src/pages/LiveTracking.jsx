import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Phone, MapPin, Navigation, Clock, CheckCircle2 } from 'lucide-react';

function LiveTracking() {
  const navigate = useNavigate();

  return (
    <div className="h-screen bg-gray-50 flex flex-col relative">
      {/* Header */}
      <header className="bg-white p-4 flex items-center shadow-sm sticky top-0 z-20">
        <button onClick={() => navigate(-1)} className="p-2 hover:bg-gray-100 rounded-full mr-3 transition">
          <ArrowLeft className="text-gray-700 w-6 h-6" />
        </button>
        <h1 className="text-xl font-extrabold text-gray-800">Volunteer En Route</h1>
      </header>

      {/* Main Tracking Content */}
      <main className="flex-1 flex flex-col">
        
        {/* 1. Volunteer Info Card */}
        <div className="bg-white p-4 mx-4 mt-4 rounded-2xl shadow-sm border border-gray-100 flex justify-between items-center z-10">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center border-2 border-green-500 overflow-hidden">
              <img src="https://api.dicebear.com/7.x/avataaars/svg?seed=Rahul" alt="Rahul" className="w-10 h-10 bg-green-100" />
            </div>
            <div>
              <h3 className="font-bold text-gray-900 text-lg">Rahul Sharma</h3>
              <p className="text-sm font-semibold text-red-600 flex items-center gap-1">
                A+ Donor
              </p>
            </div>
          </div>
          <button className="bg-red-50 p-3 rounded-full text-red-600 hover:bg-red-100 transition shadow-sm animate-pulse">
            <Phone size={24} fill="currentColor" />
          </button>
        </div>

        {/* 2. Status Stepper */}
        <div className="bg-white px-6 py-4 mx-4 mt-3 rounded-2xl shadow-sm border border-gray-100 z-10">
          <div className="flex justify-between items-center relative">
            {/* Progress Line */}
            <div className="absolute left-0 top-1/2 w-full h-1 bg-gray-200 -z-10 -translate-y-1/2"></div>
            <div className="absolute left-0 top-1/2 w-1/2 h-1 bg-green-500 -z-10 -translate-y-1/2"></div>
            
            {/* Steps */}
            <div className="flex flex-col items-center bg-white px-1">
              <CheckCircle2 className="text-green-500 w-6 h-6 mb-1 bg-white" fill="white" />
              <span className="text-[10px] font-bold text-green-600">Accepted</span>
            </div>
            <div className="flex flex-col items-center bg-white px-1">
              <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center mb-1 text-white border-4 border-green-100 animate-bounce">
                <Navigation size={12} fill="white" />
              </div>
              <span className="text-[10px] font-bold text-green-600">En Route</span>
            </div>
            <div className="flex flex-col items-center bg-white px-1">
              <div className="w-6 h-6 bg-gray-200 rounded-full mb-1 border-4 border-white"></div>
              <span className="text-[10px] font-bold text-gray-400">Arriving</span>
            </div>
          </div>
        </div>

        {/* 3. Dummy Map Area */}
        <div className="flex-1 bg-[#e5e3df] relative mt-[-20px] pt-10 overflow-hidden">
          {/* Simulated Map Background Pattern */}
          <div className="absolute inset-0 opacity-40" style={{ backgroundImage: 'radial-gradient(#9ca3af 1px, transparent 1px)', backgroundSize: '20px 20px' }}></div>
          
          {/* Simulated Route Line (Curved path) */}
          <svg className="absolute inset-0 w-full h-full pointer-events-none" preserveAspectRatio="none" viewBox="0 0 100 100">
            <path d="M 20,70 Q 60,60 40,30 T 70,20" fill="none" stroke="#3b82f6" strokeWidth="1.5" strokeDasharray="3,3" className="animate-pulse" />
          </svg>

          {/* Patient / Hospital Marker (Destination) */}
          <div className="absolute top-[15%] right-[25%] flex flex-col items-center">
            <div className="bg-white px-3 py-1 rounded-lg shadow-md mb-1 border border-gray-100 z-10">
              <p className="text-[10px] font-bold text-gray-800">AIIMS Hospital</p>
            </div>
            <MapPin className="text-red-600 w-10 h-10 -mb-2" fill="currentColor" />
          </div>

          {/* Volunteer Marker (Moving) */}
          <div className="absolute bottom-[25%] left-[20%] flex flex-col items-center">
            <div className="bg-white px-3 py-1 rounded-lg shadow-md mb-1 border border-gray-100 z-10">
              <p className="text-[10px] font-bold text-blue-800">Rahul</p>
            </div>
            <div className="w-8 h-8 bg-blue-600 rounded-full border-4 border-white shadow-lg flex items-center justify-center animate-bounce">
              <Navigation className="text-white w-4 h-4" fill="currentColor" />
            </div>
          </div>
        </div>

        {/* 4. Bottom ETA Card */}
        <div className="bg-white p-6 rounded-t-3xl shadow-[0_-10px_15px_-3px_rgba(0,0,0,0.1)] relative z-20">
          <div className="w-12 h-1.5 bg-gray-200 rounded-full mx-auto mb-5"></div>
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-4">
              <div className="bg-blue-50 p-4 rounded-2xl">
                <Clock className="text-blue-600 w-8 h-8" />
              </div>
              <div>
                <p className="text-sm font-semibold text-gray-500 mb-1">Estimated Arrival</p>
                <div className="flex items-baseline gap-2">
                  <h2 className="text-3xl font-extrabold text-gray-900 tracking-tight">12 mins</h2>
                  <span className="text-sm font-bold text-gray-400">(2.4 km)</span>
                </div>
              </div>
            </div>
          </div>
        </div>

      </main>
    </div>
  );
}

export default LiveTracking;
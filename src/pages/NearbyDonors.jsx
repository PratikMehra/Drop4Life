import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Phone, MessageCircle, MapPin, CheckCircle, Navigation, User } from 'lucide-react';

function NearbyDonors() {
  const navigate = useNavigate();
  
  // Dummy Data for AI Matched Donors
  const donors = [
    { id: 1, name: 'Rahul Sharma', distance: '2.1 km', status: 'Available', accepted: true },
    { id: 2, name: 'Priya Verma', distance: '3.4 km', status: 'Available', accepted: false },
    { id: 3, name: 'Aman Singh', distance: '4.8 km', status: 'Available', accepted: false }
  ];

  return (
    <div className="h-screen bg-gray-50 flex flex-col relative pb-6">
      {/* Header */}
      <header className="bg-white p-4 flex items-center shadow-sm sticky top-0 z-10">
        <button onClick={() => navigate(-1)} className="p-2 hover:bg-gray-100 rounded-full mr-3 transition">
          <ArrowLeft className="text-gray-700 w-6 h-6" />
        </button>
        <h1 className="text-xl font-extrabold text-gray-800">Nearby Donors</h1>
      </header>

      <main className="flex-1 overflow-y-auto p-4 space-y-5">
        
        {/* Radar Searching Animation */}
        <div className="bg-blue-50 border border-blue-100 p-4 rounded-2xl flex items-center gap-4 shadow-sm">
           <div className="relative flex h-12 w-12 items-center justify-center">
             <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
             <span className="relative inline-flex rounded-full h-8 w-8 bg-blue-600 text-white items-center justify-center font-bold">5</span>
           </div>
           <div>
             <h3 className="font-bold text-blue-900">Scanning 5km Radius...</h3>
             <p className="text-xs text-blue-700 mt-0.5">Notifying active volunteers via Push Alert</p>
           </div>
        </div>

        {/* List of Donors */}
        <div className="space-y-4">
          {donors.map((donor) => (
            <div key={donor.id} className={`bg-white p-4 rounded-2xl border-2 transition-all ${donor.accepted ? 'border-green-400 shadow-md bg-green-50/10' : 'border-gray-100 shadow-sm'}`}>
              
              <div className="flex justify-between items-center mb-3">
                <div className="flex items-center gap-3">
                  <div className="bg-gray-100 p-3 rounded-full text-gray-600">
                    <User size={24} />
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-900 flex items-center gap-1.5 text-lg">
                      {donor.name} 
                      {donor.accepted && <CheckCircle size={16} className="text-green-500 bg-white rounded-full" />}
                    </h3>
                    <div className="flex items-center text-xs font-medium text-gray-500 gap-2 mt-1">
                      <span className="flex items-center gap-1"><MapPin size={12}/> {donor.distance}</span>
                      <span className="text-green-600 bg-green-100 px-2 py-0.5 rounded-full">● {donor.status}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3 mt-4">
                <button className="flex-1 bg-red-50 text-red-600 font-bold py-3 rounded-xl flex justify-center items-center gap-2 hover:bg-red-100 transition shadow-sm">
                  <Phone size={18} /> Call
                </button>
                <button className="flex-1 bg-white text-gray-700 font-bold py-3 rounded-xl border-2 border-gray-200 flex justify-center items-center gap-2 hover:bg-gray-50 transition shadow-sm">
                  <MessageCircle size={18} /> Message
                </button>
              </div>
              
              {/* Conditional Track Button if Accepted */}
              {donor.accepted && (
                <button 
                  onClick={() => navigate('/tracking')} 
                  className="w-full mt-3 bg-green-500 text-white font-bold py-3.5 rounded-xl flex justify-center items-center gap-2 shadow-lg shadow-green-200 hover:bg-green-600 transition animate-pulse"
                >
                  <Navigation size={18} /> Track Live Status
                </button>
              )}

            </div>
          ))}
        </div>
      </main>
    </div>
  );
}

export default NearbyDonors;
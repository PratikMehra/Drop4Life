import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Search, MapPin, Building2, ChevronRight } from 'lucide-react';

function BloodBanks() {
  const navigate = useNavigate();
  const [activeFilter, setActiveFilter] = useState('All');
  
  const bloodGroups = ['All', 'A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'];

  // Dummy Hospital Data
  const hospitals = [
    { id: 1, name: 'AIIMS Bhopal', type: 'Govt. Hospital', distance: '3.2 km', stock: [{ bg: 'A+', count: 12 }, { bg: 'A-', count: 5 }, { bg: 'B+', count: 8 }] },
    { id: 2, name: 'Hamidia Hospital', type: 'Govt. Hospital', distance: '5.6 km', stock: [{ bg: 'O+', count: 15 }, { bg: 'B-', count: 4 }, { bg: 'AB+', count: 2 }] },
    { id: 3, name: 'Red Cross Blood Bank', type: 'NGO', distance: '7.1 km', stock: [{ bg: 'A+', count: 10 }, { bg: 'O-', count: 3 }, { bg: 'AB+', count: 6 }] }
  ];

  return (
    <div className="h-screen bg-gray-50 flex flex-col relative pb-6">
      {/* Header */}
      <header className="bg-white p-4 flex items-center shadow-sm sticky top-0 z-20">
        <button onClick={() => navigate(-1)} className="p-2 hover:bg-gray-100 rounded-full mr-3 transition">
          <ArrowLeft className="text-gray-700 w-6 h-6" />
        </button>
        <h1 className="text-xl font-extrabold text-gray-800">Blood Banks</h1>
      </header>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto">
        
        {/* Search & Filters Section */}
        <div className="bg-white p-4 shadow-sm border-b border-gray-100 sticky top-0 z-10 space-y-4">
          {/* Search Bar */}
          <div className="flex items-center bg-gray-50 border border-gray-200 rounded-xl p-2 px-4 focus-within:border-red-500 transition">
            <Search className="text-gray-400 w-5 h-5 mr-2" />
            <input 
              type="text" 
              placeholder="Search blood banks..."
              className="flex-1 bg-transparent outline-none text-sm text-gray-700 py-1"
            />
          </div>

          {/* Scrollable Blood Group Filters */}
          <div className="flex overflow-x-auto gap-2 pb-2 scrollbar-hide">
            {bloodGroups.map((bg) => (
              <button 
                key={bg}
                onClick={() => setActiveFilter(bg)}
                className={`flex-shrink-0 px-4 py-1.5 rounded-full text-sm font-bold border transition ${
                  activeFilter === bg 
                  ? 'bg-red-600 text-white border-red-600' 
                  : 'bg-white text-gray-600 border-gray-300 hover:border-red-400'
                }`}
              >
                {bg}
              </button>
            ))}
          </div>
        </div>

        {/* Hospital List */}
        <div className="p-4 space-y-4">
          {hospitals.map((hospital) => (
            <div key={hospital.id} className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition cursor-pointer flex flex-col">
              
              <div className="flex justify-between items-start mb-3">
                <div className="flex gap-3 items-start">
                  <div className="bg-red-50 p-3 rounded-full text-red-500 mt-1">
                    <Building2 size={24} />
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-900 text-lg">{hospital.name}</h3>
                    <div className="flex items-center text-xs font-medium text-gray-500 gap-2 mt-1">
                      <span>{hospital.type}</span>
                      <span>•</span>
                      <span className="flex items-center gap-0.5"><MapPin size={12}/> {hospital.distance}</span>
                    </div>
                  </div>
                </div>
                <ChevronRight className="text-gray-400 mt-2" />
              </div>

              {/* Blood Stock Chips */}
              <div className="flex gap-2 mt-2">
                {hospital.stock.map((item, index) => (
                  <div key={index} className="bg-orange-50 border border-orange-100 px-3 py-1 rounded-lg flex items-center gap-1.5">
                    <span className="text-orange-600 font-extrabold text-sm">{item.bg}</span>
                    <span className="text-orange-800 text-xs font-bold">{item.count}</span>
                  </div>
                ))}
              </div>

            </div>
          ))}
        </div>
        
      </main>
    </div>
  );
}

export default BloodBanks;
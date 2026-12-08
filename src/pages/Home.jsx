import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Droplets, Bell, Search, Building2, Heart, BookOpen, Home as HomeIcon, User } from 'lucide-react';

function Home() {
  const navigate = useNavigate();

  return (
    <div className="h-screen bg-gray-50 flex flex-col relative pb-16">
      {/* Top Header */}
      <header className="bg-white p-4 flex justify-between items-center shadow-sm">
        <div className="flex items-center gap-2">
          <Droplets className="text-red-600 w-7 h-7" />
          <h1 className="text-2xl font-extrabold text-gray-800 tracking-tight">Drop4Life</h1>
        </div>
        <button onClick={() => navigate('/notifications')} className="relative p-2 rounded-full hover:bg-gray-100">
          <Bell className="text-gray-600 w-6 h-6" />
          <span className="absolute top-1 right-1 w-3 h-3 bg-red-500 rounded-full border-2 border-white"></span>
        </button>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto p-4 space-y-6">
        
        {/* SOS Emergency Banner */}
        <div className="bg-red-50 rounded-3xl p-6 border border-red-100 text-center shadow-sm">
          <div className="bg-red-100 w-16 h-16 mx-auto rounded-full flex items-center justify-center mb-3 animate-pulse">
            <Bell className="text-red-600 w-8 h-8" />
          </div>
          <h2 className="text-2xl font-bold text-red-700 mb-2">Need Blood Urgently?</h2>
          <p className="text-red-500 text-sm mb-5 px-4">Send an SOS request and find nearby verified donors instantly.</p>
          
          <button 
            onClick={() => navigate('/sos')}
            className="w-full bg-red-600 text-white font-bold py-4 rounded-2xl shadow-lg shadow-red-200 hover:bg-red-700 transition flex items-center justify-center gap-2 text-lg"
          >
            Send SOS Request
          </button>
        </div>

        {/* Quick Features Grid */}
        <div className="grid grid-cols-2 gap-4">
          <div onClick={() => navigate('/donors')} className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex flex-col items-center text-center cursor-pointer hover:bg-gray-50 transition">
            <div className="bg-blue-50 p-4 rounded-full text-blue-500 mb-3"><Search size={28}/></div>
            <h3 className="font-semibold text-gray-800">Find Donors</h3>
            <p className="text-[11px] text-gray-500 mt-1">Search by blood group</p>
          </div>
          
          <div onClick={() => navigate('/bloodbanks')} className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex flex-col items-center text-center cursor-pointer hover:bg-gray-50 transition">
            <div className="bg-purple-50 p-4 rounded-full text-purple-500 mb-3"><Building2 size={28}/></div>
            <h3 className="font-semibold text-gray-800">Blood Banks</h3>
            <p className="text-[11px] text-gray-500 mt-1">Check stock & locations</p>
          </div>
          
          {/* Volunteer Hub Linked */}
          <div onClick={() => navigate('/volunteer')} className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex flex-col items-center text-center cursor-pointer hover:bg-gray-50 transition">
            <div className="bg-green-50 p-4 rounded-full text-green-500 mb-3"><Heart size={28}/></div>
            <h3 className="font-semibold text-gray-800">Donate Blood</h3>
            <p className="text-[11px] text-gray-500 mt-1">Alerts, Rank & Certificate</p>
          </div>
          
          <div onClick={() => navigate('/awareness')} className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex flex-col items-center text-center cursor-pointer hover:bg-gray-50 transition">
            <div className="bg-orange-50 p-4 rounded-full text-orange-500 mb-3"><BookOpen size={28}/></div>
            <h3 className="font-semibold text-gray-800">Learn & Support</h3>
            <p className="text-[11px] text-gray-500 mt-1">Awareness & tips</p>
          </div>
        </div>
      </main>

      {/* Bottom Navigation Bar */}
      <nav className="bg-white border-t border-gray-200 absolute bottom-0 w-full max-w-md mx-auto flex justify-between px-6 py-3 z-50">
        <button onClick={() => navigate('/home')} className="flex flex-col items-center text-red-600">
          <HomeIcon size={24} />
          <span className="text-[10px] font-bold mt-1">Home</span>
        </button>
        
        <button onClick={() => navigate('/donors')} className="flex flex-col items-center text-gray-400 hover:text-red-500 transition">
          <Search size={24} />
          <span className="text-[10px] font-medium mt-1">Donors</span>
        </button>
        
        {/* Floating Center SOS Button */}
        <button 
          onClick={() => navigate('/sos')}
          className="flex flex-col items-center justify-center -mt-8 bg-red-600 text-white rounded-full w-16 h-16 shadow-lg shadow-red-200 border-4 border-white hover:bg-red-700 transition"
        >
          <Droplets size={28} className="animate-pulse" />
        </button>
        
        <button onClick={() => navigate('/bloodbanks')} className="flex flex-col items-center text-gray-400 hover:text-red-500 transition">
          <Building2 size={24} />
          <span className="text-[10px] font-medium mt-1">Banks</span>
        </button>
        
        <button onClick={() => navigate('/profile')} className="flex flex-col items-center text-gray-400 hover:text-red-500 transition">
          <User size={24} />
          <span className="text-[10px] font-medium mt-1">Profile</span>
        </button>
      </nav>
    </div>
  );
}

export default Home;
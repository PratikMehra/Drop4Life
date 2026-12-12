import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Home, Search, Droplets, Building2, User } from 'lucide-react';

function BottomNav() {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const isActive = (path) => pathname === path;

  return (
    <nav className="bg-white/90 backdrop-blur-md border-t border-slate-200/80 px-5 py-2.5 flex items-center justify-between sticky bottom-0 z-40">
      <button
        onClick={() => navigate('/home')}
        className={`flex flex-col items-center gap-0.5 transition ${isActive('/home') ? 'text-slate-900' : 'text-slate-400 hover:text-slate-600'}`}
      >
        <Home size={21} strokeWidth={isActive('/home') ? 2.4 : 1.8} />
        <span className="text-[10px] font-semibold">Home</span>
      </button>

      <button
        onClick={() => navigate('/donors')}
        className={`flex flex-col items-center gap-0.5 transition ${isActive('/donors') ? 'text-slate-900' : 'text-slate-400 hover:text-slate-600'}`}
      >
        <Search size={21} strokeWidth={isActive('/donors') ? 2.4 : 1.8} />
        <span className="text-[10px] font-semibold">Donors</span>
      </button>

      <button
        onClick={() => navigate('/sos')}
        className="flex items-center justify-center -mt-6 bg-red-600 text-white rounded-2xl w-13 h-13 shadow-lg shadow-red-600/25 ring-4 ring-white hover:bg-red-700 active:scale-95 transition"
        aria-label="Send SOS"
      >
        <Droplets size={24} strokeWidth={2.2} />
      </button>

      <button
        onClick={() => navigate('/bloodbanks')}
        className={`flex flex-col items-center gap-0.5 transition ${isActive('/bloodbanks') ? 'text-slate-900' : 'text-slate-400 hover:text-slate-600'}`}
      >
        <Building2 size={21} strokeWidth={isActive('/bloodbanks') ? 2.4 : 1.8} />
        <span className="text-[10px] font-semibold">Banks</span>
      </button>

      <button
        onClick={() => navigate('/profile')}
        className={`flex flex-col items-center gap-0.5 transition ${isActive('/profile') ? 'text-slate-900' : 'text-slate-400 hover:text-slate-600'}`}
      >
        <User size={21} strokeWidth={isActive('/profile') ? 2.4 : 1.8} />
        <span className="text-[10px] font-semibold">Profile</span>
      </button>
    </nav>
  );
}

export default BottomNav;
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Search, MapPin, Phone, RefreshCw, Navigation } from 'lucide-react';
import api from '../services/api';

const BLOOD_GROUPS = ['All', 'A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'];
const COMPONENTS = ['All', 'Whole Blood', 'Platelets', 'Plasma'];

function BloodBanks() {
  const navigate = useNavigate();
  const [activeFilter, setActiveFilter] = useState('All');
  const [componentFilter, setComponentFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [hospitals, setHospitals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchBloodBanks = async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (activeFilter !== 'All') params.blood_group = activeFilter;
      if (componentFilter !== 'All') params.component = componentFilter;
      if (search.trim()) params.search = search.trim();

      const res = await api.get('/api/bloodbanks', { params });
      setHospitals(res.data.blood_banks || []);
    } catch {
      setError('Live blood bank data load nahi ho paya. Thodi der mein retry karein.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(fetchBloodBanks, 250);
    return () => clearTimeout(timer);
  }, [activeFilter, componentFilter, search]);

  return (
    <div className="h-screen bg-gray-50 flex flex-col">
      {/* Header */}
      <header className="bg-white px-4 py-3 flex items-center justify-between border-b border-gray-100 sticky top-0 z-20">
        <div className="flex items-center gap-1.5">
          <button onClick={() => navigate(-1)} className="p-2 -ml-1 hover:bg-gray-100 rounded-full text-gray-700">
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-base font-extrabold text-gray-900 leading-tight">Blood Banks</h1>
            <p className="text-[11px] text-green-600 font-semibold flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" /> Live Database Stock
            </p>
          </div>
        </div>
        <button onClick={fetchBloodBanks} className="p-2 rounded-full hover:bg-gray-100 text-gray-600">
          <RefreshCw size={17} className={loading ? 'animate-spin text-red-600' : ''} />
        </button>
      </header>

      {/* Sticky Search & Segmented Filters */}
      <div className="bg-white px-4 py-3 border-b border-gray-100 space-y-2.5 sticky top-[57px] z-10">
        <div className="flex items-center bg-gray-50 border border-gray-200 focus-within:border-red-400 focus-within:bg-white rounded-xl px-3.5 py-2 transition">
          <Search size={16} className="text-gray-400 mr-2 shrink-0" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search AIIMS, Hamidia, Red Cross..."
            className="flex-1 bg-transparent outline-none text-xs font-medium text-gray-800 placeholder-gray-400"
          />
        </div>

        {/* Segmented Component Selector */}
        <div className="bg-gray-100 p-1 rounded-xl grid grid-cols-4 gap-1">
          {COMPONENTS.map((comp) => (
            <button
              key={comp}
              onClick={() => setComponentFilter(comp)}
              className={`py-1.5 rounded-lg text-[11px] font-bold transition truncate px-1 ${
                componentFilter === comp ? 'bg-white text-red-600 shadow-xs' : 'text-gray-500'
              }`}
            >
              {comp === 'Whole Blood' ? 'Whole' : comp}
            </button>
          ))}
        </div>

        {/* Blood Group Filter Chips */}
        <div className="flex overflow-x-auto gap-1.5 pb-0.5">
          {BLOOD_GROUPS.map((bg) => (
            <button
              key={bg}
              onClick={() => setActiveFilter(bg)}
              className={`shrink-0 px-3.5 py-1 rounded-full text-xs font-extrabold border transition ${
                activeFilter === bg
                  ? 'bg-red-600 text-white border-red-600 shadow-xs'
                  : 'bg-white text-gray-600 border-gray-200 hover:border-red-300'
              }`}
            >
              {bg}
            </button>
          ))}
        </div>
      </div>

      {/* Results */}
      <main className="flex-1 overflow-y-auto p-4 space-y-3.5 pb-8">
        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-white p-4 rounded-2xl border border-gray-100 animate-pulse space-y-3">
                <div className="h-4 bg-gray-200 rounded w-2/3" />
                <div className="h-3 bg-gray-100 rounded w-1/2" />
                <div className="grid grid-cols-4 gap-2">
                  {[1, 2, 3, 4].map((j) => <div key={j} className="h-10 bg-gray-100 rounded-xl" />)}
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="bg-red-50 border border-red-200 text-red-600 p-4 rounded-2xl text-xs font-bold text-center">
            {error}
          </div>
        ) : hospitals.length === 0 ? (
          <div className="bg-white p-8 rounded-2xl text-center border border-gray-100 space-y-1">
            <p className="font-bold text-gray-800 text-sm">No matching stock found</p>
            <p className="text-xs text-gray-400">Blood Group ya Component filter badal kar dekhein.</p>
          </div>
        ) : (
          hospitals.map((hospital) => {
            const totalUnits = (hospital.inventory || []).reduce((sum, i) => sum + (i.units_available || 0), 0);

            return (
              <div key={hospital.id} className="bg-white p-4 rounded-2xl border border-gray-100 shadow-xs space-y-3">
                {/* Bank Header */}
                <div className="flex justify-between items-start gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap mb-1">
                      <span className="bg-purple-50 text-purple-700 text-[10px] font-bold px-2 py-0.5 rounded-md">
                        {hospital.bank_type}
                      </span>
                      <span className="bg-green-50 text-green-700 text-[10px] font-bold px-2 py-0.5 rounded-md">
                        {totalUnits} units total
                      </span>
                    </div>
                    <h3 className="font-extrabold text-gray-900 text-sm leading-snug">{hospital.bank_name}</h3>
                    <p className="text-xs text-gray-500 mt-1 flex items-center gap-1">
                      <MapPin size={12} className="text-red-500 shrink-0" /> {hospital.address}
                    </p>
                  </div>

                  {/* Quick Call & Maps Buttons */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    {hospital.lat && hospital.lng && (
                      <a
                        href={`https://www.google.com/maps/dir/?api=1&destination=${hospital.lat},${hospital.lng}`}
                        target="_blank"
                        rel="noreferrer"
                        className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center hover:bg-blue-100 transition"
                        title="Get Directions"
                      >
                        <Navigation size={15} />
                      </a>
                    )}
                    {hospital.contact_number && (
                      <a
                        href={`tel:${hospital.contact_number}`}
                        className="w-9 h-9 rounded-xl bg-green-50 text-green-600 flex items-center justify-center hover:bg-green-100 transition"
                        title="Call Blood Bank"
                      >
                        <Phone size={15} />
                      </a>
                    )}
                  </div>
                </div>

                {/* Color-Coded Stock Grid */}
                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-gray-50">
                  {(hospital.inventory || []).map((item) => {
                    const u = item.units_available;
                    const statusStyle =
                      u <= 2
                        ? 'bg-red-50/80 border-red-200 text-red-700'
                        : u <= 5
                        ? 'bg-amber-50/80 border-amber-200 text-amber-800'
                        : 'bg-green-50/60 border-green-200/80 text-green-800';
                    const dotColor = u <= 2 ? 'bg-red-500' : u <= 5 ? 'bg-amber-500' : 'bg-green-500';

                    return (
                      <div key={item.id} className={`p-2 rounded-xl border ${statusStyle}`}>
                        <div className="flex items-center justify-between">
                          <span className="font-extrabold text-sm text-gray-900">{item.blood_group}</span>
                          <span className={`w-2 h-2 rounded-full ${dotColor}`} />
                        </div>
                        <div className="flex items-baseline justify-between mt-0.5">
                          <span className="text-xs font-extrabold">{u}u</span>
                          <span className="text-[9px] font-semibold opacity-80 truncate ml-1">
                            {item.component === 'Whole Blood' ? 'Whole' : item.component}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })
        )}
      </main>
    </div>
  );
}

export default BloodBanks;
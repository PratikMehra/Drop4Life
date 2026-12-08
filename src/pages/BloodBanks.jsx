import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Search, MapPin, Building2, Phone, Loader2, RefreshCw } from 'lucide-react';
import api from '../services/api';

function BloodBanks() {
  const navigate = useNavigate();
  const [activeFilter, setActiveFilter] = useState('All');
  const [componentFilter, setComponentFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [hospitals, setHospitals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const bloodGroups = ['All', 'A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'];
  const components = ['All', 'Whole Blood', 'Platelets', 'Plasma'];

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
    } catch (err) {
      setError('Live blood bank data load nahi ho paya. Backend server check karein.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchBloodBanks();
    }, 250);
    return () => clearTimeout(timer);
  }, [activeFilter, componentFilter, search]);

  return (
    <div className="h-screen bg-gray-50 flex flex-col relative pb-6">
      {/* Header */}
      <header className="bg-white p-4 flex items-center justify-between shadow-sm sticky top-0 z-20">
        <div className="flex items-center">
          <button onClick={() => navigate(-1)} className="p-2 hover:bg-gray-100 rounded-full mr-2 transition">
            <ArrowLeft className="text-gray-700 w-6 h-6" />
          </button>
          <div>
            <h1 className="text-xl font-extrabold text-gray-800">Blood Banks</h1>
            <p className="text-[11px] text-green-600 font-semibold">● Live Database Sync</p>
          </div>
        </div>
        <button onClick={fetchBloodBanks} className="p-2 rounded-full hover:bg-gray-100 text-gray-600">
          <RefreshCw size={18} className={loading ? 'animate-spin text-red-600' : ''} />
        </button>
      </header>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto">
        {/* Search & Filters */}
        <div className="bg-white p-4 shadow-sm border-b border-gray-100 sticky top-0 z-10 space-y-3">
          <div className="flex items-center bg-gray-50 border border-gray-200 rounded-xl p-2 px-4 focus-within:border-red-500 transition">
            <Search className="text-gray-400 w-5 h-5 mr-2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search AIIMS, Hamidia, Bhopal..."
              className="flex-1 bg-transparent outline-none text-sm text-gray-700 py-1"
            />
          </div>

          {/* Component Filter (Whole Blood, Platelets, Plasma) */}
          <div className="flex gap-2 overflow-x-auto pb-1">
            {components.map((comp) => (
              <button
                key={comp}
                onClick={() => setComponentFilter(comp)}
                className={`flex-shrink-0 px-3 py-1 rounded-lg text-xs font-bold border transition ${
                  componentFilter === comp
                    ? 'bg-gray-900 text-white border-gray-900'
                    : 'bg-gray-50 text-gray-600 border-gray-200'
                }`}
              >
                {comp}
              </button>
            ))}
          </div>

          {/* Blood Group Filters */}
          <div className="flex overflow-x-auto gap-2 pb-1">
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
          {loading ? (
            <div className="flex flex-col items-center justify-center py-14 text-gray-400">
              <Loader2 size={32} className="animate-spin text-red-600 mb-2" />
              <p className="text-sm font-semibold">Fetching live inventory...</p>
            </div>
          ) : error ? (
            <div className="bg-red-50 border border-red-200 text-red-600 p-4 rounded-2xl text-sm font-semibold text-center">
              {error}
            </div>
          ) : hospitals.length === 0 ? (
            <div className="bg-white p-8 rounded-2xl text-center border border-gray-100">
              <p className="font-bold text-gray-700">No matching stock found</p>
              <p className="text-xs text-gray-400 mt-1">Try changing Blood Group or Component filter.</p>
            </div>
          ) : (
            hospitals.map((hospital) => (
              <div key={hospital.id} className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 flex flex-col">
                <div className="flex justify-between items-start mb-3">
                  <div className="flex gap-3 items-start">
                    <div className="bg-red-50 p-3 rounded-full text-red-500 mt-1">
                      <Building2 size={22} />
                    </div>
                    <div>
                      <h3 className="font-bold text-gray-900 text-base leading-snug">{hospital.bank_name}</h3>
                      <div className="flex flex-wrap items-center text-xs font-medium text-gray-500 gap-1.5 mt-1">
                        <span className="bg-purple-50 text-purple-700 px-2 py-0.5 rounded-md font-semibold">
                          {hospital.bank_type}
                        </span>
                        {hospital.eraktkosh_code && (
                          <span className="text-[10px] text-gray-400">ID: {hospital.eraktkosh_code}</span>
                        )}
                      </div>
                      <p className="text-xs text-gray-500 mt-1.5 flex items-center gap-1">
                        <MapPin size={12} className="text-red-500" /> {hospital.address}
                      </p>
                    </div>
                  </div>

                  {hospital.contact_number && (
                    <a
                      href={`tel:${hospital.contact_number}`}
                      className="bg-green-50 text-green-600 p-2.5 rounded-full hover:bg-green-100 transition"
                      title="Call Blood Bank"
                    >
                      <Phone size={18} />
                    </a>
                  )}
                </div>

                {/* Live Blood Stock Chips */}
                <div className="flex flex-wrap gap-2 mt-2">
                  {(hospital.inventory || []).map((item) => (
                    <div
                      key={item.id}
                      className={`px-3 py-1.5 rounded-xl border flex items-center gap-1.5 ${
                        item.units_available <= 3
                          ? 'bg-red-50 border-red-200'
                          : 'bg-orange-50 border-orange-100'
                      }`}
                    >
                      <span className="text-red-600 font-extrabold text-sm">{item.blood_group}</span>
                      <span className="text-gray-800 text-xs font-bold">{item.units_available}u</span>
                      {item.component !== 'Whole Blood' && (
                        <span className="text-[9px] font-bold bg-white text-gray-600 px-1.5 py-0.5 rounded">
                          {item.component}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      </main>
    </div>
  );
}

export default BloodBanks;
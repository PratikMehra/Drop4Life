import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, MapPin, Phone, Droplet, Heart, LogOut, Award, Mail } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

function Profile() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  if (!user) {
    return (
      <div className="h-screen bg-gray-50 flex flex-col items-center justify-center p-6 text-center">
        <h2 className="text-xl font-extrabold text-gray-800 mb-2">Login Required</h2>
        <p className="text-sm text-gray-500 mb-6">Apna Blood Group, Donations aur Volunteer stats dekhne ke liye login karein.</p>
        <button
          onClick={() => navigate('/login')}
          className="bg-red-600 text-white font-bold px-8 py-3.5 rounded-2xl shadow-lg"
        >
          Go to Login
        </button>
      </div>
    );
  }

  const roleLabels = {
    patient: 'Patient / Member',
    student_volunteer: 'Student Volunteer',
    police: 'Police First Responder',
    blood_bank_admin: 'Blood Bank Admin',
  };

  return (
    <div className="h-screen bg-gray-50 flex flex-col relative pb-6">
      {/* Header */}
      <header className="bg-white p-4 flex items-center shadow-sm sticky top-0 z-20">
        <button onClick={() => navigate(-1)} className="p-2 hover:bg-gray-100 rounded-full mr-2 transition">
          <ArrowLeft className="text-gray-700 w-6 h-6" />
        </button>
        <h1 className="text-xl font-extrabold text-gray-800">My Profile</h1>
      </header>

      <main className="flex-1 overflow-y-auto p-5 space-y-5">
        {/* Profile Card */}
        <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 flex flex-col items-center text-center">
          <div className="relative mb-3">
            <div className="w-24 h-24 bg-red-100 rounded-full flex items-center justify-center border-4 border-white shadow-lg overflow-hidden">
              <img
                src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(user.full_name)}`}
                alt={user.full_name}
                className="w-full h-full bg-red-50"
              />
            </div>
            <span className="absolute bottom-0 right-0 bg-green-500 w-5 h-5 rounded-full border-2 border-white"></span>
          </div>
          <h2 className="text-2xl font-bold text-gray-900">{user.full_name}</h2>
          <span className="mt-1.5 bg-green-100 text-green-700 text-xs font-bold px-3 py-1 rounded-full">
            {roleLabels[user.role] || user.role}
          </span>
        </div>

        {/* Details */}
        <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-gray-50 pb-3.5">
            <div className="flex items-center gap-3">
              <div className="bg-red-50 p-2 rounded-xl text-red-500"><Droplet size={20} /></div>
              <span className="text-sm font-medium text-gray-500">Blood Group</span>
            </div>
            <span className="font-extrabold text-red-600 text-lg">{user.blood_group || 'Not Set'}</span>
          </div>

          <div className="flex items-center justify-between border-b border-gray-50 pb-3.5">
            <div className="flex items-center gap-3">
              <div className="bg-blue-50 p-2 rounded-xl text-blue-500"><Phone size={20} /></div>
              <span className="text-sm font-medium text-gray-500">Phone</span>
            </div>
            <span className="font-bold text-gray-800 text-sm">{user.phone}</span>
          </div>

          <div className="flex items-center justify-between border-b border-gray-50 pb-3.5">
            <div className="flex items-center gap-3">
              <div className="bg-purple-50 p-2 rounded-xl text-purple-500"><Mail size={20} /></div>
              <span className="text-sm font-medium text-gray-500">Email</span>
            </div>
            <span className="font-bold text-gray-800 text-xs">{user.email}</span>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-gray-50 p-2 rounded-xl text-gray-500"><MapPin size={20} /></div>
              <span className="text-sm font-medium text-gray-500">Location / Org</span>
            </div>
            <span className="font-bold text-gray-800 text-sm text-right">
              {user.college_or_station || 'Bhopal, MP'}
            </span>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-white p-5 rounded-3xl shadow-sm border border-gray-100 text-center">
            <div className="bg-red-50 w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-2 text-red-500">
              <Heart size={24} />
            </div>
            <h3 className="text-3xl font-extrabold text-gray-900">{user.total_donations || 0}</h3>
            <p className="text-xs font-bold text-gray-500 mt-1">Donations</p>
          </div>

          <div className="bg-white p-5 rounded-3xl shadow-sm border border-gray-100 text-center">
            <div className="bg-amber-50 w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-2 text-amber-500">
              <Award size={24} />
            </div>
            <h3 className="text-3xl font-extrabold text-gray-900">{user.points || 0}</h3>
            <p className="text-xs font-bold text-gray-500 mt-1">Hero Points</p>
          </div>
        </div>

        <button
          onClick={() => navigate('/admin')}
          className="w-full bg-purple-600 text-white font-bold py-4 rounded-2xl flex items-center justify-center gap-2 hover:bg-purple-700 transition shadow-sm"
        >
          Open Blood Bank Admin & ML Forecast
        </button>

        <button
          onClick={handleLogout}
          className="w-full bg-red-50 text-red-600 font-bold py-4 rounded-2xl flex items-center justify-center gap-2 hover:bg-red-100 transition shadow-sm"
        >
          <LogOut size={20} /> Log Out
        </button>
      </main>
    </div>
  );
}

export default Profile;
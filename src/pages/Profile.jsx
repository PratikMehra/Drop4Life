import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Edit3, MapPin, Phone, Droplet, Heart, LogOut } from 'lucide-react';

function Profile() {
  const navigate = useNavigate();

  return (
    <div className="h-screen bg-gray-50 flex flex-col relative pb-6">
      {/* Header */}
      <header className="bg-white p-4 flex justify-between items-center shadow-sm sticky top-0 z-20">
        <div className="flex items-center">
          <button onClick={() => navigate(-1)} className="p-2 hover:bg-gray-100 rounded-full mr-2 transition">
            <ArrowLeft className="text-gray-700 w-6 h-6" />
          </button>
          <h1 className="text-xl font-extrabold text-gray-800">My Profile</h1>
        </div>
        <button className="p-2 hover:bg-gray-100 rounded-full transition">
          <Edit3 className="text-gray-600 w-5 h-5" />
        </button>
      </header>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto p-5 space-y-6">
        
        {/* Profile Info Card */}
        <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 flex flex-col items-center text-center">
          <div className="relative mb-4">
            <div className="w-24 h-24 bg-red-100 rounded-full flex items-center justify-center border-4 border-white shadow-lg overflow-hidden">
               <img src="https://api.dicebear.com/7.x/avataaars/svg?seed=Pratik" alt="Profile" className="w-full h-full bg-red-50" />
            </div>
            <span className="absolute bottom-0 right-0 bg-green-500 w-5 h-5 rounded-full border-2 border-white"></span>
          </div>
          <h2 className="text-2xl font-bold text-gray-900">Pratik Mehra</h2>
          <span className="mt-1 bg-green-100 text-green-700 text-xs font-bold px-3 py-1 rounded-full">Active Volunteer</span>
        </div>

        {/* Personal Details */}
        <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-gray-50 pb-4">
            <div className="flex items-center gap-3">
              <div className="bg-red-50 p-2 rounded-xl text-red-500"><Droplet size={20}/></div>
              <span className="text-sm font-medium text-gray-500">Blood Group</span>
            </div>
            <span className="font-extrabold text-red-600 text-lg">A+ (+ve)</span>
          </div>
          
          <div className="flex items-center justify-between border-b border-gray-50 pb-4">
            <div className="flex items-center gap-3">
              <div className="bg-blue-50 p-2 rounded-xl text-blue-500"><Phone size={20}/></div>
              <span className="text-sm font-medium text-gray-500">Phone Number</span>
            </div>
            <span className="font-bold text-gray-800">+91 98765 43210</span>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-gray-50 p-2 rounded-xl text-gray-500"><MapPin size={20}/></div>
              <span className="text-sm font-medium text-gray-500">Location</span>
            </div>
            <span className="font-bold text-gray-800 text-right">Bhopal, MP</span>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-white p-5 rounded-3xl shadow-sm border border-gray-100 text-center">
            <div className="bg-red-50 w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-2 text-red-500">
              <Droplet size={24} />
            </div>
            <h3 className="text-3xl font-extrabold text-gray-900">5</h3>
            <p className="text-xs font-bold text-gray-500 mt-1">Total Donations</p>
          </div>
          
          <div className="bg-white p-5 rounded-3xl shadow-sm border border-gray-100 text-center">
            <div className="bg-red-50 w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-2 text-red-500">
              <Heart size={24} />
            </div>
            <h3 className="text-3xl font-extrabold text-gray-900">12</h3>
            <p className="text-xs font-bold text-gray-500 mt-1">Lives Saved</p>
          </div>
        </div>

        {/* Actions */}
        <div className="space-y-3 pt-2">
          <button className="w-full bg-white text-gray-700 font-bold py-4 rounded-2xl border-2 border-gray-200 hover:bg-gray-50 transition shadow-sm">
            Edit Profile
          </button>
          
          <button 
            onClick={() => navigate('/login')} // Log out karke wapas login page par bhej dega
            className="w-full bg-red-50 text-red-600 font-bold py-4 rounded-2xl flex items-center justify-center gap-2 hover:bg-red-100 transition shadow-sm"
          >
            <LogOut size={20} />
            Log Out
          </button>
        </div>
        
      </main>
    </div>
  );
}

export default Profile;
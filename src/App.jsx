import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Splash from './pages/Splash';
import Login from './pages/Login';
import Home from './pages/Home'; 
import SOS from './pages/SOS';
import NearbyDonors from './pages/NearbyDonors';
import LiveTracking from './pages/LiveTracking';
import BloodBanks from './pages/BloodBanks';
import Profile from './pages/Profile';
import Notifications from './pages/Notifications';
import Awareness from './pages/Awareness';
import VolunteerDashboard from './pages/VolunteerDashboard';
import AdminDashboard from './pages/AdminDashboard';

function App() {
  return (
    <Router>
      <div className="max-w-md mx-auto h-screen bg-white shadow-2xl relative overflow-hidden">
        <Routes>
          <Route path="/" element={<Splash />} />
          <Route path="/login" element={<Login />} />
          <Route path="/home" element={<Home />} />
          <Route path="/sos" element={<SOS />} />
          <Route path="/donors" element={<NearbyDonors />} />
          <Route path="/tracking" element={<LiveTracking />} /> 
          <Route path="/bloodbanks" element={<BloodBanks />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/notifications" element={<Notifications />} />
          <Route path="/awareness" element={<Awareness />} />
          <Route path="/volunteer" element={<VolunteerDashboard />} />
          <Route path="/admin" element={<AdminDashboard />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
import React from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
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

function AppShell({ children }) {
  const { pathname } = useLocation();
  const isWidescreen = pathname.startsWith('/admin');

  if (isWidescreen) {
    return (
      <div className="min-h-screen w-full bg-slate-50 text-slate-900">
        {children}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 flex justify-center">
      <div className="w-full max-w-md h-screen bg-white shadow-2xl relative overflow-hidden">
        {children}
      </div>
    </div>
  );
}

function App() {
  return (
    <Router>
      <AppShell>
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
      </AppShell>
    </Router>
  );
}

export default App;
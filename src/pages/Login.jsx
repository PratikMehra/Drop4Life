import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Phone, Mail } from 'lucide-react';

function Login() {
  const navigate = useNavigate();

  return (
    <div className="h-screen bg-white px-6 flex flex-col justify-center items-center">
      <div className="text-center mb-12">
        <h1 className="text-2xl font-bold text-gray-800 mb-2">Welcome to</h1>
        <h2 className="text-5xl font-extrabold text-red-600">Drop4Life</h2>
        <p className="text-gray-500 mt-3">Be a Hero. Save a Life.</p>
      </div>

      <div className="w-full max-w-xs space-y-4">
        {/* Buttons - Click karne par abhi ke liye yeh Home par le jayenge */}
        <button 
          onClick={() => navigate('/home')}
          className="w-full bg-red-600 text-white font-bold py-3.5 rounded-xl shadow-lg hover:bg-red-700 transition flex items-center justify-center gap-3"
        >
          <span className="text-lg">G</span> Continue with Google
        </button>
        
        <button 
          onClick={() => navigate('/home')}
          className="w-full bg-white text-gray-700 font-semibold py-3.5 rounded-xl border-2 border-gray-200 hover:bg-gray-50 transition flex items-center justify-center gap-3"
        >
          <Phone size={20} /> Continue with Mobile
        </button>

        <button 
          onClick={() => navigate('/home')}
          className="w-full bg-white text-gray-700 font-semibold py-3.5 rounded-xl border-2 border-gray-200 hover:bg-gray-50 transition flex items-center justify-center gap-3"
        >
          <Mail size={20} /> Continue with Email
        </button>
      </div>

      <p className="mt-12 text-xs text-gray-400 text-center max-w-xs">
        By continuing, you agree to our Terms & Privacy Policy
      </p>
    </div>
  );
}

export default Login;
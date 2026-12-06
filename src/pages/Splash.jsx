import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Droplets } from 'lucide-react';

function Splash() {
  const navigate = useNavigate();

  useEffect(() => {
    // 3 second baad automatic login page par bhej dega
    const timer = setTimeout(() => {
      navigate('/login');
    }, 3000);
    return () => clearTimeout(timer);
  }, [navigate]);

  return (
    <div className="h-screen bg-red-50 flex flex-col items-center justify-center">
      <div className="bg-red-100 p-4 rounded-full mb-4 animate-bounce">
        <Droplets className="text-red-600 w-16 h-16" />
      </div>
      <h1 className="text-4xl font-extrabold text-gray-900 tracking-tight">Drop4Life</h1>
      <p className="text-red-600 font-medium mt-2">Connecting Lives Through Blood</p>
    </div>
  );
}

export default Splash;
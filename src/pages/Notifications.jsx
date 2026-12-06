import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, AlertCircle, CheckCircle2, Building2, Calendar } from 'lucide-react';

function Notifications() {
  const navigate = useNavigate();

  // Dummy Notifications Data
  const notifications = [
    {
      id: 1,
      type: 'sos',
      title: 'New SOS Request',
      desc: 'A+ needed near AIIMS Bhopal',
      time: '2 mins ago',
      icon: <AlertCircle className="text-red-500" size={24} />,
      bg: 'bg-red-50'
    },
    {
      id: 2,
      type: 'success',
      title: 'Your request has been accepted',
      desc: 'Rahul Sharma is en route',
      time: '5 mins ago',
      icon: <CheckCircle2 className="text-green-500" size={24} />,
      bg: 'bg-green-50'
    },
    {
      id: 3,
      type: 'info',
      title: 'Blood Bank Stock Updated',
      desc: 'O- stock increased at Hamidia Hospital',
      time: '1 hour ago',
      icon: <Building2 className="text-blue-500" size={24} />,
      bg: 'bg-blue-50'
    },
    {
      id: 4,
      type: 'reminder',
      title: 'Donation Reminder',
      desc: 'You are eligible to donate again in 2 months',
      time: '1 day ago',
      icon: <Calendar className="text-orange-500" size={24} />,
      bg: 'bg-orange-50'
    }
  ];

  return (
    <div className="h-screen bg-gray-50 flex flex-col relative pb-6">
      {/* Header */}
      <header className="bg-white p-4 flex items-center shadow-sm sticky top-0 z-20">
        <button onClick={() => navigate(-1)} className="p-2 hover:bg-gray-100 rounded-full mr-3 transition">
          <ArrowLeft className="text-gray-700 w-6 h-6" />
        </button>
        <h1 className="text-xl font-extrabold text-gray-800">Notifications</h1>
      </header>

      {/* Main Content List */}
      <main className="flex-1 overflow-y-auto p-4 space-y-3">
        {notifications.map((notif) => (
          <div key={notif.id} className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 flex gap-4 items-start cursor-pointer hover:bg-gray-50 transition">
            <div className={`${notif.bg} p-3 rounded-full shrink-0`}>
              {notif.icon}
            </div>
            <div className="flex-1 mt-1">
              <h3 className="font-bold text-gray-900 text-[15px] leading-tight">{notif.title}</h3>
              <p className="text-sm text-gray-500 mt-1">{notif.desc}</p>
              <span className="text-[11px] font-semibold text-gray-400 mt-2 block">{notif.time}</span>
            </div>
            {notif.type === 'sos' && (
              <span className="w-2 h-2 bg-red-500 rounded-full mt-2"></span>
            )}
          </div>
        ))}
      </main>
    </div>
  );
}

export default Notifications;
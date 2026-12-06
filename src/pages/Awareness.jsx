import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ChevronRight, Info, CheckCircle, HeartPulse, HelpCircle, ShieldAlert } from 'lucide-react';

function Awareness() {
  const navigate = useNavigate();

  // Dummy list of educational topics
  const topics = [
    { id: 1, title: 'Eligibility Criteria', icon: <CheckCircle className="text-green-500 w-5 h-5" /> },
    { id: 2, title: 'Donation Process', icon: <Info className="text-blue-500 w-5 h-5" /> },
    { id: 3, title: 'Post Donation Care', icon: <HeartPulse className="text-red-500 w-5 h-5" /> },
    { id: 4, title: 'Myths & Facts', icon: <ShieldAlert className="text-orange-500 w-5 h-5" /> },
    { id: 5, title: 'FAQs', icon: <HelpCircle className="text-gray-500 w-5 h-5" /> }
  ];

  return (
    <div className="h-screen bg-gray-50 flex flex-col relative pb-6">
      {/* Header */}
      <header className="bg-white p-4 flex items-center shadow-sm sticky top-0 z-20">
        <button onClick={() => navigate(-1)} className="p-2 hover:bg-gray-100 rounded-full mr-3 transition">
          <ArrowLeft className="text-gray-700 w-6 h-6" />
        </button>
        <h1 className="text-xl font-extrabold text-gray-800">Learn & Support</h1>
      </header>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto p-4 space-y-6">
        
        {/* Top Hero Banner */}
        <div className="bg-red-600 rounded-3xl p-6 text-white shadow-md relative overflow-hidden">
          {/* Background decoration */}
          <div className="absolute top-0 right-0 -mr-8 -mt-8 opacity-20">
             <HeartPulse size={120} />
          </div>
          
          <div className="relative z-10">
            <h2 className="text-2xl font-extrabold mb-2">Why Donate Blood?</h2>
            <p className="text-red-100 font-medium mb-4 pr-10 text-sm">
              One donation can save up to 3 lives. Your blood is a lifeline in an emergency.
            </p>
            <button className="bg-white text-red-600 font-bold px-5 py-2 rounded-full text-sm shadow hover:bg-gray-50 transition">
              Read Full Guide
            </button>
          </div>
        </div>

        {/* List of Topics */}
        <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
          {topics.map((topic, index) => (
            <div 
              key={topic.id} 
              className={`flex items-center justify-between p-4 cursor-pointer hover:bg-gray-50 transition ${
                index !== topics.length - 1 ? 'border-b border-gray-100' : ''
              }`}
            >
              <div className="flex items-center gap-3">
                <div className="bg-gray-50 p-2 rounded-xl">
                  {topic.icon}
                </div>
                <span className="font-bold text-gray-800">{topic.title}</span>
              </div>
              <ChevronRight className="text-gray-400 w-5 h-5" />
            </div>
          ))}
        </div>
        
        {/* Support Helpdesk Box */}
        <div className="bg-blue-50 border border-blue-100 rounded-2xl p-5 text-center mt-6">
           <h3 className="font-bold text-blue-900 mb-1">Need Help?</h3>
           <p className="text-xs text-blue-700 mb-3">Contact our 24/7 Drop4Life Support Team</p>
           <button className="bg-blue-600 text-white font-bold py-2 px-6 rounded-xl hover:bg-blue-700 transition shadow-sm text-sm">
             Contact Support
           </button>
        </div>

      </main>
    </div>
  );
}

export default Awareness;
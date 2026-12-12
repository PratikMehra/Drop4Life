import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft, ChevronDown, Info, CheckCircle2, HeartPulse,
  HelpCircle, ShieldAlert, PhoneCall, Sparkles
} from 'lucide-react';

const TOPICS = [
  {
    id: 1,
    title: 'Eligibility Criteria (NBTC India)',
    icon: <CheckCircle2 className="text-green-600 w-5 h-5" />,
    bg: 'bg-green-50',
    points: [
      'Age: 18 to 65 years with body weight at least 45–50 kg.',
      'Hemoglobin level must be ≥ 12.5 g/dL with normal blood pressure & pulse.',
      'Minimum 90-day gap since your last whole blood donation (Drop4Life tracks this automatically).',
      'No active fever, cold, major surgery (6 months), or recent tattoo/piercing (6 months).',
    ],
  },
  {
    id: 2,
    title: 'How Donation Works (15 Mins)',
    icon: <Info className="text-blue-600 w-5 h-5" />,
    bg: 'bg-blue-50',
    points: [
      'Registration & quick hemoglobin + blood pressure check (5 mins).',
      'Sterile, single-use needle collection of 350–450 ml blood (8–10 mins).',
      '10 minutes of rest with juice/refreshments before resuming light work.',
    ],
  },
  {
    id: 3,
    title: 'Post-Donation Care',
    icon: <HeartPulse className="text-red-600 w-5 h-5" />,
    bg: 'bg-red-50',
    points: [
      'Drink 3–4 extra glasses of water or ORS over the next 24 hours.',
      'Avoid heavy gym workouts, smoking, or alcohol for 24 hours.',
      'Keep the bandage on for at least 4–6 hours and eat iron-rich food.',
    ],
  },
  {
    id: 4,
    title: 'Common Myths vs. Facts',
    icon: <ShieldAlert className="text-amber-600 w-5 h-5" />,
    bg: 'bg-amber-50',
    points: [
      'Myth: Donating blood makes you weak. Fact: Plasma replaces within 24–48 hours and red cells within weeks.',
      'Myth: You can catch infections. Fact: Every licensed blood bank uses 100% sealed, disposable sterile kits.',
      'Myth: Platelets take 90 days to recover. Fact: Platelets regenerate in 48–72 hours.',
    ],
  },
  {
    id: 5,
    title: 'How Drop4Life AI Protects You',
    icon: <HelpCircle className="text-purple-600 w-5 h-5" />,
    bg: 'bg-purple-50',
    points: [
      'OCR Prescription Verification filters fake social media forwards before alerting donors.',
      'Blood Swap Matching connects families offering cross-group replacement donations.',
      'Every completed donation awards +100 Hero Points and an official PDF Certificate.',
    ],
  },
];

function Awareness() {
  const navigate = useNavigate();
  const [openId, setOpenId] = useState(1);
  const [checks, setChecks] = useState({ age: false, weight: false, gap: false });

  const allChecked = checks.age && checks.weight && checks.gap;
  const toggleCheck = (key) => setChecks((prev) => ({ ...prev, [key]: !prev[key] }));

  return (
    <div className="h-screen bg-gray-50 flex flex-col">
      {/* Header */}
      <header className="bg-white px-4 py-3 flex items-center border-b border-gray-100 sticky top-0 z-20">
        <button onClick={() => navigate(-1)} className="p-2 -ml-1 hover:bg-gray-100 rounded-full text-gray-700 mr-1">
          <ArrowLeft size={20} />
        </button>
        <div>
          <h1 className="text-base font-extrabold text-gray-900 leading-tight">Learn & Support</h1>
          <p className="text-[11px] text-gray-500 font-medium">Donor Rules, Myths & 24x7 Helplines</p>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto p-4 space-y-4 pb-8">
        {/* Hero Banner */}
        <div className="bg-red-600 rounded-2xl p-5 text-white shadow-md shadow-red-100 relative overflow-hidden">
          <HeartPulse size={110} className="absolute -right-5 -bottom-5 opacity-15" />
          <div className="relative z-10 space-y-2">
            <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase bg-white/20 px-2.5 py-0.5 rounded-full">
              <Sparkles size={11} /> 1 Unit = Up to 3 Lives
            </span>
            <h2 className="text-xl font-extrabold leading-tight">Why Donate Blood?</h2>
            <p className="text-xs text-red-100 leading-relaxed pr-6">
              A single donation separates into Red Cells, Platelets, and Plasma—helping trauma, surgery, and dengue patients.
            </p>
          </div>
        </div>

        {/* Interactive 15-Second Quick Eligibility Checker */}
        <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-extrabold text-gray-900 uppercase">Quick Eligibility Check</h3>
            {allChecked && (
              <span className="text-[10px] font-extrabold bg-green-100 text-green-700 px-2 py-0.5 rounded-full">
                Ready to Donate!
              </span>
            )}
          </div>

          <div className="space-y-2">
            {[
              { key: 'age', label: 'My age is between 18 and 65 years' },
              { key: 'weight', label: 'My weight is 50 kg or above & feeling healthy' },
              { key: 'gap', label: 'I have NOT donated blood in the last 90 days' },
            ].map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => toggleCheck(item.key)}
                className={`w-full p-2.5 rounded-xl border text-left text-xs font-semibold flex items-center gap-2.5 transition ${
                  checks[item.key]
                    ? 'bg-green-50 border-green-300 text-green-900'
                    : 'bg-gray-50 border-gray-200 text-gray-700'
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-md flex items-center justify-center text-[11px] font-extrabold shrink-0 ${
                    checks[item.key] ? 'bg-green-600 text-white' : 'bg-white border border-gray-300 text-transparent'
                  }`}
                >
                  ✓
                </span>
                {item.label}
              </button>
            ))}
          </div>

          {allChecked && (
            <button
              onClick={() => navigate('/volunteer')}
              className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-2.5 rounded-xl text-xs transition"
            >
              Go Online as a Volunteer →
            </button>
          )}
        </div>

        {/* Expandable Educational Accordion */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-xs divide-y divide-gray-100 overflow-hidden">
          {TOPICS.map((topic) => {
            const isOpen = openId === topic.id;
            return (
              <div key={topic.id}>
                <button
                  type="button"
                  onClick={() => setOpenId(isOpen ? null : topic.id)}
                  className="w-full flex items-center justify-between p-4 text-left hover:bg-gray-50 transition"
                >
                  <div className="flex items-center gap-3">
                    <div className={`${topic.bg} p-2 rounded-xl shrink-0`}>{topic.icon}</div>
                    <span className="font-bold text-gray-900 text-xs">{topic.title}</span>
                  </div>
                  <ChevronDown size={16} className={`text-gray-400 transition ${isOpen ? 'rotate-180' : ''}`} />
                </button>

                {isOpen && (
                  <ul className="px-4 pb-4 pt-1 space-y-1.5 text-xs text-gray-600 bg-gray-50/60">
                    {topic.points.map((pt, i) => (
                      <li key={i} className="flex items-start gap-2 leading-relaxed">
                        <span className="w-1.5 h-1.5 rounded-full bg-red-500 mt-1.5 shrink-0" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </div>

        {/* 24x7 Real Emergency Helplines */}
        <div className="bg-blue-50 border border-blue-100 rounded-2xl p-4 space-y-3">
          <div>
            <h3 className="font-extrabold text-blue-950 text-xs">24x7 Emergency & Health Helplines</h3>
            <p className="text-[11px] text-blue-700 mt-0.5">Direct tap to call official India emergency services</p>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <a
              href="tel:112"
              className="bg-red-600 hover:bg-red-700 text-white font-bold py-2.5 rounded-xl text-xs flex items-center justify-center gap-1.5 transition"
            >
              <PhoneCall size={14} /> Emergency 112
            </a>
            <a
              href="tel:104"
              className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 rounded-xl text-xs flex items-center justify-center gap-1.5 transition"
            >
              <PhoneCall size={14} /> Blood Helpline 104
            </a>
          </div>
        </div>
      </main>
    </div>
  );
}

export default Awareness;
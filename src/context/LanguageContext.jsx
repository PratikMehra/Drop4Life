import React, { createContext, useContext, useState, useEffect } from 'react';
import { Languages } from 'lucide-react';

const DICTIONARY = {
  en: {
    brand: 'Drop4Life',
    commandCenter: 'Blood Bank & Dispatch Command Center',
    liveOps: 'Live FEFO Inventory • 3-Wave Tactical Map • ML Forecast',
    cityUnits: 'City Units',
    criticalBins: 'Critical Bins',
    expiringSoon: 'Expiring ≤48h',
    activeSos: 'Active SOS',
    triageQueue: 'Live SOS Triage Queue',
    all: 'All',
    needsVerify: 'Desk Verify',
    verified: 'Verified',
    verifyAtDesk: '1-Click Desk Verify',
    deskVerified: 'Hospital Verified',
    pinTitle: '4-Digit Arrival PIN Check-In',
    pinPlaceholder: 'Enter 4-digit PIN',
    verifyPin: 'Verify & Complete',
    tacticalMap: 'Live Bhopal Dispatch Map',
    waveLegend: 'Wave 1 (3km) • Wave 2 (8km) • Wave 3 (15km)',
    fefoBags: 'FEFO Serialized Bags',
    quickStock: 'Quick Stock (+/-)',
    mlForecast: '14-Day ML Forecast',
    reserve15m: '15m Hold',
    noActiveSos: 'No active emergency requests in this filter.',
    noFefoBags: 'No serialized FEFO bags logged for this blood bank yet.',
    backHome: 'Exit Command',
    crossmatchNote: 'Licensed Blood Centre crossmatch required before transfusion.',
  },
  hi: {
    brand: 'Drop4Life',
    commandCenter: 'ब्लड बैंक एवं डिस्पैच कमांड सेंटर',
    liveOps: 'लाइव FEFO स्टॉक • 3-वेव मैप • ML पूर्वानुमान',
    cityUnits: 'कुल यूनिट्स',
    criticalBins: 'कम स्टॉक अलर्ट',
    expiringSoon: '48 घंटे में एक्सपायर',
    activeSos: 'सक्रिय SOS',
    triageQueue: 'सक्रिय SOS इमरजेंसी कतार',
    all: 'सभी',
    needsVerify: 'डेस्क जांच',
    verified: 'सत्यापित',
    verifyAtDesk: 'डेस्क से सत्यापित करें',
    deskVerified: 'अस्पताल सत्यापित',
    pinTitle: '4-अंकीय अराइवल PIN जांच',
    pinPlaceholder: '4-अंकीय PIN डालें',
    verifyPin: 'सत्यापित करें',
    tacticalMap: 'लाइव भोपाल डिस्पैच मैप',
    waveLegend: 'वेव 1 (3km) • वेव 2 (8km) • वेव 3 (15km)',
    fefoBags: 'FEFO ब्लड बैग्स',
    quickStock: 'स्टॉक अपडेट (+/-)',
    mlForecast: '14-दिन ML पूर्वानुमान',
    reserve15m: '15 मिनट होल्ड',
    noActiveSos: 'इस फ़िल्टर में कोई सक्रिय इमरजेंसी अनुरोध नहीं है।',
    noFefoBags: 'इस ब्लड बैंक के लिए अभी कोई FEFO बैग दर्ज नहीं है।',
    backHome: 'होम पर लौटें',
    crossmatchNote: 'ट्रांसफ्यूजन से पहले लाइसेंस प्राप्त ब्लड सेंटर में क्रॉसमैच अनिवार्य है।',
  },
};

const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(() => localStorage.getItem('d4l_lang') || 'en');

  useEffect(() => {
    localStorage.setItem('d4l_lang', lang);
    document.documentElement.lang = lang;
  }, [lang]);

  const toggleLang = () => setLang((prev) => (prev === 'en' ? 'hi' : 'en'));
  const t = (key) => DICTIONARY[lang]?.[key] || DICTIONARY.en[key] || key;

  return (
    <LanguageContext.Provider value={{ lang, setLang, toggleLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export const useLang = () => useContext(LanguageContext);

export function LanguageToggle({ className = '' }) {
  const { lang, toggleLang } = useLang();
  return (
    <button
      type="button"
      onClick={toggleLang}
      title="Switch Language (English / हिन्दी)"
      className={`min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${className}`}
    >
      <Languages size={14} className="text-red-600 shrink-0" />
      <span>{lang === 'en' ? 'अ / En' : 'En / हिन्दी'}</span>
    </button>
  );
}
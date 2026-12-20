import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Building2, RefreshCw, Sparkles, Bell, Menu, CheckCircle2,
  AlertTriangle, ShieldAlert, ArrowLeft, LogIn
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { LanguageToggle } from '../context/LanguageContext';
import { AuroraBackdrop, ThemeTogglePill } from '../components/admin/AuroraPrimitives';
import AdminSidebar from '../components/admin/AdminSidebar';
import CommandPalette from '../components/admin/CommandPalette';
import OverviewView from '../components/admin/OverviewView';
import LiveMapView from '../components/admin/LiveMapView';
import AskAiDrawer from '../components/admin/AskAiDrawer';
import {
  FefoStockView,
  MlForecastView,
  ApprovalsView,
  BanksDirectoryView,
  ArrivalPinView,
  DpdpAuditView,
} from '../components/admin/OperationsViews';

const TAB_META = {
  overview: { title: 'Command Center', sub: 'Live blood operations & clinical readiness', badge: 'LIVE OPS' },
  map: { title: 'Live Geo-Dispatch', sub: '3-Wave donor radar and hospital hubs', badge: 'LIVE RADAR' },
  fefo: { title: 'FEFO Stock & Bags', sub: 'Earliest-expiry serialized bags & live inventory', badge: 'FEFO LOCK' },
  ml: { title: '14-Day ML Forecast', sub: 'Predictive shortage analytics & risk heatmap', badge: 'ML ENGINE' },
  approvals: { title: 'Responder Approvals', sub: 'Verify Student Volunteer & Police applications', badge: 'RBAC' },
  banks: { title: 'Blood Bank Network', sub: 'Licensed Bhopal hubs & e-RaktKosh codes', badge: 'HUBS' },
  pin: { title: 'Arrival Handshake PIN', sub: 'Confirm physical arrival & trigger Blood Journey', badge: 'DESK PIN' },
  audit: { title: 'DPDP 2025 Audit', sub: 'Privacy ledger, RBAC & statutory compliance', badge: 'VERIFIED' },
};

function getGreeting() {
  const hr = new Date().getHours();
  if (hr < 12) return 'Good morning';
  if (hr < 17) return 'Good afternoon';
  return 'Good evening';
}

export default function AdminDashboard() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const isAdmin = user?.role === 'blood_bank_admin';

  // Dual-Mode Theme (Dark Aurora default + Bright Daylight toggle)
  const [theme, setTheme] = useState(() => localStorage.getItem('d4l_admin_theme') || 'dark');
  const [activeTab, setActiveTab] = useState('overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);

  // Live Backend State
  const [banks, setBanks] = useState([]);
  const [selectedBankId, setSelectedBankId] = useState('');
  const [fefoUnits, setFefoUnits] = useState([]);
  const [activeSOS, setActiveSOS] = useState([]);
  const [selectedSos, setSelectedSos] = useState(null);
  const [pendingRoles, setPendingRoles] = useState([]);
  const [mlBg, setMlBg] = useState('O+');
  const [mlComp, setMlComp] = useState('Platelets');
  const [forecast, setForecast] = useState(null);

  const [loading, setLoading] = useState(true);
  const [mlLoading, setMlLoading] = useState(false);
  const [rolesLoading, setRolesLoading] = useState(false);
  const [updatingKey, setUpdatingKey] = useState('');
  const [reservingKey, setReservingKey] = useState('');
  const [reviewBusyId, setReviewBusyId] = useState('');
  const [toast, setToast] = useState(null);

  const toggleTheme = () => {
    setTheme((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      localStorage.setItem('d4l_admin_theme', next);
      return next;
    });
  };

  const showToast = useCallback((msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3400);
  }, []);

  // Global Ctrl+K shortcut to open Command Palette
  useEffect(() => {
    if (!isAdmin) return;
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isAdmin]);

  const loadFefoUnits = useCallback(async (bankId) => {
    if (!bankId) return;
    try {
      const res = await api.get(`/api/bloodbanks/units/${bankId}`);
      setFefoUnits(res.data.units || []);
    } catch {
      setFefoUnits([]);
    }
  }, []);

  const loadPendingRoles = useCallback(async () => {
    if (!isAdmin) return;
    setRolesLoading(true);
    try {
      const res = await api.get('/api/roles/pending');
      setPendingRoles(res.data.requests || []);
    } catch {
      setPendingRoles([]);
    } finally {
      setRolesLoading(false);
    }
  }, [isAdmin]);

  const loadBaseData = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    try {
      const [bankRes, sosRes] = await Promise.all([
        api.get('/api/bloodbanks'),
        api.get('/api/sos/active'),
      ]);
      const bankList = bankRes.data.blood_banks || [];
      setBanks(bankList);

      const targetBankId = selectedBankId || bankList[0]?.id || '';
      if (!selectedBankId && targetBankId) setSelectedBankId(targetBankId);
      if (targetBankId) await loadFefoUnits(targetBankId);

      const sosList = sosRes.data.requests || [];
      setActiveSOS(sosList);
      setSelectedSos((prev) => prev || sosList[0] || null);
    } catch {
      showToast('Live ops sync fail hua — backend check karein.', 'error');
    } finally {
      setLoading(false);
    }
  }, [isAdmin, selectedBankId, loadFefoUnits, showToast]);

  const loadMLForecast = useCallback(async (bg = mlBg, comp = mlComp) => {
    if (!isAdmin) return;
    setMlLoading(true);
    try {
      const res = await api.get('/api/ml/predict-shortage', {
        params: { blood_group: bg, component: comp, days: 14 },
      });
      setForecast(res.data.forecast);
    } catch {
      setForecast(null);
    } finally {
      setMlLoading(false);
    }
  }, [isAdmin, mlBg, mlComp]);

  useEffect(() => {
    if (!isAdmin) return;
    loadBaseData();
    loadMLForecast();
    loadPendingRoles();
  }, [isAdmin]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (isAdmin && selectedBankId) {
      loadFefoUnits(selectedBankId);
    }
  }, [isAdmin, selectedBankId, loadFefoUnits]);

  const selectedBank = banks.find((b) => b.id === selectedBankId) || banks[0] || null;

  // --- Action Handlers ---
  const handleChangeMl = (bg, comp) => {
    setMlBg(bg);
    setMlComp(comp);
    loadMLForecast(bg, comp);
  };

  const handleDeskVerify = async (requestId) => {
    try {
      await api.patch(`/api/clinical/desk-verify/${requestId}`, {
        verification_tier: 'HOSPITAL_VERIFIED',
      });
      showToast('SOS Request Hospital Desk se verify ho gaya!');
      await loadBaseData();
    } catch (err) {
      showToast(err.response?.data?.detail || 'Desk verification fail hua.', 'error');
    }
  };

  const handleVerifyPin = async (pinCode) => {
    if (!selectedSos || pinCode.length !== 4) return false;
    try {
      const res = await api.post('/api/clinical/verify-arrival-pin', {
        request_id: selectedSos.id,
        pin: pinCode,
        bank_id: selectedBank?.id,
      });
      showToast(res.data.message || '4-Digit Arrival PIN verified!');
      await loadBaseData();
      return true;
    } catch (err) {
      showToast(err.response?.data?.detail || 'Invalid 4-digit PIN.', 'error');
      return false;
    }
  };

  const handleReserveBag = async (unit) => {
    setReservingKey(unit.id);
    try {
      const res = await api.post('/api/bloodbanks/reserve', {
        bank_id: unit.bank_id,
        blood_group: unit.blood_group,
        component: unit.component,
        units: 1,
        request_id: selectedSos?.id || null,
      });
      const heldBag = res.data.reserved_bags?.[0]?.bag_barcode || unit.bag_barcode;
      showToast(`15-Min Atomic Hold Locked: ${heldBag}`);
      await loadFefoUnits(selectedBankId);
    } catch (err) {
      showToast(err.response?.data?.detail || 'Bag reserve nahi ho paya.', 'error');
    } finally {
      setReservingKey('');
    }
  };

  const handleAdjustStock = async (bg, comp, delta) => {
    if (!selectedBank) return;
    const found = (selectedBank.inventory || []).find(
      (i) => i.blood_group === bg && i.component === comp
    );
    const nextUnits = Math.max(0, (found ? found.units_available : 0) + delta);
    const key = `${bg}-${comp}`;
    setUpdatingKey(key);

    const prevBanks = banks;
    setBanks((prev) =>
      prev.map((b) => {
        if (b.id !== selectedBank.id) return b;
        const exists = (b.inventory || []).some((i) => i.blood_group === bg && i.component === comp);
        const inv = exists
          ? b.inventory.map((i) =>
              i.blood_group === bg && i.component === comp ? { ...i, units_available: nextUnits } : i
            )
          : [...(b.inventory || []), { blood_group: bg, component: comp, units_available: nextUnits }];
        return { ...b, inventory: inv };
      })
    );

    try {
      await api.patch('/api/bloodbanks/inventory', {
        bank_id: selectedBank.id,
        blood_group: bg,
        component: comp,
        units_available: nextUnits,
      });
    } catch (err) {
      setBanks(prevBanks);
      showToast(err.response?.data?.detail || 'Stock sync fail — rollback kar diya.', 'error');
    } finally {
      setUpdatingKey('');
    }
  };

  const handleReviewRole = async (requestId, action) => {
    setReviewBusyId(requestId);
    try {
      await api.post(`/api/roles/${requestId}/review`, { action });
      setPendingRoles((prev) => prev.filter((r) => r.id !== requestId));
      showToast(action === 'APPROVE' ? 'Responder approved & activated!' : 'Application rejected.');
    } catch (err) {
      showToast(err.response?.data?.detail || 'Review fail hua.', 'error');
    } finally {
      setReviewBusyId('');
    }
  };

  // --- Strict RBAC Guard Screen (Aurora Styled) ---
  if (!isAdmin) {
    return (
      <div
        className="admin-aurora-root min-h-screen relative flex items-center justify-center p-6"
        data-theme={theme}
      >
        <AuroraBackdrop activeTab="approvals" theme={theme} />
        <div className="relative z-10 max-w-md w-full aurora-glass rounded-3xl p-8 text-center space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-500 flex items-center justify-center mx-auto">
            <ShieldAlert size={30} />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-xl font-extrabold" style={{ color: 'var(--a-text)' }}>
              Admin Access Required
            </h1>
            <p className="text-xs leading-relaxed" style={{ color: 'var(--a-text-sub)' }}>
              Drop4Life Command Center sirf verified <b>Blood Bank Admin</b> accounts ke liye restricted hai.
              {user ? ` Aap abhi "${user.role}" account se logged in hain.` : ' Kripya admin account se login karein.'}
            </p>
          </div>
          <div className="flex gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => navigate('/home')}
              className="flex-1 h-11 aurora-pill font-extrabold text-xs rounded-xl flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft size={15} /> Go Home
            </button>
            <button
              type="button"
              onClick={() => navigate('/login')}
              className="flex-1 h-11 bg-gradient-to-r from-rose-600 to-pink-600 text-white font-extrabold text-xs rounded-xl flex items-center justify-center gap-1.5 shadow-lg shadow-rose-600/30 cursor-pointer"
            >
              <LogIn size={15} /> Admin Login
            </button>
          </div>
        </div>
      </div>
    );
  }

  const meta = TAB_META[activeTab] || TAB_META.overview;
  const firstName = (user?.full_name || 'Admin').split(' ')[0];

  return (
    <div
      className="admin-aurora-root min-h-screen flex relative overflow-x-hidden"
      data-theme={theme}
    >
      {/* Dynamic Shifting Aurora Background */}
      <AuroraBackdrop activeTab={activeTab} theme={theme} />

      {/* Left Translucent Morphing Sidebar */}
      <AdminSidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        pendingApprovals={pendingRoles.length}
        onOpenSearch={() => setSearchOpen(true)}
        user={user}
        onExitHome={() => navigate('/home')}
        onLogout={() => {
          logout();
          navigate('/login');
        }}
        mobileOpen={mobileNavOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
      />

      {/* Right Main Command Workspace */}
      <div className="flex-1 min-w-0 relative z-10 flex flex-col">
        {/* Top Floating Header Bar */}
        <header className="px-4 lg:px-7 pt-5 pb-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden aurora-pill w-10 h-10 rounded-xl flex items-center justify-center cursor-pointer"
            >
              <Menu size={18} />
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-xl lg:text-2xl font-extrabold tracking-tight truncate" style={{ color: 'var(--a-text)' }}>
                  {activeTab === 'overview' ? `${getGreeting()}, ${firstName}` : meta.title}
                </h1>
                <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-rose-500/15 text-rose-500 border border-rose-500/30 flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />
                  {meta.badge}
                </span>
              </div>
              <p className="text-xs font-medium mt-0.5 truncate" style={{ color: 'var(--a-text-sub)' }}>
                {selectedBank?.bank_name || 'AIIMS Bhopal'} • {meta.sub}
              </p>
            </div>
          </div>

          {/* Right Header Controls */}
          <div className="flex items-center gap-2 flex-wrap">
            {/* Blood Bank Hub Selector */}
            <div className="aurora-pill h-[38px] px-3 rounded-xl flex items-center gap-1.5">
              <Building2 size={14} style={{ color: 'var(--a-cyan)' }} className="shrink-0" />
              <select
                value={selectedBankId}
                onChange={(e) => setSelectedBankId(e.target.value)}
                className="bg-transparent text-xs font-bold outline-none max-w-[155px] cursor-pointer"
                style={{ color: 'var(--a-text)' }}
              >
                {banks.map((b) => (
                  <option key={b.id} value={b.id} className="text-slate-900">
                    {b.bank_name}
                  </option>
                ))}
              </select>
            </div>

            {/* Bilingual Toggle */}
            <LanguageToggle className="aurora-pill h-[38px] px-3 rounded-xl text-xs font-extrabold cursor-pointer" />

            {/* Dual-Mode Sun/Moon Toggle */}
            <ThemeTogglePill theme={theme} onToggle={toggleTheme} />

            {/* Approvals Quick Bell */}
            <button
              type="button"
              onClick={() => setActiveTab('approvals')}
              title="Responder Approvals"
              className="aurora-pill relative h-[38px] w-[38px] rounded-xl flex items-center justify-center cursor-pointer"
            >
              <Bell size={15} />
              {pendingRoles.length > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-500 text-white text-[9px] font-extrabold flex items-center justify-center">
                  {pendingRoles.length}
                </span>
              )}
            </button>

            {/* Live Sync Refresh */}
            <button
              type="button"
              onClick={() => {
                loadBaseData();
                loadMLForecast();
                loadPendingRoles();
              }}
              title="Sync Live Data"
              className="aurora-pill h-[38px] w-[38px] rounded-xl flex items-center justify-center cursor-pointer"
            >
              <RefreshCw size={15} className={loading || mlLoading ? 'animate-spin' : ''} />
            </button>

            {/* Glowing Ask AI Button */}
            <button
              type="button"
              onClick={() => setAiOpen(true)}
              className="h-[38px] px-4 rounded-xl bg-gradient-to-r from-violet-500 via-indigo-500 to-cyan-400 hover:brightness-110 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-lg shadow-indigo-500/30 transition cursor-pointer"
            >
              <Sparkles size={14} /> Ask AI
            </button>
          </div>
        </header>

        {/* Main Animated Bento Viewport */}
        <main className="flex-1 px-4 lg:px-7 pb-8 pt-2 max-w-[1520px] w-full mx-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            >
              {activeTab === 'overview' && (
                <OverviewView
                  theme={theme}
                  banks={banks}
                  selectedBank={selectedBank}
                  fefoUnits={fefoUnits}
                  activeSOS={activeSOS}
                  selectedSos={selectedSos}
                  onSelectSos={setSelectedSos}
                  forecast={forecast}
                  mlBg={mlBg}
                  mlComp={mlComp}
                  mlLoading={mlLoading}
                  onChangeMl={handleChangeMl}
                  onDeskVerify={handleDeskVerify}
                  onVerifyPin={handleVerifyPin}
                  onNavigateTab={setActiveTab}
                />
              )}

              {activeTab === 'map' && (
                <LiveMapView
                  theme={theme}
                  banks={banks}
                  selectedBank={selectedBank}
                  activeSOS={activeSOS}
                  selectedSos={selectedSos}
                  onSelectSos={setSelectedSos}
                  onSelectBank={setSelectedBankId}
                  forecast={forecast}
                />
              )}

              {activeTab === 'fefo' && (
                <FefoStockView
                  selectedBank={selectedBank}
                  fefoUnits={fefoUnits}
                  reservingKey={reservingKey}
                  updatingKey={updatingKey}
                  onReserveBag={handleReserveBag}
                  onAdjustStock={handleAdjustStock}
                />
              )}

              {activeTab === 'ml' && (
                <MlForecastView
                  theme={theme}
                  forecast={forecast}
                  mlBg={mlBg}
                  mlComp={mlComp}
                  mlLoading={mlLoading}
                  onChangeMl={handleChangeMl}
                />
              )}

              {activeTab === 'approvals' && (
                <ApprovalsView
                  requests={pendingRoles}
                  loading={rolesLoading}
                  busyId={reviewBusyId}
                  onRefresh={loadPendingRoles}
                  onReview={handleReviewRole}
                />
              )}

              {activeTab === 'banks' && (
                <BanksDirectoryView
                  banks={banks}
                  selectedBankId={selectedBankId}
                  onSelectBank={setSelectedBankId}
                  onJumpFefo={() => setActiveTab('fefo')}
                />
              )}

              {activeTab === 'pin' && (
                <ArrivalPinView
                  activeSOS={activeSOS}
                  selectedSos={selectedSos}
                  onSelectSos={setSelectedSos}
                  onVerifyPin={handleVerifyPin}
                />
              )}

              {activeTab === 'audit' && <DpdpAuditView />}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Ctrl+K Command Palette */}
      <CommandPalette
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        banks={banks}
        activeSOS={activeSOS}
        fefoUnits={fefoUnits}
        onSelectTab={setActiveTab}
        onSelectBank={setSelectedBankId}
        onSelectSos={setSelectedSos}
      />

      {/* Ask AI Slide-Over Drawer */}
      <AskAiDrawer
        open={aiOpen}
        onClose={() => setAiOpen(false)}
        banks={banks}
        fefoUnits={fefoUnits}
        activeSOS={activeSOS}
        forecast={forecast}
        pendingApprovals={pendingRoles.length}
        onJumpTab={setActiveTab}
      />

      {/* Toast Feedback */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl shadow-2xl text-xs font-extrabold text-white flex items-center gap-2 backdrop-blur-xl ${
              toast.type === 'error'
                ? 'bg-rose-600/95 border border-rose-400/40'
                : 'bg-slate-900/95 border border-white/15'
            }`}
          >
            {toast.type === 'error' ? (
              <AlertTriangle size={15} />
            ) : (
              <CheckCircle2 size={15} className="text-emerald-400" />
            )}
            {toast.msg}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
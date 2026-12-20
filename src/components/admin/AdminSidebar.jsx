import { motion } from 'framer-motion';
import {
  Droplet, Search, LayoutGrid, Map, Package, TrendingUp,
  UserCheck, Building2, KeyRound, ShieldCheck, ArrowLeft, LogOut, X
} from 'lucide-react';

const NAV_SECTIONS = [
  {
    title: 'OVERVIEW',
    items: [
      { id: 'overview', label: 'Overview', icon: LayoutGrid },
      { id: 'map', label: 'Live SOS Map', icon: Map },
      { id: 'fefo', label: 'FEFO Stock', icon: Package },
      { id: 'ml', label: 'ML Forecast', icon: TrendingUp },
    ],
  },
  {
    title: 'OPERATIONS',
    items: [
      { id: 'approvals', label: 'Approvals', icon: UserCheck, hasBadge: true },
      { id: 'banks', label: 'Blood Banks', icon: Building2 },
      { id: 'pin', label: 'Arrival PIN', icon: KeyRound },
      { id: 'audit', label: 'DPDP Audit', icon: ShieldCheck },
    ],
  },
];

export default function AdminSidebar({
  activeTab,
  onSelectTab,
  pendingApprovals = 0,
  onOpenSearch,
  user,
  onExitHome,
  onLogout,
  mobileOpen = false,
  onCloseMobile,
}) {
  const sidebarBody = (
    <div className="h-full flex flex-col justify-between p-4 select-none">
      <div className="space-y-5">
        {/* Brand Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-rose-500 to-red-600 flex items-center justify-center shadow-lg shadow-rose-500/30">
              <Droplet size={18} className="text-white fill-white/25" />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-base font-extrabold tracking-tight" style={{ color: 'var(--a-text)' }}>
                Drop4Life
              </span>
              <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-rose-500/15 text-rose-500 border border-rose-500/30">
                ADMIN
              </span>
            </div>
          </div>

          {mobileOpen && (
            <button
              type="button"
              onClick={onCloseMobile}
              className="lg:hidden p-1.5 rounded-lg aurora-pill cursor-pointer"
            >
              <X size={16} />
            </button>
          )}
        </div>

        {/* Ctrl+K Search Trigger */}
        <button
          type="button"
          onClick={onOpenSearch}
          className="w-full h-10 px-3 rounded-xl flex items-center justify-between text-xs font-medium cursor-pointer transition"
          style={{
            background: 'var(--a-input-bg)',
            border: '1px solid var(--a-border)',
            color: 'var(--a-text-sub)',
          }}
        >
          <span className="flex items-center gap-2">
            <Search size={14} />
            <span>Search...</span>
          </span>
          <kbd
            className="text-[10px] font-bold px-1.5 py-0.5 rounded-md"
            style={{ background: 'var(--a-card-inner)', border: '1px solid var(--a-border)' }}
          >
            Ctrl K
          </kbd>
        </button>

        {/* Navigation Sections */}
        <nav className="space-y-5">
          {NAV_SECTIONS.map((section) => (
            <div key={section.title} className="space-y-1.5">
              <p
                className="px-3 text-[10px] font-extrabold tracking-widest uppercase"
                style={{ color: 'var(--a-text-muted)' }}
              >
                {section.title}
              </p>

              <div className="space-y-1">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onSelectTab(item.id);
                        onCloseMobile?.();
                      }}
                      className="relative w-full px-3 py-2.5 rounded-xl flex items-center justify-between text-xs font-bold cursor-pointer transition-colors"
                      style={{
                        color: isActive ? 'var(--a-text)' : 'var(--a-text-sub)',
                      }}
                    >
                      {/* Gliding Frosted Active Pill */}
                      {isActive && (
                        <motion.span
                          layoutId="admin-active-nav"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          className="absolute inset-0 rounded-xl"
                          style={{
                            background: 'var(--a-active-nav)',
                            border: '1px solid var(--a-active-border)',
                          }}
                        />
                      )}

                      <span className="relative z-10 flex items-center gap-2.5">
                        <Icon
                          size={16}
                          style={{ color: isActive ? 'var(--a-cyan)' : 'var(--a-text-muted)' }}
                        />
                        <span>{item.label}</span>
                      </span>

                      {item.hasBadge && pendingApprovals > 0 ? (
                        <span className="relative z-10 min-w-[20px] h-5 px-1.5 rounded-full bg-rose-500 text-white text-[10px] font-extrabold flex items-center justify-center shadow-md shadow-rose-500/40 tabular-nums">
                          {pendingApprovals}
                        </span>
                      ) : isActive ? (
                        <motion.span
                          layoutId="admin-active-dot"
                          className="relative z-10 w-2 h-2 rounded-full bg-rose-500 shadow-sm shadow-rose-500/60"
                        />
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </div>

      {/* Bottom Profile & Exit Controls */}
      <div className="pt-4 space-y-2.5" style={{ borderTop: '1px solid var(--a-border)' }}>
        <div className="flex items-center gap-2.5 px-1">
          <div className="w-9 h-9 rounded-full overflow-hidden border border-white/20 shrink-0 bg-indigo-500/20">
            <img
              src={
                user?.avatar_url ||
                `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(user?.full_name || 'Admin')}`
              }
              alt={user?.full_name || 'Admin'}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-extrabold truncate" style={{ color: 'var(--a-text)' }}>
              {user?.full_name || 'Blood Bank Admin'}
            </p>
            <p className="text-[10px] font-medium truncate" style={{ color: 'var(--a-text-muted)' }}>
              {user?.college_or_station || 'AIIMS Bhopal Hub'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={onExitHome}
            className="aurora-pill h-8 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer"
          >
            <ArrowLeft size={13} /> App
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="h-8 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1 bg-rose-500/12 text-rose-500 border border-rose-500/25 hover:bg-rose-500/20 transition cursor-pointer"
          >
            <LogOut size={13} /> Logout
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Fixed Rail */}
      <aside className="hidden lg:block w-[240px] shrink-0 aurora-sidebar sticky top-0 h-screen z-30">
        {sidebarBody}
      </aside>

      {/* Mobile / Tablet Slide-Over Drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="fixed inset-0 bg-black/50 backdrop-blur-xs" onClick={onCloseMobile} />
          <motion.aside
            initial={{ x: -260 }}
            animate={{ x: 0 }}
            exit={{ x: -260 }}
            transition={{ type: 'spring', stiffness: 380, damping: 34 }}
            className="relative w-[250px] h-full aurora-sidebar z-10"
          >
            {sidebarBody}
          </motion.aside>
        </div>
      )}
    </>
  );
}
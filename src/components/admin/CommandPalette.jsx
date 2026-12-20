import { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Building2, Radio, Package, LayoutGrid, X, ChevronRight } from 'lucide-react';

export default function CommandPalette({
  open,
  onClose,
  banks = [],
  activeSOS = [],
  fefoUnits = [],
  onSelectTab,
  onSelectBank,
  onSelectSos,
}) {
  const [query, setQuery] = useState('');

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (open) onClose();
      } else if (e.key === 'Escape' && open) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = [
      { id: 't-overview', type: 'View', label: 'Overview Command Center', icon: LayoutGrid, run: () => onSelectTab('overview') },
      { id: 't-map', type: 'View', label: 'Live Geo-Dispatch Radar Map', icon: Radio, run: () => onSelectTab('map') },
      { id: 't-fefo', type: 'View', label: 'FEFO Serialized Bags & Stock', icon: Package, run: () => onSelectTab('fefo') },
      { id: 't-ml', type: 'View', label: '14-Day ML Shortage Forecast', icon: LayoutGrid, run: () => onSelectTab('ml') },
      { id: 't-approvals', type: 'View', label: 'Volunteer & Police Approvals', icon: LayoutGrid, run: () => onSelectTab('approvals') },
      ...banks.map((b) => ({
        id: `b-${b.id}`,
        type: 'Blood Bank',
        label: b.bank_name,
        sub: b.eraktkosh_code || b.address || 'Bhopal Hub',
        icon: Building2,
        run: () => {
          onSelectBank(b.id);
          onSelectTab('banks');
        },
      })),
      ...activeSOS.map((s) => ({
        id: `s-${s.id}`,
        type: 'Active SOS',
        label: `${s.required_blood_group} (${s.units_needed}u ${s.component}) — ${s.hospital_name}`,
        sub: `${s.urgency} • ${s.status}`,
        icon: Radio,
        run: () => {
          onSelectSos(s);
          onSelectTab('map');
        },
      })),
      ...fefoUnits.slice(0, 12).map((u) => ({
        id: `u-${u.id}`,
        type: 'FEFO Bag',
        label: `${u.bag_barcode} — ${u.blood_group} ${u.component}`,
        sub: u.unit_status,
        icon: Package,
        run: () => onSelectTab('fefo'),
      })),
    ];

    if (!q) return list.slice(0, 10);
    return list.filter(
      (i) =>
        i.label.toLowerCase().includes(q) ||
        (i.sub || '').toLowerCase().includes(q) ||
        i.type.toLowerCase().includes(q)
    );
  }, [query, banks, activeSOS, fefoUnits, onSelectTab, onSelectBank, onSelectSos]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/55 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -12 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 w-full max-w-xl aurora-glass rounded-2xl overflow-hidden"
          >
            <div className="flex items-center gap-2.5 px-4 py-3.5" style={{ borderBottom: '1px solid var(--a-border)' }}>
              <Search size={16} style={{ color: 'var(--a-cyan)' }} />
              <input
                autoFocus
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Jump to SOS, Blood Bank, FEFO barcode, or tab..."
                className="flex-1 bg-transparent text-sm font-medium outline-none"
                style={{ color: 'var(--a-text)' }}
              />
              <button type="button" onClick={onClose} className="p-1 rounded-lg hover:bg-white/10 cursor-pointer">
                <X size={16} style={{ color: 'var(--a-text-sub)' }} />
              </button>
            </div>

            <div className="max-h-80 overflow-y-auto p-2 space-y-1 aurora-scroll">
              {items.length === 0 ? (
                <p className="text-center text-xs py-8" style={{ color: 'var(--a-text-muted)' }}>
                  No matching commands or records.
                </p>
              ) : (
                items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        item.run();
                        setQuery('');
                        onClose();
                      }}
                      className="w-full px-3 py-2.5 rounded-xl flex items-center justify-between text-left transition cursor-pointer hover:bg-indigo-500/12"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Icon size={15} style={{ color: 'var(--a-cyan)' }} className="shrink-0" />
                        <div className="min-w-0">
                          <p className="text-xs font-bold truncate" style={{ color: 'var(--a-text)' }}>
                            {item.label}
                          </p>
                          {item.sub && (
                            <p className="text-[10px] truncate" style={{ color: 'var(--a-text-muted)' }}>
                              {item.sub}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span
                          className="text-[10px] font-bold px-2 py-0.5 rounded-md"
                          style={{ background: 'var(--a-card-inner)', color: 'var(--a-text-sub)' }}
                        >
                          {item.type}
                        </span>
                        <ChevronRight size={13} style={{ color: 'var(--a-text-muted)' }} />
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
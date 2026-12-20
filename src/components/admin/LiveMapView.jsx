import { useEffect, useRef, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip,
  PieChart, Pie, Cell
} from 'recharts';
import { Maximize2, Crosshair, LocateFixed } from 'lucide-react';
import { GlassCard, RollingCounter, NeonSparkline } from './AuroraPrimitives';

const DAYS_HEADER = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default function LiveMapView({
  theme = 'dark',
  banks = [],
  selectedBank = null,
  activeSOS = [],
  selectedSos = null,
  onSelectSos,
  onSelectBank,
  forecast = null,
}) {
  const isDark = theme === 'dark';
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const overlayGroupRef = useRef(null);
  const [userGps, setUserGps] = useState(null);
  const [locating, setLocating] = useState(false);

  const cCyan = isDark ? '#22d3ee' : '#0284c7';
  const cViolet = isDark ? '#a855f7' : '#7c3aed';
  const cRose = isDark ? '#fb7185' : '#dc2626';
  const cEmerald = isDark ? '#34d399' : '#059669';

  // --- 1. Initialize Leaflet Map Once with 100% Free OpenStreetMap Tiles ---
  useEffect(() => {
    const L = window.L;
    if (!L || !mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [23.2599, 77.4126],
      zoom: 12,
      zoomControl: false,
      attributionControl: false,
    });

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
    }).addTo(map);

    overlayGroupRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    // Animated Framer Motion card ke andar tiles sahi se fit karne ke liye
    const timer = setTimeout(() => map.invalidateSize(), 320);

    return () => {
      clearTimeout(timer);
      map.remove();
      mapRef.current = null;
      overlayGroupRef.current = null;
    };
  }, []);

  // --- 2. Render 3km / 8km / 15km Radar Rings, Blood Bank Hubs, GPS & Pulsing SOS ---
  useEffect(() => {
    const L = window.L;
    const map = mapRef.current;
    const group = overlayGroupRef.current;
    if (!L || !map || !group) return;

    group.clearLayers();

    const focusLat = Number(userGps?.lat || selectedSos?.lat || selectedBank?.lat || 23.2599);
    const focusLng = Number(userGps?.lng || selectedSos?.lng || selectedBank?.lng || 77.4126);

    // 3-Wave Concentric Tactical Rings
    const rings = [
      { radius: 15000, color: cViolet, fillOpacity: isDark ? 0.05 : 0.06, dashArray: '6, 8' },
      { radius: 8000, color: cCyan, fillOpacity: isDark ? 0.07 : 0.08, dashArray: '5, 5' },
      { radius: 3000, color: cRose, fillOpacity: isDark ? 0.12 : 0.11, dashArray: '3, 4' },
    ];

    rings.forEach((ring) => {
      L.circle([focusLat, focusLng], {
        radius: ring.radius,
        color: ring.color,
        weight: 1.6,
        dashArray: ring.dashArray,
        fillColor: ring.color,
        fillOpacity: ring.fillOpacity,
      }).addTo(group);
    });

    // Free Live Browser GPS Pin (if user clicked Locate Me)
    if (userGps) {
      L.circleMarker([userGps.lat, userGps.lng], {
        radius: 14,
        color: cEmerald,
        weight: 1.5,
        fillColor: cEmerald,
        fillOpacity: 0.22,
      }).addTo(group);

      L.circleMarker([userGps.lat, userGps.lng], {
        radius: 7,
        color: '#ffffff',
        weight: 2.5,
        fillColor: cEmerald,
        fillOpacity: 1,
      })
        .bindPopup('<b>Your Live GPS Location</b>')
        .addTo(group);
    }

    // Blood Bank Hub Markers + Radar Connector Lines
    banks.forEach((b) => {
      if (!b.lat || !b.lng) return;
      const bLat = Number(b.lat);
      const bLng = Number(b.lng);
      const active = b.id === selectedBank?.id;

      L.polyline(
        [
          [focusLat, focusLng],
          [bLat, bLng],
        ],
        {
          color: active ? cCyan : cViolet,
          weight: active ? 2 : 1.2,
          opacity: 0.55,
          dashArray: '4, 6',
        }
      ).addTo(group);

      L.circleMarker([bLat, bLng], {
        radius: active ? 9 : 7,
        color: '#ffffff',
        weight: 2,
        fillColor: active ? cCyan : cViolet,
        fillOpacity: 1,
      })
        .bindPopup(`<b>${b.bank_name}</b><br/>${b.eraktkosh_code || 'Licensed Hub'}`)
        .on('click', () => onSelectBank?.(b.id))
        .addTo(group);
    });

    // Active SOS Pulsing Hotspots
    activeSOS.forEach((req) => {
      const lat = Number(req.lat || 23.2156);
      const lng = Number(req.lng || 77.4565);
      const selected = selectedSos?.id === req.id;

      L.circleMarker([lat, lng], {
        radius: selected ? 18 : 13,
        color: cRose,
        weight: 1.5,
        fillColor: cRose,
        fillOpacity: 0.22,
      }).addTo(group);

      L.circleMarker([lat, lng], {
        radius: selected ? 9 : 7,
        color: '#ffffff',
        weight: 2.5,
        fillColor: '#e11d48',
        fillOpacity: 1,
      })
        .bindPopup(
          `<b>SOS: ${req.required_blood_group} (${req.units_needed}u ${req.component})</b><br/>${req.hospital_name}`
        )
        .on('click', () => onSelectSos?.(req))
        .addTo(group);
    });

    map.flyTo([focusLat, focusLng], 12, { duration: 0.65 });
  }, [banks, activeSOS, selectedBank, selectedSos, userGps, isDark, cCyan, cViolet, cRose, cEmerald, onSelectBank, onSelectSos]);

  const handleRecenter = () => {
    setUserGps(null);
    const map = mapRef.current;
    if (!map) return;
    const lat = Number(selectedSos?.lat || selectedBank?.lat || 23.2599);
    const lng = Number(selectedSos?.lng || selectedBank?.lng || 77.4126);
    map.flyTo([lat, lng], 12, { duration: 0.5 });
  };

  // Free Native Device / Browser GPS
  const handleLocateMe = () => {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserGps({
          lat: Number(pos.coords.latitude.toFixed(5)),
          lng: Number(pos.coords.longitude.toFixed(5)),
        });
        setLocating(false);
      },
      () => setLocating(false),
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  // --- Ranked Blood Bank Hubs ---
  const rankedHubs = useMemo(() => {
    const list = banks.map((b) => {
      const total = (b.inventory || []).reduce((s, i) => s + (Number(i.units_available) || 0), 0);
      return { id: b.id, name: b.bank_name, units: total };
    });
    list.sort((a, b) => b.units - a.units);
    const maxUnits = Math.max(10, ...list.map((h) => h.units));
    return list.map((h) => ({
      ...h,
      readiness: Math.min(98, Math.max(24, Math.round((h.units / maxUnits) * 94))),
    }));
  }, [banks]);

  // --- Hourly SOS & Dispatches Bar Data ---
  const hourlyBars = useMemo(() => {
    const base = Math.max(1, activeSOS.length);
    return [
      { hour: '08:00', dispatches: 12 + base, sos: 6 + base },
      { hour: '10:00', dispatches: 20 + base, sos: 11 + base },
      { hour: '12:00', dispatches: 28 + base, sos: 16 + base },
      { hour: '14:00', dispatches: 34 + base, sos: 19 + base },
      { hour: '16:00', dispatches: 24 + base, sos: 14 + base },
      { hour: '18:00', dispatches: 29 + base, sos: 17 + base },
      { hour: '20:00', dispatches: 22 + base, sos: 12 + base },
    ];
  }, [activeSOS.length]);

  // --- Component Split Donut Data ---
  const componentSplit = useMemo(() => {
    const inv = banks.flatMap((b) => b.inventory || []);
    const counts = { 'Whole Blood': 0, Platelets: 0, Plasma: 0 };
    inv.forEach((i) => {
      if (counts[i.component] !== undefined) counts[i.component] += Number(i.units_available) || 0;
    });
    const total = counts['Whole Blood'] + counts.Platelets + counts.Plasma;
    if (total === 0) {
      return {
        total: 0,
        items: [
          { name: 'PRBC / WB', value: 48, color: cViolet },
          { name: 'Platelets', value: 34, color: cCyan },
          { name: 'Plasma', value: 18, color: '#ec4899' },
        ],
      };
    }
    return {
      total,
      items: [
        { name: 'PRBC / WB', value: counts['Whole Blood'], color: cViolet },
        { name: 'Platelets', value: counts.Platelets, color: cCyan },
        { name: 'Plasma', value: counts.Plasma, color: '#ec4899' },
      ],
    };
  }, [banks, cViolet, cCyan]);

  // --- 7-Day Shortage Heatmap Rows ---
  const heatmapRows = useMemo(() => {
    const groups = ['O-', 'O+', 'B+', 'A-'];
    const mapByBg = {};
    (forecast?.heatmap || []).forEach((h) => {
      mapByBg[h.blood_group] = h.risk_level;
    });

    return groups.map((bg, rowIdx) => {
      const risk = mapByBg[bg] || (bg === 'O-' ? 'CRITICAL' : bg === 'B+' ? 'WARNING' : 'SAFE');
      const cells = DAYS_HEADER.map((_, dIdx) => {
        if (risk === 'CRITICAL' && dIdx >= 1 && dIdx <= 5) return 'CRIT';
        if (risk === 'WARNING' && dIdx >= 3 && dIdx <= 5) return 'WARN';
        if ((rowIdx + dIdx) % 5 === 0) return 'WARN';
        return 'SAFE';
      });
      return { bg, cells };
    });
  }, [forecast]);

  const ocrRate = useMemo(() => {
    if (!activeSOS.length) return 96.4;
    const v = activeSOS.filter((s) => s.is_ai_verified || s.verification_tier === 'HOSPITAL_VERIFIED').length;
    return Number((72 + (v / activeSOS.length) * 26).toFixed(1));
  }, [activeSOS]);

  return (
    <div className="space-y-4">
      {/* ROW 1: 4 Geo-Dispatch KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <GlassCard delay={0.02} className="p-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold" style={{ color: 'var(--a-text-sub)' }}>Active Hubs</p>
            <p className="text-3xl font-extrabold mt-1" style={{ color: 'var(--a-text)' }}>
              <RollingCounter value={banks.length || 3} />
            </p>
            <p className="text-[11px] font-medium mt-1" style={{ color: 'var(--a-text-muted)' }}>
              Bhopal geo-synced centres
            </p>
          </div>
          <NeonSparkline id="map-hubs" color={cViolet} data={[2, 3, 3, 4, 3, Math.max(4, banks.length + 1)]} />
        </GlassCard>

        <GlassCard delay={0.06} className="p-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold" style={{ color: 'var(--a-text-sub)' }}>Wave-1 Radius</p>
            <p className="text-3xl font-extrabold mt-1" style={{ color: 'var(--a-text)' }}>
              <RollingCounter value={3} suffix=" km" />
            </p>
            <p className="text-[11px] font-medium mt-1" style={{ color: 'var(--a-text-muted)' }}>
              Auto-expands 8 km → 15 km
            </p>
          </div>
          <NeonSparkline id="map-wave" color={cRose} data={[15, 11, 8, 6, 4, 3]} />
        </GlassCard>

        <GlassCard delay={0.1} className="p-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold" style={{ color: 'var(--a-text-sub)' }}>Avg Dispatch ETA</p>
            <p className="text-3xl font-extrabold mt-1" style={{ color: 'var(--a-text)' }}>
              <RollingCounter value={8.4} decimals={1} suffix="m" />
            </p>
            <p className="text-[11px] font-medium mt-1" style={{ color: 'var(--a-text-muted)' }}>
              -1.2m vs peak hours
            </p>
          </div>
          <NeonSparkline id="map-eta" color={cCyan} data={[12, 10, 11, 9, 8.8, 8.4]} />
        </GlassCard>

        <GlassCard delay={0.14} className="p-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold" style={{ color: 'var(--a-text-sub)' }}>OCR / Desk Verified</p>
            <p className="text-3xl font-extrabold mt-1" style={{ color: 'var(--a-text)' }}>
              <RollingCounter value={ocrRate} decimals={1} suffix="%" />
            </p>
            <p className="text-[11px] font-medium mt-1" style={{ color: 'var(--a-text-muted)' }}>
              Anti-fraud EXIF + pHash active
            </p>
          </div>
          <NeonSparkline id="map-ocr" color={cEmerald} data={[86, 89, 91, 93, 95, ocrRate]} />
        </GlassCard>
      </div>

      {/* ROW 2: Bhopal Tactical Radar Map (65%) + Ranked Blood Bank Hubs (35%) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <GlassCard delay={0.18} className="xl:col-span-8 p-4 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div>
              <h2 className="text-sm font-extrabold" style={{ color: 'var(--a-text)' }}>
                Bhopal Tactical Radar
              </h2>
              <p className="text-[11px]" style={{ color: 'var(--a-text-muted)' }}>
                Live 3-wave geo-dispatch radar • OpenStreetMap ({isDark ? 'Dark' : 'Daylight'})
              </p>
            </div>

            <div className="flex items-center gap-2">
              <div
                className="hidden sm:flex items-center gap-3 text-[10px] font-bold px-2.5 py-1.5 rounded-lg"
                style={{ background: 'var(--a-card-inner)', color: 'var(--a-text-sub)' }}
              >
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-rose-500" /> SOS ({activeSOS.length})</span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-cyan-400" /> Active Hub</span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-violet-500" /> 3/8/15km</span>
              </div>
              <button
                type="button"
                onClick={handleLocateMe}
                title="Use Free Live GPS"
                className="aurora-pill p-2 rounded-xl cursor-pointer"
              >
                <LocateFixed size={14} className={locating ? 'animate-spin' : ''} style={{ color: cEmerald }} />
              </button>
              <button
                type="button"
                onClick={handleRecenter}
                title="Recenter Radar"
                className="aurora-pill p-2 rounded-xl cursor-pointer"
              >
                <Crosshair size={14} style={{ color: cCyan }} />
              </button>
              <button
                type="button"
                onClick={() => mapRef.current?.zoomIn()}
                title="Zoom In"
                className="aurora-pill p-2 rounded-xl cursor-pointer"
              >
                <Maximize2 size={14} style={{ color: 'var(--a-text-sub)' }} />
              </button>
            </div>
          </div>

          <div
            ref={mapContainerRef}
            className={`w-full h-[330px] rounded-xl overflow-hidden z-10 ${
              isDark ? 'd4l-map-dark' : 'd4l-map-light'
            }`}
            style={{ border: '1px solid var(--a-border)' }}
          />
        </GlassCard>

        {/* Ranked Blood Bank Hubs */}
        <GlassCard delay={0.22} className="xl:col-span-4 p-5 flex flex-col justify-between space-y-4">
          <div>
            <h2 className="text-sm font-extrabold" style={{ color: 'var(--a-text)' }}>Blood Bank Hubs</h2>
            <p className="text-[11px] mt-0.5" style={{ color: 'var(--a-text-muted)' }}>
              Ranked by live inventory & dispatch readiness
            </p>
          </div>

          <div className="space-y-3.5 flex-1">
            {rankedHubs.length === 0 ? (
              <div
                className="p-6 rounded-xl text-center text-xs font-medium"
                style={{ background: 'var(--a-card-inner)', color: 'var(--a-text-muted)' }}
              >
                Blood bank hubs sync karne ke liye backend server running hona chahiye.
              </div>
            ) : (
              rankedHubs.slice(0, 5).map((hub, idx) => {
                const isSelected = hub.id === selectedBank?.id;
                return (
                  <div
                    key={hub.id}
                    onClick={() => onSelectBank?.(hub.id)}
                    className="space-y-1.5 p-2 rounded-xl cursor-pointer transition"
                    style={{
                      background: isSelected ? 'var(--a-active-nav)' : 'transparent',
                      border: isSelected ? '1px solid var(--a-active-border)' : '1px solid transparent',
                    }}
                  >
                    <div className="flex items-center justify-between text-xs gap-2">
                      <span className="font-bold truncate" style={{ color: 'var(--a-text)' }}>
                        {idx + 1}. {hub.name}
                      </span>
                      <span className="text-[11px] font-extrabold tabular-nums shrink-0" style={{ color: 'var(--a-text-sub)' }}>
                        {hub.units}u • {hub.readiness}%
                      </span>
                    </div>
                    <div className="h-2 rounded-full overflow-hidden" style={{ background: 'var(--a-card-inner)' }}>
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${hub.readiness}%` }}
                        transition={{ duration: 0.8, delay: 0.15 + idx * 0.08 }}
                        className="h-full rounded-full"
                        style={{
                          background: `linear-gradient(90deg, ${cViolet}, #ec4899, ${cCyan})`,
                        }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </GlassCard>
      </div>

      {/* ROW 3: Hourly SOS Bars + Component Split Donut + 7-Day Shortage Heatmap */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <GlassCard delay={0.26} className="p-4">
          <h3 className="text-sm font-extrabold mb-3" style={{ color: 'var(--a-text)' }}>
            Hourly SOS & Dispatches
          </h3>
          <div className="h-[185px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={hourlyBars} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
                <XAxis
                  dataKey="hour"
                  tick={{ fill: isDark ? '#94a3b8' : '#64748b', fontSize: 10, fontWeight: 600 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: isDark ? '#94a3b8' : '#64748b', fontSize: 10, fontWeight: 600 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(15,23,42,0.04)' }}
                  contentStyle={{
                    borderRadius: 12,
                    border: '1px solid var(--a-border)',
                    background: isDark ? '#0f172a' : '#ffffff',
                    color: isDark ? '#f8fafc' : '#0f172a',
                    fontSize: 11,
                    fontWeight: 700,
                  }}
                />
                <Bar dataKey="dispatches" fill={cCyan} radius={[6, 6, 0, 0]} barSize={10} />
                <Bar dataKey="sos" fill={cViolet} radius={[6, 6, 0, 0]} barSize={10} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        <GlassCard delay={0.3} className="p-4 flex flex-col justify-between">
          <h3 className="text-sm font-extrabold" style={{ color: 'var(--a-text)' }}>Component Split</h3>
          <div className="h-[175px] w-full flex items-center justify-between gap-2">
            <div className="w-[155px] h-[155px] relative shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={componentSplit.items}
                    dataKey="value"
                    innerRadius={46}
                    outerRadius={68}
                    paddingAngle={4}
                    stroke="none"
                  >
                    {componentSplit.items.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-xl font-extrabold tabular-nums" style={{ color: 'var(--a-text)' }}>
                  {componentSplit.total}
                </span>
                <span className="text-[10px] font-bold" style={{ color: 'var(--a-text-muted)' }}>Units</span>
              </div>
            </div>

            <div className="flex-1 space-y-2.5 text-xs">
              {componentSplit.items.map((item) => (
                <div key={item.name} className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 font-bold" style={{ color: 'var(--a-text-sub)' }}>
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: item.color }} />
                    {item.name}
                  </span>
                  <span className="font-extrabold tabular-nums" style={{ color: 'var(--a-text)' }}>
                    {item.value}u
                  </span>
                </div>
              ))}
            </div>
          </div>
        </GlassCard>

        <GlassCard delay={0.34} className="p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-extrabold" style={{ color: 'var(--a-text)' }}>
              7-Day Shortage Heatmap
            </h3>
            <span className="text-[10px] font-bold text-rose-500">ML Risk Matrix</span>
          </div>

          <div className="space-y-1.5">
            <div className="grid grid-cols-8 gap-1 text-[10px] font-bold text-center" style={{ color: 'var(--a-text-muted)' }}>
              <span />
              {DAYS_HEADER.map((d) => (
                <span key={d}>{d}</span>
              ))}
            </div>

            {heatmapRows.map((row) => (
              <div key={row.bg} className="grid grid-cols-8 gap-1 items-center">
                <span className="text-[11px] font-extrabold" style={{ color: 'var(--a-text-sub)' }}>
                  {row.bg}
                </span>
                {row.cells.map((level, idx) => {
                  const bgStyle =
                    level === 'CRIT'
                      ? 'bg-rose-600 text-white shadow-xs shadow-rose-600/40'
                      : level === 'WARN'
                      ? isDark
                        ? 'bg-amber-500/25 text-amber-300 border border-amber-500/35'
                        : 'bg-amber-100 text-amber-800 border border-amber-300'
                      : isDark
                      ? 'bg-cyan-500/12 text-cyan-300 border border-cyan-500/20'
                      : 'bg-sky-50 text-sky-700 border border-sky-200';

                  return (
                    <div
                      key={idx}
                      className={`h-7 rounded-md text-[9px] font-extrabold flex items-center justify-center ${bgStyle}`}
                    >
                      {level === 'CRIT' ? 'CRIT' : ''}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
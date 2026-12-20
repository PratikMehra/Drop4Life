import { useEffect, useState } from 'react';
import { motion, animate } from 'framer-motion';
import { Sun, Moon } from 'lucide-react';

// Har tab par aurora blobs apni exact position & hue morph karte hain (2027 video effect)
const AURORA_PRESETS = {
  overview: {
    dark: [
      { color: 'rgba(79, 70, 229, 0.34)', top: '-12%', left: '12%', size: 520 },
      { color: 'rgba(6, 182, 212, 0.24)', top: '18%', left: '68%', size: 460 },
      { color: 'rgba(236, 72, 153, 0.22)', top: '58%', left: '2%', size: 440 },
    ],
    light: [
      { color: 'rgba(167, 139, 250, 0.30)', top: '-14%', left: '10%', size: 540 },
      { color: 'rgba(125, 211, 252, 0.34)', top: '14%', left: '68%', size: 480 },
      { color: 'rgba(251, 207, 232, 0.36)', top: '56%', left: '0%', size: 460 },
    ],
  },
  map: {
    dark: [
      { color: 'rgba(6, 182, 212, 0.32)', top: '-8%', left: '46%', size: 540 },
      { color: 'rgba(225, 29, 72, 0.24)', top: '42%', left: '22%', size: 440 },
      { color: 'rgba(124, 58, 237, 0.28)', top: '20%', left: '76%', size: 420 },
    ],
    light: [
      { color: 'rgba(56, 189, 248, 0.32)', top: '-10%', left: '44%', size: 540 },
      { color: 'rgba(253, 164, 175, 0.30)', top: '44%', left: '20%', size: 440 },
      { color: 'rgba(196, 181, 253, 0.34)', top: '18%', left: '74%', size: 440 },
    ],
  },
  fefo: {
    dark: [
      { color: 'rgba(16, 185, 129, 0.26)', top: '-10%', left: '22%', size: 480 },
      { color: 'rgba(249, 115, 22, 0.22)', top: '48%', left: '66%', size: 460 },
      { color: 'rgba(99, 102, 241, 0.26)', top: '34%', left: '4%', size: 420 },
    ],
    light: [
      { color: 'rgba(110, 231, 183, 0.32)', top: '-10%', left: '20%', size: 500 },
      { color: 'rgba(253, 186, 116, 0.28)', top: '48%', left: '66%', size: 460 },
      { color: 'rgba(165, 180, 252, 0.30)', top: '34%', left: '4%', size: 420 },
    ],
  },
  ml: {
    dark: [
      { color: 'rgba(139, 92, 246, 0.36)', top: '-12%', left: '34%', size: 540 },
      { color: 'rgba(236, 72, 153, 0.25)', top: '38%', left: '72%', size: 460 },
      { color: 'rgba(34, 211, 238, 0.24)', top: '54%', left: '10%', size: 440 },
    ],
    light: [
      { color: 'rgba(196, 181, 253, 0.38)', top: '-12%', left: '34%', size: 540 },
      { color: 'rgba(249, 168, 212, 0.32)', top: '38%', left: '72%', size: 460 },
      { color: 'rgba(125, 211, 252, 0.32)', top: '54%', left: '10%', size: 440 },
    ],
  },
  approvals: {
    dark: [
      { color: 'rgba(244, 63, 94, 0.26)', top: '-10%', left: '26%', size: 480 },
      { color: 'rgba(99, 102, 241, 0.30)', top: '36%', left: '68%', size: 480 },
      { color: 'rgba(6, 182, 212, 0.20)', top: '62%', left: '8%', size: 400 },
    ],
    light: [
      { color: 'rgba(253, 164, 175, 0.30)', top: '-10%', left: '26%', size: 480 },
      { color: 'rgba(165, 180, 252, 0.34)', top: '36%', left: '68%', size: 480 },
      { color: 'rgba(125, 211, 252, 0.28)', top: '62%', left: '8%', size: 400 },
    ],
  },
};

export function AuroraBackdrop({ activeTab = 'overview', theme = 'dark' }) {
  const preset = AURORA_PRESETS[activeTab] || AURORA_PRESETS.overview;
  const blobs = preset[theme] || preset.dark;

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-0" aria-hidden="true">
      {blobs.map((blob, i) => (
        <motion.div
          key={i}
          animate={{
            top: blob.top,
            left: blob.left,
            backgroundColor: blob.color,
            width: blob.size,
            height: blob.size,
          }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          className="absolute rounded-full blur-[115px] will-change-transform"
        />
      ))}
    </div>
  );
}

export function GlassCard({ children, className = '', delay = 0, layoutId }) {
  return (
    <motion.div
      layout
      layoutId={layoutId}
      initial={{ opacity: 0, y: 14, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -10, scale: 0.985 }}
      transition={{
        duration: 0.42,
        delay,
        ease: [0.22, 1, 0.36, 1],
      }}
      className={`aurora-glass rounded-2xl ${className}`}
    >
      {children}
    </motion.div>
  );
}

export function RollingCounter({ value = 0, suffix = '', decimals = 0, className = '' }) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    const target = Number(value) || 0;
    const controls = animate(0, target, {
      duration: 0.85,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (latest) => setDisplay(latest),
    });
    return () => controls.stop();
  }, [value]);

  const formatted = decimals > 0 ? display.toFixed(decimals) : Math.round(display).toLocaleString();
  return <span className={`tabular-nums ${className}`}>{formatted}{suffix}</span>;
}

export function NeonSparkline({ data = [12, 18, 15, 24, 21, 30], color = '#22d3ee', id = 'spark' }) {
  const safe = data.length >= 2 ? data : [4, 7, 6, 9, 8, 12];
  const min = Math.min(...safe);
  const max = Math.max(...safe);
  const range = Math.max(1, max - min);

  const width = 96;
  const height = 38;
  const pad = 4;

  const pts = safe.map((val, idx) => {
    const x = pad + (idx / (safe.length - 1)) * (width - pad * 2);
    const y = height - pad - ((val - min) / range) * (height - pad * 2);
    return [x, y];
  });

  // Smooth cubic bezier path
  let linePath = `M ${pts[0][0]},${pts[0][1]}`;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1];
    const [x1, y1] = pts[i];
    const cx = (x0 + x1) / 2;
    linePath += ` C ${cx},${y0} ${cx},${y1} ${x1},${y1}`;
  }
  const areaPath = `${linePath} L ${pts[pts.length - 1][0]},${height} L ${pts[0][0]},${height} Z`;
  const lastPt = pts[pts.length - 1];

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-24 h-10 overflow-visible shrink-0">
      <defs>
        <linearGradient id={`grad-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.34" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <motion.path
        d={areaPath}
        fill={`url(#grad-${id})`}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.6, delay: 0.25 }}
      />
      <motion.path
        d={linePath}
        fill="none"
        stroke={color}
        strokeWidth="2.4"
        strokeLinecap="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        style={{ filter: `drop-shadow(0 0 6px ${color}66)` }}
      />
      <motion.circle
        cx={lastPt[0]}
        cy={lastPt[1]}
        r="3"
        fill={color}
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ delay: 0.75, type: 'spring' }}
      />
    </svg>
  );
}

export function ThemeTogglePill({ theme, onToggle }) {
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      onClick={onToggle}
      title={isDark ? 'Switch to Bright Daylight Mode' : 'Switch to Dark Aurora Mode'}
      className="aurora-pill relative h-[38px] w-[72px] rounded-xl p-1 flex items-center justify-between cursor-pointer"
    >
      <motion.span
        layout
        transition={{ type: 'spring', stiffness: 460, damping: 32 }}
        className={`absolute top-1 bottom-1 w-[30px] rounded-lg ${
          isDark
            ? 'right-1 bg-gradient-to-tr from-indigo-500 to-cyan-400 shadow-md shadow-indigo-500/40'
            : 'left-1 bg-gradient-to-tr from-amber-400 to-orange-400 shadow-md shadow-amber-400/40'
        }`}
      />
      <span className={`relative z-10 w-[30px] flex items-center justify-center ${!isDark ? 'text-white' : 'text-slate-400'}`}>
        <Sun size={14} />
      </span>
      <span className={`relative z-10 w-[30px] flex items-center justify-center ${isDark ? 'text-white' : 'text-slate-500'}`}>
        <Moon size={14} />
      </span>
    </button>
  );
}
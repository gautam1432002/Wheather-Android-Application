/**
 * screens/icons.js
 * All SVG icon components used throughout the weather app.
 * No emojis — clean geometric SVG shapes.
 */
import React from 'react';
import Svg, {
  Circle, Path, Line, Rect, G, Ellipse,
} from 'react-native-svg';

// ─── Cloud helper ─────────────────────────────────────────────────────────────
function Cloud({ cx = 50, cy = 55, s = 1, fill = '#a0b8cc' }) {
  return (
    <G>
      <Circle cx={cx - 14 * s} cy={cy}           r={13 * s} fill={fill} />
      <Circle cx={cx + 2  * s} cy={cy - 10 * s}  r={18 * s} fill={fill} />
      <Circle cx={cx + 18 * s} cy={cy}            r={12 * s} fill={fill} />
      <Rect x={cx - 27 * s} y={cy} width={57 * s} height={17 * s} fill={fill} />
    </G>
  );
}

// ─── Sun helper ───────────────────────────────────────────────────────────────
function Sun({ cx = 50, cy = 50, r = 14, rayLen = 8, fill = '#FFD60A', sw = 3.5 }) {
  const inner = r + 4.5;
  const outer = inner + rayLen;
  return (
    <G>
      <Circle cx={cx} cy={cy} r={r} fill={fill} />
      {[0, 45, 90, 135, 180, 225, 270, 315].map((deg, i) => {
        const rad = (deg * Math.PI) / 180;
        return (
          <Line key={i}
            x1={cx + inner * Math.cos(rad)} y1={cy + inner * Math.sin(rad)}
            x2={cx + outer * Math.cos(rad)} y2={cy + outer * Math.sin(rad)}
            stroke={fill} strokeWidth={sw} strokeLinecap="round"
          />
        );
      })}
    </G>
  );
}

// ─── Weather condition icons ──────────────────────────────────────────────────

export function SunIcon({ size = 42 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Sun cx={50} cy={50} r={20} rayLen={10} fill="#FFD60A" sw={5} />
    </Svg>
  );
}

export function PartlyCloudyIcon({ size = 42 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Sun cx={36} cy={40} r={14} rayLen={7} fill="#FFD60A" sw={4} />
      <Cloud cx={60} cy={63} s={0.82} fill="#c8d8e8" />
    </Svg>
  );
}

export function CloudIcon({ size = 42 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Cloud cx={50} cy={58} s={1.0} fill="#8ea8bc" />
    </Svg>
  );
}

export function FogIcon({ size = 42 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Rect x={8}  y={28} width={84} height={9} rx={4.5} fill="rgba(180,200,220,0.65)" />
      <Rect x={16} y={45} width={68} height={9} rx={4.5} fill="rgba(180,200,220,0.55)" />
      <Rect x={8}  y={62} width={76} height={9} rx={4.5} fill="rgba(180,200,220,0.42)" />
      <Rect x={20} y={79} width={52} height={9} rx={4.5} fill="rgba(180,200,220,0.28)" />
    </Svg>
  );
}

export function DrizzleIcon({ size = 42 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Cloud cx={50} cy={50} s={0.9} fill="#8eaabb" />
      <Line x1={34} y1={77} x2={31} y2={90} stroke="#7cc8ff" strokeWidth={3.2} strokeLinecap="round" />
      <Line x1={52} y1={77} x2={49} y2={90} stroke="#7cc8ff" strokeWidth={3.2} strokeLinecap="round" />
      <Line x1={68} y1={77} x2={65} y2={90} stroke="#7cc8ff" strokeWidth={3.2} strokeLinecap="round" />
    </Svg>
  );
}

export function RainIcon({ size = 42 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Cloud cx={50} cy={45} s={0.9} fill="#728ea0" />
      <Line x1={30} y1={72} x2={26} y2={87} stroke="#7cc8ff" strokeWidth={4}   strokeLinecap="round" />
      <Line x1={50} y1={72} x2={46} y2={87} stroke="#7cc8ff" strokeWidth={4}   strokeLinecap="round" />
      <Line x1={70} y1={72} x2={66} y2={87} stroke="#7cc8ff" strokeWidth={4}   strokeLinecap="round" />
      <Line x1={40} y1={82} x2={37} y2={96} stroke="#7cc8ff" strokeWidth={3}   strokeLinecap="round" opacity="0.55" />
      <Line x1={60} y1={82} x2={57} y2={96} stroke="#7cc8ff" strokeWidth={3}   strokeLinecap="round" opacity="0.55" />
    </Svg>
  );
}

export function SnowIcon({ size = 42 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Cloud cx={50} cy={45} s={0.9} fill="#a0b8cc" />
      <Circle cx={34} cy={80} r={4.5} fill="#c8e8ff" />
      <Circle cx={52} cy={76} r={4.5} fill="#c8e8ff" />
      <Circle cx={68} cy={80} r={4.5} fill="#c8e8ff" />
      <Circle cx={43} cy={91} r={3.5} fill="#c8e8ff" opacity="0.65" />
      <Circle cx={62} cy={90} r={3.5} fill="#c8e8ff" opacity="0.65" />
    </Svg>
  );
}

export function ShowersIcon({ size = 42 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Sun cx={32} cy={38} r={13} rayLen={6} fill="#FFD60A" sw={3.5} />
      <Cloud cx={56} cy={53} s={0.8} fill="#728ea0" />
      <Line x1={42} y1={73} x2={39} y2={85} stroke="#7cc8ff" strokeWidth={3.5} strokeLinecap="round" />
      <Line x1={58} y1={73} x2={55} y2={85} stroke="#7cc8ff" strokeWidth={3.5} strokeLinecap="round" />
      <Line x1={72} y1={73} x2={69} y2={85} stroke="#7cc8ff" strokeWidth={3.5} strokeLinecap="round" />
    </Svg>
  );
}

export function SnowShowersIcon({ size = 42 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Cloud cx={50} cy={48} s={0.88} fill="#8aa8bc" />
      <Circle cx={34} cy={77} r={4}   fill="#c8e8ff" />
      <Circle cx={52} cy={80} r={4}   fill="#c8e8ff" />
      <Circle cx={68} cy={77} r={4}   fill="#c8e8ff" />
    </Svg>
  );
}

export function StormIcon({ size = 42 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Cloud cx={50} cy={44} s={0.9} fill="#607080" />
      {/* Lightning bolt */}
      <Path d="M 54 62 L 42 80 L 51 80 L 44 98 L 66 74 L 56 74 L 64 62 Z" fill="#FFD60A" />
    </Svg>
  );
}

// ─── WMO code → icon mapper ───────────────────────────────────────────────────
export function WeatherIcon({ code = 0, size = 42 }) {
  if (code === 0)  return <SunIcon         size={size} />;
  if (code <= 2)   return <PartlyCloudyIcon size={size} />;
  if (code === 3)  return <CloudIcon        size={size} />;
  if (code <= 49)  return <FogIcon          size={size} />;
  if (code <= 57)  return <DrizzleIcon      size={size} />;
  if (code <= 67)  return <RainIcon         size={size} />;
  if (code <= 77)  return <SnowIcon         size={size} />;
  if (code <= 82)  return <ShowersIcon      size={size} />;
  if (code <= 86)  return <SnowShowersIcon  size={size} />;
  return                   <StormIcon       size={size} />;
}

// ─── Metric icons ─────────────────────────────────────────────────────────────

export function WindMetricIcon({ size = 26, color = 'rgba(255,255,255,0.55)' }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M3 8h11a3 3 0 1 0-3-3" stroke={color} strokeWidth={1.75} strokeLinecap="round" />
      <Path d="M3 12h15a3 3 0 1 0-3 3"  stroke={color} strokeWidth={1.75} strokeLinecap="round" />
      <Path d="M3 16h9"                  stroke={color} strokeWidth={1.75} strokeLinecap="round" />
    </Svg>
  );
}

export function HumidityMetricIcon({ size = 26, color = 'rgba(255,255,255,0.55)' }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M12 3 C12 3 5 11 5 15.5 a7 7 0 0 0 14 0 C19 11 12 3 12 3 Z"
        fill={color} opacity={0.65} />
    </Svg>
  );
}

export function UVMetricIcon({ size = 26, color = 'rgba(255,255,255,0.55)' }) {
  const rays = [
    [12, 2, 12, 5], [12, 19, 12, 22],
    [2, 12, 5, 12], [19, 12, 22, 12],
    [4.22, 4.22, 6.34, 6.34], [17.66, 17.66, 19.78, 19.78],
    [19.78, 4.22, 17.66, 6.34], [6.34, 17.66, 4.22, 19.78],
  ];
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx="12" cy="12" r="4" stroke={color} strokeWidth={1.75} />
      {rays.map(([x1, y1, x2, y2], i) => (
        <Line key={i} x1={x1} y1={y1} x2={x2} y2={y2}
          stroke={color} strokeWidth={1.75} strokeLinecap="round" />
      ))}
    </Svg>
  );
}

export function RainfallMetricIcon({ size = 26, color = 'rgba(255,255,255,0.55)' }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M12 2 C12 2 6 9 6 14 a6 6 0 0 0 12 0 C18 9 12 2 12 2 Z"
        stroke={color} strokeWidth={1.75} fill="none" strokeLinejoin="round" />
      <Line x1="9" y1="14" x2="15" y2="14" stroke={color} strokeWidth={1.5} strokeLinecap="round" />
    </Svg>
  );
}

export function SunriseMetricIcon({ size = 26, color = 'rgba(255,255,255,0.55)' }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Line x1="2"    y1="18" x2="22"   y2="18" stroke={color} strokeWidth={1.75} strokeLinecap="round" />
      <Path d="M12 13 a5 5 0 0 1 5 5H7a5 5 0 0 1 5-5z"
        stroke={color} strokeWidth={1.75} fill="none" strokeLinejoin="round" />
      <Line x1="12"  y1="2"  x2="12"   y2="7"  stroke={color} strokeWidth={1.75} strokeLinecap="round" />
      <Line x1="4.2" y1="4.2" x2="6.2" y2="6.2" stroke={color} strokeWidth={1.75} strokeLinecap="round" />
      <Line x1="19.8" y1="4.2" x2="17.8" y2="6.2" stroke={color} strokeWidth={1.75} strokeLinecap="round" />
    </Svg>
  );
}

export function SunsetMetricIcon({ size = 26, color = 'rgba(255,255,255,0.55)' }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Line x1="2"    y1="18" x2="22"   y2="18" stroke={color} strokeWidth={1.75} strokeLinecap="round" />
      <Path d="M12 13 a5 5 0 0 1 5 5H7a5 5 0 0 1 5-5z"
        stroke={color} strokeWidth={1.75} fill="none" strokeLinejoin="round" />
      <Path d="M12 7 L12 2" stroke={color} strokeWidth={1.75} strokeLinecap="round" />
      <Path d="M9 5 L12 2 L15 5" stroke={color} strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </Svg>
  );
}

// ─── UI / Navigation icons ────────────────────────────────────────────────────

export function SearchIcon({ size = 20, color = 'rgba(255,255,255,0.38)' }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx="11" cy="11" r="7" stroke={color} strokeWidth={1.9} />
      <Line x1="16.5" y1="16.5" x2="22" y2="22" stroke={color} strokeWidth={2.2} strokeLinecap="round" />
    </Svg>
  );
}

export function LocationPinIcon({ size = 15, color = 'rgba(255,255,255,0.45)' }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
      <Path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z" />
      <Circle cx="12" cy="9" r="2.5" fill="#0b0e1a" />
    </Svg>
  );
}

export function BackChevronIcon({ size = 20, color = 'rgba(255,255,255,0.65)' }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M15 18l-6-6 6-6" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

export function TrashIcon({ size = 17, color = '#ff7070' }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M3 6h18" stroke={color} strokeWidth={1.9} strokeLinecap="round" />
      <Path d="M8 6V4h8v2" stroke={color} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" />
      <Path d="M19 6l-1 14H6L5 6" stroke={color} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" />
      <Line x1="10" y1="11" x2="10" y2="17" stroke={color} strokeWidth={1.9} strokeLinecap="round" />
      <Line x1="14" y1="11" x2="14" y2="17" stroke={color} strokeWidth={1.9} strokeLinecap="round" />
    </Svg>
  );
}

export function CloseIcon({ size = 16, color = 'rgba(255,255,255,0.5)' }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Line x1="18" y1="6"  x2="6"  y2="18" stroke={color} strokeWidth={2.2} strokeLinecap="round" />
      <Line x1="6"  y1="6"  x2="18" y2="18" stroke={color} strokeWidth={2.2} strokeLinecap="round" />
    </Svg>
  );
}

export function StarIcon({ size = 17, color = 'rgba(255,255,255,0.65)', filled = false }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"
        fill={filled ? '#FFD60A' : 'none'}
        stroke={filled ? '#FFD60A' : color}
        strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round"
      />
    </Svg>
  );
}

export function HourlyClockIcon({ size = 14, color = 'rgba(255,255,255,0.28)' }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx="12" cy="12" r="9" stroke={color} strokeWidth={1.75} />
      <Path d="M12 7v5l3 3" stroke={color} strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

export function CalendarIcon({ size = 14, color = 'rgba(255,255,255,0.28)' }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Rect x="3" y="4" width="18" height="18" rx="3"
        stroke={color} strokeWidth={1.75} />
      <Line x1="16" y1="2"  x2="16" y2="6"  stroke={color} strokeWidth={1.75} strokeLinecap="round" />
      <Line x1="8"  y1="2"  x2="8"  y2="6"  stroke={color} strokeWidth={1.75} strokeLinecap="round" />
      <Line x1="3"  y1="10" x2="21" y2="10" stroke={color} strokeWidth={1.75} strokeLinecap="round" />
    </Svg>
  );
}

export function GlobeIcon({ size = 64, color = 'rgba(255,255,255,0.18)' }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx="12" cy="12" r="10" stroke={color} strokeWidth={1.5} />
      <Path d="M2 12h20" stroke={color} strokeWidth={1.5} strokeLinecap="round" />
      <Path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"
        stroke={color} strokeWidth={1.5} />
    </Svg>
  );
}

export function PlusIcon({ size = 26, color = 'rgba(255,255,255,0.7)' }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Line x1="12" y1="5" x2="12" y2="19" stroke={color} strokeWidth={2.2} strokeLinecap="round" />
      <Line x1="5" y1="12" x2="19" y2="12" stroke={color} strokeWidth={2.2} strokeLinecap="round" />
    </Svg>
  );
}

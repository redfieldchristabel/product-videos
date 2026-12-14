import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Easing,
  interpolate,
  Sequence,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import timings from '../../public/audio/mis-promo/v2/timings.json'; // v2.1: same narration/timings as v2

// MIS overview promo v2.1 (public-safe, 16:9). Same as v2 except the end card:
// no link line of any kind — the video never points anywhere. Problem-first storytelling on
// near-real app screens: HQ panel, Vault window, terminals — animated cursor,
// typing, clicks with ripples, toasts. Same dark + mint look as v1.
// Narration drives scene lengths; TARGET_SEC enforces the storyboard minimums.
export const FPS = 30;
const C = {
  bg: '#0B0E14',
  panel: '#121722',
  panel2: '#182031',
  panel3: '#1F2940',
  line: '#2C3850',
  ink: '#F2F5F7',
  muted: '#9EABBF',
  accent: '#43E0C8',
  accentDim: 'rgba(67,224,200,0.16)',
  amber: '#F5B851',
  amberDim: 'rgba(245,184,81,0.16)',
  red: '#F4707A',
  redDim: 'rgba(244,112,122,0.16)',
  blue: '#6FA8FF',
};
const FONT = 'Inter, "Helvetica Neue", Arial, sans-serif';
const MONO = '"JetBrains Mono", "Fira Code", monospace';
const TAIL = 0.8;
const FADE = 12;

type Sent = {text: string; startSec: number; endSec: number};
type SceneT = {id: string; durationSec: number; sentences: Sent[]};
const scenes = (timings as {scenes: SceneT[]}).scenes;
// storyboard minimum seconds per scene (hook..close); narration can exceed it
const TARGET_SEC = [8, 12, 14, 12, 14, 24, 8, 6, 6];
export const SCENE_FRAMES = scenes.map((s, i) =>
  Math.max(Math.ceil((s.durationSec + TAIL) * FPS), Math.round(TARGET_SEC[i] * FPS))
);
const STARTS = SCENE_FRAMES.reduce<number[]>(
  (acc, f, i) => [...acc, i === 0 ? 0 : acc[i - 1] + SCENE_FRAMES[i - 1]],
  []
);
export const TOTAL_FRAMES = STARTS[STARTS.length - 1] + SCENE_FRAMES[SCENE_FRAMES.length - 1];

const ease = (f: number, from: number, to: number) =>
  interpolate(f, [from, to], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});

const sentOf = (i: number): Sent[] => scenes[i].sentences;
const beat = (i: number, k: number) => {
  const s = sentOf(i);
  const sent = s[Math.min(k, s.length - 1)];
  return Math.round(sent.startSec * FPS);
};

// ---------- primitives (v1 set) ------------------------------------------------

const Rise: React.FC<{at: number; children: React.ReactNode; style?: React.CSSProperties}> = ({
  at,
  children,
  style,
}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = spring({frame: Math.max(0, f - at), fps, config: {damping: 18, stiffness: 150}});
  return (
    <div style={{opacity: s, transform: `translateY(${(1 - s) * 26}px)`, ...style}}>{children}</div>
  );
};

const SvgIn: React.FC<{at: number; children: React.ReactNode}> = ({at, children}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = spring({frame: Math.max(0, f - at), fps, config: {damping: 18, stiffness: 150}});
  return (
    <g opacity={Math.min(1, s * 1.2)} transform={`translate(0,${(1 - s) * 20})`}>
      {children}
    </g>
  );
};

const Glow: React.FC = () => {
  const f = useCurrentFrame();
  const a = 26 * Math.sin((2 * Math.PI * f) / (11 * FPS));
  const b = 20 * Math.cos((2 * Math.PI * f) / (9 * FPS));
  return (
    <AbsoluteFill style={{background: C.bg, overflow: 'hidden'}}>
      <div
        style={{
          position: 'absolute', width: 1100, height: 1100, borderRadius: 550,
          background: C.accent, opacity: 0.07, filter: 'blur(160px)',
          right: -380 + a, top: -520 + b,
        }}
      />
      <div
        style={{
          position: 'absolute', width: 900, height: 900, borderRadius: 450,
          background: '#3A6BD8', opacity: 0.05, filter: 'blur(150px)',
          left: -300 + b, bottom: -420 + a,
        }}
      />
    </AbsoluteFill>
  );
};

type Pt = [number, number];
const polyLen = (pts: Pt[]) => {
  let L = 0;
  for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  return L;
};
const polyAt = (pts: Pt[], t: number): Pt => {
  const L = polyLen(pts) * Math.max(0, Math.min(1, t));
  let acc = 0;
  for (let i = 1; i < pts.length; i++) {
    const seg = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (acc + seg >= L) {
      const k = seg === 0 ? 0 : (L - acc) / seg;
      return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k];
    }
    acc += seg;
  }
  return pts[pts.length - 1];
};

const TransitLine: React.FC<{pts: Pt[]; from: number; to: number; width?: number; color?: string; dim?: boolean; dash?: string}> = ({
  pts, from, to, width = 5, color = C.accent, dim = false, dash,
}) => {
  const f = useCurrentFrame();
  const p = ease(f, from, to);
  const L = polyLen(pts);
  return (
    <polyline
      points={pts.map((q) => q.join(',')).join(' ')}
      fill="none"
      stroke={color}
      strokeOpacity={dim ? 0.45 : 1}
      strokeWidth={width}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeDasharray={dash ?? `${L}`}
      strokeDashoffset={dash ? 0 : L * (1 - p)}
    />
  );
};

const Pulse: React.FC<{pts: Pt[]; from: number; period: number; size?: number; color?: string}> = ({pts, from, period, size = 11, color = C.accent}) => {
  const f = useCurrentFrame();
  if (f < from) return null;
  const t = ((f - from) % period) / period;
  const [x, y] = polyAt(pts, t);
  return <circle cx={x} cy={y} r={size / 2} fill={color} />;
};

const Station: React.FC<{x: number; y: number; label?: string; sub?: string; r?: number; at: number; accent?: boolean; labelPos?: 'above' | 'below'; color?: string}> = ({
  x, y, label, sub, r = 15, at, accent = true, labelPos = 'below', color,
}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = spring({frame: Math.max(0, f - at), fps, config: {damping: 15, stiffness: 180}});
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={s}>
      <circle r={r} fill={C.bg} stroke={color ?? (accent ? C.accent : C.muted)} strokeWidth={5} />
      {label && (
        <text
          y={labelPos === 'below' ? r + 34 : -(r + 20)}
          textAnchor="middle"
          fill={C.ink}
          fontFamily={FONT}
          fontWeight={700}
          fontSize={27}
        >
          {label}
        </text>
      )}
      {sub && (
        <text
          y={labelPos === 'below' ? r + 62 : -(r + 62)}
          textAnchor="middle"
          fill={C.muted}
          fontFamily={FONT}
          fontWeight={500}
          fontSize={21}
        >
          {sub}
        </text>
      )}
    </g>
  );
};

const Map: React.FC<{children: React.ReactNode}> = ({children}) => (
  <svg viewBox="0 0 1920 1080" style={{position: 'absolute', inset: 0, width: '100%', height: '100%'}}>
    {children}
  </svg>
);

const Chip: React.FC<{children: React.ReactNode; style?: React.CSSProperties}> = ({children, style}) => (
  <div
    style={{
      display: 'inline-block', background: C.accentDim, color: C.accent,
      border: `1px solid ${C.accent}`, borderRadius: 12, padding: '8px 20px',
      fontFamily: FONT, fontWeight: 600, fontSize: 28, ...style,
    }}
  >
    {children}
  </div>
);

const Card: React.FC<{style?: React.CSSProperties; children: React.ReactNode}> = ({style, children}) => (
  <div
    style={{
      background: C.panel, border: `1px solid ${C.line}`, borderRadius: 20,
      boxShadow: '0 18px 60px rgba(0,0,0,0.45)', ...style,
    }}
  >
    {children}
  </div>
);

const Eyebrow: React.FC<{children: React.ReactNode}> = ({children}) => (
  <div style={{color: C.accent, fontSize: 28, fontWeight: 700, letterSpacing: 4, textTransform: 'uppercase', marginBottom: 18}}>
    {children}
  </div>
);
const H1: React.FC<{children: React.ReactNode; size?: number}> = ({children, size = 84}) => (
  <div style={{color: C.ink, fontSize: size, fontWeight: 800, lineHeight: 1.1, letterSpacing: -1.5}}>{children}</div>
);

const Brand: React.FC = () => (
  <div style={{position: 'absolute', top: 42, left: 72, display: 'flex', alignItems: 'center', gap: 16}}>
    <div style={{width: 14, height: 14, borderRadius: 7, background: C.accent, boxShadow: '0 0 18px rgba(67,224,200,0.8)'}} />
    <div style={{color: C.ink, fontFamily: FONT, fontWeight: 800, fontSize: 30, letterSpacing: 6}}>MIS</div>
    <div style={{color: C.muted, fontFamily: FONT, fontWeight: 500, fontSize: 21, letterSpacing: 1}}>Management Information System</div>
  </div>
);

// Scene title (top-right) — which feature this screen belongs to.
const FeatureTag: React.FC<{title: string; at: number}> = ({title, at}) => {
  const f = useCurrentFrame();
  return (
    <div
      style={{
        position: 'absolute', top: 44, right: 72, opacity: ease(f, at, at + 14),
        transform: `translateY(${(1 - ease(f, at, at + 14)) * -14}px`,
        color: C.accent, fontFamily: FONT, fontWeight: 700, fontSize: 27, letterSpacing: 2.5,
        textTransform: 'uppercase',
      }}
    >
      {title}
    </div>
  );
};

// Outcome caption (spec: one short caption of the outcome per scene).
const Outcome: React.FC<{text: string; at: number}> = ({text, at}) => {
  const f = useCurrentFrame();
  const s = spring({frame: Math.max(0, f - at), fps: 30, config: {damping: 20, stiffness: 140}});
  return (
    <div
      style={{
        position: 'absolute', top: 118, left: 0, right: 0, display: 'flex', justifyContent: 'center',
        opacity: s, transform: `scale(${0.94 + 0.06 * s})`,
      }}
    >
      <div
        style={{
          background: 'rgba(11,14,20,0.92)', border: '1px solid rgba(67,224,200,0.55)',
          borderRadius: 999, padding: '14px 36px', color: C.accent, fontFamily: FONT,
          fontWeight: 700, fontSize: 33, letterSpacing: 0.2,
        }}
      >
        {text}
      </div>
    </div>
  );
};

const Captions: React.FC<{sceneIdx: number}> = ({sceneIdx}) => {
  const f = useCurrentFrame();
  const sents = sentOf(sceneIdx);
  let active: Sent | null = null;
  for (const s of sents) {
    if (f >= Math.round(s.startSec * FPS) - 4) active = s;
  }
  if (!active) return null;
  const inP = ease(f, Math.round(active.startSec * FPS) - 4, Math.round(active.startSec * FPS) + 8);
  const isLast = active === sents[sents.length - 1];
  const outP = isLast ? 1 : 1 - ease(f, Math.round(active.endSec * FPS) - 6, Math.round(active.endSec * FPS) + 2);
  return (
    <div style={{position: 'absolute', left: 150, right: 150, bottom: 46, display: 'flex', justifyContent: 'center', opacity: Math.min(inP, outP), zIndex: 30}}>
      <div
        style={{
          maxWidth: 1620, background: 'rgba(11,14,20,0.96)', border: `1px solid ${C.line}`,
          borderRadius: 18, padding: '16px 34px', color: C.ink, fontFamily: FONT,
          fontWeight: 600, fontSize: 40, lineHeight: 1.3, textAlign: 'center',
        }}
      >
        {active.text}
      </div>
    </div>
  );
};

// ---------- v2 UI-kit: windows, cursor, typing, toasts -------------------------

/** Mac-ish app window chrome with an optional Filament-style side nav. */
const AppWindow: React.FC<{
  title: string; subtitle?: string; width: number; height: number;
  left?: number; top?: number; right?: number; nav?: string[]; active?: string;
  at: number; children: React.ReactNode; dark?: boolean;
}> = ({title, subtitle, width, height, left, top = 170, right, nav, active, at, children, dark}) => {
  const f = useCurrentFrame();
  const s = spring({frame: Math.max(0, f - at), fps: 30, config: {damping: 20, stiffness: 130}});
  return (
    <div
      style={{
        position: 'absolute', left, right, top, width, height,
        opacity: s, transform: `translateY(${(1 - s) * 40}px) scale(${0.97 + 0.03 * s})`,
        background: dark ? '#0D1119' : C.panel, border: `1px solid ${C.line}`, borderRadius: 18,
        boxShadow: '0 26px 90px rgba(0,0,0,0.55)', overflow: 'hidden', display: 'flex', flexDirection: 'column',
      }}
    >
      {/* title bar */}
      <div style={{display: 'flex', alignItems: 'center', gap: 10, height: 62, padding: '0 24px', borderBottom: `1px solid ${C.line}`, background: C.panel2, flexShrink: 0}}>
        {['#3B4458', '#3B4458', '#3B4458'].map((c, i) => (
          <div key={i} style={{width: 15, height: 15, borderRadius: 8, background: c}} />
        ))}
        <div style={{marginLeft: 14, color: C.ink, fontFamily: FONT, fontWeight: 700, fontSize: 26}}>{title}</div>
        {subtitle && <div style={{color: C.muted, fontFamily: FONT, fontSize: 22, marginLeft: 8}}>{subtitle}</div>}
      </div>
      <div style={{display: 'flex', flex: 1, minHeight: 0}}>
        {nav && (
          <div style={{width: 250, borderRight: `1px solid ${C.line}`, padding: '22px 0', flexShrink: 0}}>
            {nav.map((n) => {
              const on = n === active;
              return (
                <div
                  key={n}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 14, margin: '4px 14px', padding: '13px 18px',
                    borderRadius: 12, fontFamily: FONT, fontWeight: on ? 700 : 500, fontSize: 26,
                    color: on ? C.ink : C.muted, background: on ? C.accentDim : 'transparent',
                    border: `1px solid ${on ? 'rgba(67,224,200,0.5)' : 'transparent'}`,
                  }}
                >
                  <div style={{width: 10, height: 10, borderRadius: 5, background: on ? C.accent : C.line}} />
                  {n}
                </div>
              );
            })}
          </div>
        )}
        <div style={{flex: 1, minWidth: 0, position: 'relative'}}>{children}</div>
      </div>
    </div>
  );
};

/** Animated mouse cursor following timed waypoints, with click ripples. */
type Way = {at: number; x: number; y: number};
const Cursor: React.FC<{path: Way[]; clicks?: number[]}> = ({path, clicks = []}) => {
  const f = useCurrentFrame();
  const times = path.map((w) => w.at);
  const xs = path.map((w) => w.x);
  const ys = path.map((w) => w.y);
  const opt = {extrapolateLeft: 'clamp' as const, extrapolateRight: 'clamp' as const, easing: Easing.inOut(Easing.ease)};
  const x = interpolate(f, times, xs, opt);
  const y = interpolate(f, times, ys, opt);
  const vis = ease(f, times[0] - 2, times[0] + 10);
  if (vis <= 0) return null;
  const pressing = clicks.some((c) => f >= c && f <= c + 10);
  const press = Math.max(0, ...clicks.map((c) => 1 - Math.min(1, Math.abs(f - c - 4) / 5)));
  return (
    <div style={{position: 'absolute', left: 0, top: 0, transform: `translate(${x}px,${y}px) scale(${1 - 0.16 * press})`, opacity: vis, zIndex: 40, pointerEvents: 'none'}}>
      {clicks.map((c) => {
        const t = (f - c) / 14;
        if (f < c || t > 1) return null;
        return (
          <div
            key={c}
            style={{
              position: 'absolute', left: 2, top: 2,
              width: 44 + 46 * t, height: 44 + 46 * t, borderRadius: '50%',
              border: `3px solid rgba(67,224,200,${0.9 * (1 - t)})`, transform: 'translate(-22px,-22px)',
            }}
          />
        );
      })}
      <svg width={46} height={52} viewBox="0 0 24 27" style={{position: 'absolute', transform: 'translate(-3px,-3px)'}}>
        <path
          d="M4 2 L4 21 L8.6 16.6 L11.6 24 L14.6 22.7 L11.6 15.4 L18.6 14.8 Z"
          fill="#FFFFFF" stroke="#0B0E14" strokeWidth={1.3} strokeLinejoin="round"
        />
      </svg>
    </div>
  );
};

/** Typewriter text; returns visible slice. */
const useTyped = (text: string, from: number, cps = 10) => {
  const f = useCurrentFrame();
  const n = Math.max(0, Math.min(text.length, Math.round(((f - from) / FPS) * cps)));
  return text.slice(0, n);
};

const StatusPill: React.FC<{label: string; kind: 'green' | 'amber' | 'red' | 'gray'}> = ({label, kind}) => {
  const col = kind === 'green' ? C.accent : kind === 'amber' ? C.amber : kind === 'red' ? C.red : C.muted;
  return (
    <div
      style={{
        display: 'inline-flex', alignItems: 'center', gap: 10, borderRadius: 999,
        border: `1px solid ${col}`, color: col, fontFamily: FONT, fontWeight: 700,
        fontSize: 24, padding: '7px 18px', whiteSpace: 'nowrap',
      }}
    >
      <div style={{width: 11, height: 11, borderRadius: 6, background: col}} />
      {label}
    </div>
  );
};

const Toast: React.FC<{at: number; title: string; body: string; kind?: 'red' | 'green'; right?: number; top?: number; left?: number; bottom?: number}> = ({
  at, title, body, kind = 'red', right = 26, top = 80, left, bottom,
}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = spring({frame: Math.max(0, f - at), fps, config: {damping: 16, stiffness: 160}});
  if (f < at) return null;
  const col = kind === 'red' ? C.red : C.accent;
  return (
    <div
      style={{
        position: 'absolute',
        ...(bottom !== undefined ? {bottom, left: left ?? 24, right: undefined} : {top, right, left: undefined}),
        transform: `translateX(${(1 - s) * 420}px)`, opacity: s,
        background: '#161D2C', border: `1px solid ${C.line}`, borderLeft: `6px solid ${col}`,
        borderRadius: 14, padding: '18px 24px', width: 430, boxShadow: '0 16px 50px rgba(0,0,0,0.5)', zIndex: 25,
      }}
    >
      <div style={{display: 'flex', alignItems: 'center', gap: 12}}>
        <div style={{width: 13, height: 13, borderRadius: 7, background: col, boxShadow: `0 0 14px ${col}`}} />
        <div style={{color: C.ink, fontFamily: FONT, fontWeight: 800, fontSize: 26}}>{title}</div>
      </div>
      <div style={{color: C.muted, fontFamily: FONT, fontWeight: 500, fontSize: 24, marginTop: 8}}>{body}</div>
    </div>
  );
};

const Field: React.FC<{k: string; v: string; accent?: boolean}> = ({k, v, accent}) => (
  <div style={{marginBottom: 11}}>
    <div style={{color: C.muted, fontFamily: FONT, fontWeight: 600, fontSize: 19, letterSpacing: 1.5, textTransform: 'uppercase', marginBottom: 3}}>{k}</div>
    <div style={{color: accent ? C.accent : C.ink, fontFamily: k === 'Device' ? MONO : FONT, fontWeight: 700, fontSize: 26}}>{v}</div>
  </div>
);

const KeyGlyph: React.FC<{size?: number}> = ({size = 40}) => (
  <svg width={size} height={size} viewBox="0 0 40 40">
    <circle cx={13} cy={20} r={8} fill="none" stroke={C.accent} strokeWidth={4} />
    <line x1={21} y1={20} x2={37} y2={20} stroke={C.accent} strokeWidth={4} strokeLinecap="round" />
    <line x1={31} y1={20} x2={31} y2={27} stroke={C.accent} strokeWidth={4} strokeLinecap="round" />
  </svg>
);

const LockGlyph: React.FC<{size?: number; color?: string}> = ({size = 46, color = C.muted}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round">
    <rect x={4.5} y={10.5} width={15} height={10} rx={2.4} />
    <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
    <circle cx={12} cy={15.4} r={1.4} fill={color} stroke="none" />
  </svg>
);

const CrossMark: React.FC<{x: number; y: number; r: number; at: number; color?: string}> = ({x, y, r, at, color = C.red}) => {
  const f = useCurrentFrame();
  const o = ease(f, at, at + 10);
  if (o <= 0) return null;
  return (
    <g opacity={o}>
      <line x1={x - r} y1={y - r} x2={x + r} y2={y + r} stroke={color} strokeWidth={5.5} strokeLinecap="round" />
      <line x1={x + r} y1={y - r} x2={x - r} y2={y + r} stroke={color} strokeWidth={5.5} strokeLinecap="round" />
    </g>
  );
};

// ---------- scene 1: hook — messy reality --------------------------------------

const HookCard: React.FC<{at: number; rot: number; children: React.ReactNode; style?: React.CSSProperties}> = ({at, rot, children, style}) => {
  const f = useCurrentFrame();
  const s = spring({frame: Math.max(0, f - at), fps: 30, config: {damping: 17, stiffness: 140}});
  return (
    <div style={{opacity: s, transform: `rotate(${rot}deg) scale(${0.9 + 0.1 * s})`, ...style}}>
      <div style={{transform: `rotate(${(1 - s) * -2}deg)`}}>{children}</div>
    </div>
  );
};

const SceneHook: React.FC = () => {
  const f = useCurrentFrame();
  const dur = SCENE_FRAMES[0];
  const wmAt = dur - Math.round(TAIL * FPS) - 78;
  const cells = ['printer-01', 'nas-01', 'switch-?', 'ap-02', '?', 'tv-lobby', '??', 'laptop-?'];
  return (
    <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center'}}>
      {/* quad of messy artefacts */}
      <div style={{position: 'absolute', left: 110, top: 150, width: 780, height: 400}}>
        <HookCard at={beat(0, 0)} rot={-2.4}>
          <Card style={{width: 760, padding: 0, overflow: 'hidden'}}>
            <div style={{padding: '16px 24px', borderBottom: `1px solid ${C.line}`, color: C.ink, fontFamily: FONT, fontWeight: 700, fontSize: 26, background: C.panel2}}>
              devices_final_FINAL.xlsx
            </div>
            <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 0, padding: '6px 0 14px'}}>
              {cells.map((c, i) => (
                <div key={i} style={{padding: '12px 30px', color: c.includes('?') ? C.amber : C.muted, fontFamily: MONO, fontSize: 27, display: 'flex', alignItems: 'center', gap: 14}}>
                  <div style={{width: 9, height: 9, borderRadius: 5, background: c.includes('?') ? C.amber : C.line}} />
                  {c}
                </div>
              ))}
            </div>
          </Card>
        </HookCard>
      </div>
      <div style={{position: 'absolute', right: 120, top: 130, width: 700}}>
        <HookCard at={beat(0, 0) + 8} rot={2.6}>
          <div
            style={{
              width: 560, minHeight: 300, background: '#D8CE7A', borderRadius: 6, padding: '26px 32px',
              transform: 'rotate(1.5deg)', boxShadow: '0 20px 50px rgba(0,0,0,0.5)',
            }}
          >
            <div style={{color: '#3D3A22', fontFamily: FONT, fontWeight: 800, fontSize: 27, marginBottom: 14, textDecoration: 'underline'}}>network stuff</div>
            {['printer-01 = which switch?', 'nas-01 — anyone?', 'ask Sam about the access point'].map((l, i) => (
              <div key={i} style={{color: '#4A4526', fontFamily: FONT, fontWeight: 600, fontSize: 25, marginBottom: 10, transform: `rotate(${i % 2 ? -0.6 : 0.5}deg)`}}>{l}</div>
            ))}
          </div>
        </HookCard>
      </div>
      <div style={{position: 'absolute', left: 150, bottom: 190, display: 'flex', gap: 22}}>
        {['VPN one', 'VPN two', 'VPN three'].map((v, i) => (
          <HookCard key={v} at={beat(0, 1) + i * 9} rot={i === 1 ? -1.4 : 1.4}>
            <Card style={{width: 300, padding: '20px 24px'}}>
              <div style={{display: 'flex', alignItems: 'center', gap: 12}}>
                <LockGlyph size={34} color={C.muted} />
                <div style={{color: C.ink, fontFamily: FONT, fontWeight: 700, fontSize: 25}}>{v}</div>
              </div>
              <div style={{marginTop: 14, display: 'inline-block'}}>
                <StatusPill label="Disconnected" kind="red" />
              </div>
            </Card>
          </HookCard>
        ))}
      </div>
      <div style={{position: 'absolute', right: 150, bottom: 190, width: 620}}>
        <HookCard at={beat(0, 1) + 20} rot={2}>
          <div style={{background: '#22304A', borderRadius: '22px 22px 22px 6px', padding: '24px 30px', maxWidth: 590, boxShadow: '0 18px 50px rgba(0,0,0,0.45)'}}>
            <div style={{color: C.muted, fontFamily: FONT, fontWeight: 600, fontSize: 22, marginBottom: 8}}>it-support · group chat</div>
            <div style={{color: C.ink, fontFamily: FONT, fontWeight: 700, fontSize: 31, lineHeight: 1.3}}>“who has the password?”</div>
            <div style={{color: C.amber, fontFamily: FONT, fontWeight: 600, fontSize: 25, marginTop: 10}}>read by 4 · no replies</div>
          </div>
        </HookCard>
      </div>
      {/* big line */}
      <div style={{position: 'absolute', top: 560, left: 0, right: 0, textAlign: 'center', opacity: 1 - ease(f, wmAt - 12, wmAt - 2)}}>
        <Rise at={beat(0, 2)}>
          <H1 size={68}>
            <span style={{color: C.ink}}>No clear picture</span>
            <span style={{color: C.muted}}> of any of it.</span>
          </H1>
        </Rise>
      </div>
      {/* wordmark */}
      {f >= wmAt && (
        <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', background: 'rgba(11,14,20,0.86)'}}>
          <Rise at={wmAt}>
            <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14}}>
              <div style={{color: C.ink, fontFamily: FONT, fontWeight: 900, fontSize: 120, letterSpacing: 18}}>MIS</div>
              <div style={{width: 130, height: 6, borderRadius: 3, background: C.accent}} />
              <div style={{color: C.muted, fontFamily: FONT, fontWeight: 600, fontSize: 33, letterSpacing: 3}}>Management Information System</div>
            </div>
          </Rise>
        </AbsoluteFill>
      )}
      <Captions sceneIdx={0} />
    </AbsoluteFill>
  );
};

// ---------- scene 2: HQ inventory ----------------------------------------------

const NAV = ['Dashboard', 'Inventory', 'Networks', 'Places', 'Users', 'VPCs', 'Audit'];
const HQ_ROWS: {d: string; p: string; n: string; t: string; o: string; hit: boolean}[] = [
  {d: 'laptop-sam', p: 'Head Office', n: 'office-lan', t: '1 min ago', o: 'Sam', hit: false},
  {d: 'printer-01', p: 'Head Office', n: 'office-lan', t: '2 min ago', o: 'Front desk', hit: true},
  {d: 'nas-01', p: 'Branch A', n: 'branch-lan', t: '4 min ago', o: 'Aina', hit: false},
  {d: 'printer-02', p: 'Branch A', n: 'branch-lan', t: '9 min ago', o: 'Reception', hit: true},
  {d: 'camera-door', p: 'Branch B', n: 'branch-lan', t: '3 min ago', o: 'Ravi', hit: false},
];

const SceneHq: React.FC = () => {
  const f = useCurrentFrame();
  const dur = SCENE_FRAMES[1];
  const b0 = beat(1, 0);
  const b1 = beat(1, 1);
  // cursor choreography (window at left:150 top:170, w=1620; nav col 250)
  const CLICK_SEARCH = b0 + 26;
  const TYPE_FROM = CLICK_SEARCH + 14;
  const QUERY = 'printer';
  const typed = useTyped(QUERY, TYPE_FROM, 6);
  const CLICK_ROW = b1 + 6;
  const detailAt = CLICK_ROW + 22;
  const diagramAt = detailAt + 40;
  const winW = 1620;
  return (
    <AbsoluteFill>
      <Brand />
      <FeatureTag title="HQ · Inventory" at={b0} />
      <AppWindow title="MIS HQ" subtitle="/ inventory" width={winW} height={680} left={150} top={196} nav={NAV} active="Inventory" at={b0 + 4}>
        {/* search bar */}
        <div style={{display: 'flex', alignItems: 'center', gap: 20, padding: '24px 34px 18px'}}>
          <div
            style={{
              display: 'flex', alignItems: 'center', gap: 14, flex: 1, maxWidth: 700, height: 62,
              background: C.panel2, border: `2px solid ${typed ? C.accent : C.line}`, borderRadius: 12, padding: '0 20px',
            }}
          >
            <svg width={26} height={26} viewBox="0 0 24 24" fill="none" stroke={C.muted} strokeWidth={2.6} strokeLinecap="round">
              <circle cx={11} cy={11} r={7} />
              <line x1={16.5} y1={16.5} x2={21} y2={21} />
            </svg>
            <span style={{color: typed ? C.ink : C.muted, fontFamily: MONO, fontSize: 28}}>
              {typed || 'Search devices…'}
              {f >= TYPE_FROM && f < TYPE_FROM + 40 && <span style={{background: C.accent, opacity: 0.9}}>&nbsp;</span>}
            </span>
          </div>
          <div style={{color: C.muted, fontFamily: FONT, fontSize: 24, opacity: f < detailAt ? 1 : 0}}>5 devices shown</div>
        </div>
        {/* table */}
        <div style={{padding: '0 34px'}}>
          <div style={{display: 'grid', gridTemplateColumns: '1.2fr 1fr 1fr 1fr 1fr', borderBottom: `1px solid ${C.line}`, paddingBottom: 12}}>
            {['Device', 'Place', 'Network', 'Last seen', 'Owner'].map((h) => (
              <div key={h} style={{color: C.muted, fontFamily: FONT, fontWeight: 700, fontSize: 22, letterSpacing: 1.6, textTransform: 'uppercase'}}>{h}</div>
            ))}
          </div>
          {HQ_ROWS.map((r, i) => {
            const searching = f >= TYPE_FROM;
            const show = !searching || r.hit;
            const at = b0 + 20 + i * 7;
            const o = show ? (f >= at ? 1 : 0) : 0.42;
            const hl = f >= CLICK_ROW && r.d === 'printer-01';
            return (
              <div
                key={r.d}
                style={{
                  display: 'grid', gridTemplateColumns: '1.2fr 1fr 1fr 1fr 1fr', alignItems: 'center',
                  borderBottom: `1px solid ${C.line}`, padding: '15px 0', opacity: o,
                  background: hl ? 'rgba(67,224,200,0.07)' : 'transparent',
                  transitionProperty: 'none',
                }}
              >
                <div style={{display: 'flex', alignItems: 'center', gap: 13, color: C.ink, fontFamily: MONO, fontSize: 27, fontWeight: 500}}>
                  <div style={{width: 10, height: 10, borderRadius: 6, background: C.accent, opacity: 0.9}} />
                  {r.d}
                </div>
                <div style={{color: C.muted, fontFamily: FONT, fontSize: 26}}>{r.p}</div>
                <div style={{color: C.muted, fontFamily: FONT, fontSize: 26}}>{r.n}</div>
                <div style={{color: C.muted, fontFamily: FONT, fontSize: 26}}>{r.t}</div>
                <div style={{color: C.muted, fontFamily: FONT, fontSize: 26}}>{r.o}</div>
              </div>
            );
          })}
        </div>
        {/* detail drawer */}
        {f >= detailAt && (
          <div
            style={{
              position: 'absolute', top: 0, right: 0, bottom: 0, width: 560, background: '#151B29',
              borderLeft: `1px solid ${C.line}`, padding: '24px 30px',
              transform: `translateX(${(1 - spring({frame: f - detailAt, fps: 30, config: {damping: 20, stiffness: 150}})) * 560}px)`,
              boxShadow: '-24px 0 60px rgba(0,0,0,0.4)',
            }}
          >
            <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18}}>
              <div style={{color: C.ink, fontFamily: MONO, fontWeight: 600, fontSize: 31}}>printer-01</div>
              <StatusPill label="online" kind="green" />
            </div>
            <Field k="Place" v="Head Office · 2nd floor" accent />
            <Field k="Network" v="office-lan" />
            <Field k="Type" v="Mono laser printer" />
            <Field k="Last seen" v="2 minutes ago" />
            <Field k="Owner" v="Front desk" />
            {/* auto network map */}
            {f >= diagramAt && (
              <div style={{marginTop: 2}}>
                <div style={{color: C.muted, fontFamily: FONT, fontWeight: 700, fontSize: 20, letterSpacing: 1.5, textTransform: 'uppercase', marginBottom: 2}}>
                  Auto network map
                </div>
                <svg viewBox="0 0 480 152" style={{width: 480, height: 152}}>
                  <TransitLine pts={[[80, 112], [185, 112], [185, 80], [320, 80]]} from={diagramAt + 4} to={diagramAt + 22} width={4} dim />
                  <TransitLine pts={[[200, 80], [200, 46], [410, 46]]} from={diagramAt + 12} to={diagramAt + 30} width={4} dim />
                  <TransitLine pts={[[320, 80], [410, 80]]} from={diagramAt + 22} to={diagramAt + 32} width={4} color={C.accent} />
                  <Station x={80} y={112} r={8} at={diagramAt} label="HQ" labelPos="above" accent={false} />
                  <Station x={200} y={80} r={9} at={diagramAt + 8} label="Tower" labelPos="below" accent={false} />
                  <Station x={320} y={80} r={10} at={diagramAt + 16} label="" />
                  <text x={320} y={118} textAnchor="middle" fill={C.accent} fontFamily={MONO} fontSize={20} fontWeight={700}>printer-01</text>
                  <Station x={410} y={46} r={8} at={diagramAt + 24} label="ap-02" labelPos="above" accent={false} />
                </svg>
              </div>
            )}
          </div>
        )}
      </AppWindow>
      <Cursor
        path={[
          {at: b0 + 16, x: 2150, y: 900},
          {at: CLICK_SEARCH, x: 700, y: 313},
          {at: CLICK_ROW, x: 520, y: 500},
          {at: CLICK_ROW + 30, x: 520, y: 500},
          {at: dur - 16, x: 600, y: 545},
        ]}
        clicks={[CLICK_SEARCH, CLICK_ROW]}
      />
      <Outcome text="Know what you have, where it is, and who owns it." at={diagramAt + 26} />
      <Captions sceneIdx={1} />
    </AbsoluteFill>
  );
};

// ---------- scene 3: tower -------------------------------------------------------

const SceneTower: React.FC = () => {
  const f = useCurrentFrame();
  const b0 = beat(2, 0);
  const b1 = beat(2, 1);
  const b2 = beat(2, 2);
  const alertAt = b2 + 130;
  const tower: Pt = [560, 560];
  const bastion: Pt = [1130, 560];
  const hq: Pt = [1590, 400];
  const tunnel: Pt[] = [tower, [820, 560], [1000, 500], bastion];
  const upLink: Pt[] = [bastion, [1400, 560], [1540, 470], hq];
  const hbPhase = (f - b0) % 38;
  const drawTunnel = ease(f, b1 + 12, b1 + 40);
  const tunnelDotT = ((f - b1 - 30) % 70) / 70;
  return (
    <AbsoluteFill>
      <Brand />
      <FeatureTag title="Tower · reach without open doors" at={b0} />
      <Map>
        {/* pain: office firewall, inbound blocked */}
        <SvgIn at={b0 + 2}>
          <g>
            <rect x={300} y={330} width={440} height={420} rx={26} fill="none" stroke={C.line} strokeWidth={3} strokeDasharray="10 10" />
            <text x={520} y={305} textAnchor="middle" fill={C.muted} fontFamily={FONT} fontWeight={600} fontSize={26}>Office network</text>
            {/* firewall wall */}
            <g opacity={1 - 0.4 * ease(f, b1 + 60, b1 + 80)}>
              {[0, 1, 2, 3, 4].map((i) => (
                <rect key={i} x={686} y={370 + i * 52} width={26} height={44} rx={5} fill="#3A2A33" stroke={C.red} strokeOpacity={0.55} strokeWidth={2} />
              ))}
              <g transform="translate(700,592)">
                <LockGlyph size={54} color={C.red} />
              </g>
              {/* inbound arrow blocked */}
              <line x1={880} y1={560} x2={760} y2={560} stroke={C.muted} strokeWidth={5} strokeLinecap="round" />
              <path d="M 768 548 L 744 560 L 768 572 Z" fill={C.muted} />
              <CrossMark x={742} y={560} r={20} at={b0 + 34} />
            </g>
          </g>
        </SvgIn>
        <text x={520} y={800} textAnchor="middle" fill={C.muted} fontFamily={FONT} fontWeight={600} fontSize={27} opacity={ease(f, b0 + 10, b0 + 24) * (1 - ease(f, b1 + 50, b1 + 70))}>
          “the office firewall blocks everything”
        </text>
        {/* tower + heartbeat */}
        {f >= b0 && hbPhase < 34 && (
          <circle cx={tower[0]} cy={tower[1]} r={16 + hbPhase * 1.7} fill="none" stroke={C.accent} strokeWidth={3} opacity={0.7 * (1 - hbPhase / 34)} />
        )}
        <Station x={tower[0]} y={tower[1]} label="Tower" sub="small agent" r={15} at={b1 + 4} />
        <Station x={bastion[0]} y={bastion[1]} label="Bastion" sub="public door" r={15} at={b1 + 8} accent={false} />
        <Station x={hq[0]} y={hq[1]} label="HQ" r={13} at={b1 + 14} accent={false} />
        <TransitLine pts={tunnel} from={b1 + 12} to={b1 + 40} width={5} />
        {f >= b1 + 30 && drawTunnel >= 1 && (
          <circle cx={polyAt(tunnel, tunnelDotT)[0]} cy={polyAt(tunnel, tunnelDotT)[1]} r={6} fill={C.accent} />
        )}
        <TransitLine pts={upLink} from={b1 + 24} to={b1 + 48} width={4} dim />
        {f >= b1 + 36 && (() => {
          const [hx, hy] = polyAt(tunnel, 0.995);
          const [px, py] = polyAt(tunnel, 0.88);
          const ang = Math.atan2(hy - py, hx - px);
          return (
            <g transform={`translate(${hx},${hy}) rotate(${(ang * 180) / Math.PI})`} opacity={ease(f, b1 + 36, b1 + 44)}>
              <path d="M -16 -11 L 8 0 L -16 11 Z" fill={C.accent} />
            </g>
          );
        })()}
        <text x={900} y={472} textAnchor="middle" fill={C.accent} fontFamily={FONT} fontWeight={700} fontSize={28} opacity={ease(f, b1 + 30, b1 + 44)}>
          Tower calls OUT
        </text>
        <text x={812} y={602} textAnchor="middle" fill={C.red} fontFamily={FONT} fontWeight={700} fontSize={26} opacity={ease(f, b0 + 34, b0 + 46) * (1 - 0.35 * ease(f, b1 + 60, b1 + 80))}>
          inbound blocked
        </text>
        <text x={820} y={790} textAnchor="middle" fill={C.muted} fontFamily={FONT} fontWeight={600} fontSize={27} opacity={ease(f, b1 + 74, b1 + 88)}>
          outbound reverse tunnel · nothing opens inbound
        </text>
      </Map>
      {/* HQ tower list mini-window + alert toast */}
      <AppWindow title="MIS HQ" subtitle="/ towers" width={520} height={480} right={70} top={196} at={b2 + 20}>
        <div style={{padding: '16px 26px'}}>
          {[
            {n: 'Head Office', s: 'green' as const, l: 'online'},
            {n: 'Branch A', s: 'green' as const, l: 'online'},
            {n: 'Branch B', s: f >= alertAt ? ('red' as const) : ('gray' as const), l: f >= alertAt ? 'down' : 'online'},
          ].map((r, i) => (
            <div key={r.n} style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '19px 4px', borderBottom: `1px solid ${C.line}`}}>
              <div style={{display: 'flex', alignItems: 'center', gap: 14, color: C.ink, fontFamily: FONT, fontWeight: 700, fontSize: 28}}>
                <div style={{width: 11, height: 11, borderRadius: 6, background: C.muted, opacity: 0.7}} />
                {r.n}
              </div>
              <StatusPill label={r.l} kind={r.s} />
            </div>
          ))}
          <div style={{color: C.muted, fontFamily: FONT, fontSize: 23, marginTop: 18, opacity: ease(f, b2 + 60, b2 + 74)}}>
            heartbeat every few seconds
          </div>
        </div>
        <Toast at={alertAt} title="Tower down · Branch B" body="No heartbeat for 30 s. Check the office." kind="red" left={14} bottom={12} />
      </AppWindow>
      <Captions sceneIdx={2} />
    </AbsoluteFill>
  );
};

// ---------- scene 4: outpost — unknown device ------------------------------------

const SceneOutpost: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const b0 = beat(3, 0);
  const b1 = beat(3, 1);
  const SCAN0 = b0 + 40;
  const sweep = ease(f, SCAN0, SCAN0 + 100);
  const UNKNOWN_AT = SCAN0 + 78;
  const CLICK_ROW = b1 + 40;
  const PICK_PLACE = b1 + 84;
  const PICK_OWNER = b1 + 118;
  const DONE = PICK_OWNER + 20;
  const known = ['laptop-sam', 'printer-01', 'nas-01', 'camera-door'];
  return (
    <AbsoluteFill>
      <Brand />
      <FeatureTag title="Outpost · network truth" at={b0} />
      {/* pain line */}
      <div style={{position: 'absolute', top: 116, left: 0, right: 0, textAlign: 'center', opacity: ease(f, b0 + 6, b0 + 20) * (1 - ease(f, SCAN0 + 40, SCAN0 + 56))}}>
        <div style={{color: C.amber, fontFamily: FONT, fontWeight: 700, fontSize: 36}}>“someone plugged in something nobody knows”</div>
      </div>
      <AppWindow title="MIS HQ" subtitle="/ inventory / branch a" width={1500} height={676} left={210} top={196} nav={NAV} active="Inventory" at={b0 + 10}>
        {/* scan sweep strip */}
        {f >= SCAN0 && sweep < 1 && (
          <div style={{position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: 4, pointerEvents: 'none'}}>
            <div
              style={{
                position: 'absolute', top: 0, bottom: 0, width: 150,
                left: -160 + sweep * 1420,
                background: 'linear-gradient(90deg, rgba(67,224,200,0) 0%, rgba(67,224,200,0.10) 62%, rgba(67,224,200,0.28) 100%)',
                borderRight: '2px solid rgba(67,224,200,0.7)',
              }}
            />
          </div>
        )}
        <div style={{display: 'flex', alignItems: 'center', gap: 18, padding: '22px 34px 14px'}}>
          <div style={{color: C.ink, fontFamily: FONT, fontWeight: 800, fontSize: 31}}>Branch A · devices</div>
          <div style={{marginLeft: 'auto', color: sweep >= 1 ? C.accent : C.amber, fontFamily: FONT, fontWeight: 700, fontSize: 25}}>
            {sweep >= 1 ? 'scan finished · 1 new found' : f >= SCAN0 ? 'Outpost scanning…' : 'Outpost ready'}
          </div>
        </div>
        <div style={{padding: '0 34px'}}>
          <div style={{display: 'grid', gridTemplateColumns: '1.2fr 1fr 1fr', borderBottom: `1px solid ${C.line}`, paddingBottom: 12}}>
            {['Device', 'Detected by', 'Status'].map((h) => (
              <div key={h} style={{color: C.muted, fontFamily: FONT, fontWeight: 700, fontSize: 22, letterSpacing: 1.6, textTransform: 'uppercase'}}>{h}</div>
            ))}
          </div>
          {known.map((d, i) => {
            const o = f >= SCAN0 + i * 9 ? 1 : 0;
            return (
              <div key={d} style={{display: 'grid', gridTemplateColumns: '1.2fr 1fr 1fr', alignItems: 'center', borderBottom: `1px solid ${C.line}`, padding: '14px 0', opacity: o}}>
                <div style={{display: 'flex', alignItems: 'center', gap: 13, color: C.ink, fontFamily: MONO, fontSize: 27}}>
                  <div style={{width: 10, height: 10, borderRadius: 6, background: C.accent, opacity: 0.85}} />
                  {d}
                </div>
                <div style={{color: C.muted, fontFamily: FONT, fontSize: 25}}>dhcp + arp</div>
                <div><StatusPill label="in inventory" kind="green" /></div>
              </div>
            );
          })}
          {/* unknown row */}
          {f >= UNKNOWN_AT && (() => {
            const s = spring({frame: f - UNKNOWN_AT, fps, config: {damping: 14, stiffness: 170}});
            const assigned = f >= DONE;
            return (
              <div
                style={{
                  display: 'grid', gridTemplateColumns: '1.2fr 1fr 1fr', alignItems: 'center',
                  borderBottom: `1px solid ${C.line}`, padding: '15px 0',
                  opacity: s, background: f >= CLICK_ROW && !assigned ? 'rgba(245,184,81,0.07)' : assigned ? 'rgba(67,224,200,0.06)' : 'rgba(245,184,81,0.05)',
                  borderLeft: `4px solid ${assigned ? C.accent : C.amber}`,
                }}
              >
                <div style={{display: 'flex', alignItems: 'center', gap: 13, color: C.ink, fontFamily: MONO, fontSize: 27}}>
                  <div style={{width: 10, height: 10, borderRadius: 6, background: assigned ? C.accent : C.amber}} />
                  unknown-switch
                </div>
                <div style={{color: C.muted, fontFamily: FONT, fontSize: 25}}>arp sweep</div>
                <div>
                  {assigned ? (
                    <StatusPill label="assigned · Branch A · Ravi" kind="green" />
                  ) : (
                    <StatusPill label="new · not in inventory" kind="amber" />
                  )}
                </div>
              </div>
            );
          })()}
        </div>
        {/* dropdown panel after row click */}
        {f >= CLICK_ROW + 10 && f < DONE + 6 && (
          <div
            style={{
              position: 'absolute', left: 640, top: 300, width: 400, background: '#1B2334',
              border: `1px solid ${C.line}`, borderRadius: 14, padding: '14px 0', boxShadow: '0 24px 70px rgba(0,0,0,0.6)', zIndex: 20,
              opacity: 1 - ease(f, DONE, DONE + 6),
            }}
          >
            <div style={{color: C.muted, fontFamily: FONT, fontWeight: 700, fontSize: 21, letterSpacing: 1.5, textTransform: 'uppercase', padding: '4px 24px 10px'}}>Add to inventory</div>
            {[
              {l: 'Place: Branch A', hot: f >= PICK_PLACE - 18 && f < PICK_PLACE + 8, doneAt: PICK_PLACE},
              {l: 'Owner: Ravi', hot: f >= PICK_OWNER - 18 && f < PICK_OWNER + 8, doneAt: PICK_OWNER},
            ].map((m) => (
              <div key={m.l} style={{position: 'relative'}}>
                <div
                  style={{
                    padding: '15px 24px', fontFamily: FONT, fontWeight: m.hot ? 700 : 500, fontSize: 27,
                    color: m.hot ? C.ink : f >= m.doneAt ? C.accent : C.muted,
                    background: m.hot ? 'rgba(67,224,200,0.14)' : 'transparent',
                  }}
                >
                  {f >= m.doneAt ? `✓ ${m.l}` : m.l}
                </div>
              </div>
            ))}
          </div>
        )}
        <Toast at={DONE + 10} title="Device assigned" body="unknown-switch → Branch A · owner Ravi" kind="green" left={40} bottom={16} />
      </AppWindow>
      <Cursor
        path={[
          {at: CLICK_ROW - 26, x: 2200, y: 940},
          {at: CLICK_ROW, x: 700, y: 672},
          {at: PICK_PLACE, x: 1240, y: 643},
          {at: PICK_OWNER, x: 1240, y: 705},
          {at: DONE + 24, x: 950, y: 690},
        ]}
        clicks={[CLICK_ROW, PICK_PLACE, PICK_OWNER]}
      />
      <Outcome text="Scans find what is there. You decide what belongs." at={DONE + 26} />
      <Captions sceneIdx={3} />
    </AbsoluteFill>
  );
};

// ---------- scene 5: vault --------------------------------------------------------

const SceneVault: React.FC = () => {
  const f = useCurrentFrame();
  const b0 = beat(4, 0);
  const b1 = beat(4, 1);
  const painEnd = b0 + 54;
  const CLICK_PROF = b1 + 30;
  const SIGNED_AT = CLICK_PROF + 26;
  const DRAG_AT = SIGNED_AT + 42;
  const QUEUE_AT = DRAG_AT + 34;
  const DONE_AT = QUEUE_AT + 52;
  const CLI_AT = DONE_AT + 16;
  const profiles = ['Head Office', 'Branch A', 'Branch B', 'nas-01 · console'];
  const files = [
    {n: 'quarterly-report.pdf', s: '4.2 MB', m: '2 h ago', pick: true},
    {n: 'configs/', s: '—', m: '1 d ago'},
    {n: 'site photos/', s: '88 MB', m: '3 d ago'},
    {n: 'notes.txt', s: '2 KB', m: '5 d ago'},
  ];
  const dragT = ease(f, DRAG_AT, QUEUE_AT);
  const dragPos = polyAt([[640, 150], [980, 330], [1259, 511]], dragT);
  const cliLine = useTyped('vault-cli cp nas-01:reports/quarterly-report.pdf ./', CLI_AT + 6, 18);
  return (
    <AbsoluteFill>
      <Brand />
      <FeatureTag title="Vault + vault-cli · your own key" at={b0} />
      {/* pain: shared credential in a chat */}
      <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', opacity: 1 - ease(f, painEnd, painEnd + 14)}}>
        <div style={{background: '#22304A', borderRadius: '22px 22px 22px 6px', padding: '26px 36px', maxWidth: 860, marginTop: -150, boxShadow: '0 18px 50px rgba(0,0,0,0.5)', opacity: ease(f, b0 + 6, b0 + 20)}}>
          <div style={{color: C.muted, fontFamily: FONT, fontWeight: 600, fontSize: 22, marginBottom: 8}}>team chat · #office-wifi</div>
          <div style={{color: C.ink, fontFamily: FONT, fontWeight: 700, fontSize: 34, lineHeight: 1.35}}>
            “here's the shared vault login — don't lose it again”
          </div>
          <div style={{color: C.amber, fontFamily: FONT, fontWeight: 600, fontSize: 24, marginTop: 12}}>forwarded to 3 groups · nobody knows who changed it</div>
        </div>
        <Map>
          <CrossMark x={960} y={400} r={185} at={b0 + 34} color={C.red} />
        </Map>
      </AbsoluteFill>
      {/* Vault desktop window */}
      <AppWindow title="Vault" subtitle="desktop · profiles" width={1620} height={660} left={150} top={200} at={painEnd + 6}>
        {/* profile list */}
        <div style={{position: 'absolute', left: 0, top: 0, bottom: 0, width: 420, borderRight: `1px solid ${C.line}`, padding: '22px 0 132px', overflow: 'hidden'}}>
          <div style={{color: C.muted, fontFamily: FONT, fontWeight: 700, fontSize: 21, letterSpacing: 1.6, textTransform: 'uppercase', padding: '2px 26px 14px'}}>SSH profiles</div>
          {profiles.map((p, i) => {
            const sel = i === 1 && f >= CLICK_PROF;
            return (
              <div
                key={p}
                style={{
                  display: 'flex', alignItems: 'center', gap: 14, margin: '3px 16px', padding: '16px 20px', borderRadius: 12,
                  background: sel ? C.accentDim : 'transparent', border: `1px solid ${sel ? 'rgba(67,224,200,0.5)' : 'transparent'}`,
                }}
              >
                <div style={{width: 11, height: 11, borderRadius: 6, flexShrink: 0, background: sel ? C.accent : C.line}} />
                <div style={{color: sel ? C.ink : C.muted, fontFamily: FONT, fontWeight: sel ? 700 : 500, fontSize: 26, whiteSpace: 'nowrap', overflow: 'hidden'}}>{p}</div>
              </div>
            );
          })}
          {f >= SIGNED_AT && (
            <div style={{display: 'flex', alignItems: 'center', gap: 14, padding: '24px 26px 0', opacity: ease(f, SIGNED_AT, SIGNED_AT + 14)}}>
              <KeyGlyph size={44} />
              <div style={{color: C.accent, fontFamily: FONT, fontWeight: 700, fontSize: 25, lineHeight: 1.3}}>Signed in with<br />your SSH key</div>
            </div>
          )}
        </div>
        {/* files browser */}
        <div style={{position: 'absolute', left: 420, right: 0, top: 0, bottom: 178, padding: '22px 32px 0', overflow: 'hidden', opacity: ease(f, SIGNED_AT + 16, SIGNED_AT + 30)}}>
          <div style={{display: 'flex', alignItems: 'center', gap: 14, marginBottom: 16}}>
            <div style={{color: C.ink, fontFamily: MONO, fontSize: 27}}>nas-01&nbsp;/&nbsp;reports</div>
            <div style={{marginLeft: 'auto'}}><StatusPill label="connected" kind="green" /></div>
          </div>
          <div style={{display: 'grid', gridTemplateColumns: '1fr 160px 200px', borderBottom: `1px solid ${C.line}`, paddingBottom: 10}}>
            {['Name', 'Size', 'Modified'].map((h) => (
              <div key={h} style={{color: C.muted, fontFamily: FONT, fontWeight: 700, fontSize: 21, letterSpacing: 1.5, textTransform: 'uppercase'}}>{h}</div>
            ))}
          </div>
          {files.map((fl, i) => {
            const dragging = fl.pick && f >= DRAG_AT && f < QUEUE_AT;
            return (
              <div key={fl.n} style={{display: 'grid', gridTemplateColumns: '1fr 160px 200px', alignItems: 'center', borderBottom: `1px solid ${C.line}`, padding: '13px 0', opacity: dragging ? 0.25 : 1}}>
                <div style={{display: 'flex', alignItems: 'center', gap: 13, color: C.ink, fontFamily: fl.pick ? MONO : FONT, fontSize: 26, minWidth: 0, overflow: 'hidden', whiteSpace: 'nowrap'}}>
                  <div style={{width: 22, height: 18, flexShrink: 0, borderRadius: fl.n.endsWith('/') ? '3px 6px 3px 3px' : 4, background: fl.n.endsWith('/') ? C.amber : C.line, border: `1.6px solid ${fl.n.endsWith('/') ? C.amber : C.muted}`, opacity: 0.9}} />
                  {fl.n}
                </div>
                <div style={{color: C.muted, fontFamily: FONT, fontSize: 24}}>{fl.s}</div>
                <div style={{color: C.muted, fontFamily: FONT, fontSize: 24}}>{fl.m}</div>
              </div>
            );
          })}
        </div>
        {/* copy queue */}
        <div
          style={{
            position: 'absolute', left: 930, right: 32, bottom: 22, height: 130, borderRadius: 14,
            background: '#0D1119', border: `2px dashed ${f >= QUEUE_AT ? (f >= DONE_AT ? C.accent : C.blue) : C.line}`,
            padding: '14px 22px', display: 'flex', alignItems: 'center', gap: 16,
            opacity: f >= SIGNED_AT + 20 ? 1 : 0,
          }}
        >
          {f < QUEUE_AT ? (
            <div style={{color: C.muted, fontFamily: FONT, fontSize: 24}}>Drop files here to copy</div>
          ) : (
            <>
              <div style={{width: 26, height: 21, borderRadius: 4, background: C.line, border: `1.6px solid ${C.muted}`, flexShrink: 0}} />
              <div style={{flex: 1, minWidth: 0}}>
                <div style={{color: C.ink, fontFamily: MONO, fontSize: 23, marginBottom: 8, whiteSpace: 'nowrap', overflow: 'hidden'}}>quarterly-report.pdf</div>
                <div style={{height: 12, borderRadius: 6, background: C.panel2, overflow: 'hidden'}}>
                  <div style={{height: '100%', width: `${Math.min(100, ease(f, QUEUE_AT, DONE_AT) * 100)}%`, background: f >= DONE_AT ? C.accent : C.blue, borderRadius: 6}} />
                </div>
              </div>
              <div style={{color: f >= DONE_AT ? C.accent : C.muted, fontFamily: FONT, fontWeight: 700, fontSize: 24, whiteSpace: 'nowrap'}}>
                {f >= DONE_AT ? '✓ 4.2 MB' : `${Math.round(ease(f, QUEUE_AT, DONE_AT) * 100)}%`}
              </div>
            </>
          )}
        </div>
        {/* vault-cli terminal, bottom strip of the files column */}
        <div
          style={{
            position: 'absolute', left: 452, right: 720, bottom: 22, height: 130, borderRadius: 12,
            background: '#0D1119', border: `1px solid ${C.line}`, padding: '14px 20px', overflow: 'hidden',
            opacity: f >= CLI_AT - 8 ? ease(f, CLI_AT - 8, CLI_AT + 4) : 0,
          }}
        >
          <div style={{fontFamily: MONO, fontSize: 21, lineHeight: 1.5, color: C.ink, wordBreak: 'break-all'}}>
            <span style={{color: C.accent}}>$</span> {cliLine}
          </div>
          {f >= CLI_AT + 44 && (
            <div style={{color: C.accent, fontFamily: MONO, fontSize: 21, marginTop: 4, opacity: ease(f, CLI_AT + 44, CLI_AT + 54)}}>
              quarterly-report.pdf 100% ✓
            </div>
          )}
        </div>
        {/* flying file icon during drag */}
        {f >= DRAG_AT && f < QUEUE_AT && (
          <div style={{position: 'absolute', left: dragPos[0], top: dragPos[1], zIndex: 20, transform: 'translate(-50%,-50%)'}}>
            <div style={{display: 'flex', alignItems: 'center', gap: 10, background: '#1B2334', border: `1.6px solid ${C.blue}`, borderRadius: 10, padding: '9px 16px'}}>
              <div style={{width: 22, height: 18, borderRadius: 4, background: C.line, border: `1.6px solid ${C.muted}`}} />
              <div style={{color: C.ink, fontFamily: MONO, fontSize: 22}}>quarterly-report.pdf</div>
            </div>
          </div>
        )}
      </AppWindow>
      <Cursor
        path={[
          {at: painEnd + 18, x: 2200, y: 940},
          {at: CLICK_PROF, x: 360, y: 400},
          {at: DRAG_AT, x: 700, y: 418},
          {at: QUEUE_AT, x: 1409, y: 773},
          {at: QUEUE_AT + 20, x: 1409, y: 773},
        ]}
        clicks={[CLICK_PROF, DRAG_AT]}
      />
      <Outcome text="No shared passwords. Your own key, every session, on the record." at={Math.max(DONE_AT + 30, b1 + 4)} />
      <Captions sceneIdx={4} />
    </AbsoluteFill>
  );
};

// ---------- scene 6: VPC — three beats -------------------------------------------

const ISLANDS = [
  {id: 'sam', name: 'Sam · home', device: 'laptop-sam', x: 430, y: 620},
  {id: 'a', name: 'Branch A', device: 'nas-01', x: 990, y: 400},
  {id: 'b', name: 'Branch B', device: 'printer-01', x: 1500, y: 660},
];

const VpcIsland: React.FC<{x: number; y: number; name: string; device: string; at: number; r?: number}> = ({x, y, name, device, at, r = 118}) => (
  <SvgIn at={at}>
    <g>
      <circle cx={x} cy={y} r={r} fill="rgba(24,32,49,0.85)" stroke={C.line} strokeWidth={3} strokeDasharray="9 9" />
      <text x={x} y={y - 16} textAnchor="middle" fill={C.ink} fontFamily={FONT} fontWeight={800} fontSize={27}>{name}</text>
      <text x={x} y={y + 24} textAnchor="middle" fill={C.muted} fontFamily={MONO} fontSize={24}>{device}</text>
      <text x={x} y={y + 62} textAnchor="middle" fill={C.muted} fontFamily={FONT} fontWeight={500} fontSize={21}>its own network</text>
    </g>
  </SvgIn>
);

const SceneVpc: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  // beats keyed on narration sentences 0..6
  const A0 = beat(5, 0);
  const A2 = beat(5, 2);
  const B0 = beat(5, 3);
  const C0 = beat(5, 5);
  const C1 = beat(5, 6);
  const outA = 1 - ease(f, B0 - 10, B0 + 4); // beat-a fade-out
  const inC = ease(f, C0 - 14, C0 + 2); // beat-c fade-in
  // --- beat b state machine (must all land before beat-c fade at C0-14)
  const JOIN_CLICK = B0 + 12;
  const CONNECTED_AT = JOIN_CLICK + 40;
  const NAME_AT = CONNECTED_AT + 10;
  const PING_TYPE = B0 + 88;
  const R1 = PING_TYPE + 40;
  const R2 = R1 + 14;
  const R3 = R2 + 14;
  const pingCmd = useTyped('ping nas-01.beta.vpc.mis', PING_TYPE, 22);
  const statusPhase = f < JOIN_CLICK ? 'not joined' : f < CONNECTED_AT ? 'connecting…' : 'connected';
  // --- beat c (hub centre, islands at 700/440, 1220/440, 960/670)
  const HUB: Pt = [960, 570];
  const zoom = ease(f, C0 + 4, C0 + 46);
  const mailFrom: Pt[] = [[745, 375], [960, 320], [1175, 375]];
  const fileFrom: Pt[] = [[1190, 505], [1120, 590], [1045, 640]];
  const MAIL_AT = C0 + 56;
  const FILE_AT = C0 + 130;
  const mailT = ease(f, MAIL_AT, MAIL_AT + 46);
  const fileT = ease(f, FILE_AT, FILE_AT + 46);
  const mailPos = polyAt(mailFrom, mailT);
  const filePos = polyAt(fileFrom, fileT);
  const footAt = C1 + 30;
  return (
    <AbsoluteFill>
      <Brand />
      <FeatureTag title="MIS VPC · one network" at={A0} />
      {/* ============ beat a: islands, nothing reaches ============ */}
      <div style={{position: 'absolute', inset: 0, opacity: outA, zIndex: outA > 0.02 ? 10 : 0}}>
        <Map>
          {ISLANDS.map((s, i) => (
            <VpcIsland key={s.id} x={s.x} y={s.y} name={s.name} device={s.device} at={A0 + i * 10} />
          ))}
          {/* crossed-out links (trimmed to circle edges so they never cross labels) */}
          {([[0, 1], [1, 2], [0, 2]] as [number, number][]).map(([p, q], i) => {
            const a = ISLANDS[p];
            const b = ISLANDS[q];
            const dx = b.x - a.x, dy = b.y - a.y;
            const L = Math.hypot(dx, dy);
            const pad = 124;
            const x1 = a.x + (dx / L) * pad, y1 = a.y + (dy / L) * pad;
            const x2 = b.x - (dx / L) * pad, y2 = b.y - (dy / L) * pad;
            return (
              <g key={i}>
                <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={C.line} strokeWidth={4} strokeDasharray="10 12" />
                <CrossMark x={(x1 + x2) / 2} y={(y1 + y2) / 2} r={16} at={A2 + 8 + i * 8} />
              </g>
            );
          })}
          {/* failed ping bubble */}
          {f >= A2 + 8 && (() => {
            const s = spring({frame: f - A2 - 8, fps, config: {damping: 15, stiffness: 160}});
            return (
              <g transform={`translate(700,790) scale(${s})`} opacity={s}>
                <rect x={-250} y={-40} width={500} height={80} rx={14} fill="#1B2334" stroke={C.red} strokeWidth={2} />
                <text textAnchor="middle" y={-8} fill={C.muted} fontFamily={MONO} fontSize={23}>$ ping nas-01</text>
                <text textAnchor="middle" y={22} fill={C.red} fontFamily={MONO} fontSize={23}>request timed out</text>
              </g>
            );
          })()}
          <text x={960} y={242} textAnchor="middle" fill={C.amber} fontFamily={FONT} fontWeight={700} fontSize={34} opacity={ease(f, A2 + 4, A2 + 16)}>
            Different places. Different networks. Nothing reaches anything.
          </text>
        </Map>
      </div>
      {/* ============ beat b: join VPC + ping ============ */}
      {f >= B0 - 6 && (
        <div style={{position: 'absolute', inset: 0, opacity: ease(f, B0 - 6, B0 + 10) * (1 - inC), zIndex: inC < 0.98 ? 10 : 0}}>
          <AppWindow title="Vault" subtitle="desktop · networks" width={860} height={620} left={120} top={190} at={B0 - 2}>
            <div style={{padding: '24px 34px'}}>
              <div style={{color: C.muted, fontFamily: FONT, fontWeight: 700, fontSize: 22, letterSpacing: 1.6, textTransform: 'uppercase', marginBottom: 18}}>Private networks (VPC)</div>
              {/* VPC row */}
              <div style={{display: 'flex', alignItems: 'center', gap: 18, background: C.panel2, border: `1px solid ${f >= CONNECTED_AT ? 'rgba(67,224,200,0.5)' : C.line}`, borderRadius: 14, padding: '20px 26px'}}>
                <div style={{width: 13, height: 13, borderRadius: 7, background: f >= CONNECTED_AT ? C.accent : f >= JOIN_CLICK ? C.amber : C.line}} />
                <div style={{color: C.ink, fontFamily: MONO, fontWeight: 600, fontSize: 32, flex: 1}}>beta</div>
                <div style={{color: f >= CONNECTED_AT ? C.accent : C.muted, fontFamily: FONT, fontWeight: 700, fontSize: 25, marginRight: 8}}>
                  {statusPhase}
                </div>
                <div
                  style={{
                    background: f >= CONNECTED_AT ? 'transparent' : C.accent, color: f >= CONNECTED_AT ? C.muted : '#06251F',
                    border: f >= CONNECTED_AT ? `1px solid ${C.line}` : 'none', borderRadius: 10, padding: '10px 26px',
                    fontFamily: FONT, fontWeight: 800, fontSize: 26,
                    transform: `scale(${1 - 0.08 * Math.max(0, 1 - Math.abs(f - JOIN_CLICK - 4) / 5)})`,
                  }}
                >
                  {f >= CONNECTED_AT ? 'Joined' : f >= JOIN_CLICK ? 'Joining…' : 'Join'}
                </div>
              </div>
              {/* members with name chips */}
              <div style={{marginTop: 26, display: 'flex', flexDirection: 'column', gap: 14}}>
                {ISLANDS.map((s, i) => (
                  <div key={s.id} style={{display: 'flex', alignItems: 'center', gap: 16, opacity: f >= NAME_AT + i * 12 ? 1 : 0.18}}>
                    <div style={{color: C.ink, fontFamily: FONT, fontWeight: 600, fontSize: 26, width: 170}}>{s.name}</div>
                    <div
                      style={{
                        fontFamily: MONO, fontSize: 25, borderRadius: 999, padding: '9px 22px',
                        color: f >= NAME_AT + i * 12 ? C.accent : C.muted,
                        background: f >= NAME_AT + i * 12 ? C.accentDim : 'transparent',
                        border: `1px solid ${f >= NAME_AT + i * 12 ? 'rgba(67,224,200,0.5)' : C.line}`,
                      }}
                    >
                      {s.device}.beta.vpc.mis
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </AppWindow>
          {/* terminal */}
          <AppWindow title="Terminal" width={810} height={430} left={1040} top={330} dark at={B0 + 8}>
            <div style={{padding: '26px 30px', fontFamily: MONO, fontSize: 28, lineHeight: 1.62, color: C.ink}}>
              <div>
                <span style={{color: C.accent}}>$</span> {pingCmd}
                {f >= PING_TYPE && f < PING_TYPE + 30 && <span style={{background: C.accent, opacity: 0.9}}>&nbsp;</span>}
              </div>
              {[R1, R2, R3].map((rAt, i) => (
                <div key={i} style={{opacity: f >= rAt ? 1 : 0, color: '#C9D4E4'}}>
                  reply from <span style={{color: C.accent}}>nas-01.beta.vpc.mis</span>&nbsp;&nbsp;time=<span style={{color: C.accent}}>{[18, 15, 21][i]} ms</span>
                </div>
              ))}
            </div>
          </AppWindow>
          <Cursor
            path={[
              {at: B0 + 10, x: 2200, y: 940},
              {at: JOIN_CLICK, x: 852, y: 350},
              {at: PING_TYPE - 8, x: 1700, y: 690},
            ]}
            clicks={[JOIN_CLICK]}
          />
        </div>
      )}
      {/* ============ beat c: zoom out — one shared network ============ */}
      {f >= C0 - 8 && (
        <div style={{position: 'absolute', inset: 0, opacity: inC, zIndex: 10}}>
          <Map>
            {/* the VPC circle (zoom-out reveal); hub in the middle, 3 islands around it */}
            <g transform={`translate(960,530) scale(${1.22 - 0.22 * zoom})`} opacity={zoom}>
              <g transform="translate(-960,-530)">
                <circle cx={960} cy={530} r={400} fill="rgba(67,224,200,0.04)" stroke={C.accent} strokeWidth={4} strokeOpacity={0.6} />
                <text x={960} y={240} textAnchor="middle" fill={C.accent} fontFamily={FONT} fontWeight={800} fontSize={30} letterSpacing={3}>MIS VPC · beta</text>
                {/* hub + links */}
                {[[700, 440], [1220, 440], [960, 670]].map(([x, y], i) => (
                  <TransitLine key={i} pts={[HUB, [x, y]]} from={C0 + 10 + i * 10} to={C0 + 30 + i * 10} width={4} dim />
                ))}
                <g transform={`translate(${HUB[0]},${HUB[1]})`}>
                  <circle r={46} fill={C.panel2} stroke={C.accent} strokeWidth={4} />
                  <text textAnchor="middle" y={-2} fill={C.ink} fontFamily={FONT} fontWeight={800} fontSize={27}>HQ</text>
                  <text textAnchor="middle" y={26} fill={C.muted} fontFamily={FONT} fontWeight={500} fontSize={19}>hub</text>
                </g>
                {[
                  {x: 700, y: 440, name: 'Sam · home', device: 'laptop-sam', at: C0 + 2},
                  {x: 1220, y: 440, name: 'Branch A', device: 'nas-01', at: C0 + 10},
                  {x: 960, y: 670, name: 'Branch B', device: 'printer-01', at: C0 + 18},
                ].map((s) => (
                  <SvgIn key={s.device} at={s.at}>
                    <g>
                      <circle cx={s.x} cy={s.y} r={95} fill="rgba(24,32,49,0.9)" stroke={C.line} strokeWidth={3} strokeDasharray="9 9" />
                      <text x={s.x} y={s.y - 12} textAnchor="middle" fill={C.ink} fontFamily={FONT} fontWeight={800} fontSize={26}>{s.name}</text>
                      <text x={s.x} y={s.y + 26} textAnchor="middle" fill={C.muted} fontFamily={MONO} fontSize={23}>{s.device}</text>
                    </g>
                  </SvgIn>
                ))}
                {/* travelling mail envelope: Sam -> Branch A, over the hub */}
                {f >= MAIL_AT && f <= MAIL_AT + 60 && (
                  <g transform={`translate(${mailPos[0]},${mailPos[1]})`}>
                    <rect x={-19} y={-13} width={38} height={26} rx={4} fill="none" stroke={C.blue} strokeWidth={3} />
                    <path d="M -19 -13 L 0 3 L 19 -13" fill="none" stroke={C.blue} strokeWidth={3} />
                  </g>
                )}
                {f > MAIL_AT + 46 && (() => {
                  const s2 = spring({frame: f - MAIL_AT - 46, fps, config: {damping: 12, stiffness: 200}});
                  return (
                    <g transform={`translate(1125,352) scale(${s2})`}>
                      <rect x={-62} y={-21} width={124} height={42} rx={11} fill={C.blue} />
                      <text textAnchor="middle" y={8} fill="#08182F" fontFamily={FONT} fontWeight={800} fontSize={23}>new mail</text>
                    </g>
                  );
                })()}
                {/* travelling folder: Branch A -> Branch B, right of the hub */}
                {f >= FILE_AT && f <= FILE_AT + 60 && (
                  <g transform={`translate(${filePos[0]},${filePos[1]})`}>
                    <path d="M -18 -12 H -4 L 2 -6 H 18 V 14 H -18 Z" fill="none" stroke={C.amber} strokeWidth={3} strokeLinejoin="round" />
                  </g>
                )}
                {f > FILE_AT + 46 && (() => {
                  const s2 = spring({frame: f - FILE_AT - 46, fps, config: {damping: 12, stiffness: 200}});
                  return (
                    <g transform={`translate(1075,600) scale(${s2})`}>
                      <rect x={-64} y={-21} width={128} height={42} rx={11} fill={C.amber} />
                      <text textAnchor="middle" y={8} fill="#2B1E05" fontFamily={FONT} fontWeight={800} fontSize={23}>file saved</text>
                    </g>
                  );
                })()}
                {/* like-a-LAN labels */}
                {['files', 'mail', 'printers'].map((w2, i) => (
                  <SvgIn key={w2} at={C0 + 84 + i * 12}>
                    <text x={800 + i * 160} y={780} textAnchor="middle" fill={C.muted} fontFamily={FONT} fontWeight={600} fontSize={25}>
                      · {w2} ·
                    </text>
                  </SvgIn>
                ))}
              </g>
            </g>
          </Map>
          {/* strict-network footnote chip */}
          {f >= footAt && (
            <div style={{position: 'absolute', left: 0, right: 0, bottom: 190, display: 'flex', justifyContent: 'center'}}>
              <div
                style={{
                  background: 'rgba(18,23,34,0.92)', border: `1px solid ${C.line}`, borderRadius: 999,
                  padding: '12px 28px', color: C.muted, fontFamily: FONT, fontWeight: 600, fontSize: 25,
                  opacity: ease(f, footAt, footAt + 12), display: 'flex', gap: 14, alignItems: 'center',
                }}
              >
                <span style={{color: C.accent, fontWeight: 800}}>strict networks OK</span>
                UDP → WebSocket → SSH on 443, picked automatically
              </div>
            </div>
          )}
          <Outcome text="Like one office network, wherever people are." at={C0 + 96} />
        </div>
      )}
      <Captions sceneIdx={5} />
    </AbsoluteFill>
  );
};

// ---------- scene 7: safe by design ---------------------------------------------

const SAFE_ROWS = [
  {r: 'Outbound only', p: 'no open doors'},
  {r: 'Your own SSH key', p: 'no shared access'},
  {r: 'Signed requests', p: 'nothing anonymous'},
  {r: 'Full audit trail', p: 'everything on record'},
  {r: 'Scans + drift signal', p: 'no mystery devices'},
];

const SceneSafe: React.FC = () => {
  const f = useCurrentFrame();
  const b0 = beat(6, 0);
  const sent = sentOf(6)[0];
  const span = (sent.endSec - sent.startSec) * FPS;
  return (
    <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center'}}>
      <Brand />
      <Rise at={b0}>
        <div style={{textAlign: 'center', marginBottom: 46}}>
          <Eyebrow>Safe by design</Eyebrow>
          <H1 size={66}>Each rule kills one pain</H1>
        </div>
      </Rise>
      <div style={{width: 1240}}>
        {SAFE_ROWS.map((row, i) => {
          const at = b0 + 10 + Math.round((span / 6) * i) + 8;
          return (
            <Rise key={row.r} at={at}>
              <div style={{display: 'flex', alignItems: 'center', gap: 26, padding: '19px 10px', borderBottom: `1px solid ${C.line}`}}>
                <svg width={44} height={44} viewBox="0 0 44 44">
                  <circle cx={22} cy={22} r={19} fill={C.accentDim} stroke={C.accent} strokeWidth={3} />
                  <path d="M 13 23 L 19.5 29.5 L 31 16" fill="none" stroke={C.accent} strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <div style={{color: C.ink, fontFamily: FONT, fontWeight: 800, fontSize: 37, width: 470}}>{row.r}</div>
                <div style={{color: C.accent, fontFamily: FONT, fontWeight: 600, fontSize: 33, opacity: 0.92}}>— {row.p}</div>
              </div>
            </Rise>
          );
        })}
      </div>
      <Captions sceneIdx={6} />
    </AbsoluteFill>
  );
};

// ---------- scene 8: how it grew ---------------------------------------------------

const SceneGrew: React.FC = () => {
  const f = useCurrentFrame();
  const b0 = beat(7, 0);
  const sent = sentOf(7)[0];
  const span = (sent.endSec - sent.startSec) * FPS;
  const stops = [
    {date: 'Oct', label: 'HQ panel + Towers', top: true},
    {date: 'Nov', label: 'MIS VPC', top: false},
    {date: '1 Dec', label: 'Vault Files', top: true},
    {date: 'mid-Dec', label: 'Networks panel', top: false},
  ];
  const y = 560;
  const lineT = ease(f, b0 + 6, b0 + 6 + span * 0.85);
  return (
    <AbsoluteFill>
      <Brand />
      <div style={{position: 'absolute', top: 150, left: 0, right: 0, textAlign: 'center'}}>
        <Rise at={b0}>
          <Eyebrow>How it grew</Eyebrow>
        </Rise>
      </div>
      <Map>
        <TransitLine pts={[[220, y], [1700, y]]} from={b0 + 6} to={b0 + 6 + span * 0.85} width={6} dim />
        {stops.map((s, i) => {
          const t = (i + 0.35) / (stops.length - 0.3);
          const x = 220 + t * 1480;
          const at = b0 + 10 + Math.round(span * 0.85 * t);
          return (
            <SvgIn key={s.date} at={at}>
              <g>
                <circle cx={x} cy={y} r={13} fill={C.bg} stroke={C.accent} strokeWidth={5} />
                <text x={x} y={s.top ? y - 66 : y + 92} textAnchor="middle" fill={C.accent} fontFamily={FONT} fontWeight={800} fontSize={30}>{s.date}</text>
                <text x={x} y={s.top ? y - 108 : y + 134} textAnchor="middle" fill={C.muted} fontFamily={FONT} fontWeight={600} fontSize={24}>{s.label}</text>
              </g>
            </SvgIn>
          );
        })}
        {lineT >= 1 && <Pulse pts={[[220, y], [1700, y]]} from={b0 + 30} period={140} size={9} />}
      </Map>
      <Captions sceneIdx={7} />
    </AbsoluteFill>
  );
};

// ---------- scene 9: close -----------------------------------------------------------

const SceneClose: React.FC = () => {
  const f = useCurrentFrame();
  const b0 = beat(8, 0);
  const b1 = beat(8, 1);
  return (
    <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center'}}>
      <div style={{textAlign: 'center'}}>
        <Rise at={b0}>
          <div style={{color: C.ink, fontFamily: FONT, fontWeight: 900, fontSize: 150, letterSpacing: 16}}>MIS</div>
        </Rise>
        <Rise at={b0 + 10} style={{marginTop: 10}}>
          <div style={{color: C.muted, fontFamily: FONT, fontWeight: 600, fontSize: 42, letterSpacing: 3}}>
            Management Information System
          </div>
        </Rise>
        <div style={{margin: '36px auto 0', width: 160, height: 5, borderRadius: 3, background: C.accent, opacity: ease(f, b0 + 14, b0 + 26)}} />
        <Rise at={b1} style={{marginTop: 64}}>
          <div
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 18, background: C.panel,
              border: `1px solid ${C.line}`, borderRadius: 16, padding: '20px 36px',
              color: C.accent, fontFamily: FONT, fontWeight: 700, fontSize: 36, letterSpacing: 1.5,
            }}
          >
            <svg width={34} height={34} viewBox="0 0 24 24" fill="none" stroke={C.accent} strokeWidth={2.4} strokeLinecap="round" aria-hidden>
              <circle cx="12" cy="12" r="9" />
              <path d="M3 12h18" />
              <path d="M12 3a14 14 0 0 1 0 18a14 14 0 0 1 0-18" />
            </svg>
            One place to see and reach every device.
          </div>
        </Rise>
      </div>
      <Captions sceneIdx={8} />
    </AbsoluteFill>
  );
};

// ---------- wiring --------------------------------------------------------------------

const SCENE_COMPONENTS: Record<string, React.FC> = {
  hook: SceneHook,
  hq: SceneHq,
  tower: SceneTower,
  outpost: SceneOutpost,
  vault: SceneVault,
  vpc: SceneVpc,
  safe: SceneSafe,
  grew: SceneGrew,
  close: SceneClose,
};

const Fade: React.FC<{dur: number; first: boolean; last: boolean; children: React.ReactNode}> = ({
  dur, first, last, children,
}) => {
  const f = useCurrentFrame();
  const fin = first ? 1 : ease(f, 0, FADE);
  const fout = last ? 1 : 1 - ease(f, dur - FADE, dur);
  return <AbsoluteFill style={{opacity: Math.min(fin, fout)}}>{children}</AbsoluteFill>;
};

export const MisPromoV21: React.FC = () => (
  <AbsoluteFill style={{background: C.bg}}>
    <Glow />
    {scenes.map((s, i) => {
      const Comp = SCENE_COMPONENTS[s.id];
      return (
        <Sequence key={s.id} from={STARTS[i]} durationInFrames={SCENE_FRAMES[i]} name={s.id}>
          <Fade dur={SCENE_FRAMES[i]} first={i === 0} last={i === scenes.length - 1}>
            <Comp />
          </Fade>
          <Audio src={staticFile(`audio/mis-promo/v2/${s.id}.wav`)} />
        </Sequence>
      );
    })}
  </AbsoluteFill>
);

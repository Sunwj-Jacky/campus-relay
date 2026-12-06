"use client";

import { useMemo, useRef, useState } from "react";
import { motion, useInView } from "motion/react";
import {
  ZONES, TASKS, project, getLocation, type Zone,
} from "@/lib/campus";
import GEO from "@/lib/campus-geo.json";
import {
  buildingColor, zoneColor, GREEN_FILL, GREEN_STROKE,
  PITCH_FILL, PITCH_STROKE, WATER_FILL, WATER_STROKE,
} from "@/lib/map-colors";

/* ============================================================
   CampusMap —— 人大中关村校区矢量地图
   建筑轮廓 / 道路 / 绿地来自 OpenStreetMap（ODbL）
   地点坐标来自数据库 ruc_campus.Location
   两者使用同一套等距投影，严格对齐
   ============================================================ */

interface Props {
  pickupId?: number;
  deliveryId?: number;
  showRoute?: boolean;
  showBubbles?: boolean;
  compact?: boolean;
  interactive?: boolean;
  onBubbleClick?: (zoneKey: string) => void;
  /** 外部高亮的片区（与列表 hover 联动） */
  highlightZone?: string | null;
  className?: string;
}

const W = 1000;
const H = 700;
const GATE_IDS = [59, 60, 61];

/** 图例项：建筑功能分类 */
const LEGEND = [
  { key: "edu", label: "教学科研" },
  { key: "dorm", label: "宿舍公寓" },
  { key: "food", label: "餐饮" },
  { key: "commercial", label: "商业办公" },
  { key: "sport", label: "体育场馆" },
  { key: "med", label: "医疗" },
].map((it) => ({ ...buildingColor(it.key), label: it.label }));

export function CampusMap({
  pickupId, deliveryId, showRoute = false, showBubbles = false,
  compact = false, interactive = false, onBubbleClick, highlightZone, className = "",
}: Props) {
  const [hovered, setHovered] = useState<number | null>(null);
  const [activeZone, setActiveZone] = useState<string | null>(null);
  const ref = useRef<SVGSVGElement>(null);
  const inView = useInView(ref, { once: true, margin: "-60px" });

  const p = useMemo(() => {
    const pk = pickupId ? getLocation(pickupId) : undefined;
    const dl = deliveryId ? getLocation(deliveryId) : undefined;
    return {
      pickup: pk ? project(pk.lon, pk.lat, W, H) : null,
      delivery: dl ? project(dl.lon, dl.lat, W, H) : null,
    };
  }, [pickupId, deliveryId]);

  const zoneCounts = useMemo(() => {
    const c: Record<string, number> = {};
    for (const t of TASKS) {
      if (t.status === "COMPLETED") continue;
      c[t.zone] = (c[t.zone] || 0) + 1;
    }
    return c;
  }, []);

  const routePath = useMemo(() => {
    if (!p.pickup || !p.delivery) return null;
    const mx = (p.pickup.x + p.delivery.x) / 2;
    const my = (p.pickup.y + p.delivery.y) / 2;
    const dx = p.delivery.x - p.pickup.x;
    const dy = p.delivery.y - p.pickup.y;
    const len = Math.hypot(dx, dy) || 1;
    const off = Math.min(110, len * 0.2);
    const cx = mx - (dy / len) * off;
    const cy = my + (dx / len) * off;
    return `M ${p.pickup.x.toFixed(1)} ${p.pickup.y.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${p.delivery.x.toFixed(1)} ${p.delivery.y.toFixed(1)}`;
  }, [p]);

  const gatePts = useMemo(
    () =>
      GATE_IDS.map((id) => {
        const l = getLocation(id)!;
        const q = project(l.lon, l.lat, W, H);
        return { name: l.name.replace("中国人民大学", ""), x: q.x, y: q.y };
      }),
    [],
  );

  const labelSize = compact ? 8.5 : 10.5;

  return (
    <div className={`relative h-full w-full overflow-hidden ${className}`}>
      <svg
        ref={ref}
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="xMidYMid meet"
        className="absolute inset-0 h-full w-full"
        style={{ opacity: inView ? 1 : 0, transition: "opacity 900ms var(--ease-paper)" }}
        role="img"
        aria-label="中国人民大学中关村校区地图"
      >
        <defs>
          <pattern id="cgrid" width="25" height="25" patternUnits="userSpaceOnUse">
            <path d="M25 0 L0 0 0 25" fill="none" stroke="rgba(32,44,42,0.06)" strokeWidth="0.6" />
          </pattern>
          <radialGradient id="vignette" cx="50%" cy="45%" r="72%">
            <stop offset="55%" stopColor="rgba(240,238,230,0)" />
            <stop offset="100%" stopColor="rgba(32,44,42,0.13)" />
          </radialGradient>
        </defs>

        {/* 背景铺满整块画布（含 meet 留边区），网格按 userSpaceOnUse 连续延伸 */}
        <rect x={-W} y={-H} width={W * 3} height={H * 3} fill="var(--color-paper)" />
        <rect x={-W} y={-H} width={W * 3} height={H * 3} fill="url(#cgrid)" />

        {/* 片区底色晕染 —— 六个片区各有一层主色，营造区域基调 */}
        <g>
          {GEO.zones.map((z, i) => {
            const zc = zoneColor(z.key);
            const dim = highlightZone && highlightZone !== z.key ? 0.45 : 1;
            return (
              <g key={z.key} opacity={dim}>
                <motion.circle
                  cx={z.x}
                  cy={z.y}
                  r={z.r}
                  fill={zc.wash}
                  stroke={zc.edge}
                  strokeWidth="0.9"
                  strokeDasharray="3 5"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={inView ? { opacity: 1, scale: 1 } : {}}
                  transition={{ duration: 0.9, delay: 0.05 + i * 0.05, ease: [0.22, 1, 0.36, 1] }}
                  style={{ transformOrigin: `${z.x}px ${z.y}px` }}
                />
                <motion.circle
                  cx={z.x}
                  cy={z.y}
                  r={z.r * 0.62}
                  fill={zc.wash}
                  initial={{ opacity: 0 }}
                  animate={inView ? { opacity: 0.85 } : {}}
                  transition={{ duration: 0.9, delay: 0.12 + i * 0.05 }}
                />
              </g>
            );
          })}
        </g>

        <g>
          {GEO.water.map((w, i) => (
            <motion.path
              key={i}
              d={w.d}
              fill={WATER_FILL}
              stroke={WATER_STROKE}
              strokeWidth="0.8"
              initial={{ opacity: 0 }}
              animate={inView ? { opacity: 1 } : {}}
              transition={{ duration: 0.6, delay: 0.12 }}
            />
          ))}
        </g>

        <g>
          {GEO.green.map((g, i) => {
            const pitch = g.k === "pitch";
            return (
              <motion.path
                key={i}
                d={g.d}
                fill={pitch ? PITCH_FILL : GREEN_FILL}
                stroke={pitch ? PITCH_STROKE : GREEN_STROKE}
                strokeWidth="0.7"
                initial={{ opacity: 0 }}
                animate={inView ? { opacity: 1 } : {}}
                transition={{ duration: 0.6, delay: 0.15 + (i % 12) * 0.03 }}
              />
            );
          })}
        </g>

        <g>
          {GEO.roads.map((r, i) => (
            <motion.path
              key={i}
              d={r.d}
              fill="none"
              stroke="rgba(32,44,42,0.24)"
              strokeWidth={r.w}
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={{ pathLength: 0 }}
              animate={inView ? { pathLength: 1 } : {}}
              transition={{ duration: 1.6, delay: 0.1 + (i % 16) * 0.05, ease: [0.22, 1, 0.36, 1] }}
            />
          ))}
        </g>

        {/* 建筑：按 OSM 功能分类着色（教学/宿舍/商业/餐饮/体育/医疗…） */}
        <g>
          {GEO.buildings.map((b, i) => {
            const bc = buildingColor(b.cat);
            return (
              <motion.path
                key={i}
                d={b.d}
                fill={bc.fill}
                stroke={bc.stroke}
                strokeWidth="0.85"
                strokeLinejoin="round"
                initial={{ opacity: 0 }}
                animate={inView ? { opacity: 1 } : {}}
                transition={{ duration: 0.5, delay: 0.25 + (i % 18) * 0.025 }}
              />
            );
          })}
        </g>

        <g>
          {GEO.labels.map((l, i) => (
            <motion.text
              key={i}
              x={l.x}
              y={l.y}
              textAnchor="middle"
              fontSize={labelSize}
              fill={buildingColor(l.cat).text}
              fontFamily="var(--font-sans)"
              fontWeight="500"
              stroke="var(--color-paper)"
              strokeWidth="1.6"
              paintOrder="stroke"
              strokeLinejoin="round"
              initial={{ opacity: 0 }}
              animate={inView ? { opacity: 1 } : {}}
              transition={{ duration: 0.5, delay: 0.5 + (i % 12) * 0.04 }}
            >
              {l.name}
            </motion.text>
          ))}
        </g>

        <g>
          {gatePts.map((g) => (
            <g key={g.name}>
              <circle cx={g.x} cy={g.y} r="4.5" fill="var(--color-ink)" />
              <circle cx={g.x} cy={g.y} r="1.7" fill="var(--color-paper)" />
              <text
                x={g.x + 8} y={g.y + 3}
                fontSize={labelSize}
                fill="var(--color-ink)"
                fontFamily="var(--font-sans)"
                fontWeight="600"
              >
                {g.name}
              </text>
            </g>
          ))}
        </g>

        <g opacity="0.5">
          <text x="12" y="22" fontSize="9" fill="rgba(32,44,42,0.6)" fontFamily="var(--font-mono)">
            116.2995°E — 116.3145°E
          </text>
          <text x="12" y="35" fontSize="9" fill="rgba(32,44,42,0.6)" fontFamily="var(--font-mono)">
            39.9658°N — 39.9730°N
          </text>
        </g>

        {showRoute && routePath && (
          <>
            <path d={routePath} fill="none" stroke="rgba(200,111,88,0.2)" strokeWidth="8" strokeLinecap="round" />
            <path
              d={routePath}
              fill="none"
              stroke="var(--color-brick)"
              strokeWidth="2.8"
              strokeLinecap="round"
              strokeDasharray="7 9"
              className="dash-flow"
            />
            <motion.g
              initial={{ offsetDistance: "0%" }}
              animate={inView ? { offsetDistance: "100%" } : {}}
              transition={{ duration: 4.4, repeat: Infinity, ease: "linear" }}
              style={{ offsetPath: `path("${routePath}")` }}
            >
              <circle r="6.5" fill="var(--color-brick)" opacity="0.95" />
              <circle r="6.5" fill="none" stroke="var(--color-paper)" strokeWidth="1.5" />
              <path d="M -2.6 -1.8 L 2.6 -1.8 L 2.6 2.6 L -2.6 2.6 Z" fill="var(--color-paper)" opacity="0.92" />
            </motion.g>
          </>
        )}

        {p.pickup && (
          <g>
            <circle cx={p.pickup.x} cy={p.pickup.y} r="15" fill="var(--color-brick)" opacity="0.16" className="pulse-ring" />
            <circle cx={p.pickup.x} cy={p.pickup.y} r="7" fill="var(--color-brick)" stroke="var(--color-paper)" strokeWidth="2.2" />
            <text x={p.pickup.x} y={p.pickup.y - 15} textAnchor="middle" fontSize="10" fontWeight="700" fill="var(--color-brick)" fontFamily="var(--font-sans)">
              取
            </text>
          </g>
        )}

        {p.delivery && (
          <g>
            <circle cx={p.delivery.x} cy={p.delivery.y} r="12" fill="var(--color-forest)" opacity="0.16" className="pulse-ring" />
            <rect
              x={p.delivery.x - 6} y={p.delivery.y - 6} width="12" height="12"
              fill="var(--color-forest)" stroke="var(--color-paper)" strokeWidth="2"
            />
            <text x={p.delivery.x} y={p.delivery.y - 14} textAnchor="middle" fontSize="10" fontWeight="700" fill="var(--color-forest)" fontFamily="var(--font-sans)">
              送
            </text>
          </g>
        )}

        {showBubbles &&
          ZONES.map((z: Zone, i) => {
            const pos = project(z.lon, z.lat, W, H);
            const count = zoneCounts[z.key] || 0;
            const r = count > 0 ? 12 + Math.min(count, 6) * 2.4 : 9;
            const isActive = activeZone === z.key || highlightZone === z.key;
            const isDim = highlightZone != null && highlightZone !== z.key;
            const zc = zoneColor(z.key);
            return (
              <motion.g
                key={z.key}
                initial={{ opacity: 0, scale: 0.3 }}
                animate={inView ? { opacity: 1, scale: 1 } : {}}
                transition={{ duration: 0.5, delay: 0.55 + i * 0.055, type: "spring", stiffness: 260, damping: 16 }}
                style={{
                  transformOrigin: `${pos.x}px ${pos.y}px`,
                  cursor: interactive ? "pointer" : "default",
                  opacity: isDim ? 0.35 : 1,
                  transition: "opacity 0.4s ease",
                }}
                onClick={() => {
                  if (!interactive) return;
                  setActiveZone(isActive ? null : z.key);
                  onBubbleClick?.(z.key);
                }}
                onMouseEnter={() => setHovered(i)}
                onMouseLeave={() => setHovered(null)}
              >
                {count > 0 && (
                  <circle cx={pos.x} cy={pos.y} r={r + 6} fill={zc.dot} opacity="0.14" />
                )}
                <circle
                  cx={pos.x} cy={pos.y} r={r}
                  fill={count > 0 ? zc.dot : "rgba(32,44,42,0.3)"}
                  stroke="var(--color-paper)"
                  strokeWidth="2.4"
                />
                <circle
                  cx={pos.x} cy={pos.y} r={r - 4}
                  fill="none"
                  stroke="rgba(240,238,230,0.55)"
                  strokeWidth="0.8"
                />
                <text
                  x={pos.x} y={pos.y + (count > 0 ? 4.2 : 3.2)}
                  textAnchor="middle"
                  fontSize={count > 0 ? 12.5 : 8.5}
                  fontWeight="700"
                  fill="var(--color-paper)"
                  fontFamily="var(--font-mono)"
                >
                  {count > 0 ? count : "·"}
                </text>
                {(hovered === i || isActive) && (
                  <g>
                    <rect x={pos.x - 56} y={pos.y - r - 33} width="112" height="21" rx="2" fill="var(--color-ink)" opacity="0.95" />
                    <text
                      x={pos.x} y={pos.y - r - 19}
                      textAnchor="middle" fontSize="9.5" fill="var(--color-paper)"
                      fontFamily="var(--font-sans)" fontWeight="500"
                    >
                      {z.name}
                    </text>
                  </g>
                )}
              </motion.g>
            );
          })}

        <rect x={-W} y={-H} width={W * 3} height={H * 3} fill="url(#vignette)" pointerEvents="none" />
      </svg>

      {/* 图例：说明建筑按功能着色 —— 放在右上角 */}
      {!compact && (
        <div className="pointer-events-none absolute right-3 top-3 flex max-w-[62%] flex-wrap items-center justify-end gap-x-3 gap-y-1 border border-line bg-paper/88 px-3 py-2 backdrop-blur-sm">
          <span className="font-mono-ui text-[8.5px] uppercase tracking-[0.18em] text-ink-3">
            Legend
          </span>
          {LEGEND.map((it) => (
            <span key={it.label} className="flex items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-[1px] border"
                style={{ background: it.fill, borderColor: it.stroke }}
              />
              <span className="font-sans text-[9.5px] text-ink-2">{it.label}</span>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export function MiniMap({
  pickupId, deliveryId, className = "",
}: {
  pickupId?: number;
  deliveryId?: number;
  className?: string;
}) {
  const pickup = pickupId ? getLocation(pickupId) : undefined;
  const delivery = deliveryId ? getLocation(deliveryId) : undefined;
  const pp = pickup ? project(pickup.lon, pickup.lat, 100, 70, 0.16) : null;
  const dp = delivery ? project(delivery.lon, delivery.lat, 100, 70, 0.16) : null;

  return (
    <svg viewBox="0 0 100 70" className={className} aria-hidden>
      <rect width="100" height="70" fill="rgba(32,44,42,0.05)" />
      {GEO.zones.map((z, i) => (
        <circle key={i} cx={z.x / 10} cy={z.y / 10} r={z.r / 10} fill={zoneColor(z.key).wash} />
      ))}
      {GEO.water.map((w, i) => (
        <path key={i} d={w.d} fill={WATER_FILL} />
      ))}
      {GEO.green.map((g, i) => (
        <path key={i} d={g.d} fill={g.k === "pitch" ? PITCH_FILL : GREEN_FILL} />
      ))}
      {GEO.roads.map((r, i) => (
        <path key={i} d={r.d} fill="none" stroke="rgba(32,44,42,0.15)" strokeWidth="0.8" />
      ))}
      {GEO.buildings.map((b, i) => (
        <path
          key={i}
          d={b.d}
          fill={buildingColor(b.cat).fill}
          stroke={buildingColor(b.cat).stroke}
          strokeWidth="0.25"
        />
      ))}
      {pp && dp && (
        <path
          d={`M ${pp.x} ${pp.y} Q ${(pp.x + dp.x) / 2} ${Math.min(pp.y, dp.y) - 10} ${dp.x} ${dp.y}`}
          fill="none" stroke="var(--color-brick)" strokeWidth="0.9" strokeDasharray="2 2"
        />
      )}
      {pp && <circle cx={pp.x} cy={pp.y} r="2.4" fill="var(--color-brick)" />}
      {dp && <rect x={dp.x - 2} y={dp.y - 2} width="4" height="4" fill="var(--color-forest)" />}
    </svg>
  );
}

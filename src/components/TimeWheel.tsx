"use client";

import { useEffect, useMemo, useRef } from "react";
import { useMounted } from "@/lib/use-mounted";

/* ============================================================
   时间轮盘选择器
   ------------------------------------------------------------
   除了直接输入时间之外，还可以像拨轮盘一样拨出
   「日期 + 时 + 分」。

   轮盘用原生滚动 + scroll-snap 实现：
     · 每一格固定高度，滚动时吸附到整格
     · 中间高亮的那一格就是当前选中值
     · 上下用渐变遮罩提示「还能继续拨」

   value 统一是 "YYYY-MM-DD HH:mm" 字符串。
   ============================================================ */

const HOURS = Array.from({ length: 24 }, (_, i) => i);
const MINUTES = Array.from({ length: 12 }, (_, i) => i * 5);

const ITEM_H = 40;
/** 视窗高度 / 单格高度 = 可见格数 */
const VISIBLE = 5;
/** 上下留白，让第一格和最后一格也能停到中间 */
const PAD = ((VISIBLE - 1) / 2) * ITEM_H;

const WEEK = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];

/* ---------- 工具函数 ---------- */

export function parseStamp(v: string): { date: string; time: string } {
  const m = /^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2})/.exec(v.trim());
  if (m) return { date: m[1], time: m[2] };
  return { date: "", time: "" };
}

export function formatStamp(date: string, time: string): string {
  return `${date} ${time}`;
}

/** 今天往后 n 天，格式 YYYY-MM-DD */
export function upcomingDates(n = 14): { value: string; label: string; sub: string }[] {
  const out: { value: string; label: string; sub: string }[] = [];
  const now = new Date();
  for (let i = 0; i < n; i++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
    const p = (x: number) => String(x).padStart(2, "0");
    const value = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
    const label = i === 0 ? "今天" : i === 1 ? "明天" : `${d.getMonth() + 1}月${d.getDate()}日`;
    out.push({ value, label, sub: WEEK[d.getDay()] });
  }
  return out;
}

/**
 * 可安全用于预渲染的「今天往后 n 天」列表。
 *
 * 服务端渲染与客户端 hydration 必须拿到同一份结果，
 * 所以挂载前（服务端 + hydration 那一次渲染）先返回空数组，
 * 挂载后再填入真实日期。
 */
export function useUpcomingDates(n = 14): { value: string; label: string; sub: string }[] {
  const mounted = useMounted();
  return useMemo(
    () => (mounted ? upcomingDates(n) : []),
    [mounted, n],
  );
}

/** 挂载后拿到「今天」的日期字符串 */
export function useToday(): string {
  const mounted = useMounted();
  return useMemo(
    () => (mounted ? upcomingDates(1)[0]?.value ?? "" : ""),
    [mounted],
  );
}

/* ---------- 轮盘列 ---------- */

function WheelColumn({
  options,
  value,
  onChange,
  render,
  width = "w-[88px]",
}: {
  options: (string | number)[];
  value: string | number;
  onChange: (v: string | number) => void;
  render?: (v: string | number) => React.ReactNode;
  width?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const suppress = useRef(false);

  /* 值变化时把选中项滚到中间 */
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const idx = options.indexOf(value);
    if (idx < 0) return;
    suppress.current = true;
    el.scrollTop = idx * ITEM_H;
    const t = setTimeout(() => {
      suppress.current = false;
    }, 60);
    return () => clearTimeout(t);
  }, [value, options]);

  const onScroll = () => {
    if (suppress.current) return;
    const el = ref.current;
    if (!el) return;
    const idx = Math.round(el.scrollTop / ITEM_H);
    if (idx < 0 || idx >= options.length) return;
    const v = options[idx];
    if (v !== value) onChange(v);
  };

  return (
    <div
      ref={ref}
      onScroll={onScroll}
      className={`${width} overflow-y-auto scroll-snap-type-y mandatory no-scrollbar`}
      style={{ height: ITEM_H * VISIBLE }}
    >
      <div style={{ height: PAD }} />
      {options.map((o) => {
        const on = o === value;
        return (
          <div
            key={String(o)}
            onClick={() => onChange(o)}
            className={`flex cursor-pointer snap-center items-center justify-center font-mono-ui text-[15px] transition-colors ${
              on ? "font-semibold text-ink" : "text-ink-3/60 hover:text-ink-2"
            }`}
            style={{ height: ITEM_H }}
          >
            {render ? render(o) : String(o).padStart(2, "0")}
          </div>
        );
      })}
      <div style={{ height: PAD }} />
    </div>
  );
}

/* ---------- 时间轮盘选择器 ---------- */

export function TimeWheel({
  value,
  onChange,
  compact = false,
}: {
  value: string;
  onChange: (v: string) => void;
  compact?: boolean;
}) {
  const dates = useUpcomingDates(14);
  const { date, time } = parseStamp(value);

  const curDate = date || dates[0]?.value || "";
  const [h, m] = (time || "13:00").split(":");
  const curHour = Number(h) || 0;
  const curMinute = Number(m) || 0;

  const setDate = (d: string) => onChange(formatStamp(d, `${String(curHour).padStart(2, "0")}:${String(curMinute).padStart(2, "0")}`));
  const setHour = (hh: string | number) =>
    onChange(formatStamp(curDate, `${String(hh).padStart(2, "0")}:${String(curMinute).padStart(2, "0")}`));
  const setMinute = (mm: string | number) =>
    onChange(formatStamp(curDate, `${String(curHour).padStart(2, "0")}:${String(mm).padStart(2, "0")}`));

  return (
    <div className={compact ? "" : "border border-line bg-paper-2/25 p-4"}>
      {!compact && (
        <>
          <div className="font-mono-ui text-[10px] uppercase tracking-[0.16em] text-ink-3">
            轮盘选择
          </div>
          <div className="mt-1 font-mono-ui text-[9.5px] text-ink-3/70">
            拨动选择日期与时间，也可以直接在上面输入
          </div>
        </>
      )}

      {/* 日期行 */}
      <div className={`${compact ? "mt-0 " : "mt-3 "}no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1`}>
        {dates.map((d) => (
          <button
            key={d.value}
            type="button"
            onClick={() => setDate(d.value)}
            className={`flex shrink-0 flex-col items-center rounded-[8px] border px-3 py-1.5 transition-colors ${
              d.value === curDate
                ? "border-[#e5483f] bg-[#e5483f] text-white"
                : "border-[#eee] bg-white text-[#777] hover:border-[#e5483f]/40"
            }`}
          >
            <span className="text-[12.5px] font-medium">{d.label}</span>
            <span className="text-[10px] opacity-70">{d.sub}</span>
          </button>
        ))}
      </div>

      {/* 时 / 分 轮盘 */}
      <div className={`${compact ? "mt-2 " : "mt-3 "}relative flex items-center justify-center gap-3`}>
        <div className="relative">
          <WheelColumn
            options={HOURS}
            value={curHour}
            onChange={setHour}
            render={(v) => `${String(v).padStart(2, "0")} 时`}
          />
          {/* 中间高亮线 + 上下渐变遮罩 */}
          <div className="pointer-events-none absolute inset-0">
            <div className="absolute inset-x-0 top-1/2 h-[40px] -translate-y-1/2 border-y border-brick/35" />
            <div
              className="absolute inset-x-0 top-0 h-[80px]"
              style={{
                background:
                  "linear-gradient(to bottom, rgba(240,238,230,0.97), rgba(240,238,230,0))",
              }}
            />
            <div
              className="absolute inset-x-0 bottom-0 h-[80px]"
              style={{
                background:
                  "linear-gradient(to top, rgba(240,238,230,0.97), rgba(240,238,230,0))",
              }}
            />
          </div>
        </div>
        <span className="font-display text-[20px] text-ink-3">:</span>
        <div className="relative">
          <WheelColumn
            options={MINUTES}
            value={curMinute}
            onChange={setMinute}
            render={(v) => `${String(v).padStart(2, "0")} 分`}
          />
          <div className="pointer-events-none absolute inset-0">
            <div className="absolute inset-x-0 top-1/2 h-[40px] -translate-y-1/2 border-y border-brick/35" />
            <div
              className="absolute inset-x-0 top-0 h-[80px]"
              style={{
                background:
                  "linear-gradient(to bottom, rgba(240,238,230,0.97), rgba(240,238,230,0))",
              }}
            />
            <div
              className="absolute inset-x-0 bottom-0 h-[80px]"
              style={{
                background:
                  "linear-gradient(to top, rgba(240,238,230,0.97), rgba(240,238,230,0))",
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------- 手机端样式版本（浅色） ---------- */

export function MobileTimeWheel({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  const dates = useUpcomingDates(14);
  const { date, time } = parseStamp(value);
  const curDate = date || dates[0]?.value || "";
  const [h, m] = (time || "13:00").split(":");
  const curHour = Number(h) || 0;
  const curMinute = Number(m) || 0;

  const setDate = (d: string) =>
    onChange(formatStamp(d, `${String(curHour).padStart(2, "0")}:${String(curMinute).padStart(2, "0")}`));
  const setHour = (hh: string | number) =>
    onChange(formatStamp(curDate, `${String(hh).padStart(2, "0")}:${String(curMinute).padStart(2, "0")}`));
  const setMinute = (mm: string | number) =>
    onChange(formatStamp(curDate, `${String(curHour).padStart(2, "0")}:${String(mm).padStart(2, "0")}`));

  return (
    <div className="m-section">
      <div className="px-4 pb-2 pt-3.5 text-[13.5px] font-medium">轮盘选择时间</div>

      {/* 日期 */}
      <div className="no-scrollbar flex gap-2 overflow-x-auto px-4 pb-3">
        {dates.map((d) => (
          <button
            key={d.value}
            type="button"
            onClick={() => setDate(d.value)}
            className={`flex shrink-0 flex-col items-center rounded-[10px] border px-3 py-2 ${
              d.value === curDate
                ? "border-[#e5483f] bg-[#e5483f] text-white"
                : "border-[#eee] bg-white text-[#777]"
            }`}
          >
            <span className="text-[13px] font-medium">{d.label}</span>
            <span className="text-[10.5px] opacity-70">{d.sub}</span>
          </button>
        ))}
      </div>

      {/* 时 / 分 */}
      <div className="flex items-center justify-center gap-4 px-4 pb-3">
        <MobileWheelColumn
          options={HOURS}
          value={curHour}
          onChange={setHour}
          render={(v) => `${String(v).padStart(2, "0")} 时`}
        />
        <span className="text-[20px] text-[#bbb]">:</span>
        <MobileWheelColumn
          options={MINUTES}
          value={curMinute}
          onChange={setMinute}
          render={(v) => `${String(v).padStart(2, "0")} 分`}
        />
      </div>
    </div>
  );
}

function MobileWheelColumn({
  options,
  value,
  onChange,
  render,
}: {
  options: number[];
  value: number;
  onChange: (v: number) => void;
  render: (v: number) => React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const suppress = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const idx = options.indexOf(value);
    if (idx < 0) return;
    suppress.current = true;
    el.scrollTop = idx * ITEM_H;
    const t = setTimeout(() => {
      suppress.current = false;
    }, 60);
    return () => clearTimeout(t);
  }, [value, options]);

  const onScroll = () => {
    if (suppress.current) return;
    const el = ref.current;
    if (!el) return;
    const idx = Math.round(el.scrollTop / ITEM_H);
    if (idx < 0 || idx >= options.length) return;
    const v = options[idx];
    if (v !== value) onChange(v);
  };

  return (
    <div className="relative">
      <div
        ref={ref}
        onScroll={onScroll}
        className="no-scrollbar h-[200px] w-[96px] overflow-y-auto scroll-snap-type-y mandatory"
        style={{ height: ITEM_H * VISIBLE }}
      >
        <div style={{ height: PAD }} />
        {options.map((o) => (
          <div
            key={o}
            onClick={() => onChange(o)}
            className={`flex snap-center cursor-pointer items-center justify-center text-[16px] ${
              o === value ? "font-semibold text-[#252525]" : "text-[#ccc]"
            }`}
            style={{ height: ITEM_H }}
          >
            {render(o)}
          </div>
        ))}
        <div style={{ height: PAD }} />
      </div>
      {/* 中间高亮线 + 上下遮罩 */}
      <div className="pointer-events-none absolute inset-x-0 top-0 flex h-[200px] flex-col justify-between">
        <div
          className="h-[80px]"
          style={{
            background: "linear-gradient(to bottom, rgba(255,255,255,0.98), rgba(255,255,255,0))",
          }}
        />
        <div className="relative h-[40px]">
          <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 border-y border-[#e5483f]/30" />
        </div>
        <div
          className="h-[80px]"
          style={{
            background: "linear-gradient(to top, rgba(255,255,255,0.98), rgba(255,255,255,0))",
          }}
        />
      </div>
    </div>
  );
}

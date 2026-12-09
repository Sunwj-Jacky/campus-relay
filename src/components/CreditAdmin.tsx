"use client";

import { useMemo, useState } from "react";
import { STUDENTS, getStudent } from "@/lib/campus";
import { adjustCredit, useLiveOps } from "@/lib/live-ops";
import { LoadMore } from "@/components/LoadMore";
import { useLoadMore } from "@/lib/use-load-more";

/* ============================================================
   信誉分管理（管理员）
   ------------------------------------------------------------
   管理员可以给任何用户加分或减分。
   分值 = 数据库快照分 + 所有调整增量，所以只记录增量，
   每次调整都会留下操作人、理由与时间。
   ============================================================ */

const QUICK = [1, 2, 5, 10];

export function CreditAdmin({
  operatorId,
  compact = false,
}: {
  operatorId: string;
  compact?: boolean;
}) {
  const { creditDeltaOf } = useLiveOps();
  const [q, setQ] = useState("");
  const [sel, setSel] = useState<string>("");
  const [delta, setDelta] = useState(1);
  const [reason, setReason] = useState("");
  const [notice, setNotice] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  /* 搜索用户 —— 只显示主码与用户名，不暴露联系方式 */
  const results = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return STUDENTS.slice(0, 30);
    return STUDENTS.filter(
      (x) => x.id.toLowerCase().includes(s) || x.name.toLowerCase().includes(s),
    ).slice(0, 60);
  }, [q]);

  const paged = useLoadMore(results, q);

  const target = sel ? getStudent(sel) : undefined;

  const submit = () => {
    if (!sel) {
      setNotice({ kind: "err", text: "请先选择要调整的用户" });
      return;
    }
    const res = adjustCredit(sel, delta, reason, operatorId);
    if (res.ok) {
      setNotice({
        kind: "ok",
        text: `已给 ${target?.name ?? sel} 调整 ${delta > 0 ? "+" : ""}${delta} 分`,
      });
      setReason("");
    } else {
      setNotice({ kind: "err", text: res.error });
    }
  };

  return (
    <div
      className={
        compact
          ? "rounded-[10px] border border-[#eee] bg-white p-3.5"
          : "border border-line bg-paper p-4 sm:p-6"
      }
    >
      <div
        className={
          compact
            ? "text-[13.5px] font-medium text-[#252525]"
            : "font-display text-xl"
        }
      >
        信誉分管理
      </div>
      <p
        className={
          compact
            ? "mt-1 text-[11.5px] leading-relaxed text-[#999]"
            : "mt-1.5 font-sans text-[12.5px] leading-relaxed text-ink-3"
        }
      >
        管理员可以给任何用户加分或减分。每次调整都会记录操作人、理由与时间。
      </p>

      {/* 搜索 */}
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="搜索用户名或学号"
        className={
          compact
            ? "mt-2.5 w-full rounded-[8px] border border-[#eee] bg-[#fafafa] px-3 py-2 text-[13px] text-[#252525] outline-none focus:border-[#e5483f]"
            : "mt-4 w-full border-b border-ink/20 bg-transparent py-2.5 font-sans text-[13px] outline-none transition-colors placeholder:text-ink-3/40 focus:border-brick"
        }
      />

      {/* 用户列表 */}
      <div
        className={
          compact
            ? "mt-2 max-h-[180px] overflow-y-auto"
            : "mt-3 max-h-[240px] overflow-y-auto border border-line"
        }
      >
        {paged.visible.map((s) => {
          const on = s.id === sel;
          const d = creditDeltaOf(s.id);
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                setSel(s.id);
                setNotice(null);
              }}
              className={
                compact
                  ? `flex w-full items-center gap-2 rounded-[6px] px-2 py-1.5 text-left ${
                      on ? "bg-[#fff1ef]" : "hover:bg-[#f6f6f6]"
                    }`
                  : `flex w-full items-center gap-3 border-b border-line/60 px-3 py-2.5 text-left last:border-0 ${
                      on ? "bg-brick/8" : "hover:bg-paper-2"
                    }`
              }
            >
              <span className={compact ? "text-[12.5px] text-[#333]" : "font-sans text-[13px]"}>
                {s.name}
              </span>
              <span className="font-mono text-[11px] text-[#aaa]">{s.id}</span>
              <span
                className={
                  compact
                    ? "ml-auto text-[11px] text-[#aaa]"
                    : "ml-auto font-mono-ui text-[11px] text-ink-3"
                }
              >
                {s.score + d}
                {d !== 0 && (
                  <span className={d > 0 ? "ml-1 text-forest" : "ml-1 text-brick"}>
                    ({d > 0 ? `+${d}` : d})
                  </span>
                )}
              </span>
            </button>
          );
        })}
        <LoadMore
          shown={paged.shown}
          total={paged.total}
          onMore={paged.loadMore}
          onAll={paged.loadAll}
        />
      </div>

      {/* 调整表单 */}
      <div className={compact ? "mt-3" : "mt-5"}>
        <div
          className={
            compact
              ? "text-[12px] font-medium text-[#555]"
              : "font-mono-ui text-[10px] uppercase tracking-[0.2em] text-ink-3"
          }
        >
          {target ? `调整 ${target.name}（${target.id}）` : "调整对象"}
        </div>

        <div className={compact ? "mt-2 flex items-center gap-2" : "mt-3 flex items-center gap-3"}>
          <input
            type="number"
            value={delta}
            onChange={(e) => setDelta(Number(e.target.value))}
            className={
              compact
                ? "w-[84px] rounded-[8px] border border-[#eee] bg-white px-3 py-2 text-[13px] text-[#252525] outline-none focus:border-[#e5483f]"
                : "w-[110px] border-b border-ink/20 bg-transparent py-2 font-mono-ui text-[15px] outline-none focus:border-brick"
            }
            aria-label="调整分值"
          />
          <span className={compact ? "text-[12px] text-[#999]" : "font-sans text-[12px] text-ink-3"}>
            分（正数加分，负数减分）
          </span>
        </div>

        {/* 快捷加减 */}
        <div className={compact ? "mt-2 flex gap-2" : "mt-3 flex flex-wrap gap-2"}>
          {QUICK.map((v) => (
            <button
              key={`p${v}`}
              type="button"
              onClick={() => setDelta(v)}
              className={
                compact
                  ? "m-chip !text-[12px]"
                  : "min-h-[34px] border border-line px-3 font-mono-ui text-[12px] text-ink-3 transition-colors hover:border-forest hover:text-forest"
              }
            >
              +{v}
            </button>
          ))}
          {QUICK.map((v) => (
            <button
              key={`n${v}`}
              type="button"
              onClick={() => setDelta(-v)}
              className={
                compact
                  ? "m-chip !text-[12px]"
                  : "min-h-[34px] border border-line px-3 font-mono-ui text-[12px] text-ink-3 transition-colors hover:border-brick hover:text-brick"
              }
            >
              −{v}
            </button>
          ))}
        </div>

        <input
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="调整理由，例如：协助核实纠纷处理有功"
          className={
            compact
              ? "mt-2.5 w-full rounded-[8px] border border-[#eee] bg-[#fafafa] px-3 py-2 text-[12.5px] text-[#252525] outline-none focus:border-[#e5483f]"
              : "mt-4 w-full border-b border-ink/20 bg-transparent py-2.5 font-sans text-[13px] outline-none transition-colors placeholder:text-ink-3/40 focus:border-brick"
          }
        />

        <button
          type="button"
          onClick={submit}
          className={
            compact
              ? "m-btn m-btn-red m-btn-block mt-3 !min-h-[38px] !text-[13px]"
              : "mt-4 flex min-h-[44px] w-full items-center justify-center bg-brick px-4 py-3 font-sans text-[13px] text-paper transition-colors hover:bg-brick-deep"
          }
        >
          确认调整
        </button>

        {notice && (
          <div
            className={
              compact
                ? `mt-2.5 rounded-[8px] px-3 py-2 text-[12px] ${
                    notice.kind === "ok"
                      ? "bg-[#eaf7f1] text-[#20a66a]"
                      : "bg-[#fff1ef] text-[#e5483f]"
                  }`
                : `mt-3 border px-3.5 py-2 font-sans text-[12.5px] ${
                    notice.kind === "ok"
                      ? "border-forest/35 bg-forest/8 text-forest"
                      : "border-brick/35 bg-brick/8 text-brick"
                  }`
            }
          >
            {notice.text}
          </div>
        )}
      </div>
    </div>
  );
}

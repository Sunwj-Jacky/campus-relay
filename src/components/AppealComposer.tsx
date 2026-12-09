"use client";

import { useMemo, useState } from "react";
import { APPEAL_REASONS, APPEAL_STATUS_TEXT } from "@/lib/constants";
import { getTask, tasksOf } from "@/lib/campus";
import { submitAppeal, useLiveOps } from "@/lib/live-ops";

/* ============================================================
   发起申诉表单 —— 桌面端 / 手机端共用
   ------------------------------------------------------------
   管理员和普通用户都可以提交申诉内容：
   提交后进入「待审」队列，由管理员核实并作出处理结论。
   ============================================================ */

export function AppealComposer({
  userId,
  taskId = null,
  onSubmitted,
  compact = false,
}: {
  userId: string;
  /** 关联的委托（可选） */
  taskId?: number | null;
  onSubmitted?: (id: number) => void;
  compact?: boolean;
}) {
  const { submittedAppeals, acceptancesOfStudent } = useLiveOps();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<string>(APPEAL_REASONS[0]);
  const [evidence, setEvidence] = useState("");
  const [mineExpanded, setMineExpanded] = useState(false);
  const [notice, setNotice] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [selectedTaskId, setSelectedTaskId] = useState<number | null>(taskId ?? null);

  const mine = submittedAppeals.filter((a) => a.appellantId === userId);

  /* 本人发布过或接过的订单（含历史订单），供申诉中心选择 */
  const myTasks = useMemo(() => {
    const ids = new Set<number>();
    for (const t of tasksOf(userId)) ids.add(t.id);
    for (const a of acceptancesOfStudent(userId)) ids.add(a.taskId);
    return [...ids]
      .map((id) => getTask(id))
      .filter((t): t is NonNullable<typeof t> => !!t)
      .sort((a, b) => (b.publishedAt || "").localeCompare(a.publishedAt || ""));
  }, [userId, acceptancesOfStudent]);

  const linkedTask = taskId ? getTask(taskId) : null;
  const effectiveTaskId = taskId ?? selectedTaskId;

  const onSubmit = () => {
    if (!effectiveTaskId) {
      setNotice({ kind: "err", text: "请选择要关联的订单" });
      return;
    }
    if (!evidence.trim()) {
      setNotice({ kind: "err", text: "请填写申诉说明，便于管理员核实" });
      return;
    }
    const a = submitAppeal({
      appellantId: userId,
      reason,
      evidence,
      taskId: effectiveTaskId,
    });
    setNotice({
      kind: "ok",
      text: `申诉 #${a.id} 已提交，等待管理员核实处理`,
    });
    setEvidence("");
    setOpen(false);
    onSubmitted?.(a.id);
  };

  if (!open) {
    return (
      <div>
        {notice && (
          <div
            className={
              compact
                ? "mb-3 rounded-[8px] bg-[#eaf7f1] px-3 py-2 text-[12px] text-[#20a66a]"
                : "mb-4 border border-forest/35 bg-forest/8 px-3.5 py-2.5 font-sans text-[12.5px] text-forest"
            }
          >
            {notice.text}
          </div>
        )}
        <button
          type="button"
          onClick={() => {
            setOpen(true);
            setNotice(null);
          }}
          className={
            compact
              ? "m-btn m-btn-red m-btn-block"
              : "flex min-h-[46px] w-full items-center justify-center bg-ink px-4 py-3 font-sans text-[13px] text-paper transition-colors hover:bg-forest-deep"
          }
        >
          发起申诉
        </button>
      </div>
    );
  }

  return (
    <div
      className={
        compact
          ? "rounded-[10px] border border-[#eee] bg-[#fafafa] p-3.5"
          : "border border-ink/15 bg-paper-2/40 p-5"
      }
    >
      <div
        className={
          compact
            ? "text-[13.5px] font-medium text-[#252525]"
            : "font-display text-[15px]"
        }
      >
        发起申诉
      </div>
      <p
        className={
          compact
            ? "mt-1 text-[11.5px] leading-relaxed text-[#999]"
            : "mt-1.5 font-sans text-[12px] leading-relaxed text-ink-3"
        }
      >
        申诉针对已经记入信誉记录的扣减，或对订单处理结果有异议的事项提出。提交后由管理员核实并作出结论或直接回复。
      </p>

      {/* 关联订单 */}
      <div className={compact ? "mt-3" : "mt-4"}>
        <label
          className={
            compact
              ? "mb-1.5 block text-[12px] text-[#999]"
              : "mb-2 block font-mono-ui text-[10px] uppercase tracking-[0.16em] text-ink-3"
          }
        >
          关联订单（必填）
        </label>
        {taskId ? (
          <div
            className={
              compact
                ? "rounded-[8px] border border-[#eee] bg-white px-3 py-2.5 text-[13px] text-[#555]"
                : "border border-ink/20 bg-paper px-3 py-2.5 font-sans text-[13px] text-ink-2"
            }
          >
            已关联 {linkedTask ? `${linkedTask.code} · ${linkedTask.title}` : `#${taskId}`}
          </div>
        ) : (
          <>
            <select
              value={selectedTaskId ?? ""}
              onChange={(e) => setSelectedTaskId(Number(e.target.value) || null)}
              className={
                compact
                  ? "w-full rounded-[8px] border border-[#eee] bg-white px-3 py-2.5 text-[13px] text-[#252525] outline-none focus:border-[#e5483f]"
                  : "w-full border border-ink/20 bg-paper px-3 py-2.5 font-sans text-[13px] text-ink outline-none focus:border-brick"
              }
            >
              <option value="">请选择关联订单</option>
              {myTasks.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.code} · {t.title}
                </option>
              ))}
            </select>
            {myTasks.length === 0 && (
              <p
                className={
                  compact
                    ? "mt-1.5 text-[11.5px] text-[#d94a4a]"
                    : "mt-1.5 font-sans text-[11.5px] text-brick"
                }
              >
                暂无可关联的订单（需要先发布或接过委托）
              </p>
            )}
          </>
        )}
      </div>

      {/* 申诉理由 */}
      <div className={compact ? "mt-3" : "mt-4"}>
        <label
          className={
            compact
              ? "mb-1.5 block text-[12px] text-[#999]"
              : "mb-2 block font-mono-ui text-[10px] uppercase tracking-[0.16em] text-ink-3"
          }
        >
          申诉理由
        </label>
        <div className="flex flex-wrap gap-2">
          {APPEAL_REASONS.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setReason(r)}
              className={
                compact
                  ? `rounded-full border px-3 py-1.5 text-[12px] transition-colors ${
                      reason === r
                        ? "border-[#e5483f] bg-[#fff1ef] text-[#e5483f]"
                        : "border-[#eee] bg-white text-[#666]"
                    }`
                  : `border px-3 py-1.5 font-sans text-[12.5px] transition-colors ${
                      reason === r
                        ? "border-brick bg-brick/8 text-brick"
                        : "border-ink/20 text-ink-3 hover:border-ink/50"
                    }`
              }
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {/* 申诉说明 */}
      <div className={compact ? "mt-3" : "mt-4"}>
        <label
          className={
            compact
              ? "mb-1.5 block text-[12px] text-[#999]"
              : "mb-2 block font-mono-ui text-[10px] uppercase tracking-[0.16em] text-ink-3"
          }
        >
          申诉说明（必填）
        </label>
        <textarea
          value={evidence}
          onChange={(e) => setEvidence(e.target.value)}
          rows={compact ? 3 : 4}
          placeholder="请说明事情经过、时间、交接凭证等，供管理员核实。"
          className={
            compact
              ? "w-full resize-none rounded-[8px] border border-[#eee] bg-white px-3 py-2.5 text-[13px] leading-relaxed text-[#252525] outline-none placeholder:text-[#bbb] focus:border-[#e5483f]"
              : "w-full resize-none border border-ink/20 bg-paper px-3 py-2.5 font-sans text-[13px] leading-relaxed outline-none placeholder:text-ink-3/60 focus:border-brick"
          }
        />
      </div>

      {notice && (
        <div
          className={
            compact
              ? "mt-2.5 rounded-[8px] bg-[#fff1ef] px-3 py-2 text-[12px] text-[#e5483f]"
              : "mt-3 border border-brick/35 bg-brick/8 px-3.5 py-2.5 font-sans text-[12.5px] text-brick"
          }
        >
          {notice.text}
        </div>
      )}

      <div className={compact ? "mt-3.5 flex gap-2.5" : "mt-4 flex gap-3"}>
        <button
          type="button"
          onClick={onSubmit}
          className={
            compact
              ? "m-btn m-btn-red flex-1"
              : "flex min-h-[46px] flex-1 items-center justify-center bg-brick px-4 py-3 font-sans text-[13px] text-paper transition-colors hover:bg-brick/85"
          }
        >
          提交申诉
        </button>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className={
            compact
              ? "m-btn m-btn-ghost flex-1"
              : "flex min-h-[46px] flex-1 items-center justify-center border border-ink/25 px-4 py-3 font-sans text-[13px] text-ink-3 transition-colors hover:border-ink/60"
          }
        >
          取消
        </button>
      </div>

      {/* 我提交过的申诉 */}
      {mine.length > 0 && (
        <div className={compact ? "mt-4 border-t border-[#eee] pt-3" : "mt-5 border-t border-line pt-4"}>
          <div
            className={
              compact
                ? "text-[12px] font-medium text-[#555]"
                : "font-mono-ui text-[10px] uppercase tracking-[0.2em] text-ink-3"
            }
          >
            我提交的申诉
          </div>
          <div className={compact ? "mt-2 space-y-2" : "mt-3 space-y-2.5"}>
            {mine.slice(0, mineExpanded ? mine.length : 5).map((a) => (
              <div
                key={a.id}
                className={
                  compact
                    ? "rounded-[8px] bg-white px-3 py-2"
                    : "border border-line bg-paper px-3.5 py-2.5"
                }
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={
                      compact
                        ? "truncate text-[12.5px] text-[#444]"
                        : "truncate font-sans text-[13px]"
                    }
                  >
                    #{a.id} {a.reason}
                  </span>
                  <span className="flex-shrink-0 font-mono-ui text-[10px] text-ink-3">
                    {APPEAL_STATUS_TEXT[a.status] ?? a.status}
                  </span>
                </div>
                <div
                  className={
                    compact
                      ? "mt-0.5 text-[11px] text-[#aaa]"
                      : "mt-1 font-mono-ui text-[10px] text-ink-3"
                  }
                >
                  {a.createdAt}
                </div>
                {a.resolution && (
                  <div
                    className={
                      compact
                        ? "mt-1 text-[11.5px] leading-relaxed text-[#888]"
                        : "mt-1.5 font-sans text-[12px] leading-relaxed text-ink-3"
                    }
                  >
                    处理结论：{a.resolution}
                  </div>
                )}
              </div>
            ))}
          </div>

          {mine.length > 5 && (
            <button
              type="button"
              onClick={() => setMineExpanded((v) => !v)}
              className={
                compact
                  ? "mt-2 w-full text-center text-[12px] text-[#999] underline underline-offset-2"
                  : "mt-3 font-sans text-[12.5px] text-ink-3 underline underline-offset-4 transition-colors hover:text-brick"
              }
            >
              {mineExpanded
                ? "收起"
                : `加载更多（还有 ${mine.length - 5} 条）`}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

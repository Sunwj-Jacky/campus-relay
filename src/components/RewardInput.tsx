"use client";

import { useState } from "react";
import { MAX_REWARD, MIN_REWARD, clampReward } from "@/lib/constants";

/**
 * 报酬金额输入框 —— 支持自由输入，上限 MAX_REWARD。
 * ------------------------------------------------------------
 * 直接把数值绑成受控 input 会有一个问题：
 * 用户选中 "200" 改成 "150" 时，删掉中间字符的瞬间值变成空，
 * 会被立刻夹紧成 1，光标就跳走了，改不上去。
 *
 * 这里用一份原始字符串做受控值：
 *   - 编辑期间保留原文，只在 1~200 区间内才同步给外部；
 *   - 失焦或按回车时做一次夹紧，并回写显示值；
 *   - 外部值变化（点了快捷金额）时同步显示新的值。
 */
export function RewardInput({
  value,
  onChange,
  className = "",
  id,
}: {
  value: number;
  onChange: (v: number) => void;
  className?: string;
  id?: string;
}) {
  const [text, setText] = useState(String(value));
  /* 上一次渲染时的外部值 —— 用来判断外部是不是变了 */
  const [lastValue, setLastValue] = useState(value);

  /* 外部值变化 → 同步显示。
     这里不用 effect，而是在渲染中比对「上次的外部值」，
     避免 effect 里同步 setState 造成的额外渲染。 */
  if (value !== lastValue) {
    setLastValue(value);
    setText(String(value));
  }

  /** 夹紧并回写 */
  const commit = (raw: string) => {
    const n = Number(raw);
    if (raw.trim() === "" || !Number.isFinite(n)) {
      setText(String(value));
      return;
    }
    const clamped = clampReward(n);
    setText(String(clamped));
    if (clamped !== value) onChange(clamped);
  };

  return (
    <input
      id={id}
      type="number"
      inputMode="numeric"
      min={MIN_REWARD}
      max={MAX_REWARD}
      value={text}
      onChange={(e) => {
        const raw = e.target.value;
        setText(raw);
        const n = Number(raw);
        /* 只在合法范围内即时同步；超范围的等失焦再夹紧 */
        if (raw !== "" && Number.isFinite(n) && n >= MIN_REWARD && n <= MAX_REWARD) {
          onChange(n);
        }
      }}
      onBlur={(e) => commit(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          commit((e.target as HTMLInputElement).value);
          (e.target as HTMLInputElement).blur();
        }
      }}
      className={className}
      aria-label="自定义报酬金额"
    />
  );
}

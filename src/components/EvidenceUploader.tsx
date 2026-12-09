"use client";

import { useRef, useState } from "react";

/* ============================================================
   凭证上传 —— 桌面端 / 手机端共用
   ------------------------------------------------------------
   需求：接单的凭证（取物 / 送达）要能像发布委托时上传物品图片一样，
   从手机相册选图、手机直接拍照，或从电脑选择文件。

   实现：
   · <input type="file" accept="image/*" capture="environment">
     —— 手机上会直接调起相机（capture 提示优先用后置摄像头）
   · <input type="file" accept="image/*">
     —— 手机相册 / 电脑文件选择
   读取为 data URL 存进 localStorage，这样三端都能直接展示图片本身。
   ============================================================ */

/** 把 File 读成 data URL（便于放进 localStorage 并直接渲染） */
export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("读取图片失败"));
    reader.readAsDataURL(file);
  });
}

/** 判断是不是 data URL（真实上传的图片） */
export function isRealPhoto(path: string): boolean {
  return path.startsWith("data:image/");
}

export interface EvidenceUploaderProps {
  /** 上传后的回调；拿到 data URL 与文件名 */
  onPick: (photo: { dataUrl: string; name: string }) => void;
  /** 按钮文案 */
  label?: string;
  /** 桌面端样式（手机端用 m-btn） */
  variant?: "desktop" | "mobile";
  /** 二次确认文案，为空则直接上传 */
  hint?: string;
  disabled?: boolean;
  className?: string;
}

export function EvidenceUploader({
  onPick,
  label,
  variant = "desktop",
  hint = "",
  disabled = false,
  className = "",
}: EvidenceUploaderProps) {
  const albumRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const handle = async (file?: File | null) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setErr("请选择图片文件");
      return;
    }
    setBusy(true);
    setErr("");
    try {
      const dataUrl = await fileToDataUrl(file);
      onPick({ dataUrl, name: file.name || "凭证照片" });
    } catch {
      setErr("读取图片失败，请重试");
    } finally {
      setBusy(false);
    }
  };

  const btn =
    variant === "mobile"
      ? "m-btn m-btn-ghost flex-1"
      : "flex min-h-[46px] flex-1 items-center justify-center border border-ink/25 px-4 py-3 text-center font-sans text-[13px] text-ink transition-colors hover:border-forest hover:text-forest";

  return (
    <div className={className}>
      <div className="flex flex-col gap-2 sm:flex-row">
        <button
          type="button"
          disabled={disabled || busy}
          onClick={() => cameraRef.current?.click()}
          className={btn}
        >
          {busy ? "处理中…" : "拍照上传"}
        </button>
        <button
          type="button"
          disabled={disabled || busy}
          onClick={() => albumRef.current?.click()}
          className={btn}
        >
          {busy ? "处理中…" : "从相册 / 电脑选择"}
        </button>
      </div>

      {/* 手机相机：capture 让系统优先打开后置摄像头 */}
      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => {
          void handle(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      {/* 相册 / 电脑文件 */}
      <input
        ref={albumRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          void handle(e.target.files?.[0]);
          e.target.value = "";
        }}
      />

      {(err || hint) && (
        <div className="mt-2 text-[11.5px] leading-relaxed text-ink-3">
          {err || hint}
        </div>
      )}
    </div>
  );
}

"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useSession } from "@/lib/auth";
import { login as doLogin, register as doRegister } from "@/lib/auth-service";
import { TERMS, TERMS_SUMMARY, PRIVACY } from "@/lib/policy-content";
import { MPolicySheet } from "./policy-sheet";
import { IBack, ICheck } from "./icons";

/* ============================================================
   手机端登录 / 注册
   ============================================================ */

const DEMO_ACCOUNTS = [
  { role: "学生", id: "S000001", name: "王子涵", pwd: "RucDemo!2026" },
  { role: "学生", id: "S000199", name: "李嘉诚", pwd: "RucDemo!2026" },
  { role: "管理员", id: "admin_zyc", name: "张奕驰", pwd: "sjk100" },
];

type Status =
  | { kind: "idle" }
  | { kind: "working"; text: string }
  | { kind: "error"; text: string }
  | { kind: "ok"; text: string };

export default function MobileAuth({ mode = "login" }: { mode?: "login" | "register" }) {
  const router = useRouter();
  const { user, login: startSession } = useSession();

  const [tab, setTab] = useState<"login" | "register">(mode);
  const [name, setName] = useState("");
  const [id, setId] = useState("");
  const [pwd, setPwd] = useState("");
  const [pwd2, setPwd2] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [agreed, setAgreed] = useState(false);
  const [sheet, setSheet] = useState<null | "terms" | "privacy">(null);

  const isLogin = tab === "login";

  if (user) {
    return (
      <div className="m-shell">
        <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
          <span className="flex h-[72px] w-[72px] items-center justify-center rounded-full bg-[#eaf7f1] text-[#20a66a]">
            <ICheck size={34} />
          </span>
          <div className="mt-5 text-[17px] font-semibold">你已经登录了</div>
          <div className="mt-2 text-[13px] text-[#999]">
            当前账号 {user.id} · {user.name}
          </div>
          <button
            type="button"
            onClick={() => router.push(user.role === "admin" ? "/admin" : "/mobile/mine")}
            className="m-btn m-btn-red m-btn-block mt-8"
          >
            继续浏览
          </button>
        </div>
      </div>
    );
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (status.kind === "working") return;
    if (!isLogin && !agreed) {
      setStatus({ kind: "error", text: "请先阅读并勾选同意《使用条款》" });
      return;
    }
    setStatus({ kind: "working", text: isLogin ? "正在核验…" : "正在创建账户…" });

    if (isLogin) {
      const res = await doLogin(id, pwd);
      if (!res.ok) {
        setStatus({ kind: "error", text: res.error });
        return;
      }
      startSession(res.user);
      setStatus({ kind: "ok", text: `欢迎回来，${res.user.name}` });
      setTimeout(() => router.push("/mobile/mine"), 700);
    } else {
      const res = await doRegister({
        name,
        studentId: id,
        password: pwd,
        confirmPassword: pwd2,
      });
      if (!res.ok) {
        setStatus({ kind: "error", text: res.error });
        return;
      }
      startSession(res.user);
      setStatus({ kind: "ok", text: `注册成功，欢迎 ${res.user.name}` });
      setTimeout(() => router.push("/mobile/mine"), 700);
    }
  };

  return (
    <div className="m-shell">
      {/* 顶部栏 */}
      <header className="m-topbar">
        <div className="m-topbar-in">
          <button
            type="button"
            onClick={() => router.push("/mobile/mine")}
            className="m-icon-btn"
            aria-label="返回"
          >
            <IBack />
          </button>
          <div className="m-topbar-title">{isLogin ? "登录" : "注册"}</div>
        </div>
      </header>

      <div className="mx-auto w-full max-w-[520px] px-4 pt-6">
        {/* 品牌 */}
        <div className="text-center">
          <div className="text-[20px] font-semibold tracking-tight">校园接力</div>
          <div className="mt-1 text-[12.5px] text-[#999]">Campus Relay · 人大中关村校区</div>
        </div>

        {/* 登录 / 注册 切换 */}
        <div className="mt-7 flex border-b border-[#eee]">
          {(["login", "register"] as const).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => {
                setTab(k);
                setStatus({ kind: "idle" });
              }}
              className={`relative min-h-[40px] flex-1 pb-2.5 pt-1.5 text-[15px] transition-colors ${
                tab === k ? "font-semibold text-[#e5483f]" : "text-[#999]"
              }`}
            >
              {k === "login" ? "登录" : "注册"}
              {tab === k && (
                <span className="absolute inset-x-6 bottom-0 h-[2.5px] rounded-full bg-[#e5483f]" />
              )}
            </button>
          ))}
        </div>

        <form onSubmit={submit} className="mt-1">
          {isLogin ? (
            <>
              <InputBox
                label="学号 / 管理员账号"
                value={id}
                onChange={(v) => {
                  setId(v);
                  setStatus({ kind: "idle" });
                }}
                placeholder="S000001"
                autoComplete="username"
              />
              <InputBox
                label="密码"
                value={pwd}
                onChange={(v) => {
                  setPwd(v);
                  setStatus({ kind: "idle" });
                }}
                placeholder="请输入密码"
                type={showPwd ? "text" : "password"}
                autoComplete="current-password"
                suffix={
                  <button
                    type="button"
                    onClick={() => setShowPwd((s) => !s)}
                    className="flex h-10 w-10 flex-shrink-0 items-center justify-center text-[12px] text-[#aaa]"
                  >
                    {showPwd ? "隐藏" : "显示"}
                  </button>
                }
              />
            </>
          ) : (
            <>
              <InputBox
                label="姓名"
                value={name}
                onChange={(v) => {
                  setName(v);
                  setStatus({ kind: "idle" });
                }}
                placeholder="真实姓名"
                autoComplete="name"
              />
              <InputBox
                label="学号"
                value={id}
                onChange={(v) => {
                  setId(v);
                  setStatus({ kind: "idle" });
                }}
                placeholder="S000001"
                autoComplete="username"
              />
              <InputBox
                label="密码"
                value={pwd}
                onChange={(v) => {
                  setPwd(v);
                  setStatus({ kind: "idle" });
                }}
                placeholder="至少 8 位，含字母与数字"
                type={showPwd ? "text" : "password"}
                autoComplete="new-password"
                suffix={
                  <button
                    type="button"
                    onClick={() => setShowPwd((s) => !s)}
                    className="flex h-10 w-10 flex-shrink-0 items-center justify-center text-[12px] text-[#aaa]"
                  >
                    {showPwd ? "隐藏" : "显示"}
                  </button>
                }
              />
              <InputBox
                label="确认密码"
                value={pwd2}
                onChange={(v) => {
                  setPwd2(v);
                  setStatus({ kind: "idle" });
                }}
                placeholder="再输入一次密码"
                type={showPwd ? "text" : "password"}
                autoComplete="new-password"
                hint="至少 8 位，含字母与数字"
              />
            </>
          )}

          {/* 条款同意 —— APP 常见做法：默认折叠，只勾选，点链接才看全文 */}
          {!isLogin && (
            <div className="mt-4 flex items-start gap-1">
              <button
                type="button"
                role="checkbox"
                aria-checked={agreed}
                aria-label="同意使用条款与隐私政策"
                onClick={() => {
                  setAgreed((v) => !v);
                  if (status.kind !== "idle") setStatus({ kind: "idle" });
                }}
                className={`flex h-[40px] w-[40px] flex-shrink-0 items-center justify-center rounded-[5px] transition-colors ${
                  agreed ? "text-white" : "text-transparent"
                }`}
              >
                <span
                  className={`flex h-[20px] w-[20px] items-center justify-center rounded-[5px] border ${
                    agreed
                      ? "border-[#e5483f] bg-[#e5483f]"
                      : "border-[#d5d5d5] bg-white"
                  }`}
                >
                  <ICheck size={13} />
                </span>
              </button>
              <div className="min-w-0 flex-1 text-[12px] leading-[1.75] text-[#999]">
                我已阅读并同意
                <button
                  type="button"
                  onClick={() => setSheet("terms")}
                  className="mx-0.5 inline-flex min-h-[40px] items-center align-middle text-[#e5483f]"
                >
                  《使用条款》
                </button>
                与
                <button
                  type="button"
                  onClick={() => setSheet("privacy")}
                  className="mx-0.5 inline-flex min-h-[40px] items-center align-middle text-[#e5483f]"
                >
                  《隐私政策》
                </button>
                ，并知悉本平台为课程演示项目，报酬为模拟币。
              </div>
            </div>
          )}

          {status.kind !== "idle" && (
            <div
              className={`mt-3 flex items-start gap-2 rounded-[10px] px-3 py-2.5 text-[12.5px] leading-relaxed ${
                status.kind === "error"
                  ? "bg-[#fff1ef] text-[#d93632]"
                  : status.kind === "ok"
                    ? "bg-[#eaf7f1] text-[#20a66a]"
                    : "bg-[#f6f6f6] text-[#777]"
              }`}
            >
              <span className="mt-px flex-shrink-0 font-semibold">
                {status.kind === "error" ? "✕" : status.kind === "ok" ? "✓" : "⋯"}
              </span>
              <span>{status.text}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={status.kind === "working"}
            className="m-btn m-btn-red m-btn-block mt-5"
          >
            {status.kind === "working" ? "处理中…" : isLogin ? "登录" : "注册并进入"}
          </button>
        </form>

        {/* 演示账号 */}
        <div className="mt-8">
          <div className="text-[12px] text-[#aaa]">演示账号（点击自动填充）</div>
          <div className="mt-2 space-y-2">
            {DEMO_ACCOUNTS.map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => {
                  setTab("login");
                  setId(a.id);
                  setPwd(a.pwd);
                  setStatus({ kind: "idle" });
                }}
                className="flex w-full items-center gap-3 rounded-[10px] border border-[#eee] bg-white px-3 py-2.5 text-left"
              >
                <span
                  className={`m-tag ${a.role === "管理员" ? "m-tag-red" : "m-tag-gray"} !px-2 !py-0.5`}
                >
                  {a.role}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[13px] font-medium">{a.name}</span>
                  <span className="block text-[11.5px] text-[#aaa]">{a.id}</span>
                </span>
                <span className="text-[11.5px] text-[#bbb]">{a.pwd}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6 rounded-[10px] bg-[#f6f6f6] px-3 py-2.5 text-[11.5px] leading-relaxed text-[#999]">
          密码经 PBKDF2-SHA256（120000 次迭代）加盐存储，格式与后端数据库一致，平台不保存明文。
        </div>

        <div className="mt-6 pb-8 text-center">
          <Link
            href="/mobile"
            className="inline-flex min-h-[40px] items-center text-[12px] text-[#bbb] underline underline-offset-2"
          >
            先随便逛逛
          </Link>
        </div>
      </div>

      {/* 条款弹层 */}
      <MPolicySheet
        open={sheet === "terms"}
        onClose={() => setSheet(null)}
        doc={TERMS}
        summary={TERMS_SUMMARY}
      />
      <MPolicySheet
        open={sheet === "privacy"}
        onClose={() => setSheet(null)}
        doc={PRIVACY}
      />
    </div>
  );
}

function InputBox({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  autoComplete,
  hint,
  suffix,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
  autoComplete?: string;
  hint?: string;
  suffix?: React.ReactNode;
}) {
  return (
    <div className="m-input-box">
      <span className="w-[104px] flex-shrink-0 text-[14px] text-[#555]">{label}</span>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        type={type}
        autoComplete={autoComplete}
        className="m-input min-h-[26px] flex-1"
      />
      {suffix}
      {hint && !suffix && <span className="text-[11px] text-[#bbb]">{hint}</span>}
    </div>
  );
}

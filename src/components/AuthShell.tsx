"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import { CampusMap } from "@/components/CampusMap";
import { Stamp, Tag } from "@/components/ui";
import { Footer } from "@/components/Footer";
import { Modal } from "@/components/Modal";
import { useSession } from "@/lib/auth";
import { login as doLogin, register as doRegister } from "@/lib/auth-service";
import { TERMS, TERMS_SUMMARY, PRIVACY } from "@/lib/policy-content";
import type { PolicyBlock } from "@/lib/policy-content";

/* ============================================================
   登录 / 注册 —— 校园地图 + 票据视觉语言
   密码校验使用 PBKDF2-SHA256（120000 次迭代），与 MySQL 中的
   password_hash 格式完全一致，后端接入后仅需替换数据来源。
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

export function AuthShell({ mode }: { mode: "login" | "register" }) {
  const [tab, setTab] = useState<"login" | "register">(mode);
  const [name, setName] = useState("");
  const [id, setId] = useState("");
  const [pwd, setPwd] = useState("");
  const [pwd2, setPwd2] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [focused, setFocused] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [agreed, setAgreed] = useState(false);
  const [doc, setDoc] = useState<null | "terms" | "privacy">(null);

  const router = useRouter();
  const { login: startSession, user, ready } = useSession();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next");

  const isLogin = tab === "login";

  /** 登录成功后的跳转目标：优先 ?next=，其次按角色 */
  const destination = (role: "admin" | "student") =>
    nextPath && nextPath.startsWith("/") && !nextPath.startsWith("//")
      ? nextPath
      : role === "admin"
        ? "/admin"
        : "/hall";

  /** 提交处理 */
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!isLogin && !agreed) {
      setStatus({ kind: "error", text: "请先阅读并勾选同意《使用条款》" });
      return;
    }
    setStatus({ kind: "working", text: "正在核验…" });

    if (isLogin) {
      const res = await doLogin(id, pwd);
      if (!res.ok) {
        setStatus({ kind: "error", text: res.error });
        return;
      }
      startSession(res.user);
      setStatus({ kind: "ok", text: `欢迎回来，${res.user.name}` });
      // 管理员进入管理台，学生进入委托大厅（带 ?next= 时优先）
      setTimeout(() => {
        router.push(destination(res.user.role));
      }, 700);
      return;
    }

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
    setTimeout(() => router.push("/hall"), 700);
  }

  /** 已登录时直接跳转 */
  if (ready && user) {
    return (
      <main className="flex min-h-svh items-center justify-center bg-paper px-5">
        <div className="text-center">
          <Stamp text="SIGNED IN" color="var(--color-forest)" rot={-6} />
          <h1 className="mt-7 font-display text-[26px]">你已经登录了</h1>
          <p className="mt-3 text-[13px] text-ink-3">
            当前账号 {user.id} · {user.name}
          </p>
          <Link
            href={destination(user.role)}
            className="mt-8 inline-block bg-ink px-7 py-3 font-sans text-[13.5px] text-paper"
          >
            继续浏览 →
          </Link>
        </div>
      </main>
    );
  }

  return (
    <div className="min-h-svh bg-paper">
    <main className="grid min-h-svh grid-cols-1 lg:grid-cols-[1fr_1fr]">
      {/* 左：品牌区 */}
      <div className="relative hidden overflow-hidden bg-ink text-paper lg:block">
        <div
          className="absolute inset-0 opacity-[0.13]"
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(240,238,230,0.4) 1px, transparent 1px), linear-gradient(to bottom, rgba(240,238,230,0.4) 1px, transparent 1px)",
            backgroundSize: "48px 48px",
          }}
        />
        <div className="relative flex h-full flex-col justify-between p-12 xl:p-16">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-3">
            <svg width="36" height="36" viewBox="0 0 30 30">
              <circle cx="15" cy="15" r="13" fill="none" stroke="currentColor" strokeWidth="1.1" opacity="0.45" />
              <circle cx="15" cy="15" r="7.5" fill="none" stroke="currentColor" strokeWidth="1.1" opacity="0.7" />
              <path d="M15 2 v26 M2 15 h26" stroke="currentColor" strokeWidth="0.7" opacity="0.35" />
              <circle cx="15" cy="15" r="2.4" fill="var(--color-brick)" />
            </svg>
            <span className="flex flex-col leading-none">
              <span className="font-display text-[19px]">校园接力</span>
              <span className="font-mono-ui text-[9px] uppercase tracking-[0.28em] opacity-55">
                Campus Relay
              </span>
            </span>
          </Link>

          {/* 主文案 */}
          <div className="max-w-[30rem]">
            <motion.h1
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
              className="font-display text-[clamp(2.4rem,4vw,3.6rem)] leading-[1.1] tracking-tight"
            >
              每一段路，
              <br />
              都有人同行。
            </motion.h1>
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5, duration: 0.8 }}
              className="mt-6 font-mono-ui text-[12px] italic tracking-wide text-mustard"
            >
              A little help, one campus away.
            </motion.p>
            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.65, duration: 0.8 }}
              className="mt-7 max-w-[24rem] text-[13.5px] leading-[2] text-paper/60"
            >
              人民大学中关村校区校园物品代领平台。发布委托，或者顺手接下别人的一单。
            </motion.p>

            {/* 地图剪影 */}
            <motion.div
              initial={{ opacity: 0, scale: 1.05 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.4, duration: 1.4, ease: [0.22, 1, 0.36, 1] }}
              className="relative mt-10 h-[230px] overflow-hidden border border-paper/15"
            >
              <div className="absolute inset-0 opacity-45">
                <CampusMap pickupId={46} deliveryId={3} showRoute panZoom={false} />
              </div>
              <div className="absolute inset-0 bg-ink/45" />
              <div className="absolute bottom-4 left-4">
                <Stamp text="RUC" color="var(--color-paper)" rot={-7} />
              </div>
              <div className="absolute bottom-4 right-4 font-mono-ui text-[9px] text-paper/45">
                116.3010°E · 39.9663°N
              </div>
            </motion.div>
          </div>

          {/* 版权 */}
          <div className="font-mono-ui text-[9.5px] text-paper/35">
            地点数据 © OpenStreetMap contributors (ODbL)
          </div>
        </div>
      </div>

      {/* 右：表单区 */}
      <div className="relative flex items-center justify-center px-5 py-16 sm:px-10">
        <div className="paper-grid-fine pointer-events-none absolute inset-0 opacity-50" />

        <div className="relative w-full max-w-[420px]">
          {/* 移动端顶部 logo */}
          <Link
            href="/"
            className="-ml-2 mb-10 flex min-h-[40px] items-center gap-2.5 px-2 lg:hidden"
          >
            <svg width="30" height="30" viewBox="0 0 30 30" className="shrink-0">
              <circle cx="15" cy="15" r="13" fill="none" stroke="currentColor" strokeWidth="1.1" opacity="0.45" />
              <circle cx="15" cy="15" r="7.5" fill="none" stroke="currentColor" strokeWidth="1.1" opacity="0.7" />
              <path d="M15 2 v26 M2 15 h26" stroke="currentColor" strokeWidth="0.7" opacity="0.35" />
              <circle cx="15" cy="15" r="2.4" fill="var(--color-brick)" />
            </svg>
            <span className="flex flex-col leading-none">
              <span className="font-display text-[17px]">校园接力</span>
              <span className="font-mono-ui text-[8.5px] uppercase tracking-[0.28em] opacity-55">
                Campus Relay
              </span>
            </span>
          </Link>

          {/* 切换 —— 下划线用 CSS 过渡滑移，避免 motion layoutId 的 SSR 水合不一致 */}
          <div className="relative mb-9 flex gap-6 border-b border-line">
            {(["login", "register"] as const).map((k) => (
              <button
                key={k}
                onClick={() => {
                  setTab(k);
                  setStatus({ kind: "idle" });
                }}
                className={`relative min-h-[40px] pb-3 font-sans text-[14px] transition-colors ${
                  tab === k ? "text-ink" : "text-ink-3 hover:text-ink-2"
                }`}
              >
                {k === "login" ? "登录" : "注册"}
                {tab === k && (
                  <span className="absolute -bottom-px left-0 h-[2px] w-full bg-brick" />
                )}
              </button>
            ))}
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={tab}
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            >
              <h2 className="font-display text-[27px] leading-tight">
                {isLogin ? "欢迎回来" : "创建账号"}
              </h2>
              <p className="mt-2 text-[13px] text-ink-3">
                {isLogin ? "登录后继续你的校园接力" : "一个学号，发布与接单都可以"}
              </p>

              <form onSubmit={handleSubmit} className="mt-9 space-y-5">
                {!isLogin && (
                  <Field
                    label="姓名"
                    value={name}
                    onChange={setName}
                    placeholder="真实姓名"
                    focused={focused === "name"}
                    onFocus={() => setFocused("name")}
                    onBlur={() => setFocused(null)}
                    autoComplete="name"
                  />
                )}

                <Field
                  label={isLogin ? "学号 / 管理员账号" : "学号"}
                  value={id}
                  onChange={(v) => {
                    setId(v);
                    if (status.kind !== "idle") setStatus({ kind: "idle" });
                  }}
                  placeholder={isLogin ? "S000001" : "S000001"}
                  focused={focused === "id"}
                  onFocus={() => setFocused("id")}
                  onBlur={() => setFocused(null)}
                  autoComplete="username"
                />

                <div>
                  <div className="mb-2 flex items-baseline justify-between">
                    <label className="font-mono-ui text-[10px] uppercase tracking-[0.2em] text-ink-3">
                      密码
                    </label>
                    {isLogin && (
                      <button
                        type="button"
                        className="-my-2 min-h-[40px] px-1 font-mono-ui text-[10px] text-ink-3 underline-sweep hover:text-brick"
                      >
                        忘记密码？
                      </button>
                    )}
                  </div>
                  <div
                    className={`flex items-center border-b bg-transparent transition-colors ${
                      focused === "pwd" ? "border-brick" : "border-ink/25"
                    }`}
                  >
                    <input
                      type={showPwd ? "text" : "password"}
                      value={pwd}
                      onChange={(e) => {
                        setPwd(e.target.value);
                        if (status.kind !== "idle") setStatus({ kind: "idle" });
                      }}
                      onFocus={() => setFocused("pwd")}
                      onBlur={() => setFocused(null)}
                      placeholder="••••••••"
                      autoComplete={isLogin ? "current-password" : "new-password"}
                      className="w-full bg-transparent py-2.5 font-mono-ui text-[15px] tracking-widest outline-none placeholder:text-ink-3/45"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPwd(!showPwd)}
                      className="-my-2 min-h-[40px] px-1 font-mono-ui text-[10px] text-ink-3 transition-colors hover:text-brick"
                    >
                      {showPwd ? "隐藏" : "显示"}
                    </button>
                  </div>
                </div>

                {!isLogin && (
                  <div>
                    <div className="mb-2 flex items-baseline justify-between">
                      <label className="font-mono-ui text-[10px] uppercase tracking-[0.2em] text-ink-3">
                        确认密码
                      </label>
                      <span className="font-mono-ui text-[9.5px] text-ink-3/70">
                        至少 8 位，含字母与数字
                      </span>
                    </div>
                    <div
                      className={`border-b bg-transparent transition-colors ${
                        focused === "pwd2" ? "border-brick" : "border-ink/25"
                      }`}
                    >
                      <input
                        type={showPwd ? "text" : "password"}
                        value={pwd2}
                        onChange={(e) => {
                          setPwd2(e.target.value);
                          if (status.kind !== "idle") setStatus({ kind: "idle" });
                        }}
                        onFocus={() => setFocused("pwd2")}
                        onBlur={() => setFocused(null)}
                        placeholder="••••••••"
                        autoComplete="new-password"
                        className="w-full bg-transparent py-2.5 font-mono-ui text-[15px] tracking-widest outline-none placeholder:text-ink-3/45"
                      />
                    </div>
                  </div>
                )}

                {!isLogin && (
                  <div className="flex items-start gap-2.5 pt-1">
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={agreed}
                      aria-label="同意使用条款与隐私政策"
                      onClick={() => {
                        setAgreed((v) => !v);
                        if (status.kind !== "idle") setStatus({ kind: "idle" });
                      }}
                      /* 视觉 18px，用伪元素把点击区域扩到 40px */
                      className={`relative mt-px flex h-[18px] w-[18px] flex-shrink-0 items-center justify-center border transition-colors before:absolute before:-left-[11px] before:-top-[11px] before:h-[40px] before:w-[40px] before:content-[''] ${
                        agreed
                          ? "border-brick bg-brick text-paper"
                          : "border-ink/30 bg-transparent text-transparent"
                      }`}
                    >
                      <span className="relative block h-[9px] w-[9px]">
                        <span className="absolute left-0 top-1/2 h-px w-[7px] rotate-45 bg-current" />
                        <span className="absolute left-[4px] top-[1px] h-[9px] w-[2px] rotate-[-45deg] bg-current" />
                      </span>
                    </button>
                    <div className="text-[12px] leading-[1.75] text-ink-3">
                      我已阅读并同意
                      <button
                        type="button"
                        onClick={() => setDoc("terms")}
                        className="underline-sweep mx-0.5 inline-flex min-h-[40px] items-center py-1 text-brick"
                      >
                        《使用条款》
                      </button>
                      与
                      <button
                        type="button"
                        onClick={() => setDoc("privacy")}
                        className="underline-sweep mx-0.5 inline-flex min-h-[40px] items-center py-1 text-brick"
                      >
                        《隐私政策》
                      </button>
                      ，并知悉本平台为课程演示项目，报酬为模拟币。
                    </div>
                  </div>
                )}

                {/* 状态提示 */}
                <AnimatePresence>
                  {status.kind !== "idle" && (
                    <motion.div
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      className={`flex items-start gap-2 border px-3 py-2.5 font-mono-ui text-[11px] leading-relaxed ${
                        status.kind === "error"
                          ? "border-brick/40 bg-brick/8 text-brick"
                          : status.kind === "ok"
                            ? "border-forest/40 bg-forest/8 text-forest"
                            : "border-line bg-paper-2/40 text-ink-3"
                      }`}
                    >
                      <span className="shrink-0">
                        {status.kind === "error" ? "✕" : status.kind === "ok" ? "✓" : "⋯"}
                      </span>
                      <span>{status.text}</span>
                    </motion.div>
                  )}
                </AnimatePresence>

                <button
                  type="submit"
                  disabled={status.kind === "working"}
                  className="group relative w-full overflow-hidden bg-ink py-3.5 font-sans text-[14px] text-paper transition-colors hover:text-ink disabled:opacity-60"
                >
                  <span className="absolute inset-0 origin-bottom scale-y-0 bg-mustard transition-transform duration-500 ease-[cubic-bezier(.22,1,.36,1)] group-hover:scale-y-100" />
                  <span className="relative z-10">
                    {status.kind === "working"
                      ? "正在核验…"
                      : isLogin
                        ? "登录"
                        : "注册并进入"}
                  </span>
                </button>

                {/* 密码规则提示 */}
                {!isLogin && (
                  <p className="font-mono-ui text-[10px] leading-[1.9] text-ink-3/75">
                    密码经 PBKDF2-SHA256（120000 次迭代）加盐存储，
                    格式与后端数据库一致，平台不保存明文。
                  </p>
                )}
              </form>

              {/* 测试账号 */}
              <div className="mt-9 border border-line bg-paper-2/40 p-4">
                <div className="font-mono-ui text-[9.5px] uppercase tracking-[0.22em] text-ink-3">
                  课程测试账号
                </div>
                <div className="mt-3 space-y-1.5">
                  {DEMO_ACCOUNTS.map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => {
                        setId(a.id);
                        setPwd(a.pwd);
                        setStatus({ kind: "idle" });
                      }}
                      className="flex min-h-[40px] w-full items-center gap-3 px-2 py-1.5 text-left transition-colors hover:bg-paper"
                    >
                      <Tag tone={a.role === "管理员" ? "brick" : "default"}>{a.role}</Tag>
                      <span className="font-mono-ui text-[11px] text-ink-2">{a.id}</span>
                      <span className="font-sans text-[11.5px] text-ink-3">{a.name}</span>
                      <span className="ml-auto font-mono-ui text-[9.5px] text-ink-3/70">
                        点击填入 →
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <p className="mt-7 text-center text-[12.5px] text-ink-3">
                {isLogin ? "还没有账户？" : "已经有账号了？"}{" "}
                <button
                  onClick={() => {
                    setTab(isLogin ? "register" : "login");
                    setStatus({ kind: "idle" });
                  }}
                  className="underline-sweep inline-flex min-h-[40px] items-center text-brick"
                >
                  {isLogin ? "立即注册" : "去登录"}
                </button>
              </p>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </main>

    <Footer />

    {/* 条款全文弹层 */}
    <Modal
      open={doc === "terms"}
      onClose={() => setDoc(null)}
      eyebrow="CAMPUS RELAY / LEGAL"
      en="Legal"
      title="使用条款"
      width="max-w-[680px]"
    >
      <ul className="mb-7 space-y-2.5 border-l-2 border-brick/40 pl-4">
        {TERMS_SUMMARY.map((t, i) => (
          <li key={i} className="flex gap-2.5 text-[13px] leading-[1.95] text-ink-2">
            <span className="mt-[9px] h-[4px] w-[4px] shrink-0 rounded-full bg-brick" />
            <span>{t}</span>
          </li>
        ))}
      </ul>
      {TERMS.sections.map((s) => (
        <section key={s.id} className="mt-7 first:mt-0">
          <h3 className="font-display text-[17px]">
            <span className="mr-2 font-mono-ui text-[11px] text-brick">{s.num}</span>
            {s.title}
          </h3>
          <div className="mt-3 space-y-2.5">
            {s.blocks.map((b, i) => (
              <DocBlock key={i} block={b} />
            ))}
          </div>
        </section>
      ))}
    </Modal>

    <Modal
      open={doc === "privacy"}
      onClose={() => setDoc(null)}
      eyebrow="CAMPUS RELAY / LEGAL"
      en="Legal"
      title="隐私政策"
      width="max-w-[680px]"
    >
      {PRIVACY.sections.map((s) => (
        <section key={s.id} className="mt-7 first:mt-0">
          <h3 className="font-display text-[17px]">
            <span className="mr-2 font-mono-ui text-[11px] text-brick">{s.num}</span>
            {s.title}
          </h3>
          <div className="mt-3 space-y-2.5">
            {s.blocks.map((b, i) => (
              <DocBlock key={i} block={b} />
            ))}
          </div>
        </section>
      ))}
    </Modal>
    </div>
  );
}

/* ---------- 条款内容块 ---------- */
function DocBlock({ block }: { block: PolicyBlock }) {
  if (block.kind === "p") {
    return <p className="text-[13.5px] leading-[2] text-ink-2">{block.text}</p>;
  }
  if (block.kind === "h") {
    return <h4 className="font-display text-[15px]">{block.text}</h4>;
  }
  if (block.kind === "note") {
    return (
      <p className="border-l-2 border-mustard bg-mustard/8 px-4 py-2.5 text-[12.5px] leading-[1.95] text-ink-2">
        {block.text}
      </p>
    );
  }
  if (block.kind === "list") {
    return (
      <ul className="space-y-1.5">
        {block.items.map((it, i) => (
          <li key={i} className="flex gap-2.5 text-[13px] leading-[1.9] text-ink-2">
            <span className="mt-[8px] h-[3px] w-[3px] shrink-0 rounded-full bg-brick/70" />
            <span>{it}</span>
          </li>
        ))}
      </ul>
    );
  }
  if (block.kind === "flow") {
    return (
      <ol className="space-y-1">
        {block.steps.map((st, i) => (
          <li key={i} className="flex gap-2.5 text-[13px] leading-[1.9] text-ink-2">
            <span className="flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border border-line font-mono-ui text-[9px] text-ink-3">
              {i + 1}
            </span>
            <span>{st}</span>
          </li>
        ))}
      </ol>
    );
  }
  /* table */
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[420px] border-collapse text-left">
        <thead>
          <tr className="border-y border-line">
            {block.head.map((h) => (
              <th
                key={h}
                className="py-2 pr-4 font-mono-ui text-[10px] uppercase tracking-[0.14em] text-ink-3"
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {block.rows.map((r, ri) => (
            <tr key={ri} className="border-b border-line/60">
              {r.map((c, ci) => (
                <td
                  key={ci}
                  className={`py-2.5 pr-4 align-top text-[12.5px] leading-[1.8] ${
                    ci === 0 ? "font-medium text-ink" : "text-ink-2"
                  }`}
                >
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  focused,
  onFocus,
  onBlur,
  type = "text",
  autoComplete,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  focused: boolean;
  onFocus: () => void;
  onBlur: () => void;
  type?: string;
  autoComplete?: string;
}) {
  return (
    <div>
      <label className="mb-2 block font-mono-ui text-[10px] uppercase tracking-[0.2em] text-ink-3">
        {label}
      </label>
      <div
        className={`border-b bg-transparent transition-colors ${
          focused ? "border-brick" : "border-ink/25"
        }`}
      >
        <input
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={onFocus}
          onBlur={onBlur}
          placeholder={placeholder}
          autoComplete={autoComplete}
          className="w-full bg-transparent py-2.5 font-sans text-[15px] outline-none placeholder:text-ink-3/45"
        />
      </div>
    </div>
  );
}

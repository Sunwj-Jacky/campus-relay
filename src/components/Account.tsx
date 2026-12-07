"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { motion } from "motion/react";
import { Nav } from "@/components/Nav";
import { Footer } from "@/components/Footer";
import { Tag, Stamp, Reveal, StatCell, SectionNum } from "@/components/ui";
import { LoadMore } from "@/components/LoadMore";
import { useLoadMore } from "@/lib/use-load-more";
import { useCurrentAccount, type CurrentAccount } from "@/lib/use-current-account";
import { useSession } from "@/lib/auth";
import {
  BALANCES,
  CREDITS,
  getStudent,
  acceptancesOf,
  tasksOf,
  END_TYPE_LABEL,
  STATUS_LABEL,
  type Student,
} from "@/lib/campus";
import { statusTone } from "@/lib/map-colors";

/* ============================================================
   我的账户 —— 真实 CurrencyLedger / CreditLedger 投影
   ============================================================ */

const TABS = [
  { key: "wallet", label: "钱包", en: "Wallet" },
  { key: "credit", label: "信誉", en: "Credit" },
  { key: "profile", label: "资料", en: "Profile" },
] as const;

export function Account() {
  const [tab, setTab] = useState<(typeof TABS)[number]["key"]>("wallet");
  const account = useCurrentAccount();
  const { user } = useSession();

  /* 未登录 */
  if (!user) {
    return (
      <main className="min-h-svh bg-paper pt-16">
        <Nav />
        <div className="mx-auto max-w-[900px] px-5 py-24 text-center">
          <Stamp text="401" color="var(--color-ink-3)" />
          <p className="mt-6 font-display text-2xl">请先登录后查看账户</p>
          <p className="mt-3 font-sans text-[13px] leading-relaxed text-ink-3">
            登录后可以看到自己的钱包余额、冻结金额、信誉分与接单记录。
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link
              href="/login?next=/account"
              className="inline-flex min-h-[46px] items-center justify-center bg-ink px-6 py-3 font-sans text-[13px] text-paper"
            >
              去登录
            </Link>
            <Link
              href="/register?next=/account"
              className="inline-flex min-h-[46px] items-center justify-center border border-ink/25 px-6 py-3 font-sans text-[13px] text-ink-3"
            >
              注册账号
            </Link>
          </div>
        </div>
      </main>
    );
  }

  /* 管理员：不在 Student 表里，没有钱包/信誉账本 */
  if (!account?.student && account?.role === "admin") {
    return <AdminAccountView account={account} />;
  }

  /* 前端阶段本地注册的学生：没有数据库账本 */
  if (!account?.student) {
    return <LocalStudentView account={account} />;
  }

  const me = account.student;

  return (
    <main className="min-h-svh bg-paper pt-16">
      <Nav />
      <div className="mx-auto max-w-[1500px] px-5 py-8 sm:px-8">
        <Reveal>
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6 sm:gap-6">
            <div>
              <SectionNum n="05" label="我的账户" en="My Account" />
              <h1 className="mt-4 font-display text-[clamp(26px,7vw,56px)] leading-none">
                {me.name}
                <span className="ml-2 font-mono-ui text-[12px] tracking-[0.1em] text-ink-3 sm:ml-4 sm:text-[13px] sm:tracking-[0.2em]">
                  {me.id}
                </span>
              </h1>
            </div>
            <div className="flex flex-wrap gap-x-6 gap-y-3 sm:gap-8">
              <StatCell label="Balance 余额" value={`¥${me.balance}`} tone="forest" />
              <StatCell label="Frozen 冻结" value={`¥${me.frozen}`} tone="mustard" />
              <StatCell
                label="Credit 信誉"
                value={me.score}
                tone={me.score >= 0 ? "forest" : "brick"}
                sub={me.score >= 0 ? "良好" : "需改善"}
              />
            </div>
          </div>
        </Reveal>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
          <div className="no-scrollbar -mx-5 flex gap-1 overflow-x-auto border-b border-line px-5 sm:mx-0 sm:px-0">
            {TABS.map((t) => (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className={`relative shrink-0 px-3 py-3 font-sans text-[14px] transition-colors sm:px-5 ${
                  tab === t.key ? "text-ink" : "text-ink-3 hover:text-ink"
                }`}
              >
                {t.label}
                <span className="ml-2 hidden font-mono-ui text-[9px] uppercase tracking-[0.2em] opacity-50 sm:inline">
                  {t.en}
                </span>
                {tab === t.key && (
                  <motion.span
                    layoutId="acct-underline"
                    className="absolute inset-x-0 -bottom-px h-[2px] bg-brick"
                  />
                )}
              </button>
            ))}
          </div>
          <span className="font-mono-ui text-[10px] uppercase tracking-[0.2em] text-ink-3">
            Student · account_status = {me.status}
          </span>
        </div>

        <div className="mt-8">
          {tab === "wallet" && <Wallet me={me} />}
          {tab === "credit" && <Credit studentId={me.id} />}
          {tab === "profile" && <Profile me={me} />}
        </div>
      </div>

      <Footer />
    </main>
  );
}

/* ---------- 钱包：CurrencyLedger ---------- */

function Wallet({ me }: { me: Student }) {
  const bal = BALANCES[me.id] ?? { balance: 0, frozen: 0 };
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
      <div className="border border-line bg-paper p-4 sm:p-6">
        <h2 className="font-display text-xl">账户余额</h2>
        <p className="mt-1 font-mono-ui text-[11px] text-ink-3">
          CurrencyLedger · UNIQUE(transaction_id, student_id)
        </p>

        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          <div className="border border-line bg-paper-2 p-5">
            <span className="font-mono-ui text-[10px] uppercase tracking-[0.2em] text-ink-3">
              可用余额
            </span>
            <div className="mt-2 font-display text-[32px] leading-none text-forest sm:text-[42px]">
              ¥{bal.balance}
            </div>
          </div>
          <div className="border border-line bg-paper-2 p-5">
            <span className="font-mono-ui text-[10px] uppercase tracking-[0.2em] text-ink-3">
              冻结中
            </span>
            <div className="mt-2 font-display text-[32px] leading-none text-mustard-deep sm:text-[42px]">
              ¥{bal.frozen}
            </div>
          </div>
        </div>

        <div className="mt-6 border-t border-line pt-5">
          <span className="font-mono-ui text-[10px] uppercase tracking-[0.2em] text-ink-3">
            账本规则
          </span>
          <ul className="mt-3 space-y-2 font-sans text-[13px] leading-relaxed text-ink-3">
            <li>· 发布委托时，报酬金额从可用余额转入冻结金额（FREEZE）。</li>
            <li>· 双方确认后解冻并支付给接单人（SETTLEMENT）。</li>
            <li>· 取消时原路退回（REFUND）。</li>
            <li>· 申诉成立的补偿同样通过账本记录（APPEAL_ADJUSTMENT）。</li>
          </ul>
        </div>
      </div>

      <div className="border border-line bg-paper p-4 sm:p-6">
        <h2 className="font-display text-xl">发布 / 接单</h2>
        <div className="mt-4 space-y-3">
          <StatCell label="Published 发布" value={me.publishedCount} />
          <StatCell label="Accepted 接单" value={me.acceptedCount} tone="forest" />
          <StatCell label="Completed 完成" value={me.completedCount} tone="mustard" />
        </div>
        <div className="mt-6 border-t border-line pt-5">
          <span className="font-mono-ui text-[10px] uppercase tracking-[0.2em] text-ink-3">
            注册时间
          </span>
          <p className="mt-1 font-mono-ui text-[12px]">{me.registeredAt}</p>
        </div>
      </div>
    </div>
  );
}

/* ---------- 信誉：CreditLedger ---------- */

function Credit({ studentId }: { studentId: string }) {
  const score = CREDITS[studentId] ?? 0;
  const accs = acceptancesOf(studentId);

  const rows = useMemo(() => {
    return accs
      .map((a) => {
        const delta =
          a.endType === "COMPLETED" ? 2 : a.endType === "AGENT_WITHDRAW" || a.endType === "TIMEOUT" ? -5 : 0;
        return { a, delta };
      })
      .sort((x, y) => (y.a.endedAt || y.a.acceptedAt).localeCompare(x.a.endedAt || x.a.acceptedAt));
  }, [accs]);

  const tone = (n: number) => (n > 0 ? "forest" : n < 0 ? "brick" : "default");

  /* 分页加载 */
  const paged = useLoadMore(rows);

  return (
    <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
      <div className="border border-line bg-paper p-4 sm:p-6">
        <h2 className="font-display text-xl">信誉分</h2>
        <p className="mt-1 font-mono-ui text-[11px] text-ink-3">
          CreditLedger · CHECK(score_change &lt;&gt; 0)
        </p>
        <div className="mt-5 font-display text-[clamp(40px,14vw,64px)] leading-none text-brick">{score}</div>

        <div className="mt-6 space-y-2 border-t border-line pt-5 font-sans text-[13px] text-ink-3">
          <p>· 完成一次代领 +2</p>
          <p>· 主动撤回 / 超时 −5</p>
          <p>· 收到差评 −1</p>
          <p>· 申诉成立可恢复信誉分</p>
        </div>
      </div>

      <div className="border border-line bg-paper">
        <div className="border-b border-line px-4 py-3.5 sm:px-6 sm:py-4">
          <h2 className="font-display text-xl">接单记录</h2>
          <span className="font-mono-ui text-[10px] uppercase tracking-[0.2em] text-ink-3">
            TaskAcceptance · {accs.length} records
          </span>
        </div>
        <div className="divide-y divide-line">
          {rows.length === 0 && (
            <p className="px-6 py-10 text-center font-sans text-[14px] text-ink-3">
              暂无接单记录
            </p>
          )}
          {paged.visible.map(({ a, delta }) => (
            <div key={a.id} className="flex items-center gap-3 px-4 py-4 sm:gap-4 sm:px-6">
              <span className="font-mono-ui text-[10px] text-ink-3">#{a.id}</span>
              <div className="min-w-0 flex-1">
                <div className="font-sans text-[14px]">
                  {a.endType ? END_TYPE_LABEL[a.endType] : "进行中"}
                </div>
                <div className="mt-0.5 font-mono-ui text-[10px] text-ink-3">
                  {a.acceptedAt}
                  {a.endReason ? ` · ${a.endReason}` : ""}
                </div>
              </div>
              {delta !== 0 && (
                <Tag tone={tone(delta) as "forest" | "brick" | "default"}>
                  {delta > 0 ? `+${delta}` : delta}
                </Tag>
              )}
            </div>
          ))}
          <LoadMore
            shown={paged.shown}
            total={paged.total}
            onMore={paged.loadMore}
            onAll={paged.loadAll}
            variant="desktop"
          />
        </div>
      </div>
    </div>
  );
}

/* ---------- 资料 ---------- */

function Profile({ me }: { me: Student }) {
  const published = tasksOf(me.id);
  const paged = useLoadMore(published);
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="border border-line bg-paper p-4 sm:p-6">
        <h2 className="font-display text-xl">账户资料</h2>
        <dl className="mt-4 space-y-3 font-mono-ui text-[12px]">
          {[
            ["student_id", me.id],
            ["name", me.name],
            ["registered_at", me.registeredAt],
            ["account_status", me.status],
            ["balance", String(me.balance)],
            ["frozen", String(me.frozen)],
            ["credit score", String(me.score)],
          ].map(([k, v]) => (
            <div key={k} className="flex justify-between border-b border-line pb-2">
              <dt className="text-ink-3">{k}</dt>
              <dd className="text-ink">{v}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="border border-line bg-paper">
        <div className="border-b border-line px-4 py-3.5 sm:px-6 sm:py-4">
          <h2 className="font-display text-xl">我发布的委托</h2>
          <span className="font-mono-ui text-[10px] uppercase tracking-[0.2em] text-ink-3">
            Task · publisher_id = {me.id}
          </span>
        </div>
        <div className="divide-y divide-line">
          {published.length === 0 && (
            <p className="px-6 py-10 text-center font-sans text-[14px] text-ink-3">
              暂无发布记录
            </p>
          )}
          {paged.visible.map((t) => (
            <Link key={t.id}
              href={`/order/${t.id}`}
              className="flex items-center gap-2 px-4 py-4 transition-colors hover:bg-paper-2 sm:gap-4 sm:px-6"
            >
              <div className="min-w-0 flex-1">
                <div className="truncate font-sans text-[14px]">{t.title}</div>
                <div className="mt-0.5 font-mono-ui text-[10px] text-ink-3">{t.code}</div>
              </div>
              <Tag tone={statusTone(t.status)}>{STATUS_LABEL[t.status]}</Tag>
              <span className="font-display text-[18px] text-brick">¥{t.reward}</span>
            </Link>
          ))}
          <LoadMore
            shown={paged.shown}
            total={paged.total}
            onMore={paged.loadMore}
            onAll={paged.loadAll}
            variant="desktop"
          />
        </div>
      </div>
    </div>
  );
}

/* ---------- 管理员视图：管理员不在 Student 表中，没有钱包账本 ---------- */

function AdminAccountView({ account }: { account: CurrentAccount | null }) {
  return (
    <main className="min-h-svh bg-paper pt-16">
      <Nav />
      <div className="mx-auto max-w-[1500px] px-5 py-8 sm:px-8">
        <Reveal>
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6 sm:gap-6">
            <div>
              <SectionNum n="05" label="我的账户" en="My Account" />
              <h1 className="mt-4 font-display text-[clamp(26px,7vw,56px)] leading-none">
                {account?.name ?? "管理员"}
                <span className="ml-2 font-mono-ui text-[12px] tracking-[0.1em] text-ink-3 sm:ml-4 sm:text-[13px] sm:tracking-[0.2em]">
                  {account?.id ?? ""}
                </span>
              </h1>
            </div>
            <div className="flex flex-wrap gap-x-6 gap-y-3 sm:gap-8">
              <StatCell label="Role 角色" value="管理员" tone="brick" />
            </div>
          </div>
        </Reveal>

        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          <div className="border border-line bg-paper p-4 sm:p-6">
            <h2 className="font-display text-xl">账户资料</h2>
            <dl className="mt-4 space-y-3 font-mono-ui text-[12px]">
              {[
                ["username", account?.id ?? "—"],
                ["name", account?.name ?? "—"],
                ["account_role", "ADMINISTRATOR"],
                ["account_status", account?.status ?? "ACTIVE"],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between border-b border-line pb-2">
                  <dt className="text-ink-3">{k}</dt>
                  <dd className="text-ink">{v}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-5 font-sans text-[12.5px] leading-relaxed text-ink-3">
              管理员账号不参与委托发布与接单，因此没有钱包余额、冻结金额和信誉分账本。
              你的主要工作是在管理台处理申诉。
            </p>
          </div>

          <div className="border border-line bg-paper">
            <div className="border-b border-line px-4 py-3.5 sm:px-6 sm:py-4">
              <h2 className="font-display text-xl">管理台</h2>
              <span className="font-mono-ui text-[10px] uppercase tracking-[0.2em] text-ink-3">
                Appeal · Administrator
              </span>
            </div>
            <div className="p-4 sm:p-6">
              <p className="font-sans text-[13px] leading-relaxed text-ink-3">
                进入申诉管理台，处理用户提交的待审申诉，并同步资金与信誉的账本调整。
              </p>
              <Link
                href="/admin"
                className="mt-5 inline-flex min-h-[46px] items-center justify-center bg-brick px-6 py-3 font-sans text-[13px] text-paper"
              >
                进入管理台
              </Link>
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </main>
  );
}

/* ---------- 本地注册的学生视图：还没进数据库快照 ---------- */

function LocalStudentView({ account }: { account: CurrentAccount | null }) {
  return (
    <main className="min-h-svh bg-paper pt-16">
      <Nav />
      <div className="mx-auto max-w-[1500px] px-5 py-8 sm:px-8">
        <Reveal>
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6 sm:gap-6">
            <div>
              <SectionNum n="05" label="我的账户" en="My Account" />
              <h1 className="mt-4 font-display text-[clamp(26px,7vw,56px)] leading-none">
                {account?.name ?? ""}
                <span className="ml-2 font-mono-ui text-[12px] tracking-[0.1em] text-ink-3 sm:ml-4 sm:text-[13px] sm:tracking-[0.2em]">
                  {account?.id ?? ""}
                </span>
              </h1>
            </div>
            <div className="flex flex-wrap gap-x-6 gap-y-3 sm:gap-8">
              <StatCell label="Balance 余额" value="¥0" tone="forest" />
              <StatCell label="Frozen 冻结" value="¥0" tone="mustard" />
              <StatCell label="Credit 信誉" value="0" tone="forest" sub="良好" />
            </div>
          </div>
        </Reveal>

        <div className="mt-8 border border-line bg-paper p-4 sm:p-6">
          <h2 className="font-display text-xl">账户资料</h2>
          <dl className="mt-4 space-y-3 font-mono-ui text-[12px]">
            {[
              ["student_id", account?.id ?? "—"],
              ["name", account?.name ?? "—"],
              ["account_status", account?.status ?? "ACTIVE"],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between border-b border-line pb-2">
                <dt className="text-ink-3">{k}</dt>
                <dd className="text-ink">{v}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-5 font-sans text-[12.5px] leading-relaxed text-ink-3">
            这是你刚在本机注册的账号，还没有同步进数据库快照，
            所以暂时没有钱包流水、接单记录和信誉分账本。
          </p>
        </div>
      </div>
      <Footer />
    </main>
  );
}

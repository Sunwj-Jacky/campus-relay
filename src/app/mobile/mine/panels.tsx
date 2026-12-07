"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "@/lib/auth";
import { LoadMore } from "@/components/LoadMore";
import { useLoadMore } from "@/lib/use-load-more";
import {
  BALANCES,
  CREDITS,
  getStudent,
  getTask,
  acceptancesOf,
  tasksOf,
  END_TYPE_LABEL,
  STATUS_LABEL,
} from "@/lib/campus";
import { MSection, MEmpty } from "../shell";
import { IBack } from "../icons";

/* ============================================================
   手机端「我的」子页面
   钱包 / 信誉 / 资料 / 我的委托 / 我接的单
   ============================================================ */

function useStudentId(): string | null {
  const { user } = useSession();
  return user?.role === "student" ? user.id : null;
}

/* ---------- 钱包 ---------- */

export function MobileWallet() {
  const sid = useStudentId();
  const router = useRouter();
  const me = sid ? getStudent(sid) : undefined;

  if (!me) {
    return (
      <div className="m-shell">
        <MEmpty
          title="请先登录"
          sub="登录后可以查看余额、冻结金额与账本流水。"
          action={
            <Link href="/mobile/login" className="m-btn m-btn-red">
              去登录
            </Link>
          }
        />
      </div>
    );
  }

  const bal = BALANCES[me.id] ?? { balance: 0, frozen: 0 };

  return (
    <div className="m-shell">
      <Header title="我的钱包" onBack={() => router.back()} />
      <div className="mx-auto max-w-[520px]">
        {/* 余额卡 */}
        <div className="m-hero px-4 pb-8 pt-4">
          <div className="mx-auto max-w-[520px]">
            <div className="text-[12px] text-white/75">可用余额</div>
            <div className="mt-1 text-[34px] font-bold leading-none text-white">
              <span className="text-[19px]">¥</span>
              {bal.balance.toFixed(2)}
            </div>
            <div className="mt-4 flex gap-6">
              <div>
                <div className="text-[11.5px] text-white/70">冻结中</div>
                <div className="mt-0.5 text-[17px] font-semibold text-white">
                  ¥{bal.frozen.toFixed(2)}
                </div>
              </div>
              <div>
                <div className="text-[11.5px] text-white/70">信誉分</div>
                <div className="mt-0.5 text-[17px] font-semibold text-white">{me.score}</div>
              </div>
            </div>
          </div>
        </div>

        <MSection title="账本规则">
          <div className="px-4 py-3 text-[12px] leading-relaxed text-[#777]">
            <p>· 发布委托时，报酬金额从可用余额转入冻结金额（FREEZE）。</p>
            <p>· 双方确认后解冻并支付给接单人（SETTLEMENT）。</p>
            <p>· 取消时原路退回（REFUND）。</p>
            <p>· 申诉成立的补偿同样通过账本记录（APPEAL_ADJUSTMENT）。</p>
          </div>
        </MSection>

        <MSection title="发布与接单">
          <div className="px-4 py-1">
            <KV k="发布委托" v={`${me.publishedCount} 单`} />
            <KV k="接单" v={`${me.acceptedCount} 单`} />
            <KV k="完成" v={`${me.completedCount} 单`} />
            <KV k="注册时间" v={me.registeredAt} />
          </div>
        </MSection>

        <div className="px-4 py-3 text-center text-[11px] text-[#bbb]">
          CurrencyLedger · UNIQUE(transaction_id, student_id)
        </div>
      </div>
    </div>
  );
}

/* ---------- 信誉 ---------- */

export function MobileCredit() {
  const sid = useStudentId();
  const router = useRouter();
  const me = sid ? getStudent(sid) : undefined;

  const score = CREDITS[sid ?? ""] ?? 0;
  const accs = sid ? acceptancesOf(sid) : [];
  const rows = accs
    .map((a) => {
      const delta =
        a.endType === "COMPLETED"
          ? 2
          : a.endType === "AGENT_WITHDRAW" || a.endType === "TIMEOUT"
            ? -5
            : 0;
      return { a, delta };
    })
    .sort((x, y) =>
      (y.a.endedAt || y.a.acceptedAt).localeCompare(x.a.endedAt || x.a.acceptedAt),
    );

  /* 分页加载 */
  const paged = useLoadMore(rows);

  if (!me) {
    return (
      <div className="m-shell">
        <MEmpty
          title="请先登录"
          sub="登录后可以查看信誉分与接单记录。"
          action={
            <Link href="/mobile/login" className="m-btn m-btn-red">
              去登录
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="m-shell">
      <Header title="信誉与评价" onBack={() => router.back()} />
      <div className="mx-auto max-w-[520px]">
        <div className="m-card m-card-pad mt-3 flex items-center gap-4">
          <div className="m-num text-[36px] font-bold leading-none text-[#e5483f]">{score}</div>
          <div className="min-w-0 flex-1">
            <div className="text-[14px] font-medium">
              {score >= 0 ? "信誉良好" : "信誉需改善"}
            </div>
            <div className="mt-1 text-[11.5px] text-[#999]">
              完成一次代领 +2 · 主动撤回 / 超时 −5
            </div>
          </div>
        </div>

        <MSection title="计分规则">
          <div className="px-4 py-3 text-[12px] leading-relaxed text-[#777]">
            <p>· 完成一次代领 +2</p>
            <p>· 主动撤回 / 超时 −5</p>
            <p>· 收到差评 −1</p>
            <p>· 申诉成立可恢复信誉分</p>
          </div>
        </MSection>

        <MSection title="接单记录" extra={`${accs.length} 条`}>
          {rows.length === 0 ? (
            <div className="m-empty !py-8">
              <div className="m-empty-sub">暂无接单记录</div>
            </div>
          ) : (
            <>
              {paged.visible.map(({ a, delta }) => (
                <Link key={a.id} href={`/mobile/order/${a.taskId}`} className="m-row">
                  <span className="m-row-main">
                    <span className="m-row-title block">
                      #{a.id}
                      <span className="ml-2 font-normal text-[12px] text-[#999]">
                        {a.endType ? END_TYPE_LABEL[a.endType] : "进行中"}
                      </span>
                    </span>
                    <span className="m-row-sub block">
                      {a.acceptedAt}
                      {a.endReason ? ` · ${a.endReason}` : ""}
                    </span>
                  </span>
                  {delta !== 0 && (
                    <span className={`m-tag ${delta > 0 ? "m-tag-green" : "m-tag-red"}`}>
                      {delta > 0 ? `+${delta}` : delta}
                    </span>
                  )}
                </Link>
              ))}
            </>
          )}
          {rows.length > 0 && (
            <LoadMore
              shown={paged.shown}
              total={paged.total}
              onMore={paged.loadMore}
              onAll={paged.loadAll}
            />
          )}
        </MSection>
      </div>
    </div>
  );
}

/* ---------- 资料 ---------- */

export function MobileProfile() {
  const sid = useStudentId();
  const router = useRouter();
  const me = sid ? getStudent(sid) : undefined;

  if (!me) {
    return (
      <div className="m-shell">
        <MEmpty
          title="请先登录"
          sub="登录后可以查看个人资料。"
          action={
            <Link href="/mobile/login" className="m-btn m-btn-red">
              去登录
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="m-shell">
      <Header title="个人资料" onBack={() => router.back()} />
      <div className="mx-auto max-w-[520px]">
        <MSection title="账户资料">
          <div className="px-4 py-1">
            <KV k="学号" v={me.id} />
            <KV k="姓名" v={me.name} />
            <KV k="注册时间" v={me.registeredAt} />
            <KV k="账户状态" v={me.status} />
            <KV k="余额" v={String(me.balance)} />
            <KV k="冻结" v={String(me.frozen)} />
            <KV k="信誉分" v={String(me.score)} />
          </div>
        </MSection>
      </div>
    </div>
  );
}

/* ---------- 我发布的委托 ---------- */

export function MobilePublished() {
  const sid = useStudentId();
  const router = useRouter();
  const me = sid ? getStudent(sid) : undefined;
  const published = sid ? tasksOf(sid) : [];

  /* 分页加载 */
  const paged = useLoadMore(published);

  if (!me) {
    return (
      <div className="m-shell">
        <MEmpty
          title="请先登录"
          sub="登录后可以查看你发布的委托。"
          action={
            <Link href="/mobile/login" className="m-btn m-btn-red">
              去登录
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="m-shell">
      <Header title="我发布的委托" onBack={() => router.back()} />
      <div className="mx-auto max-w-[520px]">
        <MSection extra={`${published.length} 单`}>
          {published.length === 0 ? (
            <div className="m-empty !py-8">
              <div className="m-empty-sub">暂无发布记录</div>
            </div>
          ) : (
            published.map((t) => (
              <Link key={t.id} href={`/mobile/order/${t.id}`} className="m-row">
                <span className="m-row-main">
                  <span className="m-row-title block truncate">{t.title}</span>
                  <span className="m-row-sub block">
                    {t.code} · {STATUS_LABEL[t.status]}
                  </span>
                </span>
                <span className="m-task-price !text-[16px]">
                  <small>¥</small>
                  {t.reward}
                </span>
              </Link>
            ))
          )}
          {published.length > 0 && (
            <LoadMore
              shown={paged.shown}
              total={paged.total}
              onMore={paged.loadMore}
              onAll={paged.loadAll}
            />
          )}
        </MSection>
      </div>
    </div>
  );
}

/* ---------- 我接的单 ---------- */

export function MobileAccepted() {
  const sid = useStudentId();
  const router = useRouter();
  const accs = sid ? acceptancesOf(sid) : [];

  const sorted = [...accs].sort((a, b) =>
    (b.endedAt || b.acceptedAt).localeCompare(a.endedAt || a.acceptedAt),
  );

  /* 分页加载 */
  const paged = useLoadMore(sorted);

  if (!sid) {
    return (
      <div className="m-shell">
        <MEmpty
          title="请先登录"
          sub="登录后可以查看你接的单子。"
          action={
            <Link href="/mobile/login" className="m-btn m-btn-red">
              去登录
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="m-shell">
      <Header title="我接的单" onBack={() => router.back()} />
      <div className="mx-auto max-w-[520px]">
        <MSection extra={`${accs.length} 单`}>
          {sorted.length === 0 ? (
            <div className="m-empty !py-8">
              <div className="m-empty-sub">还没有接单记录</div>
              <Link href="/mobile/hall" className="m-btn m-btn-red-soft mt-4">
                去接单大厅
              </Link>
            </div>
          ) : (
            paged.visible.map((a) => {
              const t = getTask(a.taskId);
              return (
                <Link key={a.id} href={`/mobile/order/${a.taskId}`} className="m-row">
                  <span className="m-row-main">
                    <span className="m-row-title block truncate">
                      {t?.title ?? `委托 #${a.taskId}`}
                    </span>
                    <span className="m-row-sub block">
                      {a.endType ? END_TYPE_LABEL[a.endType] : "进行中"} · {a.acceptedAt}
                    </span>
                  </span>
                  <span className="m-task-price !text-[16px]">
                    <small>¥</small>
                    {t?.reward ?? 0}
                  </span>
                </Link>
              );
            })
          )}
          {sorted.length > 0 && (
            <LoadMore
              shown={paged.shown}
              total={paged.total}
              onMore={paged.loadMore}
              onAll={paged.loadAll}
            />
          )}
        </MSection>
      </div>
    </div>
  );
}

/* ---------- 共用 ---------- */

export function Header({ title, onBack }: { title: string; onBack?: () => void }) {
  return (
    <header className="m-topbar !bg-white !text-[#252525] border-b border-[#eee]">
      <div className="m-topbar-in">
        <button type="button" onClick={onBack} className="m-icon-btn" aria-label="返回">
          <IBack />
        </button>
        <div className="m-topbar-title">{title}</div>
      </div>
    </header>
  );
}

export function KV({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-[#f2f2f2] py-2.5 last:border-0">
      <span className="flex-shrink-0 text-[12.5px] text-[#999]">{k}</span>
      <span className="text-right text-[13px] text-[#444]">{v}</span>
    </div>
  );
}

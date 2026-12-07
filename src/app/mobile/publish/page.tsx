"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { CampusMap } from "@/components/CampusMap";
import { ITEM_TAGS, searchLocations, type CampusLocation } from "@/lib/campus";
import { MAX_REWARD, MIN_REWARD, REWARD_PRESETS } from "@/lib/constants";
import { RewardInput } from "@/components/RewardInput";
import { ISearch, IClose, IAdd, ILocationDot } from "../icons";

/* ============================================================
   手机端发布委托 —— 4 步表单
   地点 / 物品 / 时间 / 报酬
   字段与业务校验全部保留，仅改变布局。
   ============================================================ */

const STEPS = [
  { n: "01", key: "route", label: "地点" },
  { n: "02", key: "parcel", label: "物品" },
  { n: "03", key: "time", label: "时间" },
  { n: "04", key: "reward", label: "报酬" },
];

const CATEGORIES = ["书籍", "学习资料", "快递", "文具", "日用品", "衣物", "活动物资", "电子配件", "其他"];

interface ItemDraft {
  id: number;
  name: string;
  category: string;
  desc: string;
  tags: string[];
  image: string | null;
}

export default function MobilePublish() {
  const router = useRouter();

  const [step, setStep] = useState(0);
  const [pickup, setPickup] = useState<CampusLocation | null>(null);
  const [delivery, setDelivery] = useState<CampusLocation | null>(null);
  const [pickupDetail, setPickupDetail] = useState("");
  const [deliveryDetail, setDeliveryDetail] = useState("");
  const [items, setItems] = useState<ItemDraft[]>([
    { id: 1, name: "", category: "书籍", desc: "", tags: [], image: null },
  ]);
  const [available, setAvailable] = useState("2026-12-05 13:00");
  const [deadline, setDeadline] = useState("2026-12-05 18:00");
  const [reward, setReward] = useState(12);
  const [published, setPublished] = useState(false);

  const totalItems = items.length;
  const next = () => setStep((s) => Math.min(3, s + 1));
  const back = () => setStep((s) => Math.max(0, s - 1));

  const updateItem = (id: number, patch: Partial<ItemDraft>) => {
    setItems((list) => list.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  };

  const removeItem = (id: number) => {
    setItems((list) => list.filter((it) => it.id !== id));
  };

  const addItem = () => {
    setItems((list) => [
      ...list,
      { id: Date.now(), name: "", category: "书籍", desc: "", tags: [], image: null },
    ]);
  };

  const toggleTag = (id: number, tag: string) => {
    setItems((list) =>
      list.map((it) =>
        it.id === id
          ? {
              ...it,
              tags: it.tags.includes(tag) ? it.tags.filter((t) => t !== tag) : [...it.tags, tag],
            }
          : it,
      ),
    );
  };

  if (published) {
    return (
      <div className="m-shell">
        <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
          <span className="flex h-[72px] w-[72px] items-center justify-center rounded-full bg-[#eaf7f1] text-[#20a66a]">
            <svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="m5 12.5 4.5 4.5L19 7" />
            </svg>
          </span>
          <div className="mt-5 text-[18px] font-semibold">委托已发布</div>
          <div className="mt-2.5 text-[13px] leading-relaxed text-[#888]">
            报酬 ¥{reward} 已从可用余额转入冻结余额。
            <br />
            附近的代理人会收到通知，接单后路线会自动排进清单。
          </div>

          <Link href="/mobile/hall" className="m-btn m-btn-red m-btn-block mt-8">
            去委托大厅看看
          </Link>
          <button
            type="button"
            onClick={() => {
              setPublished(false);
              setStep(0);
            }}
            className="m-btn m-btn-ghost m-btn-block mt-3"
          >
            再发一单
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="m-shell">
      {/* 顶部栏 */}
      <header className="m-topbar !bg-white !text-[#252525] border-b border-[#eee]">
        <div className="m-topbar-in">
          <button type="button" onClick={() => router.back()} className="m-icon-btn" aria-label="返回">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M15 5l-7 7 7 7" />
            </svg>
          </button>
          <div className="m-topbar-title">发布委托</div>
        </div>
      </header>

      {/* 步骤条 */}
      <div className="m-steps">
        {STEPS.map((s, i) => (
          <button
            key={s.key}
            type="button"
            data-on={i <= step ? "1" : "0"}
            className="m-step"
            onClick={() => setStep(i)}
          >
            <span className="m-step-bar block" />
            <span className="m-step-name block">
              {i < step ? "✓ " : ""}
              {s.label}
            </span>
          </button>
        ))}
      </div>

      <div className="mx-auto max-w-[520px] pb-24">
        {step === 0 && (
          <>
            <LocationPicker
              label="取物地点"
              value={pickup}
              onChange={setPickup}
              detail={pickupDetail}
              onDetail={setPickupDetail}
            />
            <LocationPicker
              label="送达地点"
              value={delivery}
              onChange={setDelivery}
              detail={deliveryDetail}
              onDetail={setDeliveryDetail}
            />

            {pickup && delivery && (
              <div className="m-section">
                <div className="px-4 pb-2 text-[12.5px] text-[#999]">路线预览</div>
                <div className="h-[220px] w-full">
                  <CampusMap
                    pickupId={pickup.id}
                    deliveryId={delivery.id}
                    showRoute
                    panZoom={false}
                  />
                </div>
              </div>
            )}
          </>
        )}

        {step === 1 && (
          <>
            {items.map((it, idx) => (
              <div key={it.id} className="m-section">
                <div className="flex items-center justify-between px-4 pb-2 pt-3.5">
                  <span className="m-title">物品 {idx + 1}</span>
                  {items.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeItem(it.id)}
                      className="flex items-center gap-1 text-[12.5px] text-[#999]"
                    >
                      <IClose size={13} />
                      移除
                    </button>
                  )}
                </div>

                {/* 图片 */}
                <div className="px-4 pb-3">
                  <label className="flex h-[84px] w-[84px] cursor-pointer flex-col items-center justify-center gap-1 rounded-[10px] border border-dashed border-[#e0e0e0] bg-[#fafafa] text-[#bbb]">
                    {it.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={it.image} alt="物品图片" className="h-full w-full rounded-[10px] object-cover" />
                    ) : (
                      <>
                        <IAdd size={20} />
                        <span className="text-[11.5px]">上传</span>
                      </>
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) updateItem(it.id, { image: URL.createObjectURL(f) });
                      }}
                    />
                  </label>
                </div>

                {/* 名称 */}
                <div className="m-input-box">
                  <span className="w-[74px] flex-shrink-0 text-[13.5px] text-[#555]">物品名称</span>
                  <input
                    value={it.name}
                    onChange={(e) => updateItem(it.id, { name: e.target.value })}
                    placeholder="如：线性代数教材"
                    className="m-input flex-1"
                  />
                </div>

                {/* 分类 */}
                <div className="px-4 py-3">
                  <div className="m-label">物品分类</div>
                  <div className="flex flex-wrap gap-2">
                    {CATEGORIES.map((c) => (
                      <button
                        key={c}
                        type="button"
                        data-on={it.category === c ? "1" : "0"}
                        className="m-chip"
                        onClick={() => updateItem(it.id, { category: c })}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 标签 */}
                <div className="px-4 pb-3">
                  <div className="m-label">提示标签</div>
                  <div className="flex flex-wrap gap-2">
                    {ITEM_TAGS.map((tg) => (
                      <button
                        key={tg}
                        type="button"
                        data-on={it.tags.includes(tg) ? "1" : "0"}
                        className="m-chip"
                        onClick={() => toggleTag(it.id, tg)}
                      >
                        {tg}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 描述 */}
                <div className="m-input-box !items-start">
                  <span className="w-[74px] flex-shrink-0 pt-1 text-[13.5px] text-[#555]">详细描述</span>
                  <textarea
                    value={it.desc}
                    onChange={(e) => updateItem(it.id, { desc: e.target.value })}
                    placeholder="注意事项、位置、颜色尺码等"
                    rows={2}
                    className="m-input flex-1 resize-none"
                  />
                </div>
              </div>
            ))}

            <div className="px-4">
              <button type="button" onClick={addItem} className="m-btn m-btn-red-soft m-btn-block">
                再加一件物品
              </button>
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <div className="m-section">
              <div className="m-input-box">
                <span className="w-[92px] flex-shrink-0 text-[13.5px] text-[#555]">开始时间</span>
                <input
                  value={available}
                  onChange={(e) => setAvailable(e.target.value)}
                  placeholder="2026-12-05 13:00"
                  className="m-input flex-1 font-mono"
                />
              </div>
              <div className="m-input-box">
                <span className="w-[92px] flex-shrink-0 text-[13.5px] text-[#555]">截止时间</span>
                <input
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                  placeholder="2026-12-05 18:00"
                  className="m-input flex-1 font-mono"
                />
              </div>

              {/* 时间轴 */}
              <div className="px-4 py-4">
                <div className="flex items-center justify-between text-[12px] text-[#888]">
                  <span className="flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-[#e5483f]" />
                    可取 {available.slice(11) || available}
                  </span>
                  <span className="flex items-center gap-1.5">
                    送达 {deadline.slice(11) || deadline}
                    <span className="h-2 w-2 rounded-full bg-[#20a66a]" />
                  </span>
                </div>
                <div className="relative mt-3 h-[2px] bg-[#eee]">
                  <span className="absolute left-0 top-1/2 h-2.5 w-2.5 -translate-y-1/2 rounded-full bg-[#e5483f]" />
                  <span className="absolute right-0 top-1/2 h-2.5 w-2.5 -translate-y-1/2 rounded-full bg-[#20a66a]" />
                </div>
                <div className="mt-3 text-[11.5px] text-[#aaa]">
                  窗口时长 5 小时 0 分 · 足够代理者安排一次往返
                </div>
              </div>
            </div>

            <div className="m-section px-4 py-3.5 text-[12px] leading-relaxed text-[#888]">
              未在截止时间前完成确认的接单，会被判定为超时，接单记录保留但任务按超时终止处理，并影响信誉分。
            </div>
          </>
        )}

        {step === 3 && (
          <>
            <div className="m-section px-4 py-5 text-center">
              <div className="text-[12.5px] text-[#999]">当前报酬</div>
              <div className="m-task-price mt-1 !text-[40px]">
                <small>¥</small>
                {reward}
              </div>
              <div className="text-[12px] text-[#aaa]">模拟币</div>

              <input
                type="range"
                min={MIN_REWARD}
                max={MAX_REWARD}
                value={reward}
                onChange={(e) => setReward(Number(e.target.value))}
                className="mt-6 w-full accent-[#e5483f]"
                aria-label="报酬金额"
              />
              <div className="mt-1 flex justify-between text-[11px] text-[#bbb]">
                {[1, 50, 100, 150, 200].map((v) => (
                  <span key={v}>{v}</span>
                ))}
              </div>

              {/* 自定义金额 */}
              <div className="mt-4 flex items-center gap-2.5">
                <span className="shrink-0 text-[12.5px] text-[#999]">自定义金额</span>
                <div className="flex min-w-0 flex-1 items-center gap-1.5 rounded-[8px] border border-[#e5e5e5] bg-[#fafafa] px-3 py-2.5">
                  <span className="text-[14px] font-semibold text-[#e5483f]">¥</span>
                  <RewardInput
                    value={reward}
                    onChange={setReward}
                    className="min-w-0 flex-1 bg-transparent text-[14px] font-semibold text-[#252525] outline-none"
                  />
                  <span className="shrink-0 text-[11px] text-[#aaa]">上限 {MAX_REWARD}</span>
                </div>
              </div>
            </div>

            <div className="m-section px-4 py-3.5">
              <div className="m-label">快速选择</div>
              <div className="flex flex-wrap gap-2">
                {REWARD_PRESETS.map((v) => (
                  <button
                    key={v}
                    type="button"
                    data-on={reward === v ? "1" : "0"}
                    className="m-chip"
                    onClick={() => setReward(v)}
                  >
                    ¥{v}
                  </button>
                ))}
              </div>
            </div>

            <div className="m-section">
              <div className="px-4 pb-2 pt-3.5 text-[13.5px] font-medium">报酬追加记录</div>
              {[
                { t: "初始设定", v: 10, at: "12-05 11:20" },
                { t: "追加 +2（委托人）", v: 12, at: "12-05 11:34" },
              ].map((r) => (
                <div key={r.t} className="m-row !min-h-0">
                  <span className="m-row-main">
                    <span className="m-row-title block">{r.t}</span>
                    <span className="m-row-sub block">{r.at}</span>
                  </span>
                  <span className="m-task-price !text-[15px]">
                    <small>¥</small>
                    {r.v}
                  </span>
                </div>
              ))}
              <div className="border-t border-[#eee] px-4 py-2.5 text-[11.5px] text-[#aaa]">
                有人接单之前可以继续追加；接单之后冻结，不能再改。
              </div>
            </div>

            {/* 委托单预览 */}
            <div className="m-section">
              <div className="px-4 pb-1 pt-3.5 text-[13.5px] font-medium">委托单</div>
              <div className="px-4 py-2">
                <KV k="单号" v={`CR—${String(2481 + totalItems).padStart(6, "0")}`} />
                <KV k="取物" v={pickup?.name ?? "尚未选择"} />
                <KV k="送达" v={delivery?.name ?? "尚未选择"} />
                <KV k="物品" v={`共 ${totalItems} 件`} />
                <KV k="可取" v={available} />
                <KV k="截止送达" v={deadline} />
                <KV k="可用余额" v="100.00" />
                <KV k="发布后可用" v={`${(100 - reward).toFixed(2)}`} />
                <KV k="发布后冻结" v={`${reward.toFixed(2)}`} strong />
              </div>
            </div>
          </>
        )}
      </div>

      {/* 底部操作栏 */}
      <div className="m-actionbar">
        <div className="m-actionbar-in">
          <button
            type="button"
            onClick={back}
            disabled={step === 0}
            className="m-btn m-btn-ghost flex-1"
          >
            上一步
          </button>
          {step < 3 ? (
            <button type="button" onClick={next} className="m-btn m-btn-red flex-[2]">
              下一步
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setPublished(true)}
              className="m-btn m-btn-red flex-[2]"
            >
              确认发布 · 冻结 ¥{reward}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------- 地点选择 ---------- */

function LocationPicker({
  label,
  value,
  onChange,
  detail,
  onDetail,
}: {
  label: string;
  value: CampusLocation | null;
  onChange: (v: CampusLocation | null) => void;
  detail: string;
  onDetail: (v: string) => void;
}) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const results = useMemo(() => (q ? searchLocations(q).slice(0, 6) : []), [q]);

  return (
    <div className="m-section">
      <div className="px-4 pb-2 pt-3.5 text-[13.5px] font-medium">{label}</div>

      {value ? (
        <div className="px-4 pb-3">
          <div className="flex items-start gap-2">
            <ILocationDot size={14} className="mt-1 flex-shrink-0 text-[#e5483f]" />
            <div className="min-w-0 flex-1">
              <div className="text-[14px] font-medium">{value.name}</div>
              <div className="mt-0.5 text-[11.5px] text-[#aaa]">
                {value.type} · {value.lon.toFixed(4)}°E, {value.lat.toFixed(4)}°N
              </div>
            </div>
            <button
              type="button"
              onClick={() => onChange(null)}
              className="flex-shrink-0 text-[12.5px] text-[#e5483f]"
            >
              重选
            </button>
          </div>
        </div>
      ) : (
        <div className="px-4 pb-2">
          <label className="flex min-h-[44px] items-center gap-2 rounded-[10px] bg-[#f6f6f6] px-3">
            <ISearch size={15} className="flex-shrink-0 text-[#aaa]" />
            <input
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setOpen(true);
              }}
              onFocus={() => setOpen(true)}
              placeholder="搜索地点或别名，如：图书馆 / 711 / 理科"
              className="m-input flex-1"
            />
          </label>

          {open && results.length > 0 && (
            <div className="mt-1 overflow-hidden rounded-[10px] border border-[#eee]">
              {results.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => {
                    onChange(r);
                    setQ("");
                    setOpen(false);
                  }}
                  className="flex w-full items-center gap-2 border-b border-[#f2f2f2] px-3 py-2.5 text-left last:border-0"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13.5px]">{r.name}</span>
                    <span className="block truncate text-[11.5px] text-[#aaa]">
                      {r.type}
                      {r.aliases[0] ? ` · ${r.aliases[0]}` : ""}
                    </span>
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="m-input-box">
        <span className="w-[74px] flex-shrink-0 text-[13.5px] text-[#555]">详细地址</span>
        <input
          value={detail}
          onChange={(e) => onDetail(e.target.value)}
          placeholder="楼层、房间号、交接位置"
          className="m-input flex-1"
        />
      </div>
    </div>
  );
}

function KV({ k, v, strong }: { k: string; v: string; strong?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-[#f2f2f2] py-2 last:border-0">
      <span className="flex-shrink-0 text-[12.5px] text-[#999]">{k}</span>
      <span
        className={`text-right text-[13px] ${strong ? "font-semibold text-[#e5483f]" : "text-[#444]"}`}
      >
        {v}
      </span>
    </div>
  );
}

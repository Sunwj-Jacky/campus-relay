"""
把「还在进行中」的那部分数据整体平移到当前时间之后，
让演示数据始终保持可用的新鲜度。

处理范围（只动未终结的记录，已完成 / 已取消 / 已超时的历史数据保持不变）：
  · Task.status ∈ {OPEN, ACCEPTED, PICKED_UP, CONFIRMING}
      publishedAt / availableFrom / deadline 一起平移
  · 对应的 TaskAcceptance（end_type 为空或未结束）
      acceptedAt / pickedUpAt / *_confirmedAt / endedAt 一起平移

平移基准：
  · OPEN 单            → 截止时间落在 now + 2 小时 ~ now + 5 天
  · 已有接单的单       → 截止时间落在 now + 30 分钟 ~ now + 3 天（保证仍是「进行中」）
  · acceptedAt 保持在 now - 3 小时 ~ now 之间
"""

import json, os, random, sys
from datetime import datetime, timedelta

sys.stdout.reconfigure(encoding="utf-8")

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "src", "lib", "data")

random.seed(20261207)

FMT = "%Y-%m-%d %H:%M:%S"
NOW = datetime.now().replace(microsecond=0)

LIVE_STATUS = {"OPEN", "ACCEPTED", "PICKED_UP", "CONFIRMING"}


def parse(s):
    if not s:
        return None
    try:
        return datetime.strptime(s[:19], FMT)
    except ValueError:
        return None


def fmt(d):
    return d.strftime(FMT)


def load(name):
    with open(os.path.join(DATA, name), encoding="utf-8") as fh:
        return json.load(fh)


def save(name, obj):
    p = os.path.join(DATA, name)
    with open(p, "w", encoding="utf-8") as fh:
        json.dump(obj, fh, ensure_ascii=False, separators=(",", ":"))
    return os.path.getsize(p)


tasks = load("tasks.json")
accs = load("acceptances.json")

live_task_ids = {t["id"] for t in tasks if t["status"] in LIVE_STATUS}

# ---------- 先算出每条活单的新截止时间 ----------
# 每条活单一个独立的偏移量，保证时间线分散、不扎堆
new_deadline = {}
for tid in live_task_ids:
    if random.random() < 0.5:
        # OPEN 单：给足时间（2 小时 ~ 5 天）
        offset = timedelta(hours=2, minutes=random.randint(0, 240 * 60 - 1))
    else:
        # 已接单的单：仍然在「进行中」
        offset = timedelta(minutes=30, seconds=random.randint(0, 3 * 86400 - 1800))
    new_deadline[tid] = NOW + offset

# ---------- 平移 Task ----------
task_shift = {}
for t in tasks:
    tid = t["id"]
    if tid not in live_task_ids:
        continue
    dl = new_deadline[tid]
    pub = NOW - timedelta(hours=random.randint(1, 72), minutes=random.randint(0, 59))
    avail = pub + timedelta(minutes=random.randint(1, 20))
    # 保证 availableFrom 不超过 deadline
    if avail >= dl:
        avail = dl - timedelta(minutes=random.randint(5, 60))

    t["publishedAt"] = fmt(pub)
    t["availableFrom"] = fmt(avail)
    t["deadline"] = fmt(dl)
    task_shift[tid] = pub

# ---------- 平移 TaskAcceptance ----------
acc_shift = 0
for a in accs:
    tid = a["taskId"]
    if tid not in live_task_ids:
        continue
    # 已结束的接单（AGENT_WITHDRAW 等）不动，保持历史真实
    if a["endType"]:
        continue

    dl = new_deadline[tid]
    acc_at = NOW - timedelta(hours=random.randint(1, 6), minutes=random.randint(0, 59))
    a["acceptedAt"] = fmt(acc_at)

    picked = a["pickedUpAt"]
    if picked:
        p = acc_at + timedelta(minutes=random.randint(10, 90))
        a["pickedUpAt"] = fmt(p if p < dl else dl - timedelta(minutes=5))

    for field in ("acceptorConfirmedAt", "publisherConfirmedAt"):
        if a[field]:
            base = parse(a["pickedUpAt"] or a["acceptedAt"]) or acc_at
            c = base + timedelta(minutes=random.randint(20, 180))
            a[field] = fmt(c if c < dl else dl - timedelta(minutes=5))

    a["endedAt"] = ""
    acc_shift += 1

size_t = save("tasks.json", tasks)
size_a = save("acceptances.json", accs)

print(f"now = {fmt(NOW)}")
print(f"live tasks rebased : {len(live_task_ids)}")
print(f"live acceptances    : {acc_shift}")
print(f"tasks.json {size_t}  acceptances.json {size_a}")

# ---------- 抽查 ----------
live = [t for t in tasks if t["status"] in LIVE_STATUS]
future = sum(1 for t in live if parse(t["deadline"]) > NOW)
print(f"still in future     : {future}/{len(live)}")
open_t = [t for t in live if t["status"] == "OPEN"]
print(f"OPEN in future      : {sum(1 for t in open_t if parse(t['deadline']) > NOW)}/{len(open_t)}")

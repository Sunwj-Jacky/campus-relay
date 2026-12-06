"""
ETL: ruc_campus CSV -> 前端类型化数据层

严格按 17 张表的真实 schema 与外键关系建模，输出到 src/lib/data/*.json

用法:
    python scripts/build_data.py                       # 使用默认数据源
    RUC_CSV=<csv目录> python scripts/build_data.py     # 指定数据源
"""
import csv, sys, os, json
from collections import Counter, defaultdict
sys.stdout.reconfigure(encoding='utf-8')

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

DEFAULT_SRC = r"E:\Sun.Jacky\大学\大三上\数据库系统概论\大作业\二手平台\ruc_campus_mysql\csv"
SRC = os.environ.get("RUC_CSV", DEFAULT_SRC)
OUT = os.path.join(ROOT, "src", "lib", "data")
os.makedirs(OUT, exist_ok=True)

if not os.path.isdir(SRC):
    print(f"[warn] 数据源不存在: {SRC}\n       请设置环境变量 RUC_CSV 指向 ruc_campus_mysql/csv 目录")
    sys.exit(1)


def read(name):
    with open(os.path.join(SRC, name), encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))


def i(v, d=None):
    try:
        return int(v)
    except (TypeError, ValueError):
        return d


def f(v, d=None):
    try:
        return float(v)
    except (TypeError, ValueError):
        return d


def s(v):
    return (v or "").strip()


# ---------- 读取 ----------
locations = read("Location.csv")
aliases = read("LocationAlias.csv")
students = read("Student.csv")
tasks = read("Task.csv")
acceptances = read("TaskAcceptance.csv")
packages = read("ItemPackage.csv")
items = read("Item.csv")
images = read("Image.csv")
transactions = read("Transaction.csv")
ledger = read("CurrencyLedger.csv")
reviews = read("Review.csv")
credits = read("CreditLedger.csv")
appeals = read("Appeal.csv")
admins = read("Administrator.csv")

# ---------- Location ----------
alias_map = defaultdict(list)
for a in aliases:
    alias_map[int(a["location_id"])].append(s(a["alias"]))

LOC = []
for l in locations:
    lid = int(l["location_id"])
    LOC.append({
        "id": lid,
        "name": s(l["name"]),
        "lon": f(l["longitude"], 0.0),
        "lat": f(l["latitude"], 0.0),
        "type": s(l["location_type"]),
        "desc": s(l["description"]),
        "aliases": alias_map.get(lid, []),
    })

loc_by_id = {l["id"]: l for l in LOC}

# ---------- 按地理位置推导区域（k-means，k=6） ----------
def kmeans(points, k=6, iters=60):
    """points: [(id, lon, lat)] -> {id: cluster_idx}"""
    # 初始化：按经度排序后等分，保证确定性
    pts = sorted(points, key=lambda p: (p[1], p[2]))
    centroids = [pts[int((i + 0.5) * len(pts) / k)][1:] for i in range(k)]
    assign = {}
    for _ in range(iters):
        for pid, x, y in pts:
            best = min(range(k), key=lambda ci: (x - centroids[ci][0]) ** 2 + (y - centroids[ci][1]) ** 2)
            assign[pid] = best
        for ci in range(k):
            grp = [p for p in pts if assign[p[0]] == ci]
            if grp:
                centroids[ci] = (sum(p[1] for p in grp) / len(grp), sum(p[2] for p in grp) / len(grp))
    return assign, centroids


# ---------- 语义分区：按宿舍楼群 / 功能片区分区 ----------
# k-means 只用来兜底；主分区依据校园真实的楼群归属。
def prefix_of(name):
    for pre in ("品园", "知行", "静园", "东风", "宜园", "林园", "北园", "西园", "东园",
                "红", "留学", "立德", "培训"):
        if name.startswith(pre):
            return pre
    return None

# 手工定义片区：键 = 片区名，值 = 匹配函数
ZONE_DEFS = [
    ("西区宿舍片区", lambda m: m["name"].startswith(("品园", "宜园", "培训")) or (m["id"] in (55, 63, 66, 67, 68, 70, 76, 77, 78, 79, 80))),
    ("明德教学片区", lambda m: m["name"].startswith("明德") or m["id"] in (23, 24, 25, 26, 27, 49, 39, 40)),
    ("静园生活片区", lambda m: m["name"].startswith("静园") or m["name"].startswith("林园") or m["id"] in (56, 65, 72, 74, 84, 87, 53, 54, 51, 52, 50, 58)),
    ("中北教学片区", lambda m: m["name"].startswith(("公共教学", "人文", "信息", "理工", "国学", "藏书", "八百人"))),
    ("东区生活片区", lambda m: m["name"].startswith(("东风", "红", "立德", "青年")) or m["id"] in (42, 64, 69, 71, 75, 81, 82, 83, 85, 86, 37, 47)),
    ("东门商务片区", lambda m: m["name"].startswith("知行") or m["id"] in (59, 60, 61, 46, 48, 57, 73, 7)),
]

zone_of_loc = {}
for zi, (zname, match) in enumerate(ZONE_DEFS):
    for l in LOC:
        if l["id"] not in zone_of_loc and match(l):
            zone_of_loc[l["id"]] = zi

# 未归类的地点按最近质心补入
_remaining = [l for l in LOC if l["id"] not in zone_of_loc]
if _remaining:
    zs = []
    for zi, (zname, _) in enumerate(ZONE_DEFS):
        mem = [l for l in LOC if zone_of_loc.get(l["id"]) == zi]
        zs.append((sum(m["lon"] for m in mem) / len(mem), sum(m["lat"] for m in mem) / len(mem)))
    for l in _remaining:
        zi = min(range(len(zs)), key=lambda k: (l["lon"] - zs[k][0]) ** 2 + (l["lat"] - zs[k][1]) ** 2)
        zone_of_loc[l["id"]] = zi

ZONES = []
for zi, (zname, _) in enumerate(ZONE_DEFS):
    members = [l for l in LOC if zone_of_loc.get(l["id"]) == zi]
    lons = [m["lon"] for m in members]
    lats = [m["lat"] for m in members]
    cx = sum(lons) / len(lons)
    side = "西" if cx < 116.3035 else ("东" if cx > 116.3105 else "中")
    landmarks = [m for m in members
                 if m["type"] in ("教学科研类", "图书馆", "活动场所", "体育场馆", "办公类")]
    landmarks.sort(key=lambda m: len(m["name"]))
    ZONES.append({
        "key": f"z{zi}",
        "name": zname,
        "en": f"Zone {zi + 1}",
        "side": side,
        "lon": round(cx, 7),
        "lat": round(sum(lats) / len(lats), 7),
        "count": len(members),
        "types": [t for t, _ in Counter(m["type"] for m in members).most_common(3)],
        "landmarks": [m["name"] for m in landmarks[:4]],
    })

# ---------- 物品 & 图片 ----------
pkg_by_task = {int(p["task_id"]): p for p in packages}
items_by_pkg = defaultdict(list)
for it in items:
    items_by_pkg[int(it["package_id"])].append(it)

img_by_item = defaultdict(list)
img_by_acc = defaultdict(list)
for im in images:
    if im["item_id"]:
        img_by_item[int(im["item_id"])].append(im)
    elif im["acceptance_id"]:
        img_by_acc[int(im["acceptance_id"])].append(im)

item_tag_from_precaution = {
    "注意防潮": "注意防潮",
    "轻拿轻放": "轻拿轻放",
}

# ---------- Task ----------
TASKS = []
for t in tasks:
    tid = int(t["task_id"])
    pkg = pkg_by_task.get(tid)
    pitems = items_by_pkg.get(int(pkg["package_id"]), []) if pkg else []
    pl = loc_by_id.get(int(t["pickup_location_id"]))
    dl = loc_by_id.get(int(t["delivery_location_id"]))
    TASKS.append({
        "id": tid,
        "code": f"CR—{tid:06d}",
        "publisherId": s(t["publisher_id"]),
        "title": s(t["title"]),
        "desc": s(t["description"]),
        "reward": i(t["reward"], 0),
        "pickupId": int(t["pickup_location_id"]),
        "pickupDetail": s(t["pickup_detail"]),
        "deliveryId": int(t["delivery_location_id"]),
        "deliveryDetail": s(t["delivery_detail"]),
        "publishedAt": s(t["published_at"]),
        "availableFrom": s(t["available_from"]),
        "deadline": s(t["deadline"]),
        "status": s(t["status"]),
        "canceledAt": s(t["canceled_at"]),
        "cancelReason": s(t["cancel_reason"]),
    "packageName": s(pkg["package_name"]) if pkg else "",
    "zone": f"z{zone_of_loc.get(int(t['pickup_location_id']), 0)}",
    "items": [
        {
            "id": int(it["item_id"]),
            "name": s(it["name"]),
            "count": sum(1 for x in pitems if s(x["name"]) == s(it["name"])),
            "category": s(it["category"]),
                "desc": s(it["description"]),
                "tags": [item_tag_from_precaution[s(it["precautions"])]] if s(it["precautions"]) in item_tag_from_precaution else [],
                "detail": s(it["location_detail"]),
                "images": [im["file_path"] for im in img_by_item.get(int(it["item_id"]), [])],
            }
            for it in pitems
        ],
    })

# ---------- TaskAcceptance ----------
ACC = []
for a in acceptances:
    aid = int(a["acceptance_id"])
    ACC.append({
        "id": aid,
        "taskId": int(a["task_id"]),
        "acceptorId": s(a["acceptor_id"]),
        "acceptedAt": s(a["accepted_at"]),
        "pickedUpAt": s(a["picked_up_at"]),
        "acceptorConfirmedAt": s(a["acceptor_confirmed_at"]),
        "publisherConfirmedAt": s(a["publisher_confirmed_at"]),
        "endedAt": s(a["ended_at"]),
        "endType": s(a["end_type"]),
        "endReason": s(a["end_reason"]),
        "evidence": [
            {"stage": s(im["evidence_stage"]), "path": im["file_path"], "caption": s(im["caption"])}
            for im in img_by_acc.get(aid, [])
        ],
    })

acc_by_task = defaultdict(list)
for a in ACC:
    acc_by_task[a["taskId"]].append(a)

# ---------- 评价 ----------
rev_by_acc = {}
for r in reviews:
    rev_by_acc[int(r["acceptance_id"])] = {
        "id": int(r["review_id"]),
        "rating": s(r["rating"]),
        "content": s(r["content"]),
        "createdAt": s(r["created_at"]),
        "status": s(r["status"]),
    }

# ---------- 信誉分 ----------
credit_by_student = defaultdict(list)
for c in credits:
    credit_by_student[s(c["student_id"])].append({
        "id": int(c["credit_ledger_id"]),
        "change": i(c["score_change"], 0),
        "reason": s(c["reason"]),
        "at": s(c["created_at"]),
    })

# 初始信誉分基准：完成 +2，评价 +1/-1，退单 -5
score_by_student = defaultdict(int)
for a in ACC:
    if a["endType"] == "COMPLETED":
        score_by_student[a["acceptorId"]] += 2
    elif a["endType"] in ("AGENT_WITHDRAW", "TIMEOUT"):
        score_by_student[a["acceptorId"]] -= 5
for c in credits:
    score_by_student[s(c["student_id"])] += 0  # 已在上面按 reason 计入，避免重复
# 信誉分改为直接由 CreditLedger 求和（权威来源）
score_by_student = defaultdict(int)
for c in credits:
    score_by_student[s(c["student_id"])] += i(c["score_change"], 0)

# ---------- 余额 ----------
bal_by_student = defaultdict(lambda: {"balance": 0, "frozen": 0})
for l in ledger:
    st = s(l["student_id"])
    bal_by_student[st]["balance"] += i(l["balance_change"], 0)
    bal_by_student[st]["frozen"] += i(l["frozen_change"], 0)

# ---------- Student ----------
STUDENTS = []
for st in students:
    sid = s(st["student_id"])
    published = [t for t in TASKS if t["publisherId"] == sid]
    accepted = [a for a in ACC if a["acceptorId"] == sid]
    bal = bal_by_student[sid]
    STUDENTS.append({
        "id": sid,
        "name": s(st["name"]),
        "registeredAt": s(st["registered_at"]),
        "status": s(st["account_status"]),
        "balance": bal["balance"],
        "frozen": bal["frozen"],
        "score": score_by_student.get(sid, 0),
        "publishedCount": len(published),
        "acceptedCount": len(accepted),
        "completedCount": sum(1 for a in accepted if a["endType"] == "COMPLETED"),
    })

# ---------- 申诉 ----------
APPEALS = []
for ap in appeals:
    APPEALS.append({
        "id": int(ap["appeal_id"]),
        "appellantId": s(ap["appellant_id"]),
        "targetTransactionId": i(ap["target_transaction_id"], 0) or None,
        "targetCreditId": i(ap["target_credit_ledger_id"], 0) or None,
        "reason": s(ap["reason"]),
        "evidence": s(ap["evidence"]),
        "createdAt": s(ap["created_at"]),
        "status": s(ap["status"]),
        "reviewerId": s(ap["reviewer_id"]),
        "resolution": s(ap["resolution"]),
        "reviewedAt": s(ap["reviewed_at"]),
    })

# ---------- 交易 ----------
TRANSACTIONS = []
for tx in transactions:
    TRANSACTIONS.append({
        "id": int(tx["transaction_id"]),
        "taskId": i(tx["task_id"], 0) or None,
        "type": s(tx["transaction_type"]),
        "createdAt": s(tx["created_at"]),
        "appealId": i(tx["appeal_id"], 0) or None,
        "desc": s(tx["description"]),
    })

# ---------- 管理员 ----------
ADMINS = [{"id": int(a["admin_id"]), "username": s(a["username"]), "name": s(a["name"])} for a in admins]


def dump(name, obj):
    p = os.path.join(OUT, name)
    with open(p, "w", encoding="utf-8") as fh:
        json.dump(obj, fh, ensure_ascii=False, separators=(",", ":"))
    return os.path.getsize(p)


dump("locations.json", LOC)
dump("zones.json", ZONES)
dump("location_zones.json", {str(l["id"]): f"z{zone_of_loc.get(l['id'], 0)}" for l in LOC})
dump("tasks.json", TASKS)
dump("acceptances.json", ACC)
dump("students.json", STUDENTS)
dump("reviews.json", rev_by_acc)
dump("appeals.json", APPEALS)
dump("transactions.json", TRANSACTIONS)
dump("admins.json", ADMINS)
dump("credits.json", {k: v for k, v in score_by_student.items()})
dump("balances.json", {k: v for k, v in bal_by_student.items()})

print(f"locations {len(LOC)}  zones {len(ZONES)}  tasks {len(TASKS)}")
print(f"acceptances {len(ACC)}  students {len(STUDENTS)}  reviews {len(rev_by_acc)}")
print(f"appeals {len(APPEALS)}  transactions {len(TRANSACTIONS)}  admins {len(ADMINS)}")
print("\nZONES:")
for z in ZONES:
    print(f"   {z['key']:4} {z['name']:16} side={z['side']} n={z['count']:3} types={z['types']}")
print("\nstatus:", Counter(t["status"] for t in TASKS).most_common())
print("credits distribution:", Counter(v for v in score_by_student.values()).most_common(8))
print("balance sample:", list(bal_by_student.items())[:3])

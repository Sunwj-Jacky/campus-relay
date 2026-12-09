"""校验「管理员学生账户」改造后的数据一致性。

检查项
------
1. 每个管理员都有关联的学生账户，且姓名一致
2. 关联的学生账户在 students / balances / transactions 中齐全
3. 管理员学号不与既有学号冲突
4. 学生的余额 = CurrencyLedger 累计、信誉 = CreditLedger 累计
5. 每个管理员学生账户都有 INITIAL 赠予交易与对应账本行
6. 原始 CSV 与前端 JSON 同步

用法:
    python scripts/verify_admin_students.py
"""

import csv
import json
import os
import sys
from collections import defaultdict

sys.stdout.reconfigure(encoding="utf-8")

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(BASE, "src", "lib", "data")
DEFAULT_SRC = r"E:\Sun.Jacky\大学\大三上\数据库系统概论\大作业\二手平台\ruc_campus_mysql\csv"
SRC = os.environ.get("RUC_CSV", DEFAULT_SRC)

fails = []


def check(cond, msg):
    if cond:
        print("  [ok] " + msg)
    else:
        print("  [FAIL] " + msg)
        fails.append(msg)


def read_json(name):
    with open(os.path.join(DATA, name), encoding="utf-8") as f:
        return json.load(f)


def read_csv(name):
    path = os.path.join(SRC, name)
    if not os.path.exists(path):
        return []
    with open(path, "r", encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))


def main():
    admins = read_json("admins.json")
    students = read_json("students.json")
    balances = read_json("balances.json")
    credits = read_json("credits.json")
    transactions = read_json("transactions.json")

    print("=== 1. 管理员 ↔ 学生账户关联 ===")
    for a in admins:
        sid = a.get("studentId")
        check(bool(sid), "%s 有 studentId" % a["username"])
        st = next((s for s in students if s["id"] == sid), None)
        check(st is not None, "%s -> %s 在 students.json 中存在" % (a["username"], sid))
        if st:
            check(st["name"] == a["name"], "%s 与 %s 姓名一致" % (sid, st["name"]))
            check(st["status"] == "ACTIVE", "%s 状态为 ACTIVE" % sid)

    print("\n=== 2. 学号唯一性 ===")
    ids = [s["id"] for s in students]
    check(len(ids) == len(set(ids)), "students.json 学号无重复（共 %d 条）" % len(ids))
    admin_sids = {a.get("studentId") for a in admins}
    check(len(admin_sids) == len(admins), "5 位管理员的学号互不相同")
    check(
        all(sid and sid.startswith("S") and len(sid) == 7 for sid in admin_sids),
        "学号格式统一为 S + 6 位数字",
    )

    print("\n=== 3. 余额与信誉账本 ===")
    csv_ledger = read_csv("CurrencyLedger.csv")
    bal_calc = defaultdict(lambda: {"balance": 0, "frozen": 0})
    for r in csv_ledger:
        b = bal_calc[r["student_id"]]
        b["balance"] += int(r["balance_change"])
        b["frozen"] += int(r["frozen_change"])

    for a in admins:
        sid = a.get("studentId")
        if not sid:
            continue
        bal = balances.get(sid)
        check(bal is not None, "%s 在 balances.json 中有记录" % sid)
        if bal:
            calc = bal_calc.get(sid, {"balance": 0, "frozen": 0})
            check(
                bal["balance"] == calc["balance"] and bal["frozen"] == calc["frozen"],
                "%s 余额 %s / 冻结 %s 与账本一致"
                % (sid, bal["balance"], bal["frozen"]),
            )
        st = next((s for s in students if s["id"] == sid), None)
        if st:
            check(
                st["score"] == credits.get(sid, 0),
                "%s 信誉 %s 与 CreditLedger 一致" % (sid, st["score"]),
            )

    print("\n=== 4. INITIAL 赠予交易 ===")
    for a in admins:
        sid = a.get("studentId")
        if not sid:
            continue
        txs = [t for t in transactions if t["type"] == "INITIAL" and t["id"] in
               {int(r["transaction_id"]) for r in csv_ledger if r["student_id"] == sid}]
        check(len(txs) >= 1, "%s 有 INITIAL 赠予交易" % sid)
        check(
            any(
                r["student_id"] == sid and int(r["balance_change"]) == 100
                for r in csv_ledger
            ),
            "%s 的 CurrencyLedger 有 100 初始赠予" % sid,
        )

    print("\n=== 5. 原始 CSV 同步 ===")
    csv_students = read_csv("Student.csv")
    csv_admins = read_csv("Administrator.csv")
    for a in admins:
        sid = a.get("studentId")
        row = next((r for r in csv_students if r["student_id"] == sid), None)
        check(row is not None, "Student.csv 含 %s" % sid)
        arow = next((r for r in csv_admins if r["username"] == a["username"]), None)
        check(
            arow is not None and arow.get("student_id") == sid,
            "Administrator.csv 中 %s 的 student_id = %s" % (a["username"], sid),
        )

    print("\n" + "=" * 50)
    if fails:
        print("[FAIL] %d 项检查未通过：" % len(fails))
        for m in fails:
            print("  - " + m)
        return 1
    print("[ok] 全部检查通过")
    return 0


if __name__ == "__main__":
    sys.exit(main())

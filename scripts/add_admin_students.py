"""
ETL 补充：为每位管理员建立一个同名的学生账户。

背景
----
「管理员也是普通人」——管理员除审理申诉外，与普通用户一样可以
发布委托、接单、拥有钱包余额与信誉分。

设计（符合 3NF / BCNF）
----------------------
    Administrator
        admin_id    PK
        username    UNIQUE
        name
        password_hash
        student_id  FK -> Student(student_id)   ← 新增

管理员账号与其学生账户是 1:1 关联。学生账户负责承载
发布 / 接单 / 钱包 / 信誉等业务数据；管理员身份只负责
额外的申诉审理权限。两者互不覆盖，职责清晰。

本脚本做两件事：
  1. 在 Student / CurrencyLedger / Transaction 中为每位管理员
     补一个学生账户（含初始赠予余额），并写入 Administrator 的
     student_id 外键。
  2. 直接在原始 CSV 上追加同样的行，保证 MySQL 数据包
     与前端 JSON 快照一致。

用法:
    python scripts/add_admin_students.py
"""

import csv
import hashlib
import json
import os
import sys

sys.stdout.reconfigure(encoding="utf-8")

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DEFAULT_SRC = r"E:\Sun.Jacky\大学\大三上\数据库系统概论\大作业\二手平台\ruc_campus_mysql\csv"
SRC = os.environ.get("RUC_CSV", DEFAULT_SRC)
OUT = os.path.join(BASE, "src", "lib", "data")

# 管理员账户的注册时间（与学生快照同一时间窗口）
REGISTERED_AT = "2026-11-02 09:00:00"
# 初始赠予，与学生账户一致（Student.csv 统一 RucDemo!2026 的做法）
INITIAL_BALANCE = 100

# 管理员账号使用的密码与学生一致，便于两套身份互登
STUDENT_PASSWORD = "RucDemo!2026"
# PBKDF2 参数（与数据库一致）
ITERATIONS = 120000


def read_csv(name):
    path = os.path.join(SRC, name)
    if not os.path.exists(path):
        return []
    with open(path, "r", encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))


def write_csv(name, rows, fields):
    path = os.path.join(SRC, name)
    with open(path, "w", encoding="utf-8-sig", newline="") as f:
        w = csv.DictWriter(f, fieldnames=fields)
        w.writeheader()
        w.writerows(rows)


def read_json(name):
    with open(os.path.join(OUT, name), "r", encoding="utf-8") as f:
        return json.load(f)


def write_json(name, obj):
    with open(os.path.join(OUT, name), "w", encoding="utf-8") as f:
        json.dump(obj, f, ensure_ascii=False, separators=(",", ":"))


def pbkdf2(password):
    """生成与数据库一致格式的 PBKDF2-SHA256 哈希。

    格式：pbkdf2_sha256$<iterations>$<hex_salt>$<hex_digest>
    参数：HMAC-SHA256，120000 次迭代，16 字节随机盐。
    与 Student.csv 中所有账户使用同一口令 RucDemo!2026，
    但每个账户的盐都不同 —— 这里保持同样的行为。
    """
    salt = os.urandom(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, ITERATIONS)
    return f"pbkdf2_sha256${ITERATIONS}${salt.hex()}${digest.hex()}"


def main():
    admins = read_json("admins.json")
    students = read_json("students.json")
    balances = read_json("balances.json")
    credits = read_json("credits.json")
    transactions = read_json("transactions.json")

    csv_students = read_csv("Student.csv")
    csv_admins = read_csv("Administrator.csv")
    csv_ledger = read_csv("CurrencyLedger.csv")
    csv_tx = read_csv("Transaction.csv")

    # 已有映射则跳过（幂等）
    existing = {a.get("studentId") for a in admins if a.get("studentId")}
    if existing:
        print(f"[skip] 管理员学生账户已存在: {sorted(existing)}")
        return

    # 学生表里任意一个学生的哈希格式参考（每个账户盐不同）
    if not any(s.get("passwordHash") for s in students):
        print("[error] 学生表中没有可用哈希，无法为管理员生成学生账户")
        return

    # 下一个可用的 student_id（形如 S000501）
    max_num = max(int(s["id"][1:]) for s in students)
    next_num = max_num + 1

    # 下一个可用的 transaction_id / ledger_id
    max_tx = max(int(t["id"]) for t in transactions)
    max_ledger = max(int(r["ledger_id"]) for r in csv_ledger)

    student_fields = ["student_id", "name", "password_hash", "registered_at", "account_status"]
    ledger_fields = ["ledger_id", "transaction_id", "student_id", "balance_change", "frozen_change"]
    tx_fields = ["transaction_id", "task_id", "transaction_type", "created_at", "appeal_id", "description"]
    admin_fields = ["admin_id", "username", "name", "password_hash", "student_id"]

    csv_admin_by_username = {a["username"]: a for a in csv_admins}
    csv_student_ids = {r["student_id"] for r in csv_students}

    added = []
    for i, admin in enumerate(admins):
        sid = f"S{next_num:06d}"
        next_num += 1
        account_hash = pbkdf2(STUDENT_PASSWORD)

        # ---- Student ----
        students.append({
            "id": sid,
            "name": admin["name"],
            "registeredAt": REGISTERED_AT,
            "status": "ACTIVE",
            "balance": INITIAL_BALANCE,
            "frozen": 0,
            "score": 0,
            "publishedCount": 0,
            "acceptedCount": 0,
            "completedCount": 0,
            "passwordHash": account_hash,
        })
        balances[sid] = {"balance": INITIAL_BALANCE, "frozen": 0}

        # ---- Transaction (INITIAL) ----
        tx_id = max_tx + 1
        max_tx += 1
        transactions.append({
            "id": tx_id,
            "taskId": None,
            "type": "INITIAL",
            "createdAt": REGISTERED_AT,
            "appealId": None,
            "desc": "管理员学生账户初始赠予",
        })
        csv_tx.append({
            "transaction_id": str(tx_id),
            "task_id": "",
            "transaction_type": "INITIAL",
            "created_at": REGISTERED_AT,
            "appeal_id": "",
            "description": "管理员学生账户初始赠予",
        })

        # ---- CurrencyLedger ----
        max_ledger += 1
        csv_ledger.append({
            "ledger_id": str(max_ledger),
            "transaction_id": str(tx_id),
            "student_id": sid,
            "balance_change": str(INITIAL_BALANCE),
            "frozen_change": "0",
        })

        # ---- Administrator.student_id ----
        admin["studentId"] = sid
        row = csv_admin_by_username.get(admin["username"])
        if row is not None:
            row["student_id"] = sid

        # ---- Student.csv ----
        if sid not in csv_student_ids:
            csv_students.append({
                "student_id": sid,
                "name": admin["name"],
                "password_hash": account_hash,
                "registered_at": REGISTERED_AT,
                "account_status": "ACTIVE",
            })

        added.append((admin["username"], admin["name"], sid, tx_id))

    write_json("students.json", students)
    write_json("balances.json", balances)
    write_json("credits.json", credits)
    write_json("transactions.json", transactions)
    write_json("admins.json", admins)

    # ---- 同步回原始 CSV ----
    if csv_students:
        write_csv("Student.csv", csv_students, student_fields)
    if csv_admins:
        write_csv("Administrator.csv", csv_admins, admin_fields)
    if csv_ledger:
        write_csv("CurrencyLedger.csv", csv_ledger, ledger_fields)
    if csv_tx:
        write_csv("Transaction.csv", csv_tx, tx_fields)

    print(f"[ok] 新增 {len(added)} 个管理员学生账户:")
    for username, name, sid, tx_id in added:
        print(f"   {username:12} {name}  ->  {sid}  (INITIAL tx #{tx_id})")
    print(f"[ok] students {len(students)}  balances {len(balances)}  transactions {len(transactions)}")


if __name__ == "__main__":
    main()

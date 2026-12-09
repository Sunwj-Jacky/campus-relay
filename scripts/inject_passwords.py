"""把原始 Student.csv / Administrator.csv 的 password_hash 注入前端 JSON 数据。

与后端 MySQL 保持完全一致的哈希格式：
    pbkdf2_sha256$<iterations>$<hex_salt>$<hex_digest>

用法：python scripts/inject_passwords.py
"""

import csv
import json
import os
import sys

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC_CSV = r"E:\Sun.Jacky\大学\大三上\数据库系统概论\大作业\二手平台\ruc_campus_mysql\csv"


def load_csv(name):
    path = os.path.join(SRC_CSV, name)
    if not os.path.exists(path):
        print(f"[skip] 找不到 {path}")
        return []
    with open(path, "r", encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))


def dump_json(path, data):
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, separators=(",", ":"))


def legacy_student_id(student_id: str) -> str:
    """前端学号口径 → 原始 CSV 的 student_id（S000001 形式）。

    种子数据已统一为 10 位学号（S000001 → 2024000001），
    而 MySQL 数据包沿用原始 CSV 的编号，这里做一次反查映射。
    """
    if len(student_id) == 10 and student_id.isdigit() and student_id.startswith("2024"):
        return "S" + student_id[4:]
    return student_id


def inject_students():
    rows = load_csv("Student.csv")
    if not rows:
        return
    hashes = {r["student_id"]: r["password_hash"] for r in rows if r.get("password_hash")}

    path = os.path.join(BASE, "src", "lib", "data", "students.json")
    with open(path, "r", encoding="utf-8") as f:
        students = json.load(f)

    hit = 0
    for s in students:
        h = hashes.get(s["id"]) or hashes.get(legacy_student_id(s["id"]))
        if h:
            s["passwordHash"] = h
            hit += 1

    dump_json(path, students)
    print(f"[students] {hit}/{len(students)} 条已注入 passwordHash")


def inject_admins():
    rows = load_csv("Administrator.csv")
    if not rows:
        return
    path = os.path.join(BASE, "src", "lib", "data", "admins.json")
    with open(path, "r", encoding="utf-8") as f:
        admins = json.load(f)

    by_username = {r["username"]: r.get("password_hash", "") for r in rows}
    hit = 0
    for a in admins:
        h = by_username.get(a.get("username"))
        if h:
            a["passwordHash"] = h
            hit += 1

    dump_json(path, admins)
    print(f"[admins] {hit}/{len(admins)} 条已注入 passwordHash")


if __name__ == "__main__":
    inject_students()
    inject_admins()

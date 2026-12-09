"""
把管理员的学生账户数据补进 MySQL 数据包。

在 sync_mysql_admin_students.py 之后运行：
  1. Student 表补 5 行（管理员的同名学生账户）
  2. Transaction 表补 5 条 INITIAL 赠予
  3. CurrencyLedger 表补 5 条余额流水

用法:
    python scripts/sync_mysql_admin_rows.py
"""

import os
import re
import sys

sys.stdout.reconfigure(encoding="utf-8")

SQL = r"E:\Sun.Jacky\大学\大三上\数据库系统概论\大作业\二手平台\ruc_campus_mysql\import_mysql.sql"

# 管理员 → 学号
ADMINS = [
    ("admin_zyc", "张奕驰", "S000501", 4031, 5291),
    ("admin_wjy", "吴佳忆", "S000502", 4032, 5292),
    ("admin_swj", "孙炜杰", "S000503", 4033, 5293),
    ("admin_tex", "汤恩欣", "S000504", 4034, 5294),
    ("admin_lzy", "刘梓昱", "S000505", 4035, 5295),
]

REGISTERED_AT = "2026-11-02 09:00:00"
INITIAL_DESC = "管理员学生账户初始赠予"


def hexs(s: str) -> str:
    return "CONVERT(X'" + s.encode("utf-8").hex() + "' USING utf8mb4)"


def hash_of(sid: str) -> str:
    """从已有学生行里取一个 RucDemo!2026 的哈希（盐各自不同）"""
    raise NotImplementedError


def merge_rows(sql, header_re, new_rows):
    """在某个 INSERT 块末尾追加若干行，保持每行括号配平。"""
    m = re.search(header_re, sql)
    if not m:
        return sql, False
    start = m.end()
    end = sql.index(";\n", start) + 1
    block = sql[start:end]
    rows = [r for r in block.split("\n") if r.strip()]
    if not rows:
        return sql, False

    last = rows[-1].rstrip()
    # 末尾可能是 ");"（最后一行带语句分号）或 "),"
    tail = ""
    if last.endswith(");"):
        last = last[:-2]
        tail = ";"
    elif last.endswith("),"):
        last = last[:-2]
    else:
        raise AssertionError(last[-30:])
    rows[-1] = last + "),"

    merged = rows + new_rows[:-1] + [new_rows[-1] + tail]
    return sql[:start] + "\n".join(merged) + "\n" + sql[end:], True


def main():
    if not os.path.exists(SQL):
        print(f"[error] 找不到 {SQL}")
        return

    with open(SQL, "r", encoding="utf-8") as f:
        sql = f.read()

    if "INSERT INTO `Student`" in sql:
        m = re.search(r"INSERT INTO `Student`[\s\S]*?;\r?\n", sql)
        if m and "X'53303030353031'" in m.group(0):
            print("[skip] MySQL 数据包已包含管理员学生账户行")
            return

    # 复用学生表中已有的密码哈希（所有学生同一口令，盐不同）
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    from add_admin_students import pbkdf2, STUDENT_PASSWORD  # noqa

    # ---------- Student ----------
    new_rows = []
    for username, name, sid, _tx, _lg in ADMINS:
        h = pbkdf2(STUDENT_PASSWORD)
        new_rows.append(
            "("
            + hexs(sid) + ","
            + hexs(name) + ","
            + hexs(h) + ","
            + hexs(REGISTERED_AT) + ","
            + hexs("ACTIVE")
            + ")"
        )
    sql, ok = merge_rows(sql, r"INSERT INTO `Student` \(\`student_id\`[^\n]*\n", new_rows)
    if not ok:
        print("[error] 未找到 Student 插入语句")
        return

    # ---------- Transaction ----------
    new_rows = []
    for username, name, sid, tx, _lg in ADMINS:
        new_rows.append(
            "("
            + hexs(str(tx)) + ","
            + "NULL,"
            + hexs("INITIAL") + ","
            + hexs(REGISTERED_AT) + ","
            + "NULL,"
            + hexs(INITIAL_DESC)
            + ")"
        )
    sql, ok = merge_rows(
        sql, r"INSERT INTO `Transaction` \(\`transaction_id\`[^\n]*\n", new_rows
    )
    if not ok:
        print("[error] 未找到 Transaction 插入语句")
        return

    # ---------- CurrencyLedger ----------
    new_rows = []
    for username, name, sid, tx, lg in ADMINS:
        new_rows.append(
            "("
            + hexs(str(lg)) + ","
            + hexs(str(tx)) + ","
            + hexs(sid) + ","
            + hexs("100") + ","
            + hexs("0")
            + ")"
        )
    sql, ok = merge_rows(
        sql, r"INSERT INTO `CurrencyLedger` \(\`ledger_id\`[^\n]*\n", new_rows
    )
    if not ok:
        print("[error] 未找到 CurrencyLedger 插入语句")
        return

    with open(SQL, "w", encoding="utf-8") as f:
        f.write(sql)

    print("[ok] MySQL 数据包已补齐管理员学生账户相关的 15 行数据")
    print("     Student +5 / Transaction +5 / CurrencyLedger +5")


if __name__ == "__main__":
    main()

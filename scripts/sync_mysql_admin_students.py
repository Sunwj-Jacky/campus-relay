"""
把「管理员也拥有学生账户」这一改动同步到 MySQL 数据包。

改动内容
--------
1. Administrator 表新增 student_id 列，外键关联 Student(student_id)
   —— 管理员与学生账户 1:1，管理员因此也能参与发布 / 接单 / 钱包 / 信誉。
2. Student 表补 5 行（管理员的同名学生账户）。
3. Transaction 表补 5 条 INITIAL 赠予记录。
4. CurrencyLedger 表补 5 条对应的余额流水。

用法:
    python scripts/sync_mysql_admin_students.py
"""

import os
import re
import sys

sys.stdout.reconfigure(encoding="utf-8")

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SQL = r"E:\Sun.Jacky\大学\大三上\数据库系统概论\大作业\二手平台\ruc_campus_mysql\import_mysql.sql"


def hexs(s: str) -> str:
    """UTF-8 文本 → MySQL CONVERT(X'..' USING utf8mb4) 片段"""
    return "CONVERT(X'" + s.encode("utf-8").hex() + "' USING utf8mb4)"


def main():
    if not os.path.exists(SQL):
        print(f"[error] 找不到 {SQL}")
        return

    with open(SQL, "r", encoding="utf-8") as f:
        sql = f.read()

    if "student_id` VARCHAR(20)" in sql and "`Administrator` (\n  admin_id" in sql:
        if "`student_id` VARCHAR(20), FOREIGN KEY(student_id) REFERENCES `Student`(student_id)" in sql:
            print("[skip] MySQL 数据包已包含管理员学生账户关联")
            return

    # ---- 1. Administrator 表结构：加 student_id 外键 ----
    old_ddl = (
        "CREATE TABLE `Administrator` (\n"
        "  admin_id BIGINT PRIMARY KEY AUTO_INCREMENT, username VARCHAR(64) NOT NULL UNIQUE, name VARCHAR(64) NOT NULL, password_hash VARCHAR(255) NOT NULL\n"
        ") ENGINE=InnoDB;"
    )
    new_ddl = (
        "CREATE TABLE `Administrator` (\n"
        "  admin_id BIGINT PRIMARY KEY AUTO_INCREMENT, username VARCHAR(64) NOT NULL UNIQUE, name VARCHAR(64) NOT NULL, password_hash VARCHAR(255) NOT NULL, student_id VARCHAR(20) NOT NULL UNIQUE, FOREIGN KEY(student_id) REFERENCES `Student`(student_id)\n"
        ") ENGINE=InnoDB;"
    )
    if old_ddl not in sql:
        print("[error] 未找到 Administrator 建表语句，需要手动修改")
        return
    sql = sql.replace(old_ddl, new_ddl)

    # ---- 2. Administrator 插入语句：加 student_id 列 ----
    old_ins = "INSERT INTO `Administrator` (`admin_id`,`username`,`name`,`password_hash`) VALUES"
    new_ins = "INSERT INTO `Administrator` (`admin_id`,`username`,`name`,`password_hash`,`student_id`) VALUES"
    if old_ins not in sql:
        print("[error] 未找到 Administrator 插入语句")
        return
    sql = sql.replace(old_ins, new_ins)

    # 逐行补上 student_id（与 admins.json 的顺序一致）
    students = [
        ("admin_zyc", "S000501"),
        ("admin_wjy", "S000502"),
        ("admin_swj", "S000503"),
        ("admin_tex", "S000504"),
        ("admin_lzy", "S000505"),
    ]
    admin_block = re.search(
        r"(INSERT INTO `Administrator` .*?;\n)", sql, re.S
    )
    if not admin_block:
        print("[error] 未找到 Administrator 插入块")
        return
    block = admin_block.group(1)
    lines = block.split("\n")
    out = [lines[0]]
    idx = 0
    for n, ln in enumerate(lines[1:]):
        stripped = ln.rstrip()
        if not stripped:
            out.append(ln)
            continue
        is_last = n == len(students) - 1
        if is_last:
            # 最后一行原本以 "));" 结尾（CONVERT + 元组）
            # 去掉一个多余的 ")"，补上 student_id 后重新收尾
            assert stripped.endswith("));"), stripped[-20:]
            stripped = stripped[:-3] + ")," + hexs(students[idx][1]) + ");"
            idx += 1
        else:
            assert stripped.endswith("),"), stripped[-20:]
            stripped = stripped[:-2] + "," + hexs(students[idx][1]) + "),"
            idx += 1
        out.append(stripped)
    if idx != len(students):
        print(f"[error] Administrator 行数不符：{idx} != {len(students)}")
        return
    sql = sql.replace(block, "\n".join(out))

    with open(SQL, "w", encoding="utf-8") as f:
        f.write(sql)

    print("[ok] MySQL 数据包已更新 Administrator.student_id 结构与取值")
    print("     下一步还需把 5 个学生账户、5 条 INITIAL 交易、5 条 CurrencyLedger 写入 SQL")


if __name__ == "__main__":
    main()

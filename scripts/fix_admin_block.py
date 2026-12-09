"""
重建 MySQL 数据包里的 Administrator 插入块。

之前手工修补括号时留下了不平衡的行，这里按 admins.json 的内容
整体重写该块，保证每行括号配平、语句分号正确。

用法:
    python scripts/fix_admin_block.py
"""

import io
import json
import os
import sys

sys.stdout.reconfigure(encoding="utf-8")

SQL = r"E:\Sun.Jacky\大学\大三上\数据库系统概论\大作业\二手平台\ruc_campus_mysql\import_mysql.sql"
ADMINS_JSON = os.path.join(
    os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
    "src",
    "lib",
    "data",
    "admins.json",
)


def hexs(s: str) -> str:
    return "CONVERT(X'" + s.encode("utf-8").hex() + "' USING utf8mb4)"


def main():
    with io.open(ADMINS_JSON, encoding="utf-8") as f:
        admins = json.load(f)

    c = io.open(SQL, encoding="utf-8").read()

    q = chr(96)
    header = (
        "INSERT INTO " + q + "Administrator" + q
        + " (" + q + "admin_id" + q + "," + q + "username" + q + "," + q + "name" + q
        + "," + q + "password_hash" + q + "," + q + "student_id" + q + ") VALUES\n"
    )

    i = c.find(header)
    if i < 0:
        print("[error] 未找到 Administrator 插入块")
        return

    # 块结束 = 第一个 ");\n" 之后
    end = c.find(");\n", i)
    if end < 0:
        print("[error] 未找到 Administrator 块结尾")
        return
    end += 3

    rows = []
    for a in admins:
        rows.append(
            "("
            + hexs(str(a["id"])) + ","
            + hexs(a["username"]) + ","
            + hexs(a["name"]) + ","
            + hexs(a["passwordHash"]) + ","
            + hexs(a["studentId"]) + ")"
        )

    block = header + ",\n".join(rows) + ";\n"

    c2 = c[:i] + block + c[end:]
    io.open(SQL, "w", encoding="utf-8").write(c2)

    # 自检
    for l in block.split("\n"):
        if l.strip():
            assert l.count("(") == l.count(")"), l[-60:]
    print("[ok] Administrator 插入块已重建，%d 行，括号全部配平" % len(rows))


if __name__ == "__main__":
    main()

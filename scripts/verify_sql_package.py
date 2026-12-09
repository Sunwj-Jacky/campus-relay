"""
校验 MySQL 数据包的 INSERT 行括号配平与行数。

用法:
    python scripts/verify_sql_package.py
"""

import io
import re
import sys

sys.stdout.reconfigure(encoding="utf-8")

SQL = r"E:\Sun.Jacky\大学\大三上\数据库系统概论\大作业\二手平台\ruc_campus_mysql\import_mysql.sql"

EXPECT = {
    "Student": 505,
    "Administrator": 5,
    "Transaction": 4035,
    "CurrencyLedger": 5295,
}


def main():
    c = io.open(SQL, encoding="utf-8").read()
    q = chr(96)

    ok = True
    for table, expect in EXPECT.items():
        header_re = re.compile(
            r"INSERT INTO " + q + table + q + r" \([^)]*\) VALUES\n"
        )
        total = 0
        bad = []
        batches = 0
        for m in header_re.finditer(c):
            batches += 1
            start = m.end()
            end = c.find(";\n", start)
            block = c[start:end]
            rows = [l for l in block.split("\n") if l.strip().startswith("(")]
            total += len(rows)
            bad += [l for l in rows if l.count("(") != l.count(")")]

        status = "ok" if (not bad and total == expect) else "FAIL"
        if status == "FAIL":
            ok = False
        print(
            "[%s] %-16s batches=%-3d rows=%-5d expect=%-5d unbalanced=%d"
            % (status, table, batches, total, expect, len(bad))
        )
        for l in bad[:3]:
            print("        " + l[-90:])

    print()
    print("[ok] 数据包校验通过" if ok else "[fail] 数据包存在不一致，需要修复")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())

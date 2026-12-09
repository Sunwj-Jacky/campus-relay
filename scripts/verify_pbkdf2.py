"""校验前端 PBKDF2 参数是否与原始数据一致。

用已知测试密码重新计算哈希，和数据库里的值逐字节比对。
"""

import csv
import hashlib
import os

SRC_CSV = r"E:\Sun.Jacky\大学\大三上\数据库系统概论\大作业\二手平台\ruc_campus_mysql\csv\Student.csv"

"""前端学号 → (原始 CSV 编号, 测试密码)。

前端种子数据已统一为 10 位学号（S000001 → 2024000001），
CSV 仍沿用原始编号，两者在这里对应起来。
"""
KNOWN = {
    "2024000001": ("S000001", "RucDemo!2026"),
    "2024000199": ("S000199", "RucDemo!2026"),
}


def verify(stored: str, password: str) -> bool:
    algo, iters, salt_hex, digest_hex = stored.split("$")
    assert algo == "pbkdf2_sha256", algo
    salt = bytes.fromhex(salt_hex)
    dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, int(iters))
    return dk.hex() == digest_hex


def main():
    with open(SRC_CSV, "r", encoding="utf-8-sig", newline="") as f:
        rows = {r["student_id"]: r["password_hash"] for r in csv.DictReader(f)}

    ok = 0
    for new_id, (sid, pwd) in KNOWN.items():
        good = verify(rows[sid], pwd)
        print(f"{new_id} / {pwd}: {'MATCH' if good else 'MISMATCH'}")
        ok += good

    # 再验证一个错误密码应当失败
    bad = verify(rows["S000001"], "wrong-password")
    print(f"wrong password rejected: {not bad}")
    print(f"RESULT: {ok}/{len(KNOWN)} matched")


if __name__ == "__main__":
    main()

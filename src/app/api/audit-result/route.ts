import { NextResponse } from "next/server";
import { appendFile, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

/**
 * 开发辅助：把移动端体检结果写到磁盘，便于命令行读取。
 * 仅在开发环境可用，生产构建下返回 404。
 */
export async function POST(req: Request) {
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json({ error: "not found" }, { status: 404 });
  }
  try {
    const body = await req.text();
    const dir = path.join(process.cwd(), ".audit");
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, "result.json"), body, "utf8");
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}

export async function GET() {
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json({ error: "not found" }, { status: 404 });
  }
  try {
    const dir = path.join(process.cwd(), ".audit");
    const { readFile } = await import("node:fs/promises");
    const txt = await readFile(path.join(dir, "result.json"), "utf8");
    return new NextResponse(txt, {
      headers: { "Content-Type": "application/json; charset=utf-8" },
    });
  } catch {
    return NextResponse.json({ error: "no result yet" }, { status: 404 });
  }
}

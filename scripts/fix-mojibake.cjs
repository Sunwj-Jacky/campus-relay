/**
 * 用 .NET 的 GBK 编码器逆向还原被 PowerShell 破坏的中文
 * 读当前文件（UTF-8）→ 视为 GBK 解码结果 → 再用 GBK 编码回字节 → 按 UTF-8 解码
 */
const { execFileSync } = require("child_process");
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const MP = path.join(ROOT, "miniprogram");

const PS = `
param([string]$Root)
$gbk = [System.Text.Encoding]::GetEncoding(936)
$utf8 = New-Object System.Text.UTF8Encoding($false)
$files = Get-ChildItem -Path $Root -Recurse -Include *.js,*.json,*.wxml,*.wxss
foreach ($f in $files) {
  $bytes = [System.IO.File]::ReadAllBytes($f.FullName)
  # 去掉 BOM
  if ($bytes.Length -ge 3 -and $bytes[0] -eq 0xEF -and $bytes[1] -eq 0xBB -and $bytes[2] -eq 0xBF) {
    $bytes = $bytes[3..($bytes.Length-1)]
  }
  $text = $utf8.GetString($bytes)
  $m = [regex]::Matches($text, '[\u4e00-\u9fff]')
  if ($m.Count -eq 0) { continue }
  # 乱码特征：大量的生僻字/私用区
  $bad = [regex]::Matches($text, '[\u9200-\u9fff]{2,}|[\u00e0-\u00ef]{2,}|锟|鈥|銆|馃|闂|鏄|绗|鎴|鐨|鍙|浠|涓|鐢|绔|璁|鎺|绾|绋')
  if ($bad.Count -eq 0) { continue }
  if ($bad.Count / $text.Length -lt 0.02) { continue }
  # 逆向：GBK 编码 -> 原始字节 -> UTF-8 解码
  $origBytes = $gbk.GetBytes($text)
  $fixed = $utf8.GetString($origBytes)
  $fixedBad = [regex]::Matches($fixed, '[\u9200-\u9fff]{2,}|[\u00e0-\u00ef]{2,}|锟|鈥|銆|馃|闂|鏄|绗|鎴|鐨|鍙|浠|涓|鐢|绔|璁|鎺|绾|绋')
  if ($fixedBad.Count -lt $bad.Count) {
    [System.IO.File]::WriteAllText($f.FullName, $fixed, $utf8)
    Write-Output ("FIXED " + $f.FullName.Substring($Root.Length+1) + " bad " + $bad.Count + " -> " + $fixedBad.Count)
  } else {
    Write-Output ("SKIP  " + $f.FullName.Substring($Root.Length+1) + " bad " + $bad.Count + " -> " + $fixedBad.Count)
  }
}
`;

const psFile = path.join(__dirname, "_fix.ps1");
fs.writeFileSync(psFile, PS, "utf8");
try {
  const out = execFileSync("powershell", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", psFile, "-Root", MP], {
    encoding: "utf8",
    maxBuffer: 10 * 1024 * 1024,
  });
  console.log(out);
} finally {
  fs.unlinkSync(psFile);
}

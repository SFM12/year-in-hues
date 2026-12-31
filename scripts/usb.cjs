// Read-only USB import. Keep source identifiers and metadata out of the chat.
const fs = require("node:fs"),
  path = require("node:path"),
  { spawnSync } = require("node:child_process");
const [kind, year, target, mode] = process.argv.slice(2);
const join = (...parts) => path.resolve(target, ...parts);
function run(exe, args, help) {
  const r = spawnSync(exe, args, {
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
    timeout: 960000,
    windowsHide: true,
  });
  if (r.error || r.status !== 0) throw Error(help);
  return r.stdout;
}
function spread(items, n) {
  if (items.length <= n) return items;
  return Array.from(
    { length: n },
    (_, i) => items[Math.round((i * (items.length - 1)) / (n - 1))],
  );
}
function android() {
  const adb = (...args) =>
    run(
      "adb",
      ["-d", ...args],
      "读取失败。检查 Platform Tools、数据线和授权，或用 USB 文件传输导入。",
    );
  if (adb("get-state").trim() !== "device")
    throw Error("请只连接一台已授权的安卓手机。");
  const root = "/sdcard/DCIM/Camera/";
  const list = adb("shell", "ls", "-1", root)
    .split(/\r?\n/)
    .filter((n) =>
      /^[A-Za-z0-9_ .()-]+\.(jpg|jpeg|png|webp|heic|heif)$/i.test(n),
    );
  const candidates = list
    .filter((n) =>
      new RegExp(
        "(?:^|[^0-9])" +
          year +
          "[-_]?(?:0[1-9]|1[012])[-_]?(?:0[1-9]|[12][0-9]|3[01])",
      ).test(n),
    )
    .sort();
  if (!candidates.length)
    throw Error(
      "没有找到文件名包含所选年份和日期的相机照片。请用文件传输模式按拍摄日期导入。",
    );
  const files = spread(candidates, mode === "deep" ? 480 : 180);
  const dest = join("photos");
  fs.mkdirSync(dest);
  let total = 0;
  for (const [i, name] of files.entries()) {
    const out = path.join(
      dest,
      String(i + 1).padStart(4, "0") + path.extname(name).toLowerCase(),
    );
    try {
      adb("pull", root + name, out + ".part");
      fs.renameSync(out + ".part", out);
      total++;
    } catch {
      if (++failures >= 3)
        throw Error(
          "多次读取失败，已保留成功的副本。请检查连接，或改用文件传输补齐。",
        );
    }
  }
  console.log(
    "按文件名预筛 " +
      candidates.length +
      " 张，已复制 " +
      total +
      " 张。文件名年份不能证明拍摄日期，请复核。",
  );
}
let failures = 0;
async function iphone() {
  if (process.platform !== "darwin")
    throw Error("请用系统照片工具导入 iPhone。");
  const bin = join("iphone"),
    src = (f) => path.join(__dirname, f);
  run(
    "clang",
    [
      "-fobjc-arc",
      src("iphone.m"),
      "-framework",
      "AppKit",
      "-framework",
      "ImageCaptureCore",
      "-o",
      bin,
    ],
    "需要 Xcode 命令行工具，也可使用图像捕捉。",
  );
  const get = (...args) =>
    run(
      bin,
      args,
      "请解锁、信任并只连接一台 iPhone。若读取中断，保留现有副本，用图像捕捉补充。",
    );
  const entries = get("list", year)
    .trim()
    .split("\n")
    .map((l) => l.split("\t"))
    .filter((a) => a.length === 5 && a[4] !== "png");
  if (!entries.length)
    throw Error(
      "没有找到该年相机照片，请检查设备年份、权限和原图是否在手机上。",
    );
  const ids = spread(
    entries.map((a) => a[0]),
    mode === "deep" ? 2400 : 720,
  );
  const { browser, openApp } = require("./render.cjs");
  const b = await browser();
  const selected = [];
  try {
    const page = await openApp(b);
    const batches = Math.ceil(ids.length / 240);
    for (let i = 0; i < batches; i++) {
      const file = join("batch-" + i + ".txt"),
        thumbs = join("thumbs-" + i);
      fs.writeFileSync(
        file,
        ids.slice(i * 240, (i + 1) * 240).join("\n") + "\n",
      );
      get("thumbs", year, file, thumbs);
      const files = fs
        .readdirSync(thumbs)
        .filter((f) => f.endsWith(".jpg"))
        .map((f) => path.join(thumbs, f));
      if (!files.length) continue;
      await page.setInputFiles("#files", files);
      await page.waitForFunction(() => !busy, null, { timeout: 0 });
      const order = await page.evaluate(() => {
        if (!pool.length) return [];
        const ranked = pool.slice().sort((a, b) => b.score - a.score);
        const keep = [];
        for (const p of ranked)
          if (!keep.some((q) => distance(p, q) < 13)) keep.push(p);
        return [...new Set([...slots, ...keep])].map((p) => p.key.slice(0, -4));
      });
      selected.push(
        ...order.slice(0, Math.ceil((mode === "deep" ? 460 : 216) / batches)),
      );
    }
  } finally {
    await b.close();
  }
  if (!selected.length) throw Error("缩略图不可用，请改用图像捕捉。");
  fs.writeFileSync(join("selected.txt"), selected.join("\n") + "\n");
  get("fetch", year, join("selected.txt"), join("originals"));
  const dates = run(
    "swift",
    [src("prepare.swift"), year, join("originals"), join("photos")],
    "转图失败。保留 originals，用预览导出 JPEG 副本。",
  );
  fs.writeFileSync(join("dates.tsv"), dates);
  console.log(
    "按设备目录找到 " +
      entries.length +
      " 张，初筛 " +
      ids.length +
      " 张，取回 " +
      selected.length +
      " 张。请本地核对 dates.tsv 中缺少拍摄日期的条目。",
  );
}
async function main() {
  if (
    !["iphone", "android"].includes(kind) ||
    !/^\d{4}$/.test(year) ||
    +year < 1900 ||
    +year > 2200 ||
    !target ||
    (mode && mode !== "deep")
  )
    throw Error("node scripts/usb.cjs iphone|android YEAR NEW_DIR [deep]");
  process.umask(0o077);
  fs.mkdirSync(target, { mode: 0o700 });
  if (kind === "iphone") await iphone();
  else android();
  console.log("照片已在 photos 子目录。请检查年份，少于 9 张时先补片。");
}
main().catch((e) => {
  console.error(
    e.code ? "请检查运行环境、目录权限与依赖，使用新的输出目录。" : e.message,
  );
  process.exitCode = 1;
});

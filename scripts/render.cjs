// Local batch driver. The browser never receives network access.
const fs = require("node:fs"),
  path = require("node:path"),
  { pathToFileURL } = require("node:url");
const { chromium } = require("playwright");
function scan(root, relative = "") {
  const result = [];
  for (const item of fs.readdirSync(path.join(root, relative), {
    withFileTypes: true,
  })) {
    if (item.name.startsWith(".") || item.isSymbolicLink()) continue;
    const key = relative + item.name;
    if (item.isDirectory()) result.push(...scan(root, key + "/"));
    else if (
      item.isFile() &&
      /\.(png|jpg|jpeg|heic|heif|avif|webp)$/i.test(key)
    )
      result.push(key);
  }
  return result.sort();
}
async function browser() {
  return chromium.launch(
    process.env.HUES_BROWSER === "chromium"
      ? {}
      : { channel: process.env.HUES_BROWSER || "chrome" },
  );
}
async function openApp(b, batch = true) {
  const page = await b.newPage();
  if (batch)
    await page.addInitScript(() => {
      window.huesBatch = true;
    });
  await page.route(/^https?:/, (route) => route.abort());
  await page.goto(
    pathToFileURL(path.resolve(__dirname, "../index.html")).href + "#studio",
  );
  return page;
}
async function main() {
  const [src, out, planPath] = process.argv.slice(2);
  if (!src || !out)
    throw Error("node scripts/render.cjs PHOTOS NEW_OUTPUT [plan.json]");
  const root = fs.realpathSync(src);
  const keys = scan(root);
  if (keys.length < 9) throw Error("至少准备 9 张照片。");
  const plan = planPath ? JSON.parse(fs.readFileSync(planPath, "utf8")) : {};
  if (fs.existsSync(out)) throw Error("输出目录已存在，请使用新目录。");
  fs.mkdirSync(out, { recursive: true });
  const dest = fs.realpathSync(out);
  if (dest === root || dest.startsWith(root + path.sep))
    throw Error("输出目录请放到照片目录外。");
  const b = await browser();
  try {
    const page = await openApp(b);
    await page.evaluate((keys) => {
      window.batchKeys = keys;
    }, keys);
    await page.setInputFiles(
      "#files",
      keys.map((k) => path.join(root, k)),
    );
    await page.waitForFunction(() => !busy, null, { timeout: 0 });
    const result = await page.evaluate(
      ({ keys, plan }) => {
        if (!pool.length || (!slots.length && !plan.slots))
          throw Error($("status").textContent);
        if (pool.length !== keys.length)
          throw Error(
            "有图片无法解码，请先移走损坏的文件，或将 HEIC 导出为 JPEG。",
          );
        pool.forEach((p, i) => (p.key = keys[i]));
        setColors(plan.palette ?? "classic", plan.direction ?? "down");
        if (!plan.slots && (plan.palette || plan.direction)) arrange();
        const spacing = plan.spacing ?? (plan.slots ? "compact" : "balanced");
        if (!spacingModes.includes(spacing))
          throw Error("间距需为 balanced、film、medium 或 compact。");
        $("spacing").value = spacing;
        const tone = plan.tone ?? 40,
          size = plan.size ?? 3600,
          format = plan.format ?? "jpg";
        if (
          ![900, 1800, 3600].includes(size) ||
          !["jpg", "png"].includes(format) ||
          !Number.isInteger(tone) ||
          tone < 0 ||
          tone > 100
        )
          throw Error("检查 size、format 和 tone。");
        $("tone").value = tone;
        if (plan.slots) {
          const byKey = new Map(pool.map((p) => [p.key, p]));
          if (
            !Array.isArray(plan.slots) ||
            ![9, 36, 81, 108].includes(plan.slots.length) ||
            new Set(plan.slots.map((p) => p.key)).size !== plan.slots.length
          )
            throw Error("排版需要 9、36、81 或 108 个不同的文件。");
          slots = plan.slots.map(
            ({
              key,
              x = 50,
              y = 50,
              rotate = 0,
              locked = false,
              warmth = 0,
              saturation = 0,
              exposure = 0,
              match = 0,
              shift,
            }) => {
              if (!validTune({ warmth, saturation, exposure, match, shift }))
                throw Error("单图色彩参数超出范围。");
              if (
                !byKey.has(key) ||
                ![x, y, rotate].every(Number.isFinite) ||
                x < 0 ||
                x > 100 ||
                y < 0 ||
                y > 100 ||
                Math.abs(rotate) > 10
              )
                throw Error("文件不在候选目录中，或裁切、角度超出范围。");
              return Object.assign(byKey.get(key), {
                x,
                y,
                rotate,
                warmth,
                saturation,
                exposure,
                match,
                shift,
                locked: locked === true,
              });
            },
          );
        }
        preview(false);
        return {
          size,
          format,
          tone,
          palette,
          direction,
          spacing,
          excluded: Array.isArray(plan.excluded)
            ? plan.excluded.filter((k) => keys.includes(k))
            : [],
          slots: slots.map(
            ({
              key,
              x,
              y,
              rotate,
              locked,
              warmth,
              saturation,
              exposure,
              match,
              shift,
            }) => ({
              warmth,
              saturation,
              exposure,
              match,
              shift,
              key,
              x,
              y,
              rotate,
              locked,
            }),
          ),
        };
      },
      { keys, plan },
    );
    fs.writeFileSync(
      path.join(dest, "plan.json"),
      JSON.stringify(result, null, 2),
    );
    await page
      .locator("#grid")
      .evaluate((c) => c.toDataURL("image/jpeg", 0.95))
      .then((s) =>
        fs.writeFileSync(
          path.join(dest, "overview.jpg"),
          Buffer.from(s.split(",")[1], "base64"),
        ),
      );
    const [download] = await Promise.all([
      page.waitForEvent("download", { timeout: 0 }),
      page.evaluate(
        async ({ format, size }) =>
          download(await archive(format, size), "photos.zip"),
        result,
      ),
    ]);
    await download.saveAs(path.join(dest, "photos.zip"));
    console.log(
      "完成 " +
        result.slots.length +
        " 张选片。仅分享 photos.zip 和 overview.jpg，plan.json 含私人文件名。",
    );
  } finally {
    await b.close();
  }
}
module.exports = { browser, openApp };
if (require.main === module)
  main().catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  });

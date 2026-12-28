// Numbered local sheets for reviewing a single batch of iPhone thumbnails.
const fs = require("node:fs"),
  path = require("node:path");
const { browser, openApp } = require("./render.cjs");
(async () => {
  const [dir, out] = process.argv.slice(2);
  if (!dir || !out) throw Error("node scripts/contact.cjs THUMBS NEW_DIR");
  const files = fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((f) => f.isFile() && /\.jpg$/i.test(f.name))
    .map((f) => f.name)
    .sort();
  if (!files.length) throw Error("No thumbnails");
  fs.mkdirSync(out, { mode: 0o700 });
  fs.writeFileSync(
    path.join(out, "ids.txt"),
    files.map((f) => path.parse(f).name).join("\n") + "\n",
  );
  const b = await browser();
  try {
    const page = await openApp(b);
    for (let offset = 0; offset < files.length; offset += 80) {
      const sources = files
        .slice(offset, offset + 80)
        .map(
          (f) =>
            "data:image/jpeg;base64," +
            fs.readFileSync(path.join(dir, f)).toString("base64"),
        );
      const encoded = await page.evaluate(
        async ({ sources, offset }) => {
          const sheet = document.createElement("canvas");
          sheet.width = 1440;
          sheet.height = Math.ceil(sources.length / 8) * 158;
          const ctx = sheet.getContext("2d");
          ctx.fillStyle = "#131313";
          ctx.fillRect(0, 0, sheet.width, sheet.height);
          ctx.font = "15px monospace";
          ctx.fillStyle = "white";
          for (const [j, data] of sources.entries()) {
            const img = new Image();
            img.src = data;
            await img.decode();
            const x = (j % 8) * 180,
              y = Math.floor(j / 8) * 158,
              k = Math.min(174 / img.width, 132 / img.height);
            ctx.drawImage(
              img,
              x + (180 - k * img.width) / 2,
              y,
              k * img.width,
              k * img.height,
            );
            ctx.fillText(String(offset + j + 1), x + 6, y + 149);
          }
          return sheet.toDataURL("image/jpeg", 0.92).split(",")[1];
        },
        { sources, offset },
      );
      fs.writeFileSync(
        path.join(out, "sheet-" + (offset / 80 + 1) + ".jpg"),
        Buffer.from(encoded, "base64"),
      );
    }
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});

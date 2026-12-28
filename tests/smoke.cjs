const assert = require("node:assert/strict");
const { browser, openApp } = require("../scripts/render.cjs");
const fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "hues-"));
  const b = await browser();
  try {
    const p = await openApp(b);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.waitForFunction(() => slots.length === 36);
    await p.evaluate(() => {
      location.hash = "studio";
      demo();
    });
    assert.equal(await p.evaluate(() => slots.length), 108);
    const samples = await p.evaluate(() =>
      pool.map((p) => p.thumb.toDataURL().split(",")[1]),
    );
    const photos = samples.map((s, i) => {
      const f = path.join(dir, "样片 " + i + ".png");
      fs.writeFileSync(f, Buffer.from(s, "base64"));
      return f;
    });
    for (const [n, expected] of [
      [9, 9],
      [40, 36],
      [81, 81],
      [108, 108],
    ]) {
      await p.setInputFiles("#files", photos.slice(0, n));
      await p.waitForFunction(() => !busy);
      assert.equal(
        await p.evaluate(() => (example ? 0 : new Set(slots).size)),
        expected,
      );
    }
    await p.locator("#grid").click({ position: { x: 15, y: 15 } });
    await p.click("#pin");
    const first = await p.evaluate(() => slots[0].key);
    const planDownload = p.waitForEvent("download");
    await p.click("#writePlan");
    const saved = await planDownload;
    const file = path.join(dir, "plan.json");
    await saved.saveAs(file);
    await p.click("#pin");
    await p.setInputFiles("#planFile", file);
    await p.waitForFunction(() => !busy);
    assert.equal(await p.evaluate(() => slots[0].locked), true);
    await p.click("#sort");
    assert.equal(await p.evaluate(() => slots[0].key), first);
    await p.selectOption("#size", "900");
    const dl = p.waitForEvent("download");
    await p.click("#save");
    const d = await dl;
    const data = fs.readFileSync(await d.path());
    assert.equal(data.readUInt16LE(data.length - 12), 9);
    let pos = 0;
    for (let i = 1; i <= 9; i++) {
      assert.equal(data.readUInt32LE(pos), 0x04034b50);
      assert.equal(
        data.subarray(pos + 30, pos + 36).toString(),
        "0" + i + ".jpg",
      );
      assert.equal(data.readUInt16BE(pos + 36), 0xffd8);
      pos += 36 + data.readUInt32LE(pos + 18);
    }
    assert.deepEqual(errors, []);
    console.log("OK: 4 layouts, local file import, pin, nine JPEG entries");
  } finally {
    await b.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});

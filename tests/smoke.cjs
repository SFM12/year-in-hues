const assert = require("node:assert/strict");
const { browser, openApp } = require("../scripts/render.cjs");
const fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "hues-"));
  const b = await browser();
  try {
    const p = await openApp(b, false);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.context().setOffline(true);
    const assertEmpty = async () => {
      await p.waitForSelector("#library");
      assert.deepEqual(
        await p.evaluate(() => [pool.length, slots.length, draft.size]),
        [0, 0, 0],
      );
      assert.equal(await p.locator("#photos input").count(), 0);
      assert.equal(await p.isVisible("#addFiles"), true);
      assert.equal(await p.isVisible("#addFolder"), true);
      assert.equal(await p.isVisible("#desk"), false);
      assert.equal(await p.isVisible("#makeGrid"), false);
    };
    await assertEmpty();
    assert.equal(await p.locator("#mosaic button").count(), 0);
    await p.click("#navstudio");
    await p.waitForSelector("#mosaic button");
    assert.equal(await p.locator("#mosaic button").count(), 9);
    await p.click("#try");
    await assertEmpty();
    const samples = await p.evaluate(() => {
      let seed = 132;
      function rand() {
        seed = (seed * 16807) % 2147483647;
        return seed / 2147483647;
      }
      const files = [];
      for (let i = 0; i < 108; i++) {
        const a = canvas(360, 266),
          c = a.getContext("2d"),
          h = targets[Math.floor(i / 12)] + rand() * 17 - 8;
        const color = (l, s = 58) => "hsl(" + h + "," + s + "%," + l + "%)";
        const g = c.createLinearGradient(0, 0, 0, 240);
        g.addColorStop(0, color(23 + rand() * 40));
        g.addColorStop(0.72, color(70 + rand() * 20, 65));
        g.addColorStop(1, color(37));
        c.fillStyle = g;
        c.fillRect(0, 0, 360, 266);
        const sx = 48 + rand() * 260,
          sy = 48 + rand() * 95;
        c.fillStyle = "#fff5d8";
        c.beginPath();
        c.arc(sx, sy, 7 + rand() * 29, 0, Math.PI * 2);
        c.fill();
        const city = i % 5 === 0;
        for (let layer = 0; layer < 4; layer++) {
          c.fillStyle = color(53 - 12 * layer, 38);
          c.beginPath();
          c.moveTo(0, 266);
          let v = rand() * 6;
          for (let x = 0; x < 380; x += city ? 16 : 3) {
            const y =
              134 +
              layer * 27 +
              Math.sin(v + x / 52) * 27 +
              Math.sin(v * 2 + x / 26) * 10 +
              rand() * 4;
            if (city) c.rect(x, y - rand() * 70, 16, 240);
            else c.lineTo(x, y);
          }
          c.lineTo(380, 266);
          c.fill();
        }
        if (i % 3 === 0) {
          c.fillStyle = color(50, 42);
          c.fillRect(0, 184, 360, 82);
          for (let k = 0; k < 350; k++) {
            c.fillStyle = rand() > 0.6 ? "#fff6db77" : "#0004";
            c.fillRect(rand() * 360, 184 + rand() * 82, rand() * 32, 1);
          }
        }

        files.push(a.toDataURL().split(",")[1]);
      }
      return files;
    });
    const photos = samples.map((s, i) => {
      const f = path.join(dir, "样片 " + i + ".png");
      fs.writeFileSync(f, Buffer.from(s, "base64"));
      return f;
    });

    await p.evaluate(() => {
      window.steps = [];
      new MutationObserver(() => steps.push($("activity").textContent)).observe(
        $("activity"),
        { childList: true },
      );
    });
    const choose = p.waitForEvent("filechooser");
    await p.click("#addFiles");
    await (await choose).setFiles(photos);
    await p.waitForFunction(() => !busy && pool.length === 108);
    assert.equal(await p.evaluate(() => slots.length), 108);
    assert.ok(await p.isVisible("#desk"));
    assert.equal(await p.isVisible("#working"), false);
    assert.ok(await p.evaluate(() => new Set(steps).size >= 4));
    const fingerprint = () =>
      p.evaluate(() => $("grid").toDataURL("image/jpeg", 0.35));
    const graded = await fingerprint();
    assert.match(await p.textContent("#dimensions"), /216 像素/);
    assert.deepEqual(
      await p.evaluate(() => {
        const c = overviewCanvas(),
          { s, pitch } = gridMetrics(c);
        return [c.width, c.height, s, pitch - s];
      }),
      [2808, 2808, 900, 54],
    );
    const autoOrder = await p.evaluate(() => slots.map((s) => s.key));
    const agent = await openApp(b, true);
    await agent.setInputFiles("#files", photos.slice().reverse());
    await agent.waitForFunction(() => !busy);
    assert.deepEqual(
      await agent.evaluate(() => slots.map((s) => s.key)),
      autoOrder,
    );
    assert.equal(await agent.inputValue("#spacing"), "balanced");
    await agent.close();
    await p.click("#compare");
    assert.ok((await fingerprint()) !== graded);
    await p.click("#compare");
    assert.ok((await fingerprint()) === graded);
    await p.click("#editChoices");
    await p.click("#navstudio");
    await p.click("#try");
    assert.equal(
      await p.evaluate(() => pool.every((x) => x.file instanceof File)),
      true,
    );

    assert.equal(await p.locator("#photos input:checked").count(), 108);
    await p.click("#selectNone");
    assert.equal(await p.locator("#makeGrid").isDisabled(), true);
    await p.click("#selectAll");
    await p.locator("#photos .photoCell").first().click();
    assert.equal(await p.locator("#photos input:checked").count(), 107);
    await p.click("#checkedOnly");
    assert.equal(await p.locator("#photos .photoCell:visible").count(), 107);
    await p.click("#makeGrid");
    await p.waitForFunction(() => !busy);
    assert.equal(
      await p.evaluate(() => slots.length === 81 && !slots.includes(pool[0])),
      true,
    );
    await p.click("#auto");
    await p.waitForFunction(() => !busy);
    assert.equal(await p.evaluate(() => !slots.includes(pool[0])), true);
    await p.click("#editChoices");
    await p.click("#selectAll");
    await p.click("#suggest");
    await p.click("#makeGrid");
    await p.waitForFunction(() => !busy);
    assert.equal(await p.evaluate(() => slots.length), 108);
    await p.context().setOffline(true);
    assert.deepEqual(
      await p.evaluate(() => [geometry(108, 3600)[0], geometry(108, 3600)[11]]),
      [
        [0, 0, 1056, 738],
        [2544, 2862, 1056, 738],
      ],
    );
    assert.equal(
      await p.evaluate(() => {
        const { s, pitch } = gridMetrics();
        if (pitch - s !== s * 0.06) return false;
        for (const n of [9, 36, 81, 108])
          for (const size of [s, 900, 1800, 3600]) {
            const [cols] = layouts[n],
              boxes = geometry(n, size),
              gap = size * 0.06;
            for (const [i, [x, y, w, h]] of boxes.entries()) {
              if (
                i % cols === 0
                  ? x !== 0
                  : x - boxes[i - 1][0] - boxes[i - 1][2] !== gap
              )
                return false;
              if (
                i < cols
                  ? y !== 0
                  : y - boxes[i - cols][1] - boxes[i - cols][3] !== gap
              )
                return false;
              if (i % cols === cols - 1 && x + w !== size) return false;
              if (i >= boxes.length - cols && y + h !== size) return false;
            }
          }
        return true;
      }),
      true,
    );
    await p.evaluate(() => select(-1));
    const hit = async (x, y) =>
      p.evaluate(
        ([x, y]) => {
          const c = $("grid"),
            r = c.getBoundingClientRect();
          c.dispatchEvent(
            new MouseEvent("click", {
              clientX: r.left + (x * r.width) / c.width,
              clientY: r.top + (y * r.height) / c.height,
            }),
          );
          return selected;
        },
        [x, y],
      );
    assert.equal(await hit(195, 60), -1);
    assert.equal(await hit(620, 60), -1);
    assert.equal(await hit(1770, 1810), 107);
    await p.evaluate(() => (location.hash = "home"));
    await p.locator("#mosaic button").first().click();
    await p.click("#next");
    assert.equal(await p.locator("#number").textContent(), "2 / 9");
    await p.click("#dismiss");
    await p.click("#homeTheme");
    assert.equal(
      await p.evaluate(() => $("homePost").classList.contains("day")),
      true,
    );
    await p.click("#homeTheme");
    await p.evaluate(() => (location.hash = "studio"));
    await p.click("#viewMode");
    await p.fill("#nickname", "仅作预览");
    await p.fill("#captionText", "今天\n天气好");
    await p.click("#theme");
    assert.equal(await p.locator("#postText").textContent(), "今天\n天气好");
    assert.equal(
      await p.evaluate(() => $("studioPost").classList.contains("day")),
      true,
    );
    await p.click("#viewMode");
    const firstKeys = await p.evaluate(() => slots.map((p) => p.key));
    await p.selectOption("#direction", "right");
    assert.equal(await p.evaluate(() => slots[12].key), firstKeys[36]);
    await p.selectOption("#direction", "down");
    assert.deepEqual(
      await p.evaluate(() => slots.map((p) => p.key)),
      firstKeys,
    );
    await p.selectOption("#palette", "sunset");
    assert.deepEqual(
      await p.evaluate(() => slots.map((p) => p.key).sort()),
      firstKeys.sort(),
    );
    await p.click("#undo");
    assert.equal(await p.inputValue("#palette"), "classic");
    await p.evaluate(() => (location.hash = "home"));
    assert.match(await p.locator("#words").textContent(), /year-in-hues.zip/);
    await p.evaluate(() =>
      Object.defineProperty(navigator, "clipboard", {
        value: {
          writeText(value) {
            window.copied = value;
          },
        },
      }),
    );
    await p.click("#copy");
    assert.match(await p.evaluate(() => window.copied), /SKILL.md/);
    await p.locator("#readPrompt summary").click();
    await p.selectOption("#source", { index: 2 });
    assert.match(await p.locator("#words").textContent(), /安卓/);
    assert.equal(await p.locator("#task").count(), 0);
    await p.fill("#year", "2023");
    await p.click("#copy");
    const copied = await p.evaluate(() => window.copied);
    assert.equal(copied, await p.locator("#words").textContent());
    assert.ok(
      copied.includes("2023") &&
        copied.includes("安卓") &&
        copied.includes("references/workflow.md"),
    );
    await p.fill("#year", "23");
    assert.ok(await p.isDisabled("#copy"));
    await p.fill("#year", "2024");
    await p.selectOption("#source", { index: 3 });
    await p.click("#copy");
    const folderPrompt = await p.evaluate(() => window.copied);
    assert.ok(folderPrompt.includes("2024") && !folderPrompt.includes("安卓"));
    await p.selectOption("#source", { index: 0 });
    const prompt = await p.locator("#words").textContent();
    assert.ok(
      fs
        .readFileSync(path.join(__dirname, "../README.md"), "utf8")
        .includes(prompt.replace(" 2024 年", "今年")),
    );
    for (const width of [360, 390, 860, 1200]) {
      await p.setViewportSize({ width, height: 850 });
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
    }
    await p.evaluate(() => (location.hash = "studio"));
    async function input(id, files) {
      await p.setInputFiles(id, files);
      await p.waitForFunction(() => !busy);
    }
    await p.reload();
    await p.check("#manualFirst");
    await input("#files", photos.slice(0, 12));
    assert.equal(await p.evaluate(() => slots.length), 0);
    assert.ok(await p.isVisible("#makeGrid"));
    await p.reload();
    await p.check("#manualFirst");
    await input("#files", photos.slice(0, 6));
    assert.equal(await p.evaluate(() => pool.length), 6);
    await input("#extra", photos.slice(6, 12));
    await p.locator("#photos .photoCell").first().click();
    await input("#extra", photos.slice(0, 12));
    assert.equal(
      await p.evaluate(() => pool.length === 12 && draft.size === 11),
      true,
    );
    await p.click("#makeGrid");
    await p.waitForFunction(() => !busy);
    const saving = p.waitForEvent("download");
    await p.click("#writePlan");
    const savedChoices = path.join(dir, "gallery.json");
    await (await saving).saveAs(savedChoices);
    await p.click("#editChoices");
    await p.click("#selectAll");
    await p.click("#makeGrid");
    await p.waitForFunction(() => !busy);
    await input("#planFile", savedChoices);
    await p.click("#editChoices");
    assert.equal(await p.locator("#photos input:checked").count(), 11);
    assert.equal(await p.locator("#photos input").first().isChecked(), false);
    await p.click("#selectAll");
    await p.click("#makeGrid");
    await p.waitForFunction(() => !busy);
    assert.equal(await p.evaluate(() => slots.length), 9);
    const original = await p.evaluate(() => slots.map((s) => s.key));
    await p.evaluate(() => select(1));
    await input("#newPhoto", photos[13]);
    const after = await p.evaluate(() => slots.map((s) => s.key));
    assert.equal(after.filter((k, i) => original[i] !== k).length, 1);
    await p.click("#undo");
    assert.deepEqual(await p.evaluate(() => slots.map((s) => s.key)), original);
    await p.evaluate(() => select(2));
    await p.click("#change");
    assert.notEqual(await p.evaluate(() => slots[2].key), original[2]);
    await p.click("#auto");
    await p.waitForFunction(() => !busy);
    await p.selectOption("#size", "900");
    const one = p.waitForEvent("download");
    await p.evaluate(() => document.querySelector("#single button").click());
    assert.equal((await one).suggestedFilename(), "01.jpg");
    assert.equal(
      await p.evaluate(() => {
        const a = canvas(128, 96),
          ctx = a.getContext("2d");
        ctx.fillStyle = "white";
        ctx.fillRect(0, 0, 128, 96);
        ctx.fillStyle = "black";
        for (let x = 0; x < 128; x++)
          ctx.fillRect(
            x,
            48 + Math.round((x - 64) * Math.tan(Math.PI / 90)),
            1,
            48,
          );
        return horizon(a);
      }),
      -2,
    );
    for (const [n, expected] of [
      [9, 9],
      [40, 36],
      [81, 81],
      [108, 108],
    ]) {
      await p.setInputFiles("#files", photos.slice(0, n));
      await p.waitForFunction(() => !busy);
      await p.click("#makeGrid");
      await p.waitForFunction(() => !busy);
      assert.equal(await p.evaluate(() => new Set(slots).size), expected);
    }
    await p.locator("#grid").click({ position: { x: 15, y: 15 } });
    await p.click("#pin");
    const first = await p.evaluate(() => slots[0].key);
    await p.selectOption("#direction", "diag");
    await p.selectOption("#palette", "sea");
    assert.equal(await p.evaluate(() => slots[0].key), first);
    await p.evaluate(() => select(0));
    await p.click("#matchColor");
    await p.locator("#warmth").fill("12");
    await p.locator("#exposure").fill("-4");
    await p.locator("#saturation").fill("15");
    assert.equal(await p.evaluate(() => slots[0].match), 65);
    await p.selectOption("#spacing", "medium");
    const planDownload = p.waitForEvent("download");
    await p.click("#writePlan");
    const saved = await planDownload;
    const file = path.join(dir, "plan.json");
    await saved.saveAs(file);
    assert.ok(!fs.readFileSync(file, "utf8").includes("仅作预览"));
    const legacy = JSON.parse(fs.readFileSync(file, "utf8"));
    delete legacy.spacing;
    const legacyPath = path.join(dir, "no-spacing.json");
    fs.writeFileSync(legacyPath, JSON.stringify(legacy));
    await p.selectOption("#spacing", "compact");
    await input("#planFile", legacyPath);
    assert.equal(await p.inputValue("#spacing"), "balanced");
    assert.deepEqual(
      await p.evaluate(() => slots.map((s) => s.key)),
      legacy.slots.map((s) => s.key),
    );
    await p.evaluate(() => select(0));
    await p.click("#clearColor");
    await p.selectOption("#palette", "night");
    await p.evaluate(() => select(0));
    await p.selectOption("#spacing", "compact");
    await p.click("#pin");
    await p.setInputFiles("#planFile", file);
    await p.waitForFunction(() => !busy);
    assert.equal(await p.evaluate(() => slots[0].locked), true);
    assert.equal(await p.inputValue("#spacing"), "medium");
    assert.deepEqual(
      await p.evaluate(() => [
        palette,
        direction,
        slots[0].match,
        slots[0].warmth,
        slots[0].exposure,
        slots[0].saturation,
      ]),
      ["sea", "diag", 65, 12, -4, 15],
    );
    await p.click("#sort");
    await p.waitForFunction(() => !busy);
    assert.equal(await p.evaluate(() => slots[0].key), first);
    await p.selectOption("#size", "900");
    assert.ok(await p.isHidden("#thanks"));
    const dl = p.waitForEvent("download");
    await p.click("#save");
    const d = await dl;
    await p.waitForSelector("#thanks a");
    for (const id of ["nav .gh", "#thanks a"]) {
      assert.equal(
        await p.getAttribute(id, "href"),
        "https://github.com/SFM12/year-in-hues",
      );
      assert.equal(await p.getAttribute(id, "target"), "_blank");
    }
    const quick = p.waitForEvent("download");
    await p.click("#quickSave");
    await quick;
    assert.ok(await p.isVisible(".quick + #thanks"));
    assert.equal(await p.locator("#thanks").count(), 1);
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
    await p.click("#editChoices");
    await input("#directory", dir);
    const before = await p.evaluate(() => pool.length);
    await input("#directory", dir);
    assert.equal(await p.evaluate(() => pool.length), before);
    assert.equal(before, 108);
    await p.reload();
    await input("#files", photos.slice(0, 6));
    assert.ok(await p.isDisabled("#makeGrid"));
    await input("#extra", photos.slice(6, 9));
    assert.equal(await p.evaluate(() => slots.length), 9);
    // Excess blue photos precede a complete palette. Automatic selection
    // should keep all nine groups represented, with all spares accessible.
    await p.reload();
    await p.evaluate(async () => {
      const dt = new DataTransfer();
      for (let i = 0; i < 150; i++) {
        const c = canvas(160, 110),
          ctx = c.getContext("2d");
        const h = i < 42 ? 216 : targets[Math.floor((i - 42) / 12)];
        ctx.fillStyle = `hsl(${h} 70% ${32 + ((i * 17) % 31)}%)`;
        ctx.fillRect(0, 0, 160, 110);
        for (let q = 0; q < 12; q++) {
          ctx.fillStyle = q % 2 ? "#0008" : "#fff7";
          ctx.fillRect(
            (i * 31 + q * 19) % 160,
            (i * 23 + q * 37) % 110,
            12,
            21,
          );
        }
        dt.items.add(
          new File([await new Promise((ok) => c.toBlob(ok))], i + ".png", {
            type: "image/png",
          }),
        );
      }
      $("extra").files = dt.files;
      $("extra").dispatchEvent(new Event("change"));
    });
    await p.waitForFunction(() => !busy);
    assert.deepEqual(
      await p.evaluate(() => [pool.length, new Set(slots).size, isGallery]),
      [150, 108, false],
    );
    const coverage = await p.evaluate(() =>
      targets.map(
        (t, j) =>
          slots
            .slice(j * 12, (j + 1) * 12)
            .filter((s) => hueDistance(s.hue, t) < 18).length,
      ),
    );
    console.log("150 candidates: matches per group", coverage);
    assert.ok(coverage.every((n) => n >= 8));
    const beforeSwap = await p.evaluate(() => slots.map((s) => s.key));
    await p.click("#move");
    await hit(40, 40);
    await hit(700, 50);
    assert.deepEqual(
      await p.evaluate(() => [
        slots[0].key,
        slots[12].key,
        slots[0].locked,
        slots[12].locked,
      ]),
      [beforeSwap[12], beforeSwap[0], true, true],
    );
    await p.click("#undo");
    assert.deepEqual(
      await p.evaluate(() => slots.map((s) => s.key)),
      beforeSwap,
    );
    await p.evaluate(() => select(0));
    await p.click("#spares");
    assert.equal(await p.locator("#tray button").count(), 42);
    await p.locator("#tray button").first().click();
    const replacement = await p.evaluate(() => slots[0].key);
    assert.ok(!beforeSwap.includes(replacement));
    await p.click("#sort");
    await p.waitForFunction(() => !busy);
    assert.deepEqual(await p.evaluate(() => [slots[0].key, slots[0].locked]), [
      replacement,
      true,
    ]);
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

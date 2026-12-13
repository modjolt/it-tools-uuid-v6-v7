// Drives the built IT Tools app in headless Chrome: opens the UUID generator page, picks a
// version with a real mouse click on its button, sets the quantity by typing into the field,
// presses Refresh, and reads the UUIDs from the output box, the way a person does.
//
//   node uuid.mjs new        the version selector offers v6 and v7; generated values are RFC 9562
//                            v6/v7 (version nibble, variant 10xx), their timestamps are within a
//                            few seconds of now, and every batch is in creation order (proof)
//   node uuid.mjs unchanged  NIL, v1, v3, v4 and v5 generate exactly as stock v2024.10.22-7ca5933:
//                            same format and version; v3/v5 for fixed namespaces and names equal
//                            the stock values; the page shows the same controls as stock apart
//                            from the v6/v7 buttons (guard, compares with stock-controls.json)
//   node uuid.mjs record <build dir> <out.json>   records the stock snapshot used by "unchanged"
//
// Needs the app built into $MODJOLT_BUILD/app (the build command does that) and Google Chrome
// or Chromium (set CHROME to its path if it is somewhere unusual).
import http from "node:http";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";

const mode = process.argv[2];
if (!["new", "unchanged", "record"].includes(mode)) {
  console.error("usage: node uuid.mjs new|unchanged|record <build dir> <out.json>");
  process.exit(2);
}
const HERE = path.dirname(new URL(import.meta.url).pathname);
const ROOT = mode === "record"
  ? path.resolve(process.argv[3] || "")
  : path.join(process.env.MODJOLT_BUILD || process.env.APEX_BUILD || "", "app");
if (!fs.existsSync(path.join(ROOT, "index.html"))) {
  console.error(`no built app at ${ROOT} (run the build first)`);
  process.exit(2);
}

const findChrome = () => {
  const candidates = [
    process.env.CHROME,
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
  ].filter(Boolean);
  const found = candidates.find((c) => fs.existsSync(c));
  if (!found) {
    console.error("no Chrome/Chromium found; set CHROME");
    process.exit(2);
  }
  return found;
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let done = false;
const fail = (msg) => {
  console.error(`FAIL: ${msg}`);
  cleanup();
  process.exit(1);
};

// ---- a tiny static server for the build (single-page app: unknown paths get index.html) ---
const TYPES = {
  ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2", ".woff": "font/woff",
  ".ico": "image/x-icon", ".webmanifest": "application/manifest+json", ".wasm": "application/wasm",
  ".txt": "text/plain", ".xml": "application/xml",
};
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (p === "/__blank") {
    res.writeHead(200, { "content-type": "text/html" });
    return res.end("<!doctype html><title>blank</title>");
  }
  if (p.endsWith("/")) p += "index.html";
  let file = path.join(ROOT, path.normalize(p));
  if (!file.startsWith(ROOT)) {
    res.writeHead(404);
    return res.end();
  }
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    if (path.extname(p)) {
      res.writeHead(404);
      return res.end();
    }
    file = path.join(ROOT, "index.html");
  }
  res.writeHead(200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const origin = `http://127.0.0.1:${server.address().port}`;

// ---- headless Chrome over the DevTools protocol ----------------------------------------
const profile = fs.mkdtempSync(path.join(os.tmpdir(), "uuid-chrome-"));
const chrome = spawn(
  findChrome(),
  [
    // --no-sandbox: the check already runs inside the operating-system sandbox, and Chrome
    // cannot start its own sandbox nested inside that one
    "--headless=new", "--no-sandbox", "--disable-gpu", "--disable-crash-reporter",
    "--disable-breakpad", "--no-first-run", "--no-default-browser-check",
    "--disable-extensions", "--disable-background-networking", "--disable-sync",
    "--hide-scrollbars", "--force-device-scale-factor=1", "--window-size=1280,900",
    "--lang=en-US", `--user-data-dir=${profile}`, "--remote-debugging-port=0", "about:blank",
  ],
  { stdio: ["ignore", "ignore", "pipe"] },
);
let chromeErr = "";
chrome.stderr.on("data", (d) => (chromeErr += d));
function cleanup() {
  done = true;
  try { chrome.kill("SIGKILL"); } catch {}
  try { server.close(); } catch {}
  try { fs.rmSync(profile, { recursive: true, force: true }); } catch {}
}
process.on("exit", cleanup);
process.on("unhandledRejection", (e) => fail(String(e?.stack || e)));
process.on("uncaughtException", (e) => fail(String(e?.stack || e)));
setTimeout(() => fail("timed out"), 280_000);
chrome.on("exit", (code, sig) => {
  if (!done) fail(`Chrome stopped (${code ?? sig}): ${chromeErr.slice(-800)}`);
});

let port;
for (let i = 0; i < 300 && !port; i++) {
  const f = path.join(profile, "DevToolsActivePort");
  if (fs.existsSync(f)) port = fs.readFileSync(f, "utf8").split("\n")[0].trim() || undefined;
  if (!port) await sleep(100);
}
if (!port) fail(`Chrome did not start: ${chromeErr.slice(-500)}`);
const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
const page = targets.find((t) => t.type === "page");

const connect = async (url) => {
  const ws = new WebSocket(url);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let nextId = 1;
  const pending = new Map();
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      msg.error ? reject(new Error(msg.error.message)) : resolve(msg.result);
    }
  };
  return (method, params = {}) =>
    new Promise((resolve, reject) => {
      const id = nextId++;
      const timer = setTimeout(() => {
        pending.delete(id);
        reject(new Error(`no answer from Chrome to ${method}`));
      }, 20_000);
      pending.set(id, {
        resolve: (v) => { clearTimeout(timer); resolve(v); },
        reject: (e) => { clearTimeout(timer); reject(e); },
      });
      ws.send(JSON.stringify({ id, method, params }));
    });
};
const send = await connect(page.webSocketDebuggerUrl);

const evaluate = async (expr) => {
  const r = await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true, userGesture: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
  return r.result.value;
};
const waitFor = async (expr, what, ms = 60_000) => {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    try { if (await evaluate(expr)) return; } catch {}
    await sleep(200);
  }
  fail(`waited ${ms / 1000}s for ${what}`);
};
const click = async (x, y) => {
  await send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
  await sleep(50);
  await send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: 1 });
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1 });
  await sleep(250);
};
const clickEl = async (elExpr, what) => {
  const box = await evaluate(`(() => { const el = (${elExpr}); if (!el) return null;
    el.scrollIntoView({ block: "center" }); const r = el.getBoundingClientRect();
    if (!r.width || !r.height || !el.checkVisibility()) return null;
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
  if (!box) fail(`${what} is not on the page`);
  await click(box.x, box.y);
};
const key = async (k, code, keyCode, modifiers = 0) => {
  // headless Chrome does not map Cmd+A to "select all" by itself
  const commands = modifiers && k === "a" ? ["selectAll"] : [];
  await send("Input.dispatchKeyEvent", { type: "rawKeyDown", key: k, code, windowsVirtualKeyCode: keyCode, modifiers, commands });
  await send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: keyCode, modifiers });
  await sleep(100);
};

await send("Page.enable");
await send("Runtime.enable");
// the app's offline service worker would answer any same-origin page with a cached app
await send("Network.enable");
await send("Network.setBypassServiceWorker", { bypass: true });
await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
await send("Emulation.setFocusEmulationEnabled", { enabled: true });

// ---- the page ----------------------------------------------------------------------------
// the tool's own area: the smallest element that holds both the "UUID version" label and the
// output box
const TOOL = `(() => { const out = document.querySelector("textarea[placeholder='Your uuids']"); if (!out) return null;
  let el = out; while (el && !(el.textContent || "").includes("UUID version")) el = el.parentElement; return el; })()`;
const OUT = `document.querySelector("textarea[placeholder='Your uuids']")`;
const BUTTON = (text) => `[...(${TOOL}).querySelectorAll("button")].find((b) => b.textContent.trim() === ${JSON.stringify(text)})`;
const VERSION_ROW = `(() => { const t = ${TOOL}; const lab = [...t.querySelectorAll("*")].find((e) => e.children.length === 0 && e.textContent.trim() === "UUID version");
  let el = lab; while (el && el.querySelectorAll("button").length === 0) el = el.parentElement; return el; })()`;

const load = async () => {
  await send("Page.navigate", { url: `${origin}/__blank` });
  await waitFor(`document.title === "blank" && document.readyState === "complete"`, "a blank page", 15_000);
  await evaluate(`localStorage.clear(); sessionStorage.clear(); true`);
  await send("Page.navigate", { url: `${origin}/uuid-generator` });
  await waitFor(`!!(${TOOL}) && !!(${BUTTON("Refresh")})`, "the UUID generator page");
  await sleep(500);
};
const versionButtons = () => evaluate(`[...(${VERSION_ROW}).querySelectorAll("button")].map((b) => b.textContent.trim())`);
const output = async () => (await evaluate(`${OUT}.value`)).split("\n").filter(Boolean);
const pickVersion = async (v) => {
  await clickEl(BUTTON(v), `the "${v}" version button`);
  await sleep(300);
};
const setQuantity = async (n) => {
  const input = `[...(${TOOL}).querySelectorAll("input")].find((i) => i.placeholder === "UUID quantity")`;
  await clickEl(input, "the quantity field");
  await key("a", "KeyA", 65, 4 /* meta */);
  await key("Backspace", "Backspace", 8);
  await send("Input.insertText", { text: String(n) });
  await key("Tab", "Tab", 9);
  await sleep(300);
  const v = await evaluate(`(${input}).value`);
  if (v !== String(n)) fail(`quantity field shows "${v}" after typing ${n}`);
};
const typeIn = async (placeholder, text) => {
  const input = `[...(${TOOL}).querySelectorAll("input")].find((i) => i.placeholder === ${JSON.stringify(placeholder)})`;
  await clickEl(input, `the "${placeholder}" field`);
  await key("a", "KeyA", 65, 4);
  await key("Backspace", "Backspace", 8);
  if (text) await send("Input.insertText", { text });
  await sleep(300);
  const v = await evaluate(`(${input}).value`);
  if (v !== text) fail(`the "${placeholder}" field shows "${v}" after typing "${text}"`);
};
const refresh = async () => {
  await clickEl(BUTTON("Refresh"), "the Refresh button");
  await sleep(200);
};
// every visible control of the tool, in order, with the random UUIDs blanked out
const controls = () => evaluate(`(() => { const t = ${TOOL};
  return [...t.querySelectorAll("*")]
    .filter((e) => /^(BUTTON|INPUT|TEXTAREA)$/.test(e.tagName) || (e.children.length === 0 && (e.textContent || "").trim() && !e.closest("button")))
    .filter((e) => e.checkVisibility())
    .map((e) => [e.tagName.toLowerCase(), (e.textContent || "").trim().replace(/\\s+/g, " "), e.placeholder || "", e.type || "", e.readOnly ? "ro" : ""].join("|"))
    .map((s) => s.replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g, "<uuid>")); })()`);

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const hex = (u) => u.replace(/-/g, "");
const versionOf = (u) => parseInt(u[14], 16);
const variantOk = (u) => (parseInt(u[19], 16) & 0b1100) === 0b1000;
const v7ms = (u) => parseInt(hex(u).slice(0, 12), 16);
const v6ms = (u) => {
  const h = hex(u);
  const ticks = (BigInt(`0x${h.slice(0, 12)}`) << 12n) | BigInt(`0x${h.slice(13, 16)}`);
  return Number((ticks - 122192928000000000n) / 10000n);
};
const v1ms = (u) => {
  const h = hex(u);
  const ticks = (BigInt(`0x${h.slice(13, 16)}`) << 48n) | (BigInt(`0x${h.slice(8, 12)}`) << 32n) | BigInt(`0x${h.slice(0, 8)}`);
  return Number((ticks - 122192928000000000n) / 10000n);
};

// ---- proof: v6 and v7 ----------------------------------------------------------------------
if (mode === "new") {
  await load();
  const buttons = await versionButtons();
  console.log(`version buttons: ${buttons.join(" ")}`);
  for (const v of ["v6", "v7"]) if (!buttons.includes(v)) fail(`the version selector has no "${v}" button (it offers: ${buttons.join(", ")})`);

  const checkBatch = (v, list, before, after, msOf) => {
    if (list.length !== 20) fail(`${v}: expected 20 UUIDs, got ${list.length}`);
    for (const u of list) {
      if (!UUID.test(u)) fail(`${v}: "${u}" is not a UUID`);
      if (versionOf(u) !== Number(v[1])) fail(`${v}: "${u}" has version nibble ${u[14]}`);
      if (!variantOk(u)) fail(`${v}: "${u}" has variant nibble ${u[19]}, not 8, 9, a or b`);
      const ms = msOf(u);
      if (ms < before - 5000 || ms > after + 5000) fail(`${v}: "${u}" carries time ${new Date(ms).toISOString()}, not within 5 s of now (${new Date(before).toISOString()})`);
    }
    if (new Set(list).size !== list.length) fail(`${v}: the batch has duplicates`);
    for (let i = 1; i < list.length; i++) {
      if (!(list[i] > list[i - 1])) fail(`${v}: the batch is not in creation order: "${list[i - 1]}" then "${list[i]}"`);
      if (msOf(list[i]) < msOf(list[i - 1])) fail(`${v}: time goes back inside the batch at "${list[i]}"`);
    }
  };

  await setQuantity(20);
  const batches = {};
  for (const v of ["v7", "v6"]) {
    const before = Date.now();
    await pickVersion(v);
    const first = await output();
    await sleep(30);
    await refresh();
    const second = await output();
    const after = Date.now();
    checkBatch(v, first, before, after, v === "v7" ? v7ms : v6ms);
    checkBatch(v, second, before, after, v === "v7" ? v7ms : v6ms);
    if (!(second[0] > first[first.length - 1])) fail(`${v}: a refreshed batch does not sort after the previous one`);
    batches[v] = [first, second];
    console.log(`${v}: 2 batches of 20 OK, e.g. ${first[0]} (${new Date((v === "v7" ? v7ms : v6ms)(first[0])).toISOString()})`);
  }
  // the selection is kept like the other versions (the app stores it) and still works after a reload
  await send("Page.reload");
  await waitFor(`!!(${TOOL}) && !!(${BUTTON("Refresh")})`, "the UUID generator page after a reload");
  await sleep(500);
  const afterReload = await output();
  if (afterReload.length !== 20 || !afterReload.every((u) => UUID.test(u) && versionOf(u) === 6 && variantOk(u)))
    fail(`after a reload the tool does not show 20 v6 UUIDs: ${afterReload.slice(0, 3).join(" ")}`);
  console.log("after a reload: v6 still selected, 20 valid values");
  console.log("PASS");
  cleanup();
  process.exit(0);
}

// ---- guard and stock recording: NIL, v1, v3, v4, v5 -----------------------------------------
const NAMES = [["DNS", "example.com"], ["URL", "https://it-tools.tech/"], ["OID", "1.3.6.1"], ["X500", "CN=modjolt"]];
const snapshot = { controls: {}, v35: {} };
await load();
snapshot.buttons = (await versionButtons()).filter((b) => b !== "v6" && b !== "v7");
snapshot.controls.initial = await controls();
await setQuantity(5);
const result = {};
for (const v of ["NIL", "v1", "v3", "v4", "v5"]) {
  const before = Date.now();
  await pickVersion(v);
  if (v === "v3" || v === "v5") {
    for (const [ns, name] of NAMES) {
      await clickEl(BUTTON(ns), `the "${ns}" namespace button`);
      await typeIn("Name", name);
      const list = await output();
      snapshot.v35[`${v} ${ns} ${name}`] = list;
    }
    snapshot.controls[v] = await controls();
    continue;
  }
  await refresh();
  const list = await output();
  const after = Date.now();
  snapshot.controls[v] = await controls();
  if (list.length !== 5) fail(`${v}: expected 5 values, got ${list.length}`);
  for (const u of list) {
    if (v === "NIL") { if (u !== "00000000-0000-0000-0000-000000000000") fail(`NIL: "${u}"`); continue; }
    if (!UUID.test(u) || versionOf(u) !== Number(v[1]) || !variantOk(u)) fail(`${v}: "${u}" is not a valid ${v} UUID`);
    if (v === "v1") {
      const ms = v1ms(u);
      if (ms < before - 5000 || ms > after + 5000) fail(`v1: "${u}" carries ${new Date(ms).toISOString()}, not now`);
    }
  }
  if (v === "v4" && new Set(list).size !== 5) fail("v4: duplicates");
  result[v] = list[0];
}
for (const [k, list] of Object.entries(snapshot.v35)) {
  if (list.length !== 5 || new Set(list).size !== 1) fail(`${k}: expected 5 equal values, got ${list.join(" ")}`);
  const u = list[0];
  if (!UUID.test(u) || versionOf(u) !== Number(k[1]) || !variantOk(u)) fail(`${k}: "${u}" is not a valid UUID of that version`);
}

if (mode === "record") {
  fs.writeFileSync(process.argv[4], `${JSON.stringify(snapshot, null, 2)}\n`);
  console.log(`recorded ${process.argv[4]}`);
  cleanup();
  process.exit(0);
}

const stock = JSON.parse(fs.readFileSync(path.join(HERE, "stock-controls.json"), "utf8"));
if (JSON.stringify(snapshot.buttons) !== JSON.stringify(stock.buttons)) fail(`version buttons (without v6/v7) differ: ${snapshot.buttons} vs stock ${stock.buttons}`);
for (const k of Object.keys(stock.v35)) {
  if (JSON.stringify(snapshot.v35[k]) !== JSON.stringify(stock.v35[k])) fail(`${k}: ${snapshot.v35[k]?.[0]} differs from stock ${stock.v35[k][0]}`);
}
const strip = (list) => list.filter((s) => !/^button\|v[67]\|/.test(s));
for (const k of Object.keys(stock.controls)) {
  const a = strip(snapshot.controls[k] || []);
  const b = strip(stock.controls[k]);
  if (JSON.stringify(a) !== JSON.stringify(b)) {
    const i = a.findIndex((x, j) => x !== b[j]);
    fail(`the page's controls (${k}) differ from stock at #${i}: "${a[i]}" vs stock "${b[i]}"`);
  }
}
console.log(`NIL, v1, v4 valid; ${Object.keys(stock.v35).length} v3/v5 values equal stock; controls equal stock in ${Object.keys(stock.controls).length} states`);
console.log("PASS");
cleanup();
process.exit(0);

#!/usr/bin/env node
/**
 * GT7 heartbeat byte scanner. Standalone: it imports nothing from src/.
 *
 * The app starts the telemetry stream by sending a 1-byte heartbeat to the
 * console's port 33739. Four bytes are known, each giving a different packet:
 *   'A' (0x41) -> 296 bytes    'B' (0x42) -> 316 bytes
 *   '~' (0x7E) -> 344 bytes    'C' (0x43) -> 368 bytes
 *
 * This script sends every other byte value, from 0xFF down to 0x00, one at a time and
 * records what the console sends back: no reply, one of the known packet
 * sizes, or a size we have never seen. Every packet is also checked against
 * the known Salsa20 IV masks, so a "new" size that still decrypts is told
 * apart from one that needs a new mask. Raw samples go into a JSON report.
 *
 * Results go into one folder, written as the scan runs so a stopped scan
 * keeps everything so far:
 *   report.json      every probe, with raw (and decrypted) samples
 *   packets/0xNN.bin one decrypted packet per byte that got a reply; when no
 *                    known mask fits, the raw packet as 0xNN.raw.bin instead
 *   decrypted.txt    the same packets as a hex dump, one block per byte
 *
 * Each probe is isolated: before sending, the script waits until the console
 * has gone quiet (it stops streaming a while after the last heartbeat), so
 * packets from the previous probe are not counted for the next one.
 *
 * Usage:
 *   node scripts/scan-heartbeat.mjs [console-ip] [options]
 *
 *   With no IP, the console is found by broadcasting an 'A' heartbeat.
 *   Run it on a computer on the same network as the PS4/PS5, with GT7 open,
 *   and with the app closed on that network (both bind UDP port 33740).
 *
 * Options:
 *   --listen <ms>       how long to record after each heartbeat (default 2500)
 *   --grace <ms>        ignore packets in the first ms after sending (default 250)
 *   --quiet <ms>        silence needed before each probe (default 2000)
 *   --max-drain <ms>    give up waiting for silence after this (default 30000)
 *   --from <byte>       first byte to try (default 0xFF)
 *   --to <byte>         last byte to try (default 0x00; may be above or below --from)
 *   --only <list>       comma-separated bytes to try instead of a range
 *   --include-known     also probe A, B, C and ~ (as a baseline)
 *   --reset <byte>      send this byte and let it drain before every probe, to
 *                       tell "falls back to A" from "keeps the last format"
 *   --samples <n>       raw packets saved per distinct size per byte (default 3)
 *   --broadcast <addr>  address for discovery (default 255.255.255.255)
 *   --out <dir>         results folder (default heartbeat-scan-<time>)
 *
 *   A <byte> is decimal (68), hex (0x44), or one non-digit character (D).
 *
 * Examples:
 *   node scripts/scan-heartbeat.mjs 192.168.1.20
 *   node scripts/scan-heartbeat.mjs --only 0x44,0x45,a,b,c,0x7f
 *   node scripts/scan-heartbeat.mjs 192.168.1.20 --include-known --from 0x7f --to 0x40
 */

import dgram from "node:dgram";
import { appendFileSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";

// ---------------------------------------------------------------- constants

const HEARTBEAT_PORT = 33739;
const TELEMETRY_PORT = 33740;
const MAGIC = 0x47375330; // "G7S0" little-endian

const KNOWN = [
  { name: "A", byte: 0x41, size: 296 },
  { name: "B", byte: 0x42, size: 316 },
  { name: "~", byte: 0x7e, size: 344 },
  { name: "C", byte: 0x43, size: 368 },
];
const KNOWN_BYTES = new Set(KNOWN.map((k) => k.byte));
const KNOWN_SIZE = new Map(KNOWN.map((k) => [k.size, k.name]));

// B and C share a mask, so a match reports both names.
const IV_MASKS = [
  { name: "A", mask: 0xdeadbeaf },
  { name: "B/C", mask: 0xdeadbeef },
  { name: "~", mask: 0x55fabb4f },
];

// ---------------------------------------------------------------- arguments

const { values: opts, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    listen: { type: "string", default: "2500" },
    grace: { type: "string", default: "250" },
    quiet: { type: "string", default: "2000" },
    "max-drain": { type: "string", default: "30000" },
    from: { type: "string", default: "0xff" },
    to: { type: "string", default: "0x00" },
    only: { type: "string" },
    "include-known": { type: "boolean", default: false },
    reset: { type: "string" },
    samples: { type: "string", default: "3" },
    broadcast: { type: "string", default: "255.255.255.255" },
    out: { type: "string" },
    help: { type: "boolean", short: "h", default: false },
  },
});

if (opts.help) {
  console.log("See the comment at the top of scripts/scan-heartbeat.mjs.");
  process.exit(0);
}

function parseByte(s) {
  const t = s.trim();
  let v;
  if (/^0x[0-9a-f]+$/i.test(t)) v = parseInt(t, 16);
  else if (/^\d+$/.test(t)) v = parseInt(t, 10);
  else if (t.length === 1) v = t.charCodeAt(0);
  else throw new Error(`Not a byte: "${s}"`);
  if (v < 0 || v > 255) throw new Error(`Out of byte range: "${s}"`);
  return v;
}

const ms = (name) => {
  const v = Number(opts[name]);
  if (!Number.isFinite(v) || v < 0) throw new Error(`--${name} must be a number of ms`);
  return v;
};

const LISTEN_MS = ms("listen");
const GRACE_MS = ms("grace");
const QUIET_MS = ms("quiet");
const MAX_DRAIN_MS = ms("max-drain");
const SAMPLES = Math.max(0, Math.floor(Number(opts.samples) || 0));
const RESET_BYTE = opts.reset !== undefined ? parseByte(opts.reset) : null;

let bytes;
if (opts.only) {
  bytes = opts.only.split(",").filter(Boolean).map(parseByte);
} else {
  const from = parseByte(opts.from);
  const to = parseByte(opts.to);
  bytes = [];
  const step = from <= to ? 1 : -1;
  for (let b = from; b !== to + step; b += step) bytes.push(b);
}
if (!opts["include-known"]) bytes = bytes.filter((b) => !KNOWN_BYTES.has(b));
bytes = [...new Set(bytes)];

const outDir =
  opts.out ?? `heartbeat-scan-${new Date().toISOString().replace(/[:.]/g, "-")}`;
const outPath = join(outDir, "report.json");
const packetsDir = join(outDir, "packets");
const hexLogPath = join(outDir, "decrypted.txt");
mkdirSync(packetsDir, { recursive: true });

// ---------------------------------------------------------------- salsa20

const KEY = Buffer.alloc(32);
Buffer.from("Simulator Interface Packet GT7 ver 0.0", "ascii").copy(KEY);
const KEY_WORDS = Array.from({ length: 8 }, (_, i) => KEY.readUInt32LE(i * 4));
const SIGMA = [0x61707865, 0x3320646e, 0x79622d32, 0x6b206574];

const rotl = (v, c) => (v << c) | (v >>> (32 - c));

/** One 64-byte Salsa20/20 keystream block. */
function salsaBlock(n0, n1, counter) {
  const k = KEY_WORDS;
  const j = [
    SIGMA[0], k[0], k[1], k[2], k[3], SIGMA[1], n0, n1,
    counter >>> 0, 0, SIGMA[2], k[4], k[5], k[6], k[7], SIGMA[3],
  ];
  const x = j.slice();
  for (let i = 0; i < 20; i += 2) {
    x[4] ^= rotl(x[0] + x[12], 7);   x[8] ^= rotl(x[4] + x[0], 9);
    x[12] ^= rotl(x[8] + x[4], 13);  x[0] ^= rotl(x[12] + x[8], 18);
    x[9] ^= rotl(x[5] + x[1], 7);    x[13] ^= rotl(x[9] + x[5], 9);
    x[1] ^= rotl(x[13] + x[9], 13);  x[5] ^= rotl(x[1] + x[13], 18);
    x[14] ^= rotl(x[10] + x[6], 7);  x[2] ^= rotl(x[14] + x[10], 9);
    x[6] ^= rotl(x[2] + x[14], 13);  x[10] ^= rotl(x[6] + x[2], 18);
    x[3] ^= rotl(x[15] + x[11], 7);  x[7] ^= rotl(x[3] + x[15], 9);
    x[11] ^= rotl(x[7] + x[3], 13);  x[15] ^= rotl(x[11] + x[7], 18);

    x[1] ^= rotl(x[0] + x[3], 7);    x[2] ^= rotl(x[1] + x[0], 9);
    x[3] ^= rotl(x[2] + x[1], 13);   x[0] ^= rotl(x[3] + x[2], 18);
    x[6] ^= rotl(x[5] + x[4], 7);    x[7] ^= rotl(x[6] + x[5], 9);
    x[4] ^= rotl(x[7] + x[6], 13);   x[5] ^= rotl(x[4] + x[7], 18);
    x[11] ^= rotl(x[10] + x[9], 7);  x[8] ^= rotl(x[11] + x[10], 9);
    x[9] ^= rotl(x[8] + x[11], 13);  x[10] ^= rotl(x[9] + x[8], 18);
    x[12] ^= rotl(x[15] + x[14], 7); x[13] ^= rotl(x[12] + x[15], 9);
    x[14] ^= rotl(x[13] + x[12], 13); x[15] ^= rotl(x[14] + x[13], 18);
  }
  const out = Buffer.alloc(64);
  for (let i = 0; i < 16; i++) out.writeInt32LE((x[i] + j[i]) | 0, i * 4);
  return out;
}

/** Decrypts with one IV mask; null when the "G7S0" magic doesn't come out. */
function decrypt(raw, mask, full) {
  if (raw.length < 0x44) return null;
  const iv1 = raw.readUInt32LE(0x40);
  const iv2 = (iv1 ^ mask) >>> 0;
  const first = salsaBlock(iv2, iv1, 0);
  if (((raw.readUInt32LE(0) ^ first.readUInt32LE(0)) >>> 0) !== MAGIC) return null;
  if (!full) return true;
  const out = Buffer.alloc(raw.length);
  for (let off = 0, c = 0; off < raw.length; off += 64, c++) {
    const ks = c === 0 ? first : salsaBlock(iv2, iv1, c);
    for (let i = 0; i < 64 && off + i < raw.length; i++) out[off + i] = raw[off + i] ^ ks[i];
  }
  return out;
}

const matchMask = (raw) => IV_MASKS.find((m) => decrypt(raw, m.mask, false))?.name ?? null;

// ---------------------------------------------------------------- socket

const sleep = (t) => new Promise((r) => setTimeout(r, t));
const now = () => performance.now();
const hex = (b) => `0x${b.toString(16).padStart(2, "0")}`;
const show = (b) => (b >= 0x21 && b <= 0x7e ? `'${String.fromCharCode(b)}'` : "   ");

let consoleIp = positionals[0] ?? null;
let lastPacketAt = 0;
let collector = null;
let onFirstPacket = null;
let strays = 0;

const sock = dgram.createSocket({ type: "udp4" });

sock.on("message", (msg, rinfo) => {
  if (consoleIp && rinfo.address !== consoleIp) {
    strays++;
    return;
  }
  const t = now();
  lastPacketAt = t;
  if (onFirstPacket) onFirstPacket(rinfo.address);
  if (collector) collector.packets.push({ t: t - collector.sentAt, msg });
});

sock.on("error", (err) => {
  if (err.code === "EADDRINUSE") {
    console.error(
      `Port ${TELEMETRY_PORT} is in use. Close anything else listening for GT7 telemetry on this computer and try again.`,
    );
  } else {
    console.error("Socket error:", err);
  }
  process.exit(1);
});

function send(byte, addr) {
  return new Promise((resolve, reject) =>
    sock.send(Buffer.from([byte]), HEARTBEAT_PORT, addr, (err) => (err ? reject(err) : resolve())),
  );
}

async function discover() {
  console.log(`Looking for the console: broadcasting 'A' to ${opts.broadcast} ...`);
  sock.setBroadcast(true);
  const found = new Promise((resolve) => {
    onFirstPacket = (addr) => {
      onFirstPacket = null;
      resolve(addr);
    };
  });
  for (let i = 0; i < 10; i++) {
    await send(0x41, opts.broadcast);
    const addr = await Promise.race([found, sleep(1500).then(() => null)]);
    if (addr) return addr;
  }
  throw new Error("No reply from a console. Pass its IP address as the first argument.");
}

/** Waits until no packet has arrived for QUIET_MS. False if it never stops. */
async function waitForSilence() {
  const start = now();
  while (now() - lastPacketAt < QUIET_MS) {
    if (now() - start > MAX_DRAIN_MS) return false;
    await sleep(100);
  }
  return true;
}

async function probe(byte) {
  collector = { sentAt: now(), packets: [] };
  await send(byte, consoleIp);
  await sleep(LISTEN_MS);
  const c = collector;
  collector = null;
  return c.packets;
}

// ---------------------------------------------------------------- analysis

function analyse(byte, packets, drained) {
  const early = packets.filter((p) => p.t < GRACE_MS);
  const late = packets.filter((p) => p.t >= GRACE_MS);

  const sizes = {};
  const masks = {};
  const samples = [];
  const sampleCount = new Map();
  let firstReplyMs = null;
  let keep = null; // the packet saved to packets/: first decryptable one, else first raw

  for (const { t, msg } of late) {
    if (firstReplyMs === null) firstReplyMs = Math.round(t);
    sizes[msg.length] = (sizes[msg.length] ?? 0) + 1;
    const mask = matchMask(msg);
    const key = `${msg.length}:${mask ?? "none"}`;
    masks[key] = (masks[key] ?? 0) + 1;

    if (!keep || (!keep.decrypted && mask)) {
      const m = mask && IV_MASKS.find((x) => x.name === mask);
      keep = { atMs: Math.round(t), mask, raw: msg, decrypted: m ? decrypt(msg, m.mask, true) : null };
    }

    const n = sampleCount.get(msg.length) ?? 0;
    if (n < SAMPLES) {
      sampleCount.set(msg.length, n + 1);
      const m = mask && IV_MASKS.find((x) => x.name === mask);
      const plain = m ? decrypt(msg, m.mask, true) : null;
      samples.push({
        size: msg.length,
        atMs: Math.round(t),
        mask,
        raw: msg.toString("base64"),
        decrypted: plain ? plain.toString("base64") : null,
      });
    }
  }

  const bySize = Object.entries(sizes).sort((a, b) => b[1] - a[1]);
  const newSizes = bySize.map(([s]) => Number(s)).filter((s) => !KNOWN_SIZE.has(s));

  let verdict;
  if (late.length === 0) verdict = "no reply";
  else if (newSizes.length) verdict = `NEW ${newSizes.join("/")}`;
  else verdict = bySize.map(([s]) => `${s} (${KNOWN_SIZE.get(Number(s))})`).join(" + ");

  return {
    byte,
    hex: hex(byte),
    char: byte >= 0x20 && byte <= 0x7e ? String.fromCharCode(byte) : null,
    drainedBeforeProbe: drained,
    earlyPackets: early.length,
    packets: late.length,
    firstReplyMs,
    sizes,
    masks,
    newSizes,
    verdict,
    samples,
    keep,
  };
}

/** Hex dump with offsets, 16 bytes a line. */
function hexDump(buf) {
  const lines = [];
  for (let off = 0; off < buf.length; off += 16) {
    const row = [...buf.subarray(off, off + 16)];
    const hexes = row.map((b) => b.toString(16).padStart(2, "0")).join(" ");
    const text = row.map((b) => (b >= 0x20 && b <= 0x7e ? String.fromCharCode(b) : ".")).join("");
    lines.push(`${off.toString(16).padStart(4, "0")}  ${hexes.padEnd(47)}  ${text}`);
  }
  return lines.join("\n");
}

/** Writes the kept packet of one probe to packets/ and decrypted.txt. */
function savePacket(r) {
  const k = r.keep;
  delete r.keep; // not part of the JSON report; the file holds it
  if (!k) return;
  const name = k.decrypted ? `${r.hex}.bin` : `${r.hex}.raw.bin`;
  writeFileSync(join(packetsDir, name), k.decrypted ?? k.raw);
  r.savedPacket = `packets/${name}`;
  const head =
    `=== ${r.hex} ${show(r.byte).trim()}  ${k.raw.length} B  ` +
    (k.decrypted ? `decrypted with mask ${k.mask}` : "NOT decrypted (no known mask), raw bytes") +
    `  (${k.atMs} ms after heartbeat)`;
  appendFileSync(hexLogPath, `${head}\n${hexDump(k.decrypted ?? k.raw)}\n\n`);
}

function describe(r) {
  const head = `${r.hex} ${show(r.byte)}`;
  const warn = r.drainedBeforeProbe ? "" : "  (console never went quiet first)";
  if (r.packets === 0) return `${head}  no reply${warn}`;
  const parts = Object.entries(r.masks).map(([k, n]) => {
    const [size, mask] = k.split(":");
    const known = KNOWN_SIZE.get(Number(size));
    const label = known ? `= ${known}` : "NEW SIZE";
    return `${size} B ${label}, mask ${mask === "none" ? "unknown" : mask} x${n}`;
  });
  const flag = r.newSizes.length ? "  <<<<<<" : "";
  return `${head}  ${r.packets} pkts, first after ${r.firstReplyMs} ms: ${parts.join("; ")}${warn}${flag}`;
}

/** "0x00-0x10, 0x12" style list. */
function ranges(list) {
  const sorted = [...list].sort((a, b) => a - b);
  const out = [];
  for (let i = 0; i < sorted.length; i++) {
    let j = i;
    while (j + 1 < sorted.length && sorted[j + 1] === sorted[j] + 1) j++;
    out.push(i === j ? hex(sorted[i]) : `${hex(sorted[i])}-${hex(sorted[j])}`);
    i = j;
  }
  return out.join(", ");
}

// ---------------------------------------------------------------- main

const results = [];
const report = {
  startedAt: new Date().toISOString(),
  consoleIp: null,
  options: { ...opts, bytes: bytes.map(hex) },
  knownFormats: KNOWN.map((k) => ({ ...k, byte: hex(k.byte) })),
  results,
};

function finish(reason) {
  report.finishedAt = new Date().toISOString();
  report.endReason = reason;
  report.consoleIp = consoleIp;
  writeFileSync(outPath, JSON.stringify(report, null, 2));

  console.log(`\n=== Summary (${results.length}/${bytes.length} bytes probed, ${reason}) ===`);
  const groups = new Map();
  for (const r of results) {
    if (!groups.has(r.verdict)) groups.set(r.verdict, []);
    groups.get(r.verdict).push(r.byte);
  }
  for (const [verdict, list] of [...groups].sort((a, b) => b[1].length - a[1].length)) {
    console.log(`${verdict.padEnd(16)} ${String(list.length).padStart(3)} bytes: ${ranges(list)}`);
  }
  const fresh = results.filter((r) => r.newSizes.length);
  console.log(
    fresh.length
      ? `\nNew packet sizes from: ${fresh.map((r) => `${r.hex} -> ${r.newSizes.join("/")}`).join(", ")}`
      : "\nNo packet size outside the known four (296, 316, 344, 368).",
  );
  if (strays) console.log(`Ignored ${strays} packets from other addresses.`);
  console.log(`Results: ${outDir}/ (report.json, packets/, decrypted.txt)`);
}

let stopping = false;
process.on("SIGINT", () => {
  if (stopping) process.exit(1);
  stopping = true;
  console.log("\nStopping after this probe (Ctrl-C again to quit now) ...");
});

async function main() {
  await new Promise((resolve) => sock.bind(TELEMETRY_PORT, "0.0.0.0", resolve));

  if (!consoleIp) consoleIp = await discover();
  report.consoleIp = consoleIp;
  console.log(`Console: ${consoleIp}`);

  const perProbe = LISTEN_MS + QUIET_MS + (RESET_BYTE !== null ? LISTEN_MS + QUIET_MS : 0);
  console.log(
    `Probing ${bytes.length} bytes, listening ${LISTEN_MS} ms each` +
      (RESET_BYTE !== null ? `, resetting with ${hex(RESET_BYTE)} first` : "") +
      `. At least ~${Math.ceil((bytes.length * perProbe) / 60000)} min, more while the console drains.\n`,
  );

  for (const byte of bytes) {
    if (stopping) return finish("stopped");

    if (RESET_BYTE !== null) {
      await waitForSilence();
      const resetPackets = await probe(RESET_BYTE);
      if (resetPackets.length === 0) console.log(`  (reset ${hex(RESET_BYTE)} got no reply)`);
    }

    const drained = await waitForSilence();
    const packets = await probe(byte);
    const r = analyse(byte, packets, drained);
    savePacket(r);
    results.push(r);
    console.log(describe(r));
    writeFileSync(outPath, JSON.stringify(report, null, 2)); // keep the report current
  }
  finish("complete");
}

main()
  .catch((err) => {
    console.error(err.message ?? err);
    if (results.length) finish("error");
    process.exitCode = 1;
  })
  .finally(() => sock.close());

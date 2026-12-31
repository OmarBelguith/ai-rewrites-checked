// Generated calls to Node's functions as built into Bun. Prints one JSON line per call.
import path from "node:path";
import qs from "node:querystring";
import url from "node:url";
import util from "node:util";
import zlib from "node:zlib";
import crypto from "node:crypto";
import { StringDecoder } from "node:string_decoder";
let s = 20261231;
const R = () => {
    s |= 0;
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  },
  I = (n) => Math.floor(R() * n),
  P = (a) => a[I(a.length)];
const atoms = [
  "a",
  "B",
  "0",
  "/",
  "//",
  "\\",
  ".",
  "..",
  "%",
  "%2",
  "%41",
  "%zz",
  "%C3%A9",
  "é",
  "ß",
  "漢",
  "😀",
  "\ud800",
  "\udc00",
  " ",
  "\t",
  "\n",
  "\0",
  "=",
  "==",
  "&",
  "+",
  "-",
  "_",
  ":",
  "@",
  "?",
  "#",
  "[",
  "]",
  '"',
  "'",
  "http:",
  "C:",
  "file:",
  "~",
  "*",
  "\u200f",
  "\x7f",
  "1e3",
  "-0",
];
const S = (n = 8) => Array.from({ length: I(n) }, () => P(atoms)).join("");
const B = (n = 12) =>
  Buffer.from(Array.from({ length: I(n) }, () => P([I(256), 0xc3, 0xe2, 0xf0, 0x80, 0xff, 0x41])));
const enc = ["utf8", "latin1", "ascii", "hex", "base64", "base64url", "utf16le", "ucs2"];
const val = (d = 0) => {
  const k = I(d > 2 ? 9 : 14);
  return [
    () => I(1e6),
    () => -0,
    () => R() * 1e21,
    () => S(),
    () => null,
    () => undefined,
    () => true,
    () => BigInt(I(1e9)),
    () => Symbol(S(3)),
    () => [val(d + 1), val(d + 1)],
    () => ({ [S(4)]: val(d + 1), b: val(d + 1) }),
    () => new Map([[S(3), val(d + 1)]]),
    () => new Set([val(d + 1)]),
    () => B(),
  ][k]();
};
const T = {
  "path.posix": () => {
    const a = S(),
      b = S();
    return [
      [a, b],
      () =>
        [
          "normalize",
          "resolve",
          "join",
          "relative",
          "basename",
          "extname",
          "dirname",
          "parse",
          "isAbsolute",
        ].map((m) =>
          m == "resolve"
            ? path.posix.resolve("/x", a, b)
            : m == "relative"
              ? path.posix.relative("/x/" + a, "/x/" + b)
              : ["join"].includes(m)
                ? path.posix[m](a, b)
                : path.posix[m](a),
        ),
    ];
  },
  "path.win32": () => {
    const a = S(),
      b = S();
    return [
      [a, b],
      () => [
        path.win32.normalize(a),
        path.win32.join(a, b),
        path.win32.basename(a),
        path.win32.parse(a),
        path.win32.isAbsolute(a),
        path.win32.relative("C:\\" + a, "C:\\" + b),
      ],
    ];
  },
  "querystring.parse": () => {
    const a = S(12);
    return [[a], () => qs.parse(a)];
  },
  "querystring.escape": () => {
    const a = S();
    return [[a], () => [qs.escape(a), qs.unescape(a), qs.stringify({ [a]: [a, 1] })]];
  },
  "url.parse": () => {
    const a = P(["http://", "", "//", "mailto:", "file:///"]) + S();
    return [[a], () => ({ ...url.parse(a, true) })];
  },
  URL: () => {
    const a = P(["http://h/", "file:///", "x:", "https://"]) + S();
    return [
      [a],
      () => {
        const u = new URL(a);
        return [u.href, u.host, u.pathname, u.search, u.hash];
      },
    ];
  },
  "url.resolve": () => {
    const a = "http://h/" + S(),
      b = S();
    return [[a, b], () => url.resolve(a, b)];
  },
  fileURLToPath: () => {
    const a = "file:///" + S();
    return [[a], () => [url.fileURLToPath(a)]];
  },
  pathToFileURL: () => {
    const a = "/" + S();
    return [[a], () => url.pathToFileURL(a).href];
  },
  "Buffer.from str": () => {
    const a = S(),
      e = P(enc);
    return [[a, e], () => Buffer.from(a, e).toString("hex")];
  },
  "Buffer.toString": () => {
    const a = B(),
      e = P(enc);
    return [[a.toString("hex"), e], () => [a.toString(e), a.toString(e, 1, I(9))]];
  },
  "Buffer.write": () => {
    const a = S(),
      e = P(enc),
      o = I(6),
      n = I(6);
    return [
      [a, e, o, n],
      () => {
        const b = Buffer.alloc(10);
        return [b.write(a, o, n, e), b.toString("hex")];
      },
    ];
  },
  "Buffer.indexOf": () => {
    const a = B(20),
      b = P([B(3), I(300), S(2)]),
      o = I(24) - 12,
      e = P(enc);
    return [
      [a.toString("hex"), String(b), o, e],
      () => [a.indexOf(b, o, e), a.lastIndexOf(b, o, e), a.includes(b, o, e)],
    ];
  },
  "Buffer.fill": () => {
    const a = S(3),
      e = P(enc);
    return [[a, e], () => Buffer.alloc(7).fill(a, 1, 6, e).toString("hex")];
  },
  StringDecoder: () => {
    const a = B(),
      b = B(),
      e = P(enc);
    return [
      [a.toString("hex"), b.toString("hex"), e],
      () => {
        const d = new StringDecoder(e);
        return [d.write(a), d.write(b), d.end()];
      },
    ];
  },
  TextDecoder: () => {
    const a = B(),
      e = P(["utf-8", "utf-16le", "windows-1252", "shift_jis", "gb18030", "euc-kr", "iso-8859-2"]);
    return [[a.toString("hex"), e], () => new TextDecoder(e).decode(a)];
  },
  "util.format": () => {
    const f = Array.from({ length: 4 }, () =>
        P(["%s", "%d", "%i", "%f", "%j", "%o", "%O", "%%", "%c", "x"]),
      ).join(" "),
      v = [val(), val(), val()];
    return [[f, "(values)"], () => util.format(f, ...v)];
  },
  "util.inspect": () => {
    const v = val();
    return [["(value)"], () => util.inspect(v)];
  },
  zlib: () => {
    const a = B(40);
    return [
      [a.toString("hex")],
      () => [zlib.inflateRawSync(zlib.deflateRawSync(a)).equals(a), zlib.crc32(a)],
    ];
  },
  "zlib bad": () => {
    const a = zlib.gzipSync(B(30));
    a[I(a.length)] ^= 1 << I(8);
    const h = a.toString("hex");
    return [[h], () => zlib.gunzipSync(a).toString("hex")];
  },
  hash: () => {
    const a = S(),
      h = P(["md5", "sha1", "sha256", "sha512", "sha3-256", "blake2b512", "ripemd160"]);
    return [[a, h], () => crypto.createHash(h).update(a).digest("hex")];
  },
};
const out = [];
for (const k in T)
  for (let i = 0; i < 4000; i++) {
    const [inp, f] = T[k]();
    let r;
    try {
      r = JSON.stringify(f());
    } catch (e) {
      r = "ERR " + (e.code || e.name);
    }
    out.push(JSON.stringify([k, inp, r]));
  }
process.stdout.write(out.join("\n"));

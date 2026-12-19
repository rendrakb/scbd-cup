let LOGO_SVG = "";
const FONTS = [
  {
    n: "font 1",
    src: "assets/fonts/font 1.ttf",
    upper: 0,
    gap: 0.35,
    amp: 0.8,
  },
  {
    n: "font 2",
    src: "assets/fonts/font 2.ttf",
    upper: 0,
    gap: 0.06,
    amp: 0.75,
  },
  {
    n: "font 3",
    src: "assets/fonts/font 3.ttf",
    upper: 1,
    gap: 0.22,
    amp: 0.85,
  },
  {
    n: "font 4",
    src: "assets/fonts/font 4.ttf",
    upper: 0,
    gap: 0.02,
    amp: 0.9,
  },
  {
    n: "font 5",
    src: "assets/fonts/font 5.ttf",
    upper: 1,
    gap: 0.3,
    amp: 0.8,
  },
  {
    n: "font 6",
    src: "assets/fonts/font 6.ttf",
    upper: 0,
    gap: 0.1,
    amp: 0.85,
  },
  {
    n: "font 7",
    src: "assets/fonts/font 7.ttf",
    upper: 0,
    gap: -0.12,
    amp: 0.8,
  },
]; // order follows the reference sheet
const SANS_R = "assets/fonts/font 8.ttf";
const SANS_B = "assets/fonts/font 9.ttf";
const $ = (id) => document.getElementById(id);
const W = 20,
  H = 5;
let mode = "W",
  upImg = null,
  svgNow = "";
const b2ab = (b) => {
  const s = atob(b),
    a = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i);
  return a.buffer;
};
let sansR, sansB;
FONTS.forEach((f, i) => {
  $("font").add(new Option(`font ${i + 1}`, i));
});
const fontsReady = Promise.all([
  ...FONTS.map(async (f) => {
    f.font = opentype.parse(await (await fetch(f.src)).arrayBuffer());
  }),
  (async () => {
    sansR = opentype.parse(await (await fetch(SANS_R)).arrayBuffer());
    sansB = opentype.parse(await (await fetch(SANS_B)).arrayBuffer());
  })(),
]);
// ---- logo: tight bbox + path markup
let logo;
async function buildLogo() {
  LOGO_SVG = await (await fetch("assets/images/logo.svg")).text();
  logo = (() => {
    const d = new DOMParser().parseFromString(
      LOGO_SVG,
      "image/svg+xml",
    ).documentElement;
    d.querySelectorAll("defs,style").forEach((e) => e.remove());
    const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
    while (d.firstChild) g.appendChild(d.firstChild);
    d.appendChild(g);
    d.removeAttribute("viewBox");
    d.style.cssText =
      "position:absolute;visibility:hidden;width:2000px;height:2000px";
    document.body.appendChild(d);
    const b = g.getBBox();
    const inner = [...g.querySelectorAll("path")]
      .map((p) => `<path d="${p.getAttribute("d")}"/>`)
      .join("");
    d.remove();
    return { b, inner, r: b.width / b.height };
  })();
}
// ---- spaced / justified text as outlined path (font units of size 100)
function spaced(font, s, size, spaceCm, widthCm) {
  // returns {d,w(cm)}; widthCm => justify
  const ch = [...s],
    adv = ch.map((c) => font.getAdvanceWidth(c, 100)),
    k = size / 100,
    sum = adv.reduce((a, b) => a + b, 0) * k;
  const gap =
      widthCm != null
        ? Math.max(0, (widthCm - sum) / (ch.length - 1 || 1))
        : spaceCm,
    gu = gap / k;
  let x = 0,
    d = "";
  ch.forEach((c, i) => {
    d += font.getPath(c, x, 0, 100).toPathData(2);
    x += adv[i] + gu;
  });
  return { d, w: sum + gap * (ch.length - 1), k };
}
// ---- wedding print file as SVG (cm units)
function weddingSVG() {
  const ink = $("ink").value,
    F = FONTS[$("font").value],
    font = F.font,
    mw = parseFloat($("mw").value);
  const tx = (t) => (F.upper ? t.toUpperCase() : t);
  const T = [tx($("n1").value || "?"), "&", tx($("n2").value || "?")].map(
    (t, i) => {
      const sz = 100 * (i == 1 ? F.amp : 1),
        p = font.getPath(t, 0, 0, sz),
        bb = p.getBoundingBox();
      return { t, sz, bb };
    },
  );
  let cur = 0;
  T.forEach((l) => {
    l.top = cur;
    cur += l.bb.y2 - l.bb.y1 + F.gap * 100;
  });
  const Hs = cur - F.gap * 100,
    Ws = Math.max(...T.map((l) => l.bb.x2 - l.bb.x1));
  const capSz = 0.3,
    capH = capSz * 0.716,
    capGap = 0.32,
    dateValue = $("date").value,
    dateText = dateValue ? dateValue.split("-").reverse().join(".") : "",
    dateGap = dateText ? 0.2 : 0,
    dateH = dateText ? capH : 0,
    maxTextHeight = 4.8;
  const k = Math.min(
      (maxTextHeight - capH - capGap - dateH - dateGap) / Hs,
      mw / Ws,
    ),
    total = capH + capGap + Hs * k + dateGap + dateH,
    top = 2.5 - total / 2;
  let names = "";
  T.forEach((l) => {
    names += font
      .getPath(l.t, -(l.bb.x1 + l.bb.x2) / 2, l.top - l.bb.y1, l.sz)
      .toPathData(2);
  });
  const cap = spaced(sansR, $("cap").value, capSz, capSz * 0.5);
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="20cm" height="5cm" viewBox="0 0 20 5"><g fill="${ink}">`;
  svg += `<path transform="translate(${(5 - cap.w / 2).toFixed(4)} ${(top + capH).toFixed(4)}) scale(${cap.k})" d="${cap.d}"/>`;
  svg += `<path transform="translate(5 ${(top + capH + capGap).toFixed(4)}) scale(${k})" d="${names}"/>`;
  if (dateText) {
    const date = spaced(sansR, dateText, capSz, capSz * 0.5);
    svg += `<path transform="translate(${(5 - date.w / 2).toFixed(4)} ${(top + capH + capGap + Hs * k + dateGap + dateH).toFixed(4)}) scale(${date.k})" d="${date.d}"/>`;
  }
  // logo side at x=15
  const lh = 3,
    lw = lh * logo.r,
    ts = 0.3,
    tg = 0.3,
    tot = lh + tg + ts * 0.716,
    lt = 2.5 - tot / 2,
    s = lh / logo.b.height;
  svg += `<g transform="translate(${(15 - lw / 2).toFixed(4)} ${lt.toFixed(4)}) scale(${s}) translate(${-logo.b.x} ${-logo.b.y})">${logo.inner}</g>`;
  const sub = spaced(sansB, ($("sub").value || "").toUpperCase(), ts, 0, lw);
  svg += `<path transform="translate(${(15 - lw / 2).toFixed(4)} ${(lt + lh + tg + ts * 0.716).toFixed(4)}) scale(${sub.k})" d="${sub.d}"/>`;
  return svg + "</g></svg>";
}
const loadImg = (src) =>
  new Promise((r) => {
    const i = new Image();
    i.onload = () => r(i);
    i.src = src;
  });
const svgURL = (s) =>
  "data:image/svg+xml;charset=utf-8," + encodeURIComponent(s);
async function printCanvas(S) {
  // S px per cm
  const cv = document.createElement("canvas");
  cv.width = Math.round(W * S);
  cv.height = Math.round(H * S);
  const c = cv.getContext("2d");
  if (mode === "W") {
    svgNow = weddingSVG();
    c.drawImage(await loadImg(svgURL(svgNow)), 0, 0, cv.width, cv.height);
  } else if (upImg) {
    const r = upImg.naturalWidth / upImg.naturalHeight,
      h = Math.min(H, W / r),
      w = h * r;
    c.drawImage(
      upImg,
      (cv.width - w * S) / 2,
      (cv.height - h * S) / 2,
      w * S,
      h * S,
    );
  }
  return cv;
}
// ---- 3D cup modelled on the real clear PET cup: straight-ish wall, U-shaped base, flanged dome lid with sip spout
const PHI = (21 * Math.PI) / 180,
  SP = Math.sin(PHI),
  CP = Math.cos(PHI),
  SC = 80;
const ZBODY = 9.5,
  ZTOP = 7.1,
  ZLIQ = 8.6,
  RP = 0.0625,
  rz = (z) => 2.95 + RP * (z - 2.3);
const prof = (z) => {
  if (z >= 2.3) return rz(Math.min(z, ZBODY));
  const t = (2.3 - z) / 2.3;
  return 1.3 + 1.65 * Math.sqrt(Math.max(0, 1 - t * t));
};
function bodyPath(c, ox, oy, zm) {
  c.beginPath();
  for (let z = 0; z <= zm; z += 0.05) {
    const r = prof(z) * SC,
      y = oy - z * CP * SC;
    c.moveTo(ox + r, y);
    c.ellipse(ox, y, r, r * SP, 0, 0, 7);
  }
}
function frustum(c, ox, oy, r0, z0, r1, z1) {
  const y0 = oy - z0 * CP * SC,
    y1 = oy - z1 * CP * SC;
  c.beginPath();
  c.ellipse(ox, y0, r0 * SC, r0 * SP * SC, 0, Math.PI, 0, true);
  c.lineTo(ox + r1 * SC, y1);
  c.ellipse(ox, y1, r1 * SC, r1 * SP * SC, 0, 0, Math.PI, true);
  c.closePath();
}
const ell = (c, ox, oy, r, z) => {
  c.beginPath();
  c.ellipse(ox, oy - z * CP * SC, r * SC, r * SP * SC, 0, 0, 7);
};
function cup(c, tex, center, drink, ox, oy) {
  // blurry shadows (light from upper left)
  c.save();
  c.filter = "blur(24px)";
  c.fillStyle = "rgba(30,20,10,.26)";
  c.beginPath();
  c.ellipse(ox + 40, oy + 14, 4 * SC, 4 * SP * SC, 0, 0, 7);
  c.fill();
  c.filter = "blur(9px)";
  c.fillStyle = "rgba(30,20,10,.38)";
  c.beginPath();
  c.ellipse(ox + 12, oy + 6, 2.3 * SC, 2.3 * SP * SC, 0, 0, 7);
  c.fill();
  c.restore();
  // clear plastic wall, then the drink up to its fill level
  bodyPath(c, ox, oy, ZBODY);
  c.fillStyle = "rgba(255,255,255,.3)";
  c.fill();
  bodyPath(c, ox, oy, ZLIQ);
  c.fillStyle = drink;
  c.fill();
  c.save();
  bodyPath(c, ox, oy, ZBODY);
  c.clip();
  // wrap texture as thin slices following the curved band
  const tw = tex.width,
    px = tex.height / H,
    dth = (2 * Math.PI) / tw,
    rm = rz(ZTOP - H / 2),
    rt = rz(ZTOP);
  for (let i = 0; i < tw / 2; i++) {
    const th = -Math.PI / 2 + i * dth,
      sn = Math.sin(th),
      cs = Math.cos(th);
    const tx =
      ((((center * tw) / W + (th / (2 * Math.PI)) * tw) % tw) + tw) % tw;
    c.setTransform(
      rm * cs * dth * SC,
      -rm * sn * dth * SP * SC,
      (-RP * sn * SC) / px,
      ((CP - RP * cs * SP) * SC) / px,
      ox + rt * sn * SC,
      oy - ZTOP * CP * SC + rt * cs * SP * SC,
    );
    c.drawImage(
      tex,
      tx,
      0,
      Math.min(1.7, tw - tx),
      tex.height,
      0,
      0,
      1.7,
      tex.height,
    );
  }
  c.setTransform(1, 0, 0, 1, 0, 0);
  const g = c.createLinearGradient(ox - 3.5 * SC, 0, ox + 3.5 * SC, 0);
  [
    [0, "rgba(0,0,0,.4)"],
    [0.07, "rgba(255,255,255,.2)"],
    [0.14, "rgba(0,0,0,.08)"],
    [0.3, "rgba(255,255,255,.07)"],
    [0.45, "rgba(255,255,255,0)"],
    [0.8, "rgba(0,0,0,.1)"],
    [0.93, "rgba(255,255,255,.16)"],
    [1, "rgba(0,0,0,.48)"],
  ].forEach((a) => g.addColorStop(a[0], a[1]));
  c.fillStyle = g;
  c.fillRect(ox - 4 * SC, oy - 11 * SC, 8 * SC, 13 * SC);
  const g2 = c.createLinearGradient(0, oy - ZLIQ * CP * SC, 0, oy + SP * SC);
  g2.addColorStop(0, "rgba(255,255,255,.1)");
  g2.addColorStop(0.6, "rgba(0,0,0,0)");
  g2.addColorStop(1, "rgba(0,0,0,.28)");
  c.fillStyle = g2;
  c.fillRect(ox - 4 * SC, oy - 11 * SC, 8 * SC, 13 * SC);
  c.restore();
  // open top: liquid surface seen through the opening, inner back wall, rim
  const rr = rz(ZBODY);
  ell(c, ox, oy, rr * 0.97, ZLIQ);
  c.fillStyle = "rgba(255,238,210,.3)";
  c.fill();
  c.strokeStyle = "rgba(255,255,255,.35)";
  c.lineWidth = 2;
  c.stroke();
  ell(c, ox, oy, rr, ZBODY);
  c.fillStyle = "rgba(255,255,255,.1)";
  c.fill();
  c.strokeStyle = "rgba(255,255,255,.9)";
  c.lineWidth = 4;
  c.stroke();
  ell(c, ox, oy, rr - 0.06, ZBODY);
  c.strokeStyle = "rgba(120,100,80,.35)";
  c.lineWidth = 1.5;
  c.stroke();
}
function mock(cv, tex) {
  const c = cv.getContext("2d");
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.fillStyle = "#f1efe9";
  c.fillRect(0, 0, cv.width, cv.height);
  const rot = parseFloat($("rot").value);
  for (let i = 0; i < 4; i++)
    cup(c, tex, (5 * (i + 1) + rot) % W, $("drink").value, 400 + i * 800, 850);
}
let busy = false,
  again = false;
async function render() {
  if (busy) {
    again = true;
    return;
  }
  busy = true;
  try {
    const t = await printCanvas(100);
    mock($("mock"), t);
    const fc = $("flat").getContext("2d");
    fc.clearRect(0, 0, 2000, 500);
    fc.drawImage(t, 0, 0);
  } catch (e) {
    console.error(e);
  }
  busy = false;
  if (again) {
    again = false;
    render();
  }
}
// ---- export: PNG with dpi + store-only ZIP
const CT = (() => {
  const t = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
const crc = (a) => {
  let c = ~0;
  for (const b of a) c = CT[(c ^ b) & 255] ^ (c >>> 8);
  return ~c >>> 0;
};
async function pngDpi(blob, dpi) {
  const b = new Uint8Array(await blob.arrayBuffer()),
    ppm = Math.round(dpi / 0.0254),
    ch = new Uint8Array(21),
    dv = new DataView(ch.buffer);
  dv.setUint32(0, 9);
  ch.set([112, 72, 89, 115], 4);
  dv.setUint32(8, ppm);
  dv.setUint32(12, ppm);
  ch[16] = 1;
  dv.setUint32(17, crc(ch.subarray(4, 17)));
  const o = new Uint8Array(b.length + 21);
  o.set(b.subarray(0, 33));
  o.set(ch, 33);
  o.set(b.subarray(33), 54);
  return o;
}
function zip(files) {
  const enc = new TextEncoder(),
    parts = [],
    cd = [];
  let off = 0;
  for (const f of files) {
    const n = enc.encode(f.name),
      c = crc(f.data),
      h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 0x04034b50, true);
    h.setUint16(4, 20, true);
    h.setUint16(10, 0, true);
    h.setUint16(12, 33, true);
    h.setUint32(14, c, true);
    h.setUint32(18, f.data.length, true);
    h.setUint32(22, f.data.length, true);
    h.setUint16(26, n.length, true);
    parts.push(new Uint8Array(h.buffer), n, f.data);
    const e = new DataView(new ArrayBuffer(46));
    e.setUint32(0, 0x02014b50, true);
    e.setUint16(4, 20, true);
    e.setUint16(6, 20, true);
    e.setUint16(14, 33, true);
    e.setUint32(16, c, true);
    e.setUint32(20, f.data.length, true);
    e.setUint32(24, f.data.length, true);
    e.setUint16(28, n.length, true);
    e.setUint32(42, off, true);
    cd.push(new Uint8Array(e.buffer), n);
    off += 30 + n.length + f.data.length;
  }
  const cs = cd.reduce((a, b) => a + b.length, 0),
    end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, files.length, true);
  end.setUint16(10, files.length, true);
  end.setUint32(12, cs, true);
  end.setUint32(16, off, true);
  return new Blob([...parts, ...cd, new Uint8Array(end.buffer)], {
    type: "application/zip",
  });
}
const save = (blob, name) => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
};
$("dZ").onclick = async () => {
  if (mode !== "W") return;
  const svg = weddingSVG(),
    S = 600 / 2.54,
    cv = await printCanvas(S);
  const png = await new Promise((r) => cv.toBlob(r)),
    nm = `cup-${$("n1").value || "a"}-${$("n2").value || "b"}`.replace(
      /[^\w-]+/g,
      "_",
    );
  save(
    zip([
      { name: nm + "-5x20cm.svg", data: new TextEncoder().encode(svg) },
      { name: nm + "-5x20cm-600dpi.png", data: await pngDpi(png, 600) },
    ]),
    nm + ".zip",
  );
};
$("dM").onclick = () => $("mock").toBlob((b) => save(b, "cup-mockup.png"));
// ---- UI
function setMode(m) {
  mode = m;
  $("tW").classList.toggle("on", m === "W");
  $("tU").classList.toggle("on", m === "U");
  $("pW").classList.toggle("hide", m !== "W");
  $("pU").classList.toggle("hide", m !== "U");
  $("dZ").classList.toggle("hide", m !== "W");
  render();
}
$("tW").onclick = () => setMode("W");
$("tU").onclick = () => setMode("U");
document.querySelectorAll("input,select").forEach(
  (e) =>
    e.id !== "file" &&
    e.addEventListener("input", () => {
      $("vW").textContent = $("mw").value;
      $("vR").textContent = $("rot").value;
      render();
    }),
);
$("file").onchange = async (e) => {
  const f = e.target.files[0];
  if (!f) return;
  let url;
  if (f.type.includes("svg") || f.name.endsWith(".svg")) {
    const d = new DOMParser().parseFromString(
        await f.text(),
        "image/svg+xml",
      ).documentElement,
      vb = (d.getAttribute("viewBox") || "0 0 2000 500")
        .split(/[ ,]+/)
        .map(Number);
    d.setAttribute("width", vb[2]);
    d.setAttribute("height", vb[3]);
    url = svgURL(new XMLSerializer().serializeToString(d));
  } else url = URL.createObjectURL(f);
  upImg = await loadImg(url);
  const r = upImg.naturalWidth / upImg.naturalHeight;
  $("asp").textContent =
    `Aspect ${r.toFixed(2)}:1 ` +
    (Math.abs(r - 4) < 0.08
      ? "✓ matches 20×5 cm"
      : "(expected 4:1, will be fit inside the print area)");
  render();
};
async function init() {
  await fontsReady;
  await buildLogo();
  render();
}
init();

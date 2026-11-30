"use strict";
const stations = [
  {key:"shibuya", name:"涩谷路口", en:"SHIBUYA, TOKYO", code:"TYO–03", shot:"A03_S01"},
  {key:"paris", name:"巴黎街区", en:"PARIS, FRANCE", code:"PAR–01", shot:"A01_S01"},
  {key:"shanghai", name:"上海街区", en:"SHANGHAI, CHINA", code:"SHA–05", shot:"A05_S01"}
];
const el = id => document.getElementById(id);
const composite = el("composite");
const stage = document.querySelector(".stage");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const signals = Object.fromEntries(Object.entries(window.observationSignals).map(([key,value])=>[key,Uint8Array.from(atob(value),c=>c.charCodeAt(0))]));
const fps = 24, tau = 2*Math.PI;
const signalBlue = getComputedStyle(stage).getPropertyValue("--signal-blue").trim() || "#69adff";
const signalOrange = getComputedStyle(stage).getPropertyValue("--orange").trim() || "#ff841e";
let stationIndex = 0, current = stations[stationIndex];
let visible = false, fallbackTimer = 0, pendingPlay = 0;

function canvasSpace(canvas) {
  const w=canvas.clientWidth, h=canvas.clientHeight;
  if (!w || !h) return null;
  const ratio = Math.min(window.devicePixelRatio || 1,2);
  const wpx = Math.round(w*ratio), hpx = Math.round(h*ratio);
  if(canvas.width!==wpx || canvas.height!==hpx){canvas.width=wpx;canvas.height=hpx;}
  const ctx=canvas.getContext("2d");
  ctx.setTransform(ratio,0,0,ratio,0,0);
  ctx.clearRect(0,0,w,h);
  return {ctx,w,h};
}
const monitor = document.querySelector(".front-monitor");

const dotSheet = el("orbit");
const scaleSheet = el("dial-graduations");
const bezelSheet = el("dial-bezel");
let dialDimensions = "";

function dialArc(ctx, rx, ry, radius, start, end, color, weight) {
  ctx.beginPath();
  ctx.ellipse(0, 0, rx * radius, ry * radius, 0, start, end);
  ctx.strokeStyle = color;
  ctx.lineWidth = weight;
  ctx.stroke();
}

function paintMatrix(ctx, rx, ry) {
  dialArc(ctx, rx, ry, 1.03, 0, tau, "#5386b65e", .8);
  dialArc(ctx, rx, ry, .86, 0, tau, "#76b9f470", .8);
  for (let row = 0; row < 7; row++) {
    const radius = .87 + row * .019;
    const count = Math.round(tau * Math.sqrt((rx * rx + ry * ry) / 2) * radius / 5);
    const dot = row % 3 === 0 ? 1.1 : .8;
    ctx.beginPath();
    for (let i = 0; i < count; i++) {
      const angle = tau * (i + .5 * (row % 2)) / count;
      const x = rx * radius * Math.cos(angle);
      const y = ry * radius * Math.sin(angle);
      ctx.moveTo(x + dot, y);
      ctx.arc(x, y, dot, 0, tau);
    }
    ctx.fillStyle = row % 3 === 0 ? "#9acfffd9" : "#69adffaa";
    ctx.fill();
  }
}

function paintScale(ctx, rx, ry) {
  dialArc(ctx, rx, ry, .985, 0, tau, "#4b71957a", .85);
  for (let i = 0; i < 180; i++) {
    const angle = i * tau / 180;
    const major = i % 15 === 0;
    const reach = major ? 1.047 : i % 5 === 0 ? 1.025 : 1.003;
    const x = rx * Math.cos(angle);
    const y = ry * Math.sin(angle);
    ctx.beginPath();
    ctx.moveTo(x * .979, y * .979);
    ctx.lineTo(x * reach, y * reach);
    ctx.strokeStyle = major ? "#c4e6ff" : "#6ea7daac";
    ctx.lineWidth = major ? 1.6 : .9;
    ctx.stroke();
  }
  ctx.font = "10px Consolas, monospace";
  ctx.fillStyle = "#99c1e7";
  ctx.textAlign = "center";
  ctx.fillText("000°", 0, -ry * .963 + 8);
  ctx.fillText("180°", 0, ry * .963 - 3);
  ctx.fillText("270°", -rx * .963 + 14, 3);
  ctx.fillText("090°", rx * .963 - 14, 3);
}

function paintBezel(ctx, rx, ry, time) {
  // Broken reflections articulate the nearest glass face. Open arcs allow
  // the suspended scale and rear points to remain visible through the gaps.
  for (const [start, end] of [[-.83, -.10], [.53, 1.65], [2.51, 3.41], [4.03, 4.93]]) {
    dialArc(ctx, rx, ry, .984, start, end, "#69adff40", 3.1);
    dialArc(ctx, rx, ry, .989, start, end, "#aad9ffaf", 1);
    dialArc(ctx, rx, ry, .951, start + .06, end - .04, "#5184ac59", .8);
  }
  dialArc(ctx, rx, ry, .989, 3.83, 3.98, "#ff841ea6", 1.7);
  const angle = 4.46 + time * .085;
  ctx.fillStyle = signalOrange;
  ctx.beginPath();
  ctx.arc(rx * .989 * Math.cos(angle), ry * .989 * Math.sin(angle), 2, 0, tau);
  ctx.fill();
}

function paintDialSheet(canvas, rx, ry, paint, time) {
  const surface = canvasSpace(canvas);
  if (!surface) return;
  const {ctx, w, h} = surface;
  ctx.save();
  ctx.translate(w * .5, h * .47);
  paint(ctx, rx, ry, time);
  ctx.restore();
}

function plotOrbit(time) {
  const width = dotSheet.clientWidth;
  const height = dotSheet.clientHeight;
  if (!width || !height) return;
  const rx = Math.min(width * .474, monitor.offsetWidth * .725 + 9);
  const ry = Math.min(height * .416, monitor.offsetHeight * .715 + 9);
  const dimensions = [width, height, rx, ry, window.devicePixelRatio].join("/");
  if (dialDimensions !== dimensions) {
    paintDialSheet(dotSheet, rx, ry, paintMatrix);
    paintDialSheet(scaleSheet, rx, ry, paintScale);
    dialDimensions = dimensions;
  }
  paintDialSheet(bezelSheet, rx, ry, paintBezel, time);
}

function plotWave(time) {
  const space=canvasSpace(el("wave"));if(!space)return;
  const {ctx,w,h}=space;
  ctx.beginPath();ctx.strokeStyle="#6395c244";ctx.lineWidth=.6;
  for(let i=0;i<=20;i++){const x=w*i/20;ctx.moveTo(x,0);ctx.lineTo(x,h);}
  for(let i=0;i<=3;i++){const y=1+(h-2)*i/3;ctx.moveTo(0,y);ctx.lineTo(w,y);}
  ctx.stroke();
  ctx.save();
  for (const layer of ["a", "composite"]) {
    const data = signals[current.key + "-" + layer];
    const start = 120 * Math.min(Math.floor(data.length / 120) - 1, Math.floor(time * 8));
    const curve = new Path2D();
    curve.moveTo(0, h - 2 - (h - 4) * data[start] / 255);
    for (let i = 1; i < 120; i++) {
      curve.lineTo(w * i / 119, h - 2 - (h - 4) * data[start + i] / 255);
    }
    if (layer === "a") {
      const area = new Path2D(curve);
      area.lineTo(w, h);
      area.lineTo(0, h);
      area.closePath();
      ctx.fillStyle = "#69adff1e";
      ctx.fill(area);
      ctx.strokeStyle = signalBlue;
      ctx.lineWidth = 1.8;
    } else {
      // Source remains visible in the gaps wherever the two profiles coincide.
      ctx.setLineDash([6, 4]);
      ctx.strokeStyle = signalOrange;
      ctx.lineWidth = 2.1;
    }
    ctx.stroke(curve);
  }
  ctx.restore();
}
function draw() {
  const time = composite.currentTime || 0;
  el("frame").textContent = String(Math.round(time * fps)).padStart(3, "0");
  plotOrbit(time);
  plotWave(time);
  plotHistogram(time);
}

function plotHistogram(time){
  const plot=canvasSpace(el("hist"));if(!plot)return;
  const {ctx,w,h}=plot, bins=new Array(32).fill(0), data=signals[current.key+"-a"];
  const start=120*Math.min(Math.floor(data.length/120)-1,Math.floor(time*8));
  for(let i=0;i<120;i++)bins[data[start+i]>>3]++;
  const peak=Math.max(...bins,1);
  const maxima = bins.map((count, index) => ({ count, index }))
    .filter(({ count, index }) => count >= peak * .6
      && count > (bins[index - 1] ?? 0) && count >= (bins[index + 1] ?? 0))
    .sort((a, b) => b.count - a.count || a.index - b.index)
    .slice(0, 2);
  const barWidth = w / bins.length;
  ctx.fillStyle = "#69adffbb";
  bins.forEach((count, i) => {
    const height = 1 + count / peak * (h - 2);
    ctx.fillRect(i * barWidth, h - height, barWidth - 1, height);
  });
  ctx.fillStyle = signalOrange;
  for (const { count, index } of maxima) {
    const height = 1 + count / peak * (h - 2);
    ctx.fillRect(index * barWidth, h - height, barWidth - 1, Math.min(9, height * .24));
  }
}
function canPlay() {
  return visible && !document.hidden && !reduced.matches;
}

function showNextShot() {
  if (!canPlay()) return;
  stationIndex = (stationIndex + 1) % stations.length;
  current = stations[stationIndex];
  composite.poster = "media/" + current.key + "-composite.jpg";
  el("location-name").textContent = current.name;
  el("location-en").textContent = current.en;
  el("shot-label").textContent = current.shot;
  el("field-id").textContent = "NODE · " + current.code;
  document.querySelector(".station-code").textContent = current.code;
  syncPlayback();
}

function syncPlayback() {
  const version = ++pendingPlay;
  clearTimeout(fallbackTimer);
  if (!canPlay()) {
    composite.pause();
    return;
  }
  const src = "media/" + current.key + "-composite.mp4";
  if (composite.getAttribute("src") !== src) composite.src = src;
  composite.play().catch(() => {
    // Browsers that suppress inline autoplay still cycle through the film stills.
    if (version === pendingPlay && canPlay()) fallbackTimer = setTimeout(showNextShot, 6000);
  });
}

composite.addEventListener("ended", showNextShot);
composite.addEventListener("timeupdate", draw);
new ResizeObserver(draw).observe(document.querySelector(".deck"));
new ResizeObserver(draw).observe(document.querySelector(".wave-module"));
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  syncPlayback();
}).observe(stage);
document.addEventListener("visibilitychange", syncPlayback);
reduced.addEventListener("change", syncPlayback);
draw();

const wideView = matchMedia("(min-width: 621px)");

function resetViewpoint() {
  stage.style.removeProperty("--look-x");
  stage.style.removeProperty("--look-y");
}

// Projected glass can receive mouse events beyond the rectangular stage.
function centeredOffset(position, start, length) {
  return Math.max(-1, Math.min(1, (position - start) / length * 2 - 1));
}

stage.addEventListener("pointermove", event => {
  if (event.pointerType !== "mouse" || reduced.matches || !wideView.matches) return;
  const rect = stage.getBoundingClientRect();
  const x = centeredOffset(event.clientX, rect.left, rect.width);
  const y = centeredOffset(event.clientY, rect.top, rect.height);
  stage.style.setProperty("--look-x", x);
  stage.style.setProperty("--look-y", y);
});
stage.addEventListener("pointerleave", resetViewpoint);
reduced.addEventListener("change", resetViewpoint);
wideView.addEventListener("change", resetViewpoint);



document.querySelector('.project-entry')?.addEventListener('click', event => {
  if (window.parent === window || event.defaultPrevented || event.button !== 0 ||
      event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  if (document.referrer && new URL(document.referrer).origin === location.origin) {
    window.parent.dispatchEvent(new Event('project-film-leaving'));
  }
});

"use client";

import { useState, useMemo, useCallback } from "react";
import {
  Zap, Shield, BarChart3, Rocket, Check, X, AlertTriangle, Bell,
  ArrowRight, ChevronRight, ExternalLink, Star, Quote, Hash,
  Menu, LayoutDashboard, GitBranch, Settings, Users, Clock,
  Image, FileText, Layers, Terminal, Globe, Lock, Eye, Search,
  Home, Inbox, Activity, Database, Code, Server, Cpu, Wifi,
  Mail, Phone, MapPin, Calendar, Heart, Bookmark, Download,
  Upload, Share2, Trash2, Edit3, Copy, Plus, Minus, Info
} from "lucide-react";

// ─── Icon Registry ───
const ICONS = {
  zap: Zap, shield: Shield, chart: BarChart3, rocket: Rocket,
  check: Check, x: X, alert: AlertTriangle, bell: Bell,
  arrowRight: ArrowRight, chevronRight: ChevronRight, external: ExternalLink,
  star: Star, quote: Quote, hash: Hash, menu: Menu,
  dashboard: LayoutDashboard, git: GitBranch, settings: Settings,
  users: Users, clock: Clock, image: Image, file: FileText,
  layers: Layers, terminal: Terminal, globe: Globe, lock: Lock,
  eye: Eye, search: Search, home: Home, inbox: Inbox,
  activity: Activity, database: Database, code: Code, server: Server,
  cpu: Cpu, wifi: Wifi, mail: Mail, phone: Phone, pin: MapPin,
  calendar: Calendar, heart: Heart, bookmark: Bookmark,
  download: Download, upload: Upload, share: Share2, trash: Trash2,
  edit: Edit3, copy: Copy, plus: Plus, minus: Minus, info: Info,
};
const ICON_NAMES = Object.keys(ICONS);

function LucideIcon({ name, size = 16, color = "currentColor", strokeWidth = 2 }) {
  const Comp = ICONS[name];
  if (!Comp) return <span style={{ width: size, height: size, display: "inline-block" }} />;
  return <Comp size={size} color={color} strokeWidth={strokeWidth} />;
}

// ─── Image Placeholder ───
function ImagePlaceholder({ width, height, radius = 6, label = "" }) {
  return (
    <div style={{
      width, height, borderRadius: radius, overflow: "hidden",
      background: `linear-gradient(135deg, #818cf820 0%, #a78bfa15 50%, #818cf810 100%)`,
      display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column",
      gap: 4, position: "relative", flexShrink: 0,
    }}>
      <Image size={Math.min(24, Math.min(width, height) * 0.4)} color="#818cf840" strokeWidth={1.5} />
      {label && <span style={{ fontSize: 8, color: "#818cf850", fontFamily: C.mono }}>{label}</span>}
    </div>
  );
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// v2 ENGINE (carried forward, unchanged)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const HEURISTIC_CW = { "sans-serif": 0.50, serif: 0.52, monospace: 0.60, display: 0.48, condensed: 0.42 };
const FONT_CAT = { Inter: "sans-serif", Helvetica: "sans-serif", Georgia: "serif", "JetBrains Mono": "monospace", Poppins: "display", "Barlow Condensed": "condensed", Outfit: "display", Lora: "serif" };
const FONTS = ["Inter", "Helvetica", "Poppins", "Outfit", "Georgia", "Lora", "JetBrains Mono", "Barlow Condensed"];

const _mc = new Map();
let _cvs = null;
function getCtx() {
  if (!_cvs) _cvs = document.createElement("canvas");
  return _cvs.getContext("2d");
}
const MSTR = "etaoinshrdlcumwfgypbvkjxqz ETAOINSHRDL 0123456789 .,!?-:;'\"()";

function measureACW(fs, ff) {
  const k = `${ff}|${fs}`;
  if (_mc.has(k)) return _mc.get(k);
  try {
    const ctx = getCtx();
    ctx.font = `${fs}px ${ff}, system-ui, sans-serif`;
    const avg = ctx.measureText(MSTR).width / MSTR.length;
    _mc.set(k, avg);
    return avg;
  } catch {
    return fs * (HEURISTIC_CW[FONT_CAT[ff] || "sans-serif"] || 0.5);
  }
}

function countWrappedLines(text, wPx, fs, ff) {
  if (!text?.trim()) return 0;
  let ctx;
  try { ctx = getCtx(); ctx.font = `${fs}px ${ff}, system-ui, sans-serif`; } catch { ctx = null; }
  let total = 0;
  for (const para of text.split("\n")) {
    if (!para.trim()) { total++; continue; }
    const words = para.split(/\s+/).filter(Boolean);
    if (!words.length) { total++; continue; }
    let lineW = 0, lines = 1;
    const spW = ctx ? ctx.measureText(" ").width : measureACW(fs, ff);
    for (let i = 0; i < words.length; i++) {
      const ww = ctx ? ctx.measureText(words[i]).width : words[i].length * measureACW(fs, ff);
      if (i === 0) { lineW = ww; }
      else if (lineW + spW + ww > wPx) { lines++; lineW = ww; }
      else { lineW += spW + ww; }
    }
    total += lines;
  }
  return total;
}

function computeCPL(w, fs, ff) { return Math.max(1, Math.floor(w / measureACW(fs, ff))); }

function solveFlex(slots, availH, gsc) {
  const items = slots.map(s => {
    const o = gsc(s);
    const lh = o.lh < 4 ? o.fs * o.lh : o.lh;
    const py = o.padY || 0;
    return { name: s.name, minH: (o.minLines || 1) * lh + 2 * py, maxH: (o.maxLines || 100) * lh + 2 * py, locked: false, alloc: 0 };
  });
  let rem = availH, changed = true, iter = 0;
  while (changed && iter < 10) {
    changed = false; iter++;
    const unlocked = items.filter(i => !i.locked);
    const per = unlocked.length > 0 ? rem / unlocked.length : 0;
    for (const it of unlocked) {
      if (per < it.minH) { it.alloc = it.minH; it.locked = true; rem -= it.minH; changed = true; }
      else if (per > it.maxH) { it.alloc = it.maxH; it.locked = true; rem -= it.maxH; changed = true; }
    }
  }
  items.filter(i => !i.locked).forEach(i => { i.alloc = Math.max(i.minH, Math.min(i.maxH, rem / items.filter(x => !x.locked).length)); });
  return Object.fromEntries(items.map(i => [i.name, Math.max(0, i.alloc)]));
}

function computeSlotBudget(slotW, allocH, o) {
  const fs = o.fs, lh = o.lh, ff = o.font || "Inter", py = o.padY || 0;
  const lhPx = lh < 4 ? fs * lh : lh;
  const usH = allocH - 2 * py;
  const cpl = computeCPL(slotW, fs, ff);
  const byH = usH > 0 ? Math.max(1, Math.floor(usH / lhPx)) : 1;
  const cap = o.sizing === "fixed" ? (o.fixedLines || 100) : (o.maxLines || 100);
  const ml = Math.min(byH, cap);
  return { maxChars: cpl * ml, maxWords: Math.max(1, Math.floor(cpl * ml / 6)), maxLines: ml, cpl, heightPx: ml * lhPx + 2 * py, slotW };
}

function computeSurface(preset, dims, so, resOv = {}) {
  const iW = dims.w - dims.pl - dims.pr, iH = dims.h - dims.pt - dims.pb;
  const children = preset.children;
  const slots = children.filter(c => c.type === "slot");
  const rawRes = children.filter(c => c.type === "reservation" || c.type === "image");
  const resolvedRes = rawRes.map(r => ({ ...r, ...(resOv[r.name] || {}) }));
  const totalGap = Math.max(0, children.length - 1) * dims.gap;
  const g = s => ({ ...s, ...(so[s.name] || {}) });

  if (preset.layout === "vertical") {
    let avH = iH - totalGap;
    resolvedRes.forEach(r => { avH -= (r.h || r.size || 0); });
    let fxH = 0;
    const fxSlots = [];
    slots.forEach(s => {
      const o = g(s); const py = o.padY || 0; const lh = o.lh < 4 ? o.fs * o.lh : o.lh;
      if (o.sizing === "fixed" && o.fixedLines) fxH += o.fixedLines * lh + 2 * py;
      else if (o.sizing === "hug") fxH += 1 * lh + 2 * py;
      else fxSlots.push(s);
    });
    const flexAlloc = fxSlots.length > 0 ? solveFlex(fxSlots, Math.max(0, avH - fxH), g) : {};
    const budgets = {};
    let consumed = totalGap;
    resolvedRes.forEach(r => { consumed += (r.h || r.size || 0); });
    slots.forEach(s => {
      const o = g(s); const py = o.padY || 0, px = o.padX || 0;
      const lh = o.lh < 4 ? o.fs * o.lh : o.lh;
      const sW = iW - px * 2 - (o.prefixIcon ? (o.fs + 8) : 0);
      let aH;
      if (o.sizing === "fixed" && o.fixedLines) aH = o.fixedLines * lh + 2 * py;
      else if (o.sizing === "hug") aH = 1 * lh + 2 * py;
      else aH = flexAlloc[s.name] || 0;
      const b = computeSlotBudget(sW, aH, o);
      budgets[s.name] = b;
      consumed += b.heightPx;
    });
    return { budgets, innerW: iW, innerH: iH, utilization: iH > 0 ? Math.min(1, consumed / iH) : 0 };
  } else {
    let avW = iW - totalGap;
    resolvedRes.forEach(r => { avW -= (r.w || r.size || 0); });
    const tFrac = slots.reduce((a, s) => a + (g(s).wFrac || 1), 0);
    const budgets = {};
    slots.forEach(s => {
      const o = g(s); const py = o.padY || 0, px = o.padX || 0;
      const sw = avW * ((o.wFrac || 1) / tFrac) - px * 2 - (o.prefixIcon ? (o.fs + 6) : 0);
      const b = computeSlotBudget(sw, iH - py * 2, o);
      budgets[s.name] = b;
    });
    return { budgets, innerW: iW, innerH: iH, utilization: 1 };
  }
}

// Responsive
const BPS = [{ name: "mobile", w: 320 }, { name: "tablet", w: 768 }, { name: "desktop", w: 1200 }];
function computeResponsive(preset, dims, so, resOv = {}) {
  const results = BPS.map(bp => {
    const eW = Math.min(dims.w, bp.w - 32);
    return { bp: bp.name, vpW: bp.w, sW: eW, ...computeSurface(preset, { ...dims, w: eW }, so, resOv) };
  });
  const tightest = {};
  for (const name of Object.keys(results[0]?.budgets || {})) {
    let mc = Infinity, mw = Infinity, ml = Infinity, mcpl = Infinity;
    results.forEach(r => { const b = r.budgets[name]; if (b) { mc = Math.min(mc, b.maxChars); mw = Math.min(mw, b.maxWords); ml = Math.min(ml, b.maxLines); mcpl = Math.min(mcpl, b.cpl); } });
    tightest[name] = { maxChars: mc, maxWords: mw, maxLines: ml, cpl: mcpl };
  }
  return { bps: results, tightest };
}

// Utilization
const IDEAL_UTIL = {
  card: { min: 0.80, max: 1.0, l: "Dense" }, hero: { min: 0.50, max: 0.80, l: "Breathing" },
  modal: { min: 0.75, max: 0.95, l: "Structured" }, toast: { min: 0.85, max: 1.0, l: "Compact" },
  tooltip: { min: 0.70, max: 1.0, l: "Tight" }, banner: { min: 0.85, max: 1.0, l: "Compact" },
  pricing_card: { min: 0.75, max: 0.95, l: "Balanced" }, testimonial: { min: 0.65, max: 0.90, l: "Generous" },
  stat_card: { min: 0.70, max: 0.95, l: "Focused" }, nav_item: { min: 0.80, max: 1.0, l: "Compact" },
  sidebar_item: { min: 0.80, max: 1.0, l: "Compact" }, table_cell: { min: 0.60, max: 1.0, l: "Variable" },
  empty_state: { min: 0.55, max: 0.80, l: "Spacious" }, footer_column: { min: 0.70, max: 1.0, l: "Flexible" },
};
function utilInfo(key, u) {
  const i = IDEAL_UTIL[key] || { min: 0.6, max: 1, l: "" };
  if (u >= i.min && u <= i.max) return { s: "ideal", c: "#34d399", l: i.l };
  if (u < i.min) return { s: "sparse", c: "#fbbf24", l: "Under-utilized" };
  return { s: "cramped", c: "#f87171", l: "Over-packed" };
}

// Density
const DCHECKS = [
  { cat: "filler", pats: [/it'?s worth noting/gi, /as you might expect/gi, /in order to/gi, /the fact that/gi, /needless to say/gi] },
  { cat: "hedge", pats: [/\bsomewhat\b/gi, /\brelatively\b/gi, /\bessentially\b/gi, /\bbasically\b/gi, /\bvirtually\b/gi] },
  { cat: "inflation", pats: [/\bpowerful\b/gi, /\brobust\b/gi, /\bseamless\b/gi, /\bcutting-?edge\b/gi, /\binnovative\b/gi, /\bcomprehensive\b/gi, /\bgame-?changing\b/gi] },
];
function checkD(t) {
  const r = [];
  DCHECKS.forEach(({ cat, pats }) => pats.forEach(p => { p.lastIndex = 0; let m; while ((m = p.exec(t)) !== null) r.push({ cat, text: m[0] }); }));
  return r;
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// v3 PRESETS — with icons, images, variants, alignment
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

const ALIGN_X = ["start", "center", "end"];
const ALIGN_Y = ["start", "center", "end"];
const VARIANTS = ["text", "button", "badge", "price", "link", "label", "heading"];

const PRESETS = {
  card: { label: "Card", icon: "◻", desc: "Feature / content card", layout: "vertical",
    dims: { w: 320, h: 280, pt: 24, pr: 24, pb: 24, pl: 24, gap: 12 },
    alignItems: "stretch", justifyContent: "start",
    children: [
      { type: "reservation", name: "icon", size: 40, h: 40, icon: "zap", shape: "rounded", color: "#818cf8" },
      { type: "slot", name: "title", fs: 18, lh: 1.3, fw: 600, sizing: "fixed", fixedLines: 2, padY: 0, padX: 0, font: "Inter", minLines: 1, variant: "heading", alignX: "start", alignY: "start", prefixIcon: null },
      { type: "slot", name: "body", fs: 14, lh: 1.5, fw: 400, sizing: "flex", maxLines: 20, minLines: 2, padY: 0, padX: 0, font: "Inter", variant: "text", alignX: "start", alignY: "start", prefixIcon: null },
      { type: "slot", name: "cta", fs: 14, lh: 1.4, fw: 500, sizing: "fixed", fixedLines: 1, padY: 8, padX: 0, font: "Inter", minLines: 1, variant: "link", alignX: "start", alignY: "center", prefixIcon: null },
    ],
    sampleTexts: { title: "Deploy in 90 seconds flat", body: "Push to main. Pipeline runs. Your app is live. Zero config, zero babysitting, zero downtime.", cta: "Start shipping" },
  },
  hero: { label: "Hero", icon: "◈", desc: "Hero section", layout: "vertical",
    dims: { w: 620, h: 380, pt: 40, pr: 40, pb: 40, pl: 40, gap: 20 },
    alignItems: "center", justifyContent: "center",
    children: [
      { type: "slot", name: "headline", fs: 44, lh: 1.1, fw: 800, sizing: "fixed", fixedLines: 2, padY: 0, padX: 0, font: "Inter", minLines: 1, variant: "heading", alignX: "center", alignY: "end", prefixIcon: null },
      { type: "slot", name: "subheadline", fs: 18, lh: 1.5, fw: 400, sizing: "flex", maxLines: 3, minLines: 1, padY: 0, padX: 0, font: "Inter", variant: "text", alignX: "center", alignY: "start", prefixIcon: null },
      { type: "slot", name: "cta", fs: 16, lh: 1.4, fw: 600, sizing: "fixed", fixedLines: 1, padY: 14, padX: 28, font: "Inter", minLines: 1, variant: "button", alignX: "center", alignY: "center", prefixIcon: "rocket" },
    ],
    sampleTexts: { headline: "Ship faster, break nothing", subheadline: "CI/CD pipelines that configure themselves from your repo structure. Deploy with confidence in under two minutes.", cta: "Start free today" },
  },
  modal: { label: "Modal", icon: "▣", desc: "Dialog modal", layout: "vertical",
    dims: { w: 480, h: 380, pt: 28, pr: 28, pb: 28, pl: 28, gap: 14 },
    alignItems: "stretch", justifyContent: "start",
    children: [
      { type: "slot", name: "title", fs: 20, lh: 1.3, fw: 700, sizing: "fixed", fixedLines: 1, padY: 0, padX: 0, font: "Inter", minLines: 1, variant: "heading", alignX: "start", alignY: "center", prefixIcon: "alert" },
      { type: "slot", name: "body", fs: 14, lh: 1.6, fw: 400, sizing: "flex", maxLines: 20, minLines: 2, padY: 0, padX: 0, font: "Inter", variant: "text", alignX: "start", alignY: "start", prefixIcon: null },
      { type: "slot", name: "primary_action", fs: 14, lh: 1.4, fw: 600, sizing: "fixed", fixedLines: 1, padY: 10, padX: 16, font: "Inter", minLines: 1, variant: "button", alignX: "end", alignY: "center", prefixIcon: null, bgColor: "#ef4444" },
      { type: "slot", name: "secondary_action", fs: 14, lh: 1.4, fw: 500, sizing: "fixed", fixedLines: 1, padY: 10, padX: 16, font: "Inter", minLines: 1, variant: "button", alignX: "end", alignY: "center", prefixIcon: null, bgColor: "transparent", borderColor: "#2a2a33" },
    ],
    sampleTexts: { title: "Delete \"Acme Dashboard\"?", body: "This will permanently delete the project, all 47 pages, 12 components, and 3 published versions. Your team members will lose access immediately. This cannot be undone.", primary_action: "Delete project", secondary_action: "Keep project" },
  },
  toast: { label: "Toast", icon: "▬", desc: "Toast notification", layout: "horizontal",
    dims: { w: 380, h: 52, pt: 12, pr: 16, pb: 12, pl: 16, gap: 10 },
    alignItems: "center", justifyContent: "start",
    children: [
      { type: "reservation", name: "status", size: 20, w: 20, icon: "check", shape: "circle", color: "#34d399" },
      { type: "slot", name: "message", fs: 13, lh: 1.4, fw: 400, sizing: "flex", maxLines: 1, wFrac: 3, padY: 0, padX: 0, font: "Inter", minLines: 1, variant: "text", alignX: "start", alignY: "center", prefixIcon: null },
      { type: "slot", name: "action", fs: 13, lh: 1.4, fw: 600, sizing: "hug", maxLines: 1, wFrac: 1, padY: 0, padX: 0, font: "Inter", minLines: 1, variant: "link", alignX: "end", alignY: "center", prefixIcon: null },
    ],
    sampleTexts: { message: "Deploy complete — all health checks passed", action: "View logs" },
  },
  tooltip: { label: "Tooltip", icon: "◌", desc: "Tooltip popup", layout: "vertical",
    dims: { w: 220, h: 72, pt: 10, pr: 12, pb: 10, pl: 12, gap: 0 },
    alignItems: "start", justifyContent: "center",
    children: [
      { type: "slot", name: "body", fs: 12, lh: 1.4, fw: 400, sizing: "flex", maxLines: 10, minLines: 1, padY: 0, padX: 0, font: "Inter", variant: "text", alignX: "start", alignY: "center", prefixIcon: null },
    ],
    sampleTexts: { body: "Last deployed 4 min ago by Sarah. Build #1847 passed all 312 tests." },
  },
  banner: { label: "Banner", icon: "━", desc: "Announcement bar", layout: "horizontal",
    dims: { w: 800, h: 48, pt: 10, pr: 24, pb: 10, pl: 24, gap: 14 },
    alignItems: "center", justifyContent: "center",
    children: [
      { type: "reservation", name: "icon", size: 16, w: 16, icon: "rocket", shape: "none", color: "#818cf8" },
      { type: "slot", name: "message", fs: 13, lh: 1.4, fw: 400, sizing: "flex", maxLines: 1, wFrac: 5, padY: 0, padX: 0, font: "Inter", minLines: 1, variant: "text", alignX: "start", alignY: "center", prefixIcon: null },
      { type: "slot", name: "cta", fs: 13, lh: 1.4, fw: 600, sizing: "hug", maxLines: 1, wFrac: 1, padY: 0, padX: 0, font: "Inter", minLines: 1, variant: "link", alignX: "end", alignY: "center", prefixIcon: null },
    ],
    sampleTexts: { message: "v3.2 is live — parallel builds now 4x faster with zero config changes", cta: "See changelog" },
  },
  pricing_card: { label: "Pricing", icon: "◇", desc: "Pricing tier card", layout: "vertical",
    dims: { w: 300, h: 440, pt: 32, pr: 28, pb: 28, pl: 28, gap: 14 },
    alignItems: "stretch", justifyContent: "start",
    children: [
      { type: "slot", name: "tier", fs: 12, lh: 1.3, fw: 700, sizing: "fixed", fixedLines: 1, padY: 0, padX: 0, font: "Inter", minLines: 1, variant: "badge", alignX: "start", alignY: "center", prefixIcon: null },
      { type: "slot", name: "price", fs: 40, lh: 1.1, fw: 800, sizing: "fixed", fixedLines: 1, padY: 0, padX: 0, font: "Inter", minLines: 1, variant: "price", alignX: "start", alignY: "end", prefixIcon: null },
      { type: "slot", name: "description", fs: 14, lh: 1.6, fw: 400, sizing: "flex", maxLines: 20, minLines: 2, padY: 0, padX: 0, font: "Inter", variant: "text", alignX: "start", alignY: "start", prefixIcon: null },
      { type: "slot", name: "cta", fs: 15, lh: 1.4, fw: 600, sizing: "fixed", fixedLines: 1, padY: 12, padX: 0, font: "Inter", minLines: 1, variant: "button", alignX: "center", alignY: "center", prefixIcon: null },
    ],
    sampleTexts: { tier: "FOR TEAMS", price: "$49/mo", description: "Up to 20 seats. Unlimited deploys. Priority builds under 90s. Shared dashboards, audit logs, and SSO included.", cta: "Start 14-day trial" },
  },
  testimonial: { label: "Testimonial", icon: "❝", desc: "Quote card", layout: "vertical",
    dims: { w: 360, h: 240, pt: 24, pr: 24, pb: 24, pl: 24, gap: 14 },
    alignItems: "start", justifyContent: "start",
    children: [
      { type: "reservation", name: "avatar", size: 44, h: 44, icon: null, shape: "circle", color: "#818cf8" },
      { type: "slot", name: "quote", fs: 15, lh: 1.6, fw: 400, sizing: "flex", maxLines: 10, minLines: 1, padY: 0, padX: 0, font: "Georgia", variant: "text", alignX: "start", alignY: "start", prefixIcon: null },
      { type: "slot", name: "name", fs: 14, lh: 1.3, fw: 600, sizing: "fixed", fixedLines: 1, padY: 0, padX: 0, font: "Inter", minLines: 1, variant: "label", alignX: "start", alignY: "end", prefixIcon: null },
      { type: "slot", name: "role", fs: 12, lh: 1.3, fw: 400, sizing: "fixed", fixedLines: 1, padY: 0, padX: 0, font: "Inter", minLines: 1, variant: "label", alignX: "start", alignY: "start", prefixIcon: null },
    ],
    sampleTexts: { quote: "Cut our deploy time from 45 minutes to 3. The team ships daily now instead of weekly.", name: "Lina Vasquez", role: "VP Engineering, Meridian Health" },
  },
  stat_card: { label: "Stat", icon: "#", desc: "Metric display", layout: "vertical",
    dims: { w: 200, h: 130, pt: 20, pr: 20, pb: 20, pl: 20, gap: 6 },
    alignItems: "start", justifyContent: "center",
    children: [
      { type: "reservation", name: "icon", size: 20, h: 20, icon: "activity", shape: "none", color: "#34d399" },
      { type: "slot", name: "number", fs: 32, lh: 1.1, fw: 800, sizing: "fixed", fixedLines: 1, padY: 0, padX: 0, font: "Inter", minLines: 1, variant: "price", alignX: "start", alignY: "end", prefixIcon: null },
      { type: "slot", name: "label", fs: 13, lh: 1.4, fw: 400, sizing: "flex", maxLines: 2, minLines: 1, padY: 0, padX: 0, font: "Inter", variant: "label", alignX: "start", alignY: "start", prefixIcon: null },
    ],
    sampleTexts: { number: "2.4M", label: "deploys this month across 12K teams" },
  },
  nav_item: { label: "Nav Item", icon: "≡", desc: "Navigation link", layout: "horizontal",
    dims: { w: 160, h: 40, pt: 8, pr: 12, pb: 8, pl: 12, gap: 8 },
    alignItems: "center", justifyContent: "start",
    children: [
      { type: "reservation", name: "icon", size: 18, w: 18, icon: "layers", shape: "none", color: "#818cf8" },
      { type: "slot", name: "label", fs: 14, lh: 1.4, fw: 500, sizing: "flex", maxLines: 1, wFrac: 1, padY: 0, padX: 0, font: "Inter", minLines: 1, variant: "text", alignX: "start", alignY: "center", prefixIcon: null },
    ],
    sampleTexts: { label: "Deployments" },
  },
  sidebar_item: { label: "Sidebar", icon: "☰", desc: "Sidebar nav item", layout: "horizontal",
    dims: { w: 240, h: 40, pt: 8, pr: 12, pb: 8, pl: 12, gap: 10 },
    alignItems: "center", justifyContent: "start",
    children: [
      { type: "reservation", name: "icon", size: 18, w: 18, icon: "git", shape: "none", color: "#63637a" },
      { type: "slot", name: "label", fs: 14, lh: 1.4, fw: 500, sizing: "flex", maxLines: 1, wFrac: 3, padY: 0, padX: 0, font: "Inter", minLines: 1, variant: "text", alignX: "start", alignY: "center", prefixIcon: null },
      { type: "slot", name: "badge", fs: 11, lh: 1.2, fw: 600, sizing: "hug", maxLines: 1, wFrac: 0.5, padY: 2, padX: 6, font: "Inter", minLines: 1, variant: "badge", alignX: "end", alignY: "center", prefixIcon: null },
    ],
    sampleTexts: { label: "Failed Builds", badge: "3" },
  },
  table_cell: { label: "Table Cell", icon: "⊞", desc: "Data cell", layout: "vertical",
    dims: { w: 180, h: 44, pt: 10, pr: 12, pb: 10, pl: 12, gap: 0 },
    alignItems: "start", justifyContent: "center",
    children: [
      { type: "slot", name: "content", fs: 13, lh: 1.3, fw: 400, sizing: "flex", maxLines: 2, minLines: 1, padY: 0, padX: 0, font: "JetBrains Mono", variant: "text", alignX: "start", alignY: "center", prefixIcon: null },
    ],
    sampleTexts: { content: "api-gateway-prod" },
  },
  empty_state: { label: "Empty State", icon: "○", desc: "Empty placeholder", layout: "vertical",
    dims: { w: 400, h: 320, pt: 32, pr: 40, pb: 32, pl: 40, gap: 12 },
    alignItems: "center", justifyContent: "center",
    children: [
      { type: "image", name: "illustration", h: 100, w: 140, radius: 8, label: "illustration" },
      { type: "slot", name: "title", fs: 20, lh: 1.3, fw: 600, sizing: "fixed", fixedLines: 1, padY: 0, padX: 0, font: "Inter", minLines: 1, variant: "heading", alignX: "center", alignY: "end", prefixIcon: null },
      { type: "slot", name: "body", fs: 14, lh: 1.5, fw: 400, sizing: "flex", maxLines: 3, minLines: 1, padY: 0, padX: 0, font: "Inter", variant: "text", alignX: "center", alignY: "start", prefixIcon: null },
      { type: "slot", name: "cta", fs: 14, lh: 1.4, fw: 500, sizing: "fixed", fixedLines: 1, padY: 10, padX: 20, font: "Inter", minLines: 1, variant: "button", alignX: "center", alignY: "center", prefixIcon: "plus" },
    ],
    sampleTexts: { title: "No deployments yet", body: "Connect your repo and push your first commit. We handle the rest.", cta: "Connect repository" },
  },
};


// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Styles
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const C = {
  bg: "#08080a", s1: "#111115", s2: "#17171d", s3: "#222229",
  border: "#2a2a33", text: "#e8e8ed", muted: "#63637a", accent: "#818cf8",
  accent2: "#a78bfa", success: "#34d399", error: "#f87171", warning: "#fbbf24",
  mono: "'JetBrains Mono','SF Mono',monospace", sans: "'Inter',system-ui,sans-serif",
};

const ALIGN_MAP = { start: "flex-start", center: "center", end: "flex-end" };
const JUSTIFY_MAP = { start: "flex-start", center: "center", end: "flex-end", between: "space-between" };

const Pill = ({ children, active, onClick }) => (
  <button onClick={onClick} style={{
    padding: "4px 10px", borderRadius: 5, border: `1px solid ${active ? C.accent : C.border}`,
    background: active ? C.accent + "1a" : "transparent", color: active ? C.accent : C.muted,
    fontSize: 11, fontFamily: C.mono, cursor: "pointer", whiteSpace: "nowrap", transition: "all 0.12s",
  }}>{children}</button>
);
const Badge = ({ children, color = C.accent }) => (
  <span style={{
    display: "inline-block", padding: "1px 5px", borderRadius: 3, fontSize: 8,
    fontFamily: C.mono, fontWeight: 700, background: color + "1a", color,
    letterSpacing: "0.05em", textTransform: "uppercase",
  }}>{children}</span>
);
const Mini = ({ label, value, onChange, min, max, step = 1, unit = "", w = 40 }) => (
  <div style={{ display: "flex", alignItems: "center", gap: 6, height: 22 }}>
    <span style={{ fontSize: 9, color: C.muted, fontFamily: C.mono, width: w, flexShrink: 0 }}>{label}</span>
    <input type="range" min={min} max={max} step={step} value={value}
      onChange={e => onChange(+e.target.value)}
      style={{ flex: 1, accentColor: C.accent, height: 4, minWidth: 50 }} />
    <span style={{ fontSize: 9, fontFamily: C.mono, color: C.text, width: 34, textAlign: "right", flexShrink: 0 }}>{value}{unit}</span>
  </div>
);
const Sel = ({ label, value, onChange, options, w = 40 }) => (
  <div style={{ display: "flex", alignItems: "center", gap: 6, height: 22 }}>
    <span style={{ fontSize: 9, color: C.muted, fontFamily: C.mono, width: w, flexShrink: 0 }}>{label}</span>
    <select value={value} onChange={e => onChange(e.target.value)} style={{
      flex: 1, fontSize: 9, fontFamily: C.mono, padding: "2px 4px", background: C.bg,
      color: C.text, border: `1px solid ${C.border}`, borderRadius: 3, minWidth: 0, height: 22,
    }}>{options.map(o => <option key={o} value={o}>{o}</option>)}</select>
  </div>
);

// ─── Slot Renderer (variant-aware) ───
function SlotRenderer({ text, slot, over }) {
  const o = slot;
  const v = o.variant || "text";
  const ax = ALIGN_MAP[o.alignX || "start"];
  const ay = ALIGN_MAP[o.alignY || "start"];
  const clr = over ? C.error : (o.fw >= 600 ? C.text : C.muted);
  const hasIcon = o.prefixIcon && ICONS[o.prefixIcon];

  const inner = (
    <span style={{ display: "inline-flex", alignItems: "center", gap: hasIcon ? 6 : 0 }}>
      {hasIcon && <LucideIcon name={o.prefixIcon} size={Math.min(o.fs, 18)} color={over ? C.error : C.accent} strokeWidth={2} />}
      {text}
      {v === "link" && text && <ChevronRight size={Math.min(o.fs, 14)} color={over ? C.error : C.accent} strokeWidth={2.5} />}
    </span>
  );

  if (v === "button") {
    const bg = o.bgColor && o.bgColor !== "transparent" ? o.bgColor : C.accent;
    const isTrans = o.bgColor === "transparent";
    return (
      <div style={{ display: "flex", justifyContent: ax, alignItems: ay, width: "100%" }}>
        <div style={{
          padding: `${o.padY || 8}px ${o.padX || 16}px`,
          borderRadius: 6, fontSize: o.fs, fontWeight: o.fw, fontFamily: o.font || "Inter",
          lineHeight: o.lh,
          background: isTrans ? "transparent" : (over ? C.error + "20" : bg),
          color: isTrans ? (over ? C.error : C.text) : (over ? C.error : "#fff"),
          border: isTrans ? `1px solid ${o.borderColor || C.border}` : `1px solid transparent`,
          display: "inline-flex", alignItems: "center", gap: hasIcon ? 6 : 0,
          whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
        }}>
          {hasIcon && <LucideIcon name={o.prefixIcon} size={Math.min(o.fs, 16)} color={isTrans ? (over ? C.error : C.text) : "#fff"} />}
          {text}
        </div>
      </div>
    );
  }

  if (v === "badge") {
    return (
      <div style={{ display: "flex", justifyContent: ax, alignItems: ay }}>
        <span style={{
          display: "inline-block", padding: `${o.padY || 2}px ${o.padX || 8}px`,
          borderRadius: 100, fontSize: o.fs, fontWeight: o.fw, fontFamily: o.font || "Inter",
          lineHeight: o.lh, letterSpacing: "0.06em",
          background: C.accent + "18", color: over ? C.error : C.accent,
          textTransform: "uppercase",
        }}>{text}</span>
      </div>
    );
  }

  if (v === "price") {
    return (
      <div style={{
        display: "flex", justifyContent: ax, alignItems: ay,
        fontSize: o.fs, fontWeight: o.fw, fontFamily: o.font || "Inter",
        lineHeight: o.lh, color: over ? C.error : C.text,
        letterSpacing: "-0.02em",
      }}>{text}</div>
    );
  }

  if (v === "link") {
    return (
      <div style={{
        display: "flex", justifyContent: ax, alignItems: ay,
        fontSize: o.fs, fontWeight: o.fw, fontFamily: o.font || "Inter",
        lineHeight: o.lh, color: over ? C.error : C.accent,
        cursor: "pointer",
      }}>{inner}</div>
    );
  }

  // text, heading, label
  return (
    <div style={{
      display: "flex", justifyContent: ax, alignItems: ay,
      fontSize: o.fs, fontWeight: o.fw, fontFamily: o.font || "Inter",
      lineHeight: o.lh, color: clr,
      textAlign: o.alignX === "center" ? "center" : o.alignX === "end" ? "right" : "left",
      ...(v === "label" ? { color: over ? C.error : C.muted, fontSize: o.fs } : {}),
    }}>{hasIcon ? inner : text}</div>
  );
}

// ─── Reservation Renderer ───
function ReservationRenderer({ child, layout }) {
  const sz = child.size || child.w || child.h || 40;
  const shape = child.shape || "rounded";
  const radius = shape === "circle" ? "50%" : shape === "rounded" ? 8 : 0;

  if (child.type === "image") {
    return <ImagePlaceholder width={child.w || "100%"} height={child.h || 80} radius={child.radius || 8} label={child.label || ""} />;
  }

  return (
    <div style={{
      width: sz, height: sz,
      borderRadius: radius, flexShrink: 0,
      background: child.icon ? (child.color || C.accent) + "15" : C.accent + "08",
      display: "flex", alignItems: "center", justifyContent: "center",
    }}>
      {child.icon && <LucideIcon name={child.icon} size={sz * 0.5} color={child.color || C.accent} strokeWidth={1.8} />}
      {!child.icon && <span style={{ fontSize: 8, color: C.muted + "60", fontFamily: C.mono }}>{child.name}</span>}
    </div>
  );
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Main App
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
export default function SurfaceBudget() {
  const [sk, setSK] = useState("card");
  const [dims, setDims] = useState({ ...PRESETS.card.dims });
  const [so, setSO] = useState({});
  const [ro, setRO] = useState({});
  const [texts, setTexts] = useState({ ...PRESETS.card.sampleTexts });
  const [tab, setTab] = useState("preview");
  const [cnt, setCnt] = useState(1);
  const [openSlot, setOS] = useState(null);
  const [showResp, setSR] = useState(false);

  const preset = PRESETS[sk];
  const slots = preset.children.filter(c => c.type === "slot");
  const reservations = preset.children.filter(c => c.type === "reservation" || c.type === "image");

  const switchP = useCallback(k => { setSK(k); setDims({ ...PRESETS[k].dims }); setSO({}); setRO({}); setTexts({ ...PRESETS[k].sampleTexts }); setCnt(1); setOS(null); }, []);
  const setD = useCallback((k, v) => setDims(d => ({ ...d, [k]: v })), []);
  const setT = useCallback((s, v) => setTexts(t => ({ ...t, [s]: v })), []);
  const setSP = useCallback((n, p, v) => setSO(o => ({ ...o, [n]: { ...(o[n] || {}), [p]: v } })), []);
  const setRP = useCallback((n, p, v) => setRO(o => ({ ...o, [n]: { ...(o[n] || {}), [p]: v } })), []);
  const gs = useCallback(s => ({ ...s, ...(so[s.name] || {}) }), [so]);
  const gr = useCallback(r => ({ ...r, ...(ro[r.name] || {}) }), [ro]);

  const comp = useMemo(() => computeSurface(preset, dims, so, ro), [preset, dims, so, ro]);
  const resp = useMemo(() => showResp ? computeResponsive(preset, dims, so, ro) : null, [showResp, preset, dims, so, ro]);
  const uI = useMemo(() => utilInfo(sk, comp.utilization), [sk, comp.utilization]);

  const stats = useMemo(() => {
    const out = {};
    slots.forEach(s => {
      const b = comp.budgets[s.name]; if (!b) return;
      const o = gs(s); const t = texts[s.name] || "";
      const sW = b.slotW || (comp.innerW - (o.padX || 0) * 2);
      const lines = countWrappedLines(t, sW, o.fs, o.font || "Inter");
      out[s.name] = { chars: t.length, words: t.split(/\s+/).filter(Boolean).length, lines, issues: checkD(t), fits: t.length <= b.maxChars && lines <= b.maxLines };
    });
    return out;
  }, [texts, comp, slots, gs]);

  const allFit = Object.values(stats).every(s => s.fits);
  const hasMulti = ["card", "pricing_card", "testimonial", "stat_card", "table_cell"].includes(sk);

  return (
    <div style={{ background: C.bg, color: C.text, fontFamily: C.sans, minHeight: "100vh", padding: 24 }}>
      <div style={{ display: "flex", alignItems: "baseline", gap: 10, marginBottom: 10 }}>
        <h1 style={{ fontSize: 20, fontWeight: 700, margin: 0, fontFamily: C.mono }}>Surface Budget</h1>
        <Badge color={C.accent2}>v3</Badge>
        <span style={{ fontSize: 11, color: C.muted, fontFamily: C.mono }}>icons · images · variants · alignment · responsive</span>
      </div>
      <div style={{ display: "flex", gap: 8, marginBottom: 14, fontSize: 11, fontFamily: C.mono, flexWrap: "wrap", alignItems: "center" }}>
        {["measureText", "word-wrap", "min/max flex", "icons", "images", "variants", "align x/y"].map(f => (
          <span key={f}><span style={{ color: C.success }}>■</span> <span style={{ color: C.muted }}>{f}</span></span>
        ))}
        <span style={{ cursor: "pointer" }} onClick={() => setSR(!showResp)}>
          <span style={{ color: showResp ? C.success : C.muted }}>■</span>{" "}
          <span style={{ color: showResp ? C.accent : C.muted, textDecoration: "underline" }}>responsive {showResp ? "ON" : "OFF"}</span>
        </span>
      </div>

      <div style={{ display: "flex", gap: 5, flexWrap: "wrap", marginBottom: 16 }}>
        {Object.entries(PRESETS).map(([k, p]) => (
          <Pill key={k} active={sk === k} onClick={() => switchP(k)}><span style={{ marginRight: 3 }}>{p.icon}</span>{p.label}</Pill>
        ))}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "300px 1fr", gap: 12, alignItems: "start" }}>
        {/* LEFT */}
        <div style={{ display: "flex", flexDirection: "column", gap: 8, maxHeight: "calc(100vh - 130px)", overflowY: "auto", paddingRight: 6 }}>
          <div style={{ background: C.s1, border: `1px solid ${C.border}`, borderRadius: 8, padding: 12 }}>
            <div style={{ fontSize: 8, fontWeight: 700, color: C.muted, fontFamily: C.mono, textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 8 }}>Container</div>
            <Mini label="width" value={dims.w} onChange={v => setD("w", v)} min={80} max={900} unit="px" />
            <Mini label="height" value={dims.h} onChange={v => setD("h", v)} min={28} max={600} unit="px" />
            <Mini label="gap" value={dims.gap} onChange={v => setD("gap", v)} min={0} max={40} unit="px" />

            {/* Padding — vertical stack: T/B then L/R */}
            <div style={{ fontSize: 8, fontWeight: 700, color: C.muted, fontFamily: C.mono, textTransform: "uppercase", letterSpacing: "0.1em", marginTop: 10, marginBottom: 6 }}>Padding</div>
            <Mini label="top" value={dims.pt} onChange={v => setD("pt", v)} min={0} max={60} unit="px" />
            <Mini label="bottom" value={dims.pb} onChange={v => setD("pb", v)} min={0} max={60} unit="px" />
            <Mini label="left" value={dims.pl} onChange={v => setD("pl", v)} min={0} max={60} unit="px" />
            <Mini label="right" value={dims.pr} onChange={v => setD("pr", v)} min={0} max={60} unit="px" />
            {hasMulti && (
              <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 10, paddingTop: 8, borderTop: `1px solid ${C.border}` }}>
                <span style={{ fontSize: 9, color: C.muted, fontFamily: C.mono, width: 40 }}>count</span>
                {[1, 2, 3, 4].map(n => (
                  <button key={n} onClick={() => setCnt(n)} style={{
                    width: 24, height: 24, borderRadius: 4, border: `1px solid ${C.border}`,
                    background: cnt === n ? C.accent : "transparent", color: cnt === n ? "#fff" : C.muted,
                    fontSize: 10, fontFamily: C.mono, cursor: "pointer", transition: "all 0.12s",
                  }}>{n}</button>
                ))}
              </div>
            )}
          </div>

          {/* Slots */}
          {slots.map(s => {
            const o = gs(s);
            const b = comp.budgets[s.name];
            const st = stats[s.name] || { chars: 0, fits: true, issues: [] };
            const isO = openSlot === s.name;
            return (
              <div key={s.name} style={{ background: C.s1, border: `1px solid ${isO ? C.accent + "50" : C.border}`, borderRadius: 8, padding: 12, transition: "border-color 0.15s" }}>
                <div onClick={() => setOS(isO ? null : s.name)} style={{ cursor: "pointer", display: "flex", alignItems: "center", gap: 5 }}>
                  <span style={{ fontSize: 10, fontWeight: 700, color: C.accent, fontFamily: C.mono, flex: 1 }}>{s.name}</span>
                  <Badge color={o.variant === "button" ? "#818cf8" : o.variant === "badge" ? C.warning : o.variant === "link" ? C.success : C.muted}>{o.variant || "text"}</Badge>
                  <Badge color={o.sizing === "flex" ? C.accent : C.muted}>{o.sizing}</Badge>
                  {b && <span style={{ fontSize: 11, fontWeight: 600, fontFamily: C.mono }}>
                    <span style={{ color: st.fits ? C.accent : C.error }}>{st.chars}</span>
                    <span style={{ color: C.muted }}>/</span>
                    <span style={{ color: C.muted }}>{b.maxChars}</span>
                  </span>}
                  <span style={{ fontSize: 9, color: C.muted, transform: isO ? "rotate(180deg)" : "none", transition: "transform 0.12s" }}>▾</span>
                </div>

                {isO && (
                  <div style={{ display: "flex", flexDirection: "column", gap: 3, marginTop: 8 }}>
                    <div style={{ fontSize: 8, color: C.accent2, fontFamily: C.mono, textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 2 }}>Typography</div>
                    <Sel label="font" value={o.font || "Inter"} onChange={v => setSP(s.name, "font", v)} options={FONTS} />
                    <Mini label="size" value={o.fs} onChange={v => setSP(s.name, "fs", v)} min={8} max={72} unit="px" />
                    <Mini label="line-h" value={o.lh} onChange={v => setSP(s.name, "lh", v)} min={0.9} max={2.4} step={0.05} />
                    <Mini label="weight" value={o.fw} onChange={v => setSP(s.name, "fw", v)} min={100} max={900} step={100} />

                    <div style={{ fontSize: 8, color: C.accent2, fontFamily: C.mono, textTransform: "uppercase", letterSpacing: "0.06em", marginTop: 8, marginBottom: 2 }}>Variant & Alignment</div>
                    <Sel label="variant" value={o.variant || "text"} onChange={v => setSP(s.name, "variant", v)} options={VARIANTS} />
                    <Sel label="align-x" value={o.alignX || "start"} onChange={v => setSP(s.name, "alignX", v)} options={ALIGN_X} />
                    <Sel label="align-y" value={o.alignY || "start"} onChange={v => setSP(s.name, "alignY", v)} options={ALIGN_Y} />
                    <Sel label="icon" value={o.prefixIcon || "(none)"} onChange={v => setSP(s.name, "prefixIcon", v === "(none)" ? null : v)} options={["(none)", ...ICON_NAMES]} />

                    <div style={{ fontSize: 8, color: C.accent2, fontFamily: C.mono, textTransform: "uppercase", letterSpacing: "0.06em", marginTop: 8, marginBottom: 2 }}>Sizing</div>
                    <Sel label="mode" value={o.sizing} onChange={v => setSP(s.name, "sizing", v)} options={["fixed", "flex", "hug"]} />
                    {o.sizing === "fixed" && <Mini label="lines" value={o.fixedLines || 1} onChange={v => setSP(s.name, "fixedLines", v)} min={1} max={8} />}
                    {o.sizing === "flex" && <>
                      <Mini label="min-ln" value={o.minLines || 1} onChange={v => setSP(s.name, "minLines", v)} min={1} max={10} />
                      <Mini label="max-ln" value={o.maxLines || 20} onChange={v => setSP(s.name, "maxLines", v)} min={1} max={40} />
                    </>}

                    <div style={{ fontSize: 8, color: C.accent2, fontFamily: C.mono, textTransform: "uppercase", letterSpacing: "0.06em", marginTop: 8, marginBottom: 2 }}>Slot Padding</div>
                    <Mini label="pad-y" value={o.padY || 0} onChange={v => setSP(s.name, "padY", v)} min={0} max={28} unit="px" />
                    <Mini label="pad-x" value={o.padX || 0} onChange={v => setSP(s.name, "padX", v)} min={0} max={28} unit="px" />
                    {preset.layout === "horizontal" && <Mini label="w-frac" value={o.wFrac || 1} onChange={v => setSP(s.name, "wFrac", v)} min={0.25} max={6} step={0.25} unit="×" />}

                    {b && (
                      <div style={{ marginTop: 6, padding: "4px 6px", background: C.bg, borderRadius: 4, fontSize: 11, fontFamily: C.mono, color: C.muted, lineHeight: 1.6 }}>
                        <span style={{ color: st.chars > b.maxChars ? C.error : C.success }}>{st.chars}</span><span style={{ color: C.muted }}>/{b.maxChars}ch</span>
                        {" · "}<span style={{ color: (st.lines || 0) > b.maxLines ? C.error : C.success }}>{st.lines || 0}</span><span style={{ color: C.muted }}>/{b.maxLines}ln</span>
                        {" · "}{b.cpl}cpl
                      </div>
                    )}
                    {st.issues?.length > 0 && st.issues.slice(0, 2).map((iss, j) => (
                      <div key={j} style={{ fontSize: 8, fontFamily: C.mono, color: C.warning, marginTop: 2 }}>⚠ {iss.cat}: "{iss.text}"</div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}

          {/* Reservation Controls */}
          {reservations.map(r => {
            const o = gr(r);
            const isO = openSlot === `res_${r.name}`;
            const isVert = preset.layout === "vertical";
            const sizeLabel = isVert ? "height" : "width";
            const sizeVal = isVert ? (o.h || o.size || 40) : (o.w || o.size || 40);
            const sizeProp = isVert ? "h" : "w";
            return (
              <div key={`res_${r.name}`} style={{ background: C.s1, border: `1px solid ${isO ? C.warning + "50" : C.border}`, borderRadius: 8, padding: 12, transition: "border-color 0.15s" }}>
                <div onClick={() => setOS(isO ? null : `res_${r.name}`)} style={{ cursor: "pointer", display: "flex", alignItems: "center", gap: 5 }}>
                  {o.icon && <LucideIcon name={o.icon} size={12} color={o.color || C.accent} />}
                  {!o.icon && o.type === "image" && <Image size={12} color={C.muted} />}
                  <span style={{ fontSize: 10, fontWeight: 700, color: C.warning, fontFamily: C.mono, flex: 1 }}>{r.name}</span>
                  <Badge color={C.warning}>{o.type === "image" ? "image" : o.shape || "icon"}</Badge>
                  <span style={{ fontSize: 8, fontFamily: C.mono, color: C.muted }}>{sizeVal}px</span>
                  <span style={{ fontSize: 9, color: C.muted, transform: isO ? "rotate(180deg)" : "none", transition: "transform 0.12s" }}>▾</span>
                </div>

                {isO && (
                  <div style={{ display: "flex", flexDirection: "column", gap: 3, marginTop: 8 }}>
                    {o.type !== "image" && (
                      <>
                        <div style={{ fontSize: 8, color: C.warning, fontFamily: C.mono, textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 2 }}>Icon</div>
                        <Sel label="icon" value={o.icon || "(none)"} onChange={v => setRP(r.name, "icon", v === "(none)" ? null : v)} options={["(none)", ...ICON_NAMES]} w={40} />
                        <Sel label="shape" value={o.shape || "rounded"} onChange={v => setRP(r.name, "shape", v)} options={["rounded", "circle", "square", "none"]} w={40} />
                      </>
                    )}

                    <div style={{ fontSize: 8, color: C.warning, fontFamily: C.mono, textTransform: "uppercase", letterSpacing: "0.06em", marginTop: 6, marginBottom: 2 }}>Size</div>
                    <Mini label="size" value={sizeVal} onChange={v => { setRP(r.name, "size", v); setRP(r.name, "w", v); setRP(r.name, "h", v); }} min={8} max={200} unit="px" />
                    {o.type === "image" && (
                      <>
                        <Mini label={isVert ? "width" : "height"} value={isVert ? (o.w || 140) : (o.h || 80)} onChange={v => setRP(r.name, isVert ? "w" : "h", v)} min={20} max={400} unit="px" />
                        <Mini label="radius" value={o.radius || 8} onChange={v => setRP(r.name, "radius", v)} min={0} max={32} unit="px" />
                      </>
                    )}

                    <div style={{ fontSize: 8, color: C.warning, fontFamily: C.mono, textTransform: "uppercase", letterSpacing: "0.06em", marginTop: 6, marginBottom: 2 }}>Color</div>
                    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      <span style={{ fontSize: 9, color: C.muted, fontFamily: C.mono, width: 40, flexShrink: 0 }}>color</span>
                      <input type="color" value={o.color || "#818cf8"} onChange={e => setRP(r.name, "color", e.target.value)}
                        style={{ width: 28, height: 20, border: `1px solid ${C.border}`, borderRadius: 3, background: C.bg, cursor: "pointer", padding: 0 }} />
                      <span style={{ fontSize: 9, fontFamily: C.mono, color: C.muted }}>{o.color || "#818cf8"}</span>
                    </div>

                    {/* Impact readout */}
                    <div style={{ marginTop: 6, padding: "4px 6px", background: C.bg, borderRadius: 4, fontSize: 9, fontFamily: C.mono, color: C.muted, lineHeight: 1.6 }}>
                      reserves: {sizeVal}px {sizeLabel} · {o.type === "image" ? "image placeholder" : (o.icon || "no icon")} · {o.shape || "rounded"}
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          {/* Summary + Breakdown */}
          <div style={{ padding: "8px 12px", background: C.s1, border: `1px solid ${C.border}`, borderRadius: 8 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap", marginBottom: 6 }}>
              <Badge color={allFit ? C.success : C.error}>{allFit ? "ALL FIT" : "OVERFLOW"}</Badge>
              <Badge color={uI.c}>{uI.l}</Badge>
              <span style={{ fontSize: 8, fontFamily: C.mono, color: C.muted }}>{comp.innerW.toFixed(0)}×{comp.innerH.toFixed(0)} · {(comp.utilization * 100).toFixed(0)}%</span>
            </div>
            {/* Utilization bar */}
            <div style={{ position: "relative", height: 6, background: C.s3, borderRadius: 3, overflow: "hidden" }}>
              <div style={{ position: "absolute", height: "100%", borderRadius: 3, width: `${comp.utilization * 100}%`, background: uI.c, transition: "width 0.2s" }} />
              {(() => { const i = IDEAL_UTIL[sk] || { min: 0.6, max: 1 }; return <>
                <div style={{ position: "absolute", left: `${i.min * 100}%`, top: 0, bottom: 0, width: 1, background: C.muted + "40" }} />
                <div style={{ position: "absolute", left: `${i.max * 100}%`, top: 0, bottom: 0, width: 1, background: C.muted + "40" }} />
              </>; })()}
            </div>

            {/* Per-element height breakdown */}
            {(() => {
              const innerH = comp.innerH;
              if (innerH <= 0) return null;
              const gapCount = Math.max(0, preset.children.length - 1);
              const totalGap = gapCount * dims.gap;

              // Build breakdown items
              const items = [];
              const SLOT_COLORS = [C.accent, C.accent2, "#34d399", "#f59e0b", "#f87171", "#ec4899", "#06b6d4"];
              const RES_COLOR = C.warning + "90";
              const GAP_COLOR = C.muted + "30";

              let slotIdx = 0;
              preset.children.forEach(child => {
                if (child.type === "reservation" || child.type === "image") {
                  const o = gr(child);
                  const h = o.h || o.size || 0;
                  items.push({ name: child.name, type: "res", h, color: RES_COLOR });
                } else if (child.type === "slot") {
                  const b = comp.budgets[child.name];
                  const h = b ? b.heightPx : 0;
                  items.push({ name: child.name, type: "slot", h, color: SLOT_COLORS[slotIdx % SLOT_COLORS.length] });
                  slotIdx++;
                }
              });

              if (totalGap > 0) {
                items.push({ name: "gaps", type: "gap", h: totalGap, color: GAP_COLOR });
              }

              const totalConsumed = items.reduce((a, it) => a + it.h, 0);
              const whitespace = Math.max(0, innerH - totalConsumed);

              // Find biggest slot for "fix this" hint
              const biggest = items.filter(it => it.type === "slot").sort((a, b) => b.h - a.h)[0];
              const isOverpacked = uI.s === "cramped";

              return (
                <div style={{ marginTop: 8 }}>
                  <div style={{ fontSize: 8, fontWeight: 700, color: C.muted, fontFamily: C.mono, textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 4 }}>Height Breakdown</div>

                  {/* Stacked bar */}
                  <div style={{ display: "flex", height: 10, borderRadius: 3, overflow: "hidden", background: C.s3, marginBottom: 6 }}>
                    {items.map((it, i) => {
                      const pct = (it.h / innerH) * 100;
                      if (pct < 0.5) return null;
                      return (
                        <div key={i} title={`${it.name}: ${Math.round(it.h)}px (${pct.toFixed(0)}%)`}
                          style={{
                            width: `${pct}%`, height: "100%", background: it.color,
                            borderRight: i < items.length - 1 ? `1px solid ${C.bg}` : "none",
                            transition: "width 0.2s",
                          }} />
                      );
                    })}
                    {whitespace > 0 && (
                      <div title={`whitespace: ${Math.round(whitespace)}px (${((whitespace / innerH) * 100).toFixed(0)}%)`}
                        style={{ width: `${(whitespace / innerH) * 100}%`, height: "100%", background: "transparent" }} />
                    )}
                  </div>

                  {/* Per-item list */}
                  {items.map((it, i) => {
                    const pct = (it.h / innerH) * 100;
                    const isBiggest = isOverpacked && biggest && it.name === biggest.name;
                    return (
                      <div key={i} style={{ display: "flex", alignItems: "center", gap: 6, padding: "1px 0" }}>
                        <div style={{ width: 6, height: 6, borderRadius: 1, background: it.color, flexShrink: 0 }} />
                        <span style={{ fontSize: 9, fontFamily: C.mono, color: isBiggest ? C.warning : C.muted, flex: 1 }}>
                          {it.name}
                        </span>
                        <span style={{ fontSize: 9, fontFamily: C.mono, color: isBiggest ? C.warning : C.muted }}>
                          {Math.round(it.h)}px
                        </span>
                        <span style={{ fontSize: 9, fontFamily: C.mono, color: isBiggest ? C.warning : C.muted, width: 32, textAlign: "right" }}>
                          {pct.toFixed(0)}%
                        </span>
                        {isBiggest && <span style={{ fontSize: 8, color: C.warning, fontFamily: C.mono }}>←fix</span>}
                      </div>
                    );
                  })}
                  {whitespace > 0 && (
                    <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "1px 0" }}>
                      <div style={{ width: 6, height: 6, borderRadius: 1, background: C.s3, flexShrink: 0, border: `1px dashed ${C.muted}40` }} />
                      <span style={{ fontSize: 9, fontFamily: C.mono, color: C.muted, flex: 1 }}>whitespace</span>
                      <span style={{ fontSize: 9, fontFamily: C.mono, color: C.muted }}>{Math.round(whitespace)}px</span>
                      <span style={{ fontSize: 9, fontFamily: C.mono, color: C.muted, width: 32, textAlign: "right" }}>{((whitespace / innerH) * 100).toFixed(0)}%</span>
                    </div>
                  )}

                  {/* Actionable hint */}
                  {isOverpacked && biggest && (
                    <div style={{ marginTop: 4, padding: "3px 6px", background: C.warning + "10", borderRadius: 3, fontSize: 9, fontFamily: C.mono, color: C.warning, lineHeight: 1.5 }}>
                      "{biggest.name}" uses {((biggest.h / innerH) * 100).toFixed(0)}% of height — reduce its font size, line count, or increase container height
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        </div>

        {/* RIGHT */}
        <div>
          <div style={{ display: "flex", gap: 3, marginBottom: 8 }}>
            {["preview", "prompt", "responsive", "json"].map(t => <Pill key={t} active={tab === t} onClick={() => { setTab(t); if (t === "responsive") setSR(true); }}>{t}</Pill>)}
          </div>

          {tab === "preview" && (
            <div>
              <div style={{ padding: 16, background: C.s1, borderRadius: 8, border: `1px solid ${C.border}`, marginBottom: 10, overflowX: "auto" }}>
                <div style={{ display: "flex", gap: 14, flexWrap: "wrap" }}>
                  {Array.from({ length: cnt }).map((_, ci) => (
                    <div key={ci} style={{
                      width: dims.w, height: dims.h,
                      paddingTop: dims.pt, paddingRight: dims.pr, paddingBottom: dims.pb, paddingLeft: dims.pl,
                      background: C.s2, border: `1px solid ${allFit ? C.border : C.error}40`,
                      borderRadius: 10, overflow: "hidden",
                      display: "flex", flexDirection: preset.layout === "vertical" ? "column" : "row",
                      gap: dims.gap,
                      alignItems: ALIGN_MAP[preset.alignItems] || "stretch",
                      justifyContent: JUSTIFY_MAP[preset.justifyContent] || "flex-start",
                      position: "relative", transition: "border-color 0.2s", flexShrink: 0,
                    }}>
                      {!allFit && <div style={{ position: "absolute", top: 6, right: 6, width: 5, height: 5, borderRadius: "50%", background: C.error, boxShadow: `0 0 4px ${C.error}` }} />}
                      {preset.children.map((child, j) => {
                        if (child.type === "reservation" || child.type === "image") {
                          return <ReservationRenderer key={j} child={gr(child)} layout={preset.layout} />;
                        }
                        const o = gs(child);
                        const t = texts[child.name] || "";
                        const st = stats[child.name];
                        const over = st && !st.fits;
                        return (
                          <div key={j} style={{
                            ...(o.sizing === "flex" ? { flex: 1 } : {}),
                            ...(o.sizing !== "flex" ? { flexShrink: 0 } : {}),
                            ...(preset.layout === "horizontal" ? { flex: o.wFrac || 1 } : {}),
                            overflow: "hidden", width: preset.alignItems === "center" && preset.layout === "vertical" ? "100%" : undefined,
                            display: "flex", flexDirection: "column",
                          }}>
                            <SlotRenderer text={t} slot={o} over={over} />
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>

              {/* Editors */}
              <div style={{ display: "grid", gridTemplateColumns: slots.length <= 2 ? "1fr" : `repeat(${Math.min(slots.length, 4)}, 1fr)`, gap: 8 }}>
                {slots.map(s => {
                  const o = gs(s); const b = comp.budgets[s.name]; if (!b) return null;
                  const t = texts[s.name] || "";
                  const st = stats[s.name] || { chars: 0, lines: 0, fits: true };
                  const isOver = !st.fits;
                  const pct = Math.min(100, (t.length / Math.max(1, b.maxChars)) * 100);
                  return (
                    <div key={s.name} style={{ background: C.s1, border: `1px solid ${isOver ? C.error + "60" : C.border}`, borderRadius: 7, padding: 8, transition: "border-color 0.15s" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 3 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                          {o.prefixIcon && <LucideIcon name={o.prefixIcon} size={10} color={C.accent} />}
                          <span style={{ fontSize: 9, fontWeight: 700, color: C.accent, fontFamily: C.mono }}>{s.name}</span>
                          <Badge color={o.variant === "button" ? "#818cf8" : o.variant === "badge" ? C.warning : C.muted}>{o.variant || "text"}</Badge>
                        </div>
                        <span style={{ fontSize: 12, fontWeight: 600, fontFamily: C.mono }}>
                          <span style={{ color: isOver ? C.error : C.accent }}>{t.length}</span>
                          <span style={{ color: C.muted }}>/</span>
                          <span style={{ color: C.muted }}>{b.maxChars}</span>
                        </span>
                      </div>
                      {b.maxLines > 1 ? (
                        <textarea value={t} onChange={e => setT(s.name, e.target.value)}
                          placeholder={`${b.maxChars}ch · ${b.maxLines}ln`} rows={Math.min(b.maxLines, 3)}
                          style={{ width: "100%", fontSize: 11, fontFamily: C.sans, background: C.bg, border: `1px solid ${isOver ? C.error : C.border}`, borderRadius: 3, padding: "4px 6px", color: C.text, resize: "vertical", lineHeight: 1.4 }} />
                      ) : (
                        <input value={t} onChange={e => setT(s.name, e.target.value)}
                          placeholder={`${b.maxChars}ch`}
                          style={{ width: "100%", fontSize: 11, fontFamily: C.sans, background: C.bg, border: `1px solid ${isOver ? C.error : C.border}`, borderRadius: 3, padding: "4px 6px", color: C.text }} />
                      )}
                      <div style={{ height: 2, background: C.border, borderRadius: 1, marginTop: 2, overflow: "hidden" }}>
                        <div style={{ height: "100%", borderRadius: 1, width: `${pct}%`, background: isOver ? C.error : pct > 85 ? C.warning : C.accent, transition: "width 0.12s" }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === "prompt" && (
            <div style={{ background: C.s1, border: `1px solid ${C.border}`, borderRadius: 8, padding: 14 }}>
              <pre style={{ fontSize: 13, fontFamily: C.mono, color: C.text, lineHeight: 1.6, whiteSpace: "pre-wrap", margin: 0 }}>
{[
  `## Hard Constraints — ${preset.label} (${preset.desc})`,
  `Layout: ${preset.layout} | Align: ${preset.alignItems}/${preset.justifyContent} | Inner: ${comp.innerW.toFixed(0)}×${comp.innerH.toFixed(0)}px`,
  ...(cnt > 1 ? [`Count: ${cnt} parallel surfaces`] : []),
  "", "### Slot Budgets",
  ...slots.map(s => {
    const o = gs(s); const b = comp.budgets[s.name]; if (!b) return "";
    const t = resp?.tightest[s.name];
    const ch = t ? t.maxChars : b.maxChars, ln = t ? t.maxLines : b.maxLines, cp = t ? t.cpl : b.cpl;
    return [
      `- ${s.name.toUpperCase()}: max ${ch} chars, ${Math.max(1, Math.floor(ch / 6))} words, ${ln} lines (${cp} cpl) [${o.sizing}/${o.variant || "text"}]`,
      `  ${o.font || "Inter"} ${o.fs}px/${o.lh} w${o.fw} | align: ${o.alignX || "start"}/${o.alignY || "start"}${o.prefixIcon ? ` | icon: ${o.prefixIcon}` : ""}`,
      ...(t && t.maxChars < b.maxChars ? [`  ⚠ Mobile: ${t.maxChars}ch (${b.maxChars - t.maxChars} fewer)`] : []),
    ].join("\n");
  }).filter(Boolean),
  "", "## Writing Rules",
  "1. Front-load value — first 2 words must carry meaning",
  "2. No filler, hedges, or inflated adjectives",
  "3. Replace adjectives with evidence",
  "4. Active voice only",
  "5. CTA/button slots = action verb + immediate value",
  "6. CHARACTER COUNTS ARE HARD LIMITS — overflow breaks layout",
  "7. Badge variant = uppercase, max 2-3 words",
  "8. Price variant = number + unit only, no prose",
  ...(resp ? ["9. Write to TIGHTEST budget — if it fits mobile, it fits everywhere"] : []),
].join("\n")}
              </pre>
            </div>
          )}

          {tab === "responsive" && (
            <div style={{ background: C.s1, border: `1px solid ${C.border}`, borderRadius: 8, padding: 14 }}>
              {!resp && (
                <div style={{ textAlign: "center", padding: 20 }}>
                  <div style={{ fontSize: 11, color: C.muted, marginBottom: 8 }}>Responsive mode is off</div>
                  <button onClick={() => setSR(true)} style={{
                    padding: "6px 14px", borderRadius: 5, border: `1px solid ${C.accent}`, background: C.accent + "1a",
                    color: C.accent, fontSize: 11, fontFamily: C.mono, cursor: "pointer",
                  }}>Enable responsive</button>
                </div>
              )}
              {resp && (
                <div>
                  <div style={{ fontSize: 11, fontWeight: 700, color: C.accent, fontFamily: C.mono, textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 10 }}>Budget per Breakpoint</div>
                  <div style={{ display: "grid", gridTemplateColumns: `repeat(${resp.bps.length}, 1fr)`, gap: 8 }}>
                    {resp.bps.map(bp => (
                      <div key={bp.bp} style={{ background: C.bg, borderRadius: 6, padding: 10, border: `1px solid ${C.border}` }}>
                        <div style={{ fontSize: 13, fontFamily: C.mono, color: C.text, fontWeight: 700, marginBottom: 6 }}>
                          {bp.bp} <span style={{ fontWeight: 400, color: C.muted }}>{bp.vpW}px</span>
                        </div>
                        <div style={{ fontSize: 11, fontFamily: C.mono, color: C.muted, marginBottom: 6 }}>
                          surface: {bp.sW}px · inner: {bp.innerW.toFixed(0)}×{bp.innerH.toFixed(0)}
                        </div>
                        {Object.entries(bp.budgets).map(([name, b]) => {
                          const tight = resp.tightest[name];
                          const isTightest = tight && b.maxChars === tight.maxChars;
                          return (
                            <div key={name} style={{ fontSize: 12, fontFamily: C.mono, color: isTightest ? C.warning : C.muted, padding: "2px 0" }}>
                              <span style={{ fontWeight: 600 }}>{name}</span>: {b.maxChars}ch · {b.maxLines}ln · {b.cpl}cpl
                              {isTightest && <span style={{ color: C.warning }}> ← tightest</span>}
                            </div>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                  <div style={{ marginTop: 10, padding: 8, background: C.warning + "10", border: `1px solid ${C.warning}30`, borderRadius: 6 }}>
                    <div style={{ fontSize: 11, fontFamily: C.mono, color: C.warning, fontWeight: 700, marginBottom: 4 }}>WRITE TO TIGHTEST</div>
                    <div style={{ fontSize: 12, fontFamily: C.mono, color: C.muted, marginBottom: 4 }}>
                      If it fits the tightest breakpoint, it fits everywhere.
                    </div>
                    {Object.entries(resp.tightest).map(([name, t]) => {
                      const desktop = resp.bps.find(b => b.bp === "desktop")?.budgets[name];
                      const delta = desktop ? desktop.maxChars - t.maxChars : 0;
                      return (
                        <div key={name} style={{ fontSize: 12, fontFamily: C.mono, color: C.text, padding: "2px 0" }}>
                          {name}: <span style={{ color: C.warning }}>{t.maxChars}ch · {t.maxLines}ln</span>
                          {delta > 0 && <span style={{ color: C.muted }}> ({delta} fewer than desktop)</span>}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === "json" && (
            <div style={{ background: C.s1, border: `1px solid ${C.border}`, borderRadius: 8, padding: 14 }}>
              <pre style={{ fontSize: 13, fontFamily: C.mono, color: C.text, lineHeight: 1.5, whiteSpace: "pre-wrap", margin: 0 }}>
{JSON.stringify({
  surface: sk, version: 3, layout: preset.layout, count: cnt,
  surface_alignment: { alignItems: preset.alignItems, justifyContent: preset.justifyContent },
  container: dims,
  inner: { width: +comp.innerW.toFixed(1), height: +comp.innerH.toFixed(1) },
  utilization: { value: +(comp.utilization * 100).toFixed(1), status: uI.s, label: uI.l },
  slots: Object.fromEntries(slots.map(s => {
    const o = gs(s); const b = comp.budgets[s.name]; const t = resp?.tightest[s.name];
    return b ? [s.name, {
      budget: { max_chars: b.maxChars, max_words: b.maxWords, max_lines: b.maxLines, cpl: b.cpl },
      ...(t ? { responsive_tightest: t } : {}),
      sizing: o.sizing, variant: o.variant || "text",
      alignment: { x: o.alignX || "start", y: o.alignY || "start" },
      ...(o.prefixIcon ? { prefix_icon: o.prefixIcon } : {}),
      typography: { font: o.font || "Inter", size_px: o.fs, line_height: o.lh, weight: o.fw },
      padding: { y: o.padY || 0, x: o.padX || 0 },
    }] : null;
  }).filter(Boolean)),
  reservations: reservations.map(r => { const o = gr(r); return {
    name: o.name, type: o.type,
    ...(o.icon ? { icon: o.icon } : {}),
    ...(o.shape ? { shape: o.shape } : {}),
    ...(o.color ? { color: o.color } : {}),
    size: o.h || o.w || o.size,
    ...(o.type === "image" ? { width: o.w, height: o.h, radius: o.radius || 8 } : {}),
  }; }),
}, null, 2)}
              </pre>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
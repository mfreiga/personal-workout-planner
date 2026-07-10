import React, { useState, useEffect } from "react";
import { supabase } from "./lib/supabase.js";
import { exerciseImages } from "./exerciseImages.js";

/* ------------------------------------------------------------------ *
 * COMEBACK PLAN — an interactive, swappable training tracker
 * Built around supersets. Every "slot" is locked to a muscle role;
 * you swap the exercise inside it, so coverage never drifts.
 * ------------------------------------------------------------------ */

const STORAGE_KEY = "comeback-plan-v1";

// Swap menus — keyed by muscle role. Swapping only ever offers
// exercises that train the same role, so muscle groups stay covered.
const MENUS = {
  quad: ["Leg Press", "Hack Squat", "Leg Extension", "Machine Squat", "Pendulum Squat"],
  ham: ["Seated Leg Curl", "Lying Leg Curl", "Standing Leg Curl"],
  glute: ["Hip Thrust", "Glute Kickback (cable)", "Glute Machine"],
  calf: ["Standing Calf Raise", "Seated Calf Raise", "Leg Press Calf Raise"],
  adductor: ["Adductor Machine", "Abductor Machine"],
  hPush: ["Machine Chest Press", "Incline Machine Press", "DB Bench Press", "Cable Chest Press", "Push-ups"],
  row: ["Seated Cable Row", "Chest-Supported Row", "Machine Row", "DB Row"],
  vPull: ["Lat Pulldown", "Neutral-Grip Pulldown", "Assisted Pull-up", "Straight-Arm Pulldown"],
  shoulder: ["Machine Shoulder Press", "DB Shoulder Press", "Landmine Press"],
  delt: ["Face Pull", "Lateral Raise", "Cable Lateral Raise", "Rear Delt Fly"],
  biceps: ["DB Curl", "EZ-Bar Curl", "Cable Curl", "Hammer Curl"],
  triceps: ["Rope Pushdown", "Overhead Rope Extension", "Assisted Dips", "Cable Kickback"],
  core: ["Cable Crunch", "Hanging Knee Raise", "Hanging Leg Raise", "Plank", "Pallof Press", "Ab Wheel"],
};

const LABELS = {
  quad: "Quads", ham: "Hamstrings", glute: "Glutes", calf: "Calves", adductor: "Adductors",
  hPush: "Chest", row: "Back / Row", vPull: "Lats", shoulder: "Shoulders", delt: "Delts",
  biceps: "Biceps", triceps: "Triceps", core: "Core",
};

const s = (k, reps, def) => ({ k, reps, def }); // slot helper

const PHASES = {
  ease: {
    tab: "Ease-in",
    rounds: "2–3",
    note: "Full-body sessions to rebuild the movement patterns before you split things up. Run 3×/week, alternating A and B for 2–3 weeks.",
    days: [
      {
        key: "fba", name: "Full Body A", hasLegs: true,
        blocks: [
          [s("quad", "10–15", "Leg Press"), s("ham", "10–15", "Seated Leg Curl")],
          [s("hPush", "8–12", "Machine Chest Press"), s("row", "8–12", "Seated Cable Row")],
          [s("vPull", "8–12", "Lat Pulldown"), s("shoulder", "10–12", "Machine Shoulder Press")],
          [s("core", "12–15", "Cable Crunch"), s("core", "10–12 / side", "Pallof Press")],
        ],
      },
      {
        key: "fbb", name: "Full Body B", hasLegs: true,
        blocks: [
          [s("quad", "10–15", "Hack Squat"), s("ham", "10–15", "Lying Leg Curl")],
          [s("hPush", "8–12", "Incline Machine Press"), s("row", "8–12", "Chest-Supported Row")],
          [s("vPull", "8–12", "Neutral-Grip Pulldown"), s("delt", "12–15", "Face Pull")],
          [s("core", "10–15", "Hanging Knee Raise"), s("core", "30–45 s", "Plank")],
        ],
      },
    ],
  },
  build: {
    tab: "Build",
    rounds: "3",
    note: "Upper/lower rebalanced for the V-taper — 4 days. Two upper days (A is push-lean, B is width-focused), one leg-priority day, and a Legs + Delts & Back day that trades half a leg session for more shoulders and lats. Side delts land 3×/week and lats 3× to build the shape; legs still train twice.",
    days: [
      {
        key: "ua", name: "Upper A", hasLegs: false,
        blocks: [
          [s("hPush", "8–12", "Machine Chest Press"), s("row", "8–12", "Seated Cable Row")],
          [s("shoulder", "10–12", "Machine Shoulder Press"), s("vPull", "8–12", "Lat Pulldown")],
          [s("delt", "12–15", "Lateral Raise"), s("delt", "12–15", "Rear Delt Fly")],
          [s("biceps", "10–12", "DB Curl"), s("triceps", "10–12", "Rope Pushdown")],
        ],
      },
      {
        key: "lo", name: "Lower", hasLegs: true,
        blocks: [
          [s("quad", "10–15", "Leg Press"), s("ham", "10–15", "Lying Leg Curl")],
          [s("quad", "10–12", "Hack Squat"), s("ham", "12–15", "Seated Leg Curl")],
          [s("glute", "10–15", "Hip Thrust"), s("calf", "12–15", "Standing Calf Raise")],
          [s("core", "12–15", "Cable Crunch"), s("core", "10–12 / side", "Pallof Press")],
        ],
      },
      {
        key: "ub", name: "Upper B · Width", hasLegs: false,
        blocks: [
          [s("hPush", "8–12", "Incline Machine Press"), s("row", "8–12", "Chest-Supported Row")],
          [s("vPull", "8–12", "Assisted Pull-up"), s("delt", "12–15", "Lateral Raise")],
          [s("vPull", "12–15", "Straight-Arm Pulldown"), s("delt", "12–15", "Rear Delt Fly")],
          [s("biceps", "10–12", "EZ-Bar Curl"), s("triceps", "10–12", "Overhead Rope Extension")],
        ],
      },
      {
        key: "ld", name: "Legs + Delts & Back", hasLegs: true,
        blocks: [
          [s("quad", "10–15", "Leg Press"), s("ham", "10–15", "Seated Leg Curl")],
          [s("delt", "12–15", "Lateral Raise"), s("vPull", "8–12", "Lat Pulldown")],
          [s("vPull", "12–15", "Straight-Arm Pulldown"), s("delt", "12–15", "Rear Delt Fly")],
          [s("calf", "15–20", "Seated Calf Raise"), s("core", "10–15", "Hanging Leg Raise")],
        ],
      },
    ],
  },
};

const WARMUP = {
  shoulder: [
    "Band pull-aparts — 2 × 15",
    "Band external rotations — 2 × 15 / arm",
    "Scapular wall slides — 2 × 10",
    "1 light warm-up set of your first press & pull",
  ],
  general: ["3–5 min easy cardio — bike, row, or incline walk to raise your temperature."],
  hips: [
    "Bodyweight glute bridges — 2 × 15",
    "Leg swings — 10 / leg",
    "1 light warm-up set on your first leg machine",
  ],
};

const localDateKey = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const byDateDesc = (a, b) => new Date(b.logged_at) - new Date(a.logged_at);

// Monday 00:00 of the week containing d
const weekStartOf = (d) => {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  return x;
};

const CSS = `
@media (prefers-reduced-motion: no-preference){
  .cb-chev,.cb-check,.cb-tab,.cb-seg-btn{transition:all .18s ease;}
  .cb-check.on{animation:cbpop .2s ease;}
}
@keyframes cbpop{0%{transform:scale(.7)}60%{transform:scale(1.12)}100%{transform:scale(1)}}
:root{
  --ink:#17191F; --muted:#6E7480; --faint:#9AA0AB;
  --bg:#EEF0F2; --surface:#FFFFFF; --line:#E2E4E9;
  --red:#D82A38; --red-soft:#FBE7E9; --red-line:#F1C4C9;
  --green:#219163; --green-soft:#E4F3EC;
  --ink-soft:#F4F5F7;
}
.cb-root{ background:var(--bg); color:var(--ink); min-height:100vh;
  font-family:'Inter',system-ui,-apple-system,Segoe UI,Roboto,sans-serif;
  -webkit-font-smoothing:antialiased; padding:18px 14px 60px; }
.cb-wrap{ max-width:640px; margin:0 auto; }
.cb-disp{ font-family:'Barlow Condensed','Inter',sans-serif; text-transform:uppercase; }

/* Header */
.cb-title{ font-family:'Barlow Condensed',sans-serif; font-weight:700; font-size:38px;
  line-height:.95; letter-spacing:.01em; text-transform:uppercase; margin:2px 0 2px; }
.cb-title span{ color:var(--red); }
.cb-sub{ color:var(--muted); font-size:13px; font-weight:500; margin-bottom:16px; }

/* Phase segmented control */
.cb-seg{ display:inline-flex; background:var(--surface); border:1px solid var(--line);
  border-radius:12px; padding:4px; gap:4px; margin-bottom:14px; }
.cb-seg-btn{ border:0; background:transparent; cursor:pointer; padding:8px 16px;
  border-radius:9px; font-family:'Barlow Condensed',sans-serif; text-transform:uppercase;
  letter-spacing:.03em; font-size:15px; font-weight:600; color:var(--muted); }
.cb-seg-btn.on{ background:var(--ink); color:#fff; }

/* Day tabs */
.cb-tabs{ display:flex; gap:8px; overflow-x:auto; padding-bottom:6px; margin-bottom:8px;
  -webkit-overflow-scrolling:touch; scrollbar-width:none; }
.cb-tabs::-webkit-scrollbar{ display:none; }
.cb-tab{ flex:0 0 auto; border:1px solid var(--line); background:var(--surface);
  color:var(--ink); cursor:pointer; padding:9px 15px; border-radius:999px;
  font-family:'Barlow Condensed',sans-serif; text-transform:uppercase; letter-spacing:.03em;
  font-size:15px; font-weight:600; white-space:nowrap; }
.cb-tab.on{ background:var(--red); border-color:var(--red); color:#fff; }
.cb-note{ color:var(--muted); font-size:12.5px; line-height:1.5; margin:2px 2px 16px; }
.cb-howto{ background:var(--ink-soft); border:1px solid var(--line); border-radius:12px;
  padding:12px 14px; font-size:12.5px; line-height:1.55; color:var(--muted); margin-bottom:18px; }
.cb-howto-b{ color:var(--ink); font-weight:700; }

/* Cards */
.cb-card{ background:var(--surface); border:1px solid var(--line); border-radius:16px; }

/* Warm-up */
.cb-warm{ margin-bottom:16px; overflow:hidden; }
.cb-warmhead{ display:flex; align-items:center; gap:10px; width:100%; border:0;
  background:transparent; cursor:pointer; padding:15px 16px; text-align:left; }
.cb-warmhead .cb-h{ font-family:'Barlow Condensed',sans-serif; text-transform:uppercase;
  letter-spacing:.04em; font-weight:700; font-size:17px; color:var(--ink); }
.cb-shoulderchip{ font-size:11px; font-weight:700; color:var(--red); background:var(--red-soft);
  border:1px solid var(--red-line); padding:3px 9px; border-radius:999px; text-transform:uppercase;
  letter-spacing:.03em; }
.cb-chev{ margin-left:auto; color:var(--faint); font-size:13px; }
.cb-chev.open{ transform:rotate(180deg); }
.cb-warmbody{ padding:0 16px 16px; }
.cb-wgroup{ margin-top:8px; }
.cb-wlabel{ font-size:11px; font-weight:700; letter-spacing:.05em; text-transform:uppercase;
  color:var(--muted); margin:12px 0 6px; }
.cb-wlabel.key{ color:var(--red); }
.cb-witem{ display:flex; gap:9px; font-size:13.5px; color:var(--ink); padding:3px 0; line-height:1.45; }
.cb-wdot{ color:var(--red); flex:0 0 auto; }

/* Superset block — the signature grouping */
.cb-ss{ position:relative; background:var(--surface); border:1px solid var(--line);
  border-left:4px solid var(--red); border-radius:16px; margin-bottom:14px; padding:6px 4px; }
.cb-sslabel{ position:absolute; top:-9px; left:14px; background:var(--surface);
  color:var(--red); border:1px solid var(--red-line); border-radius:999px;
  font-family:'Barlow Condensed',sans-serif; font-weight:700; text-transform:uppercase;
  letter-spacing:.06em; font-size:12px; padding:1px 9px; }

/* Exercise row */
.cb-row{ padding:14px 12px 12px; }
.cb-row.done{ opacity:.55; }
.cb-rowtop{ display:flex; align-items:baseline; justify-content:space-between; gap:10px; margin-bottom:8px; }
.cb-eyebrow{ font-size:11px; font-weight:700; letter-spacing:.06em; text-transform:uppercase; color:var(--muted); }
.cb-reps{ flex:0 0 auto; font-family:'Barlow Condensed',sans-serif; font-weight:700;
  font-size:15px; letter-spacing:.02em; color:var(--red); background:var(--red-soft);
  border:1px solid var(--red-line); border-radius:8px; padding:2px 9px; white-space:nowrap; }
.cb-reps small{ font-size:10px; font-weight:600; color:var(--muted); margin-right:4px;
  font-family:'Inter',sans-serif; text-transform:uppercase; letter-spacing:.04em; }
.cb-rowmain{ display:flex; gap:10px; align-items:stretch; }
.cb-select{ flex:1 1 auto; min-height:46px; appearance:none; -webkit-appearance:none;
  background:var(--ink-soft); border:1px solid var(--line); border-radius:11px;
  padding:10px 38px 10px 13px; font-family:'Inter',sans-serif; font-size:15px; font-weight:600;
  color:var(--ink); cursor:pointer;
  background-image:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='14' height='14' viewBox='0 0 24 24' fill='none' stroke='%236E7480' stroke-width='3' stroke-linecap='round'><polyline points='6 9 12 15 18 9'/></svg>");
  background-repeat:no-repeat; background-position:right 13px center; }
.cb-check{ flex:0 0 auto; width:46px; border:1px solid var(--line); background:var(--surface);
  border-radius:11px; cursor:pointer; color:var(--faint); font-size:19px; font-weight:800;
  display:flex; align-items:center; justify-content:center; }
.cb-check.on{ background:var(--green); border-color:var(--green); color:#fff; }
.cb-divider{ display:flex; align-items:center; gap:8px; padding:2px 12px; }
.cb-divider .ln{ flex:1; height:1px; background:var(--line); }
.cb-divider .tx{ font-size:10px; font-weight:700; letter-spacing:.08em; text-transform:uppercase; color:var(--faint); }

/* Add exercise */
.cb-add{ margin-top:9px; }
.cb-addbtn{ border:0; background:transparent; color:var(--muted); cursor:pointer;
  font-size:12px; font-weight:600; padding:2px 0; }
.cb-addbtn:hover{ color:var(--ink); }
.cb-addbar{ display:flex; gap:8px; margin-top:8px; }
.cb-addbar input{ flex:1; min-height:42px; border:1px solid var(--line); border-radius:10px;
  padding:8px 12px; font-family:'Inter',sans-serif; font-size:14px; background:var(--surface); color:var(--ink); }
.cb-addbar button{ flex:0 0 auto; border:0; background:var(--ink); color:#fff; cursor:pointer;
  border-radius:10px; padding:0 16px; font-weight:600; font-size:14px; }

/* Footer */
.cb-foot{ margin-top:22px; }
.cb-reset{ width:100%; border:1px solid var(--line); background:var(--surface); color:var(--ink);
  cursor:pointer; border-radius:12px; padding:12px; font-weight:600; font-size:14px; margin-bottom:14px; }
.cb-opt{ padding:14px 16px; margin-bottom:14px; }
.cb-opt .cb-h{ font-family:'Barlow Condensed',sans-serif; text-transform:uppercase; letter-spacing:.04em;
  font-weight:700; font-size:15px; color:var(--ink); margin-bottom:4px; }
.cb-opt p{ margin:0; color:var(--muted); font-size:13px; line-height:1.5; }
.cb-fine{ color:var(--faint); font-size:11.5px; line-height:1.6; padding:0 4px; }

/* Training log */
.cb-log{ padding:14px 16px; margin-bottom:14px; }
.cb-loghead{ display:flex; align-items:center; justify-content:space-between; margin-bottom:10px; }
.cb-loghead .cb-h{ font-family:'Barlow Condensed',sans-serif; text-transform:uppercase;
  letter-spacing:.04em; font-weight:700; font-size:15px; color:var(--ink); }
.cb-logcount{ font-size:11px; font-weight:700; color:var(--green); background:var(--green-soft);
  border-radius:999px; padding:3px 9px; text-transform:uppercase; letter-spacing:.03em; }
.cb-logbtn{ width:100%; border:0; background:var(--ink); color:#fff; cursor:pointer;
  border-radius:11px; padding:12px; font-weight:600; font-size:14px; margin-bottom:10px; }
.cb-logempty{ margin:4px 0 0; color:var(--faint); font-size:12px; line-height:1.5; }
.cb-logitem{ display:flex; align-items:center; gap:10px; padding:9px 2px;
  border-top:1px solid var(--line); font-size:13px; }
.cb-logdate{ color:var(--muted); font-weight:600; flex:0 0 auto; }
.cb-logname{ font-weight:600; flex:1 1 auto; }
.cb-logmoves{ color:var(--faint); font-size:11.5px; flex:0 0 auto; }
.cb-logdel{ border:0; background:transparent; color:var(--faint); cursor:pointer;
  font-size:16px; padding:2px 6px; }
.cb-logdel:hover{ color:var(--red); }
.cb-logfine{ margin:8px 0 0; color:var(--faint); font-size:11.5px; line-height:1.5; }

/* Exercise photo peek */
.cb-peekbtn{ flex:0 0 auto; width:46px; border:1px solid var(--line); background:var(--surface);
  border-radius:11px; cursor:pointer; color:var(--muted);
  display:flex; align-items:center; justify-content:center; }
.cb-peekbtn.on{ background:var(--red-soft); border-color:var(--red-line); color:var(--red); }
.cb-peek{ display:flex; gap:8px; margin-top:9px; }
.cb-peek img{ width:calc(50% - 4px); border-radius:10px; border:1px solid var(--line); background:#fff; }

/* Next-day suggestion chip */
.cb-nextchip{ display:inline-block; margin-left:7px; background:var(--green); color:#fff;
  font-size:10px; letter-spacing:.05em; padding:1px 7px; border-radius:999px; vertical-align:1px; }

/* Collapsed finished superset */
.cb-ssdone{ display:flex; width:100%; align-items:center; gap:10px; text-align:left;
  background:var(--green-soft); border:1px solid var(--green); border-radius:16px;
  margin-bottom:14px; padding:13px 14px; cursor:pointer; font-family:'Inter',sans-serif; }
.cb-ssdone-check{ color:#fff; background:var(--green); width:22px; height:22px; border-radius:999px;
  display:flex; align-items:center; justify-content:center; font-size:13px; font-weight:800; flex:0 0 auto; }
.cb-ssdone-name{ flex:1 1 auto; font-size:13px; font-weight:600; color:var(--ink); line-height:1.35; }
.cb-ssdone-hint{ flex:0 0 auto; color:var(--muted); font-size:10.5px; text-transform:uppercase;
  letter-spacing:.05em; font-weight:700; }

/* Planner header */
.cb-planbtn{ display:flex; align-items:center; gap:7px; border:0; background:transparent;
  padding:0; cursor:pointer; }

/* Month calendar */
.cb-mcal{ margin:2px 0 12px; }
.cb-mhead{ display:flex; align-items:center; justify-content:space-between; margin-bottom:8px; }
.cb-marrow{ border:1px solid var(--line); background:var(--surface); color:var(--muted);
  cursor:pointer; border-radius:9px; width:36px; height:30px; font-size:15px; line-height:1; }
.cb-mtitle{ border:0; background:transparent; cursor:pointer; font-family:'Barlow Condensed',sans-serif;
  text-transform:uppercase; letter-spacing:.05em; font-weight:700; font-size:16px; color:var(--ink); }
.cb-mdays{ display:flex; gap:3px; margin-bottom:3px; }
.cb-mdays span{ flex:1 1 0; min-width:0; text-align:center; font-size:9px; font-weight:700;
  letter-spacing:.05em; color:var(--faint); text-transform:uppercase; }
.cb-mrow{ display:flex; gap:3px; margin-bottom:3px; }
.cb-mcell{ flex:1 1 0; min-width:0; height:36px; display:flex; align-items:center; justify-content:center;
  border:1px solid var(--line); background:var(--ink-soft); border-radius:9px; padding:0; cursor:pointer;
  font-family:'Inter',sans-serif; font-size:12px; font-weight:600; color:var(--ink); box-sizing:border-box; }
.cb-mcell.on{ background:var(--green); border-color:var(--green); color:#fff; }
.cb-mcell.future{ color:var(--faint); background:var(--surface); }
.cb-mcell.today{ box-shadow:inset 0 0 0 2px var(--red); }
.cb-mcell.blank{ visibility:hidden; }

/* Tracker page */
.cb-trackhead{ margin-bottom:12px; }
.cb-back{ border:1px solid var(--line); background:var(--surface); color:var(--ink);
  cursor:pointer; border-radius:999px; padding:8px 16px; font-weight:600; font-size:13px; }
.cb-tiles{ display:grid; grid-template-columns:1fr 1fr; gap:10px; margin:16px 0 14px; }
.cb-tile{ background:var(--surface); border:1px solid var(--line); border-radius:14px; padding:12px 14px; }
.cb-tile-v{ font-family:'Barlow Condensed',sans-serif; font-weight:700; font-size:30px;
  line-height:1; color:var(--ink); }
.cb-tile-v small{ font-size:15px; color:var(--muted); font-weight:600; margin-left:3px;
  font-family:'Barlow Condensed',sans-serif; }
.cb-tile-l{ margin-top:5px; font-size:10.5px; font-weight:700; letter-spacing:.05em;
  text-transform:uppercase; color:var(--muted); }
.cb-hmcard{ padding:14px 14px 12px; margin-bottom:14px; }
.cb-hmhead{ display:flex; align-items:center; gap:10px; margin-bottom:10px; }
.cb-hmhead .cb-h{ font-family:'Barlow Condensed',sans-serif; font-weight:700; font-size:17px;
  letter-spacing:.04em; color:var(--ink); }
.cb-yarrow{ border:1px solid var(--line); background:var(--surface); color:var(--muted);
  cursor:pointer; border-radius:9px; width:32px; height:28px; line-height:1; }
.cb-yarrow:disabled{ opacity:.35; cursor:default; }
.cb-hmcount{ margin-left:auto; font-size:11px; font-weight:700; color:var(--green);
  background:var(--green-soft); border-radius:999px; padding:3px 9px; text-transform:uppercase;
  letter-spacing:.03em; }
.cb-hmmonths{ display:flex; gap:2px; margin-bottom:3px; }
.cb-hmmonths span{ flex:1 1 0; min-width:0; font-size:8px; font-weight:700; color:var(--faint);
  text-transform:uppercase; white-space:nowrap; overflow:visible; }
.cb-hm{ display:flex; gap:2px; }
.cb-hmcol{ display:flex; flex-direction:column; gap:2px; flex:1 1 0; min-width:0; }
.cb-hmcell{ display:block; width:100%; aspect-ratio:1; border-radius:1.5px; background:var(--line); }
.cb-hmcell.on{ background:var(--green); }
.cb-hmcell.future{ background:var(--ink-soft); }
.cb-hmcell.out{ visibility:hidden; }

/* Manual add (workout / activity on any date) */
.cb-addform{ display:flex; flex-direction:column; gap:8px; margin:2px 0 12px; }
.cb-addrow{ display:flex; gap:8px; align-items:stretch; }
.cb-addrow input[type="date"], .cb-addrow input[type="text"]{ flex:1 1 auto; min-width:0;
  min-height:44px; border:1px solid var(--line); border-radius:10px; padding:8px 12px;
  font-family:'Inter',sans-serif; font-size:14px; background:var(--surface); color:var(--ink); }
.cb-typeseg{ display:flex; border:1px solid var(--line); border-radius:10px; overflow:hidden; }
.cb-typeseg button{ border:0; background:var(--surface); color:var(--muted); cursor:pointer;
  padding:0 13px; font-family:'Barlow Condensed',sans-serif; text-transform:uppercase;
  letter-spacing:.03em; font-size:14px; font-weight:600; }
.cb-typeseg button.on{ background:var(--ink); color:#fff; }
.cb-addgo{ flex:0 0 auto; border:0; background:var(--ink); color:#fff; cursor:pointer;
  border-radius:10px; padding:0 16px; font-weight:600; font-size:14px; }
.cb-addcancel{ flex:0 0 auto; border:1px solid var(--line); background:var(--surface);
  color:var(--muted); cursor:pointer; border-radius:10px; width:44px; font-size:16px; }

/* Focus visibility */
.cb-root button:focus-visible, .cb-root select:focus-visible, .cb-root input:focus-visible{
  outline:2px solid var(--red); outline-offset:2px; }
`;

function TrackerPage({ log, onBack }) {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const trained = new Set(log.map((e) => localDateKey(new Date(e.logged_at))));

  // ---- records & streaks ----
  const monthCount = log.filter((e) => {
    const d = new Date(e.logged_at);
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  }).length;

  const weekCounts = {};
  log.forEach((e) => {
    const k = localDateKey(weekStartOf(new Date(e.logged_at)));
    weekCounts[k] = (weekCounts[k] || 0) + 1;
  });
  const bestWeek = Object.values(weekCounts).reduce((m, c) => Math.max(m, c), 0);

  // current streak: consecutive weeks with >=1 session; an in-progress empty week doesn't break it
  let currentStreak = 0;
  {
    const ws = weekStartOf(now);
    if (!weekCounts[localDateKey(ws)]) ws.setDate(ws.getDate() - 7);
    while (weekCounts[localDateKey(ws)]) {
      currentStreak++;
      ws.setDate(ws.getDate() - 7);
    }
  }

  // longest streak of consecutive trained weeks, over the whole log
  const longestStreak = (() => {
    const keys = Object.keys(weekCounts).sort();
    let best = 0;
    let run = 0;
    let prev = null;
    keys.forEach((k) => {
      if (prev) {
        const next = new Date(prev + "T12:00:00");
        next.setDate(next.getDate() + 7);
        run = localDateKey(next) === k ? run + 1 : 1;
      } else {
        run = 1;
      }
      best = Math.max(best, run);
      prev = k;
    });
    return best;
  })();

  const monthCounts = {};
  log.forEach((e) => {
    const d = new Date(e.logged_at);
    const k = `${d.getFullYear()}-${d.getMonth()}`;
    monthCounts[k] = (monthCounts[k] || 0) + 1;
  });
  const busiest = Object.entries(monthCounts).sort((a, b) => b[1] - a[1])[0];
  const busiestLabel = busiest
    ? `${MONTHS_SHORT[+busiest[0].split("-")[1]]} ${busiest[0].split("-")[0]}`
    : "—";

  const tiles = [
    [log.length, "", "Total sessions"],
    [monthCount, "", "This month"],
    [currentStreak, "wk", "Current streak"],
    [longestStreak, "wk", "Longest streak"],
    [bestWeek, "", "Best week · sessions"],
    [busiest ? busiest[1] : 0, "", `Busiest · ${busiestLabel}`],
  ];

  // ---- yearly heatmap (Mon-first columns, like GitHub) ----
  const hmWeeks = (() => {
    const end = new Date(year, 11, 31);
    const cursor = weekStartOf(new Date(year, 0, 1));
    const weeks = [];
    while (cursor <= end) {
      const col = [];
      for (let i = 0; i < 7; i++) {
        const key = localDateKey(cursor);
        col.push({
          key,
          on: cursor.getFullYear() === year && trained.has(key),
          out: cursor.getFullYear() !== year,
          future: cursor > now,
        });
        cursor.setDate(cursor.getDate() + 1);
      }
      weeks.push(col);
    }
    return weeks;
  })();
  const hmMonths = hmWeeks.map((col, i) => {
    const [yy, mm] = col[6].key.split("-"); // label by the column's Sunday
    const prev = i > 0 ? +hmWeeks[i - 1][6].key.split("-")[1] : 0;
    return +yy === year && +mm !== prev ? MONTHS_SHORT[+mm - 1] : "";
  });
  const yearCount = log.filter((e) => new Date(e.logged_at).getFullYear() === year).length;

  return (
    <div>
      <div className="cb-trackhead">
        <button className="cb-back" onClick={onBack}>
          ‹ Back
        </button>
      </div>
      <div className="cb-title">
        Comeback <span>Tracker</span>
      </div>
      <div className="cb-sub">your training, in numbers</div>

      <div className="cb-tiles">
        {tiles.map(([v, unit, label]) => (
          <div className="cb-tile" key={label}>
            <div className="cb-tile-v">
              {v}
              {unit && <small>{unit}</small>}
            </div>
            <div className="cb-tile-l">{label}</div>
          </div>
        ))}
      </div>

      <div className="cb-card cb-hmcard">
        <div className="cb-hmhead">
          <button className="cb-yarrow" onClick={() => setYear(year - 1)} aria-label="Previous year">
            ‹
          </button>
          <span className="cb-h">{year}</span>
          <button
            className="cb-yarrow"
            onClick={() => setYear(year + 1)}
            disabled={year >= now.getFullYear()}
            aria-label="Next year"
          >
            ›
          </button>
          <span className="cb-hmcount">
            {yearCount} session{yearCount === 1 ? "" : "s"}
          </span>
        </div>
        <div className="cb-hmmonths" aria-hidden="true">
          {hmMonths.map((m, i) => (
            <span key={i}>{m}</span>
          ))}
        </div>
        <div className="cb-hm" aria-label={"Training days in " + year}>
          {hmWeeks.map((col, wi) => (
            <div className="cb-hmcol" key={wi}>
              {col.map((c) => (
                <span
                  key={c.key}
                  title={c.key}
                  className={
                    "cb-hmcell" + (c.on ? " on" : "") + (c.out ? " out" : "") + (c.future ? " future" : "")
                  }
                />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [data, setData] = useState({
    phase: "ease",
    activeDay: "fba",
    selections: {},
    custom: {},
    checks: {},
  });
  const [loaded, setLoaded] = useState(false);
  const [warmOpen, setWarmOpen] = useState(true);
  const [addOpen, setAddOpen] = useState(null); // slotId currently adding
  const [addText, setAddText] = useState("");
  const [log, setLog] = useState([]);
  const [openDone, setOpenDone] = useState({}); // finished supersets manually re-expanded
  const [peek, setPeek] = useState(null); // slotId with exercise photos open
  const [view, setView] = useState(
    typeof window !== "undefined" && window.location.hash === "#tracker" ? "tracker" : "plan"
  );
  const [calCursor, setCalCursor] = useState(() => {
    const n = new Date();
    return { y: n.getFullYear(), m: n.getMonth() };
  });
  const [addLogOpen, setAddLogOpen] = useState(false);
  const [addDate, setAddDate] = useState(localDateKey(new Date()));
  const [addType, setAddType] = useState("workout");
  const [addWorkout, setAddWorkout] = useState("ease:fba");
  const [addActivity, setAddActivity] = useState("");

  // Load saved state (key may not exist yet — that just means a fresh start)
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const d = JSON.parse(raw);
        setData((prev) => ({ ...prev, ...d }));
      }
    } catch (e) {
      /* no saved plan yet */
    }
    setLoaded(true);
  }, []);

  // Hash-based navigation so the phone's back gesture leaves the tracker page
  useEffect(() => {
    const onHash = () => setView(window.location.hash === "#tracker" ? "tracker" : "plan");
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  const openTracker = () => (window.location.hash = "tracker");

  const persist = (next) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch (e) {
      /* storage unavailable — keeps working in-session */
    }
  };

  const update = (mut) =>
    setData((prev) => {
      const next = JSON.parse(JSON.stringify(prev));
      mut(next);
      persist(next);
      return next;
    });

  const phase = PHASES[data.phase];
  const day = phase.days.find((d) => d.key === data.activeDay) || phase.days[0];

  const optionsFor = (k, def) => {
    const base = MENUS[k] || [];
    const cust = data.custom[k] || [];
    const all = [...base, ...cust];
    if (!all.includes(def)) all.unshift(def);
    return Array.from(new Set(all));
  };

  const slotId = (bi, ri) => `${day.key}.${bi}.${ri}`;
  const currentExercise = (bi, ri, def) => data.selections[slotId(bi, ri)] ?? def;

  const setPhase = (p) =>
    update((n) => {
      n.phase = p;
      n.activeDay = PHASES[p].days[0].key;
    });

  const setDay = (k) => update((n) => (n.activeDay = k));

  const chooseExercise = (id, val) => update((n) => (n.selections[id] = val));

  const toggleCheck = (id) =>
    update((n) => {
      if (n.checks[id]) delete n.checks[id];
      else n.checks[id] = true;
    });

  const resetChecks = () =>
    update((n) => {
      Object.keys(n.checks).forEach((id) => {
        if (id.startsWith(day.key + ".")) delete n.checks[id];
      });
    });

  const addExercise = (k, id) => {
    const name = addText.trim();
    if (!name) return;
    update((n) => {
      if (!n.custom[k]) n.custom[k] = [];
      if (!n.custom[k].includes(name) && !(MENUS[k] || []).includes(name)) {
        n.custom[k].push(name);
      }
      n.selections[id] = name; // jump to the new exercise
    });
    setAddText("");
    setAddOpen(null);
  };

  // ---- Training log: Supabase when configured, this-device fallback otherwise ----
  const LOG_KEY = "comeback-log-v1";

  useEffect(() => {
    (async () => {
      if (supabase) {
        const { data: rows, error } = await supabase
          .from("workouts")
          .select("*")
          .order("logged_at", { ascending: false })
          .limit(1000);
        if (!error && rows) {
          setLog(rows);
          return;
        }
      }
      try {
        setLog(JSON.parse(localStorage.getItem(LOG_KEY) || "[]"));
      } catch (e) {
        setLog([]);
      }
    })();
  }, []);

  const logSession = async () => {
    const done = [];
    day.blocks.forEach((block, bi) =>
      block.forEach((slot, ri) => {
        if (data.checks[slotId(bi, ri)]) done.push(currentExercise(bi, ri, slot.def));
      })
    );
    const entry = {
      logged_at: new Date().toISOString(),
      phase: data.phase,
      day_key: day.key,
      day_name: day.name,
      exercises: done,
    };
    if (supabase) {
      const { data: row, error } = await supabase.from("workouts").insert(entry).select().single();
      if (!error && row) {
        setLog((l) => [row, ...l]);
        return;
      }
    }
    const local = [{ ...entry, id: crypto.randomUUID() }, ...log];
    setLog(local);
    localStorage.setItem(LOG_KEY, JSON.stringify(local));
  };

  const deleteLogEntry = async (id) => {
    if (supabase) await supabase.from("workouts").delete().eq("id", id);
    const next = log.filter((e) => e.id !== id);
    setLog(next);
    // always mirror to local storage — it's the fallback whenever Supabase
    // is unreachable (or its table missing), so it must not keep stale rows
    localStorage.setItem(LOG_KEY, JSON.stringify(next));
  };

  const fmtLogDate = (iso) =>
    new Date(iso).toLocaleDateString("en-GB", { weekday: "short", day: "2-digit", month: "short" });

  const weekCount = (() => {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    start.setDate(start.getDate() - ((start.getDay() + 6) % 7)); // back to Monday
    return log.filter((e) => new Date(e.logged_at) >= start).length;
  })();

  // Month calendar: Mon-first weeks for the month under calCursor
  const monthGrid = (() => {
    const trained = new Set(log.map((e) => localDateKey(new Date(e.logged_at))));
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const { y, m } = calCursor;
    const end = new Date(y, m + 1, 0); // last day of the month
    const cursor = weekStartOf(new Date(y, m, 1));
    const weeks = [];
    do {
      const row = [];
      for (let i = 0; i < 7; i++) {
        row.push({
          key: localDateKey(cursor),
          dayNum: cursor.getDate(),
          inMonth: cursor.getMonth() === m,
          trained: trained.has(localDateKey(cursor)),
          today: cursor.getTime() === today.getTime(),
          future: cursor > today,
        });
        cursor.setDate(cursor.getDate() + 1);
      }
      weeks.push(row);
    } while (cursor <= end);
    return weeks;
  })();

  const monthLabel = new Date(calCursor.y, calCursor.m, 1).toLocaleDateString("en-GB", {
    month: "long",
    year: "numeric",
  });
  const shiftMonth = (delta) =>
    setCalCursor(({ y, m }) => {
      const d = new Date(y, m + delta, 1);
      return { y: d.getFullYear(), m: d.getMonth() };
    });

  // Suggest the next day in the rotation, based on the last logged workout
  // (activities and other-phase sessions are skipped)
  const nextDayKey = (() => {
    const last = log.find((e) => e.phase === data.phase);
    if (!last) return null;
    const idx = phase.days.findIndex((d) => d.key === last.day_key);
    if (idx === -1) return null;
    return phase.days[(idx + 1) % phase.days.length].key;
  })();

  // Manually add a workout or free-form activity on any date
  const addManualEntry = async () => {
    const isActivity = addType === "activity";
    const actName = addActivity.trim();
    if (isActivity && !actName) return;
    const [pk, dk] = addWorkout.split(":");
    const chosenDay = (PHASES[pk]?.days || []).find((d) => d.key === dk);
    if (!isActivity && !chosenDay) return;
    const entry = {
      logged_at: new Date(addDate + "T12:00:00").toISOString(),
      phase: isActivity ? "activity" : pk,
      day_key: isActivity ? "activity" : dk,
      day_name: isActivity ? actName : chosenDay.name,
      exercises: [],
    };
    if (supabase) {
      const { data: row, error } = await supabase.from("workouts").insert(entry).select().single();
      if (!error && row) {
        setLog((l) => [row, ...l].sort(byDateDesc));
        setAddLogOpen(false);
        setAddActivity("");
        return;
      }
    }
    const local = [{ ...entry, id: crypto.randomUUID() }, ...log].sort(byDateDesc);
    setLog(local);
    localStorage.setItem(LOG_KEY, JSON.stringify(local));
    setAddLogOpen(false);
    setAddActivity("");
  };

  if (!loaded) return null;

  return (
    <div className="cb-root">
      <style>{CSS}</style>

      <div className="cb-wrap">
        {view === "tracker" ? (
          <TrackerPage log={log} onBack={() => (window.location.hash = "")} />
        ) : (
          <>
        <div className="cb-title">
          Comeback <span>Plan</span>
        </div>
        <div className="cb-sub">Full gym · supersets · ~60 min a session</div>

        {/* Phase */}
        <div className="cb-seg" role="tablist" aria-label="Training phase">
          {Object.entries(PHASES).map(([key, p]) => (
            <button
              key={key}
              className={"cb-seg-btn" + (data.phase === key ? " on" : "")}
              aria-pressed={data.phase === key}
              onClick={() => setPhase(key)}
            >
              {p.tab}
            </button>
          ))}
        </div>

        {/* Day tabs */}
        <div className="cb-tabs">
          {phase.days.map((d) => (
            <button
              key={d.key}
              className={"cb-tab" + (d.key === day.key ? " on" : "")}
              onClick={() => setDay(d.key)}
            >
              {d.name}
              {d.key === nextDayKey && <span className="cb-nextchip">next</span>}
            </button>
          ))}
        </div>
        <div className="cb-note">{phase.note}</div>

        {/* Warm-up */}
        <div className="cb-card cb-warm">
          <button className="cb-warmhead" onClick={() => setWarmOpen((v) => !v)} aria-expanded={warmOpen}>
            <span className="cb-h">Warm-up</span>
            <span className="cb-shoulderchip">Shoulder first</span>
            <span className={"cb-chev" + (warmOpen ? " open" : "")}>▼</span>
          </button>
          {warmOpen && (
            <div className="cb-warmbody">
              <div className="cb-wgroup">
                <div className="cb-wlabel key">Shoulders — every session</div>
                {WARMUP.shoulder.map((w, i) => (
                  <div className="cb-witem" key={i}>
                    <span className="cb-wdot">▪</span>
                    <span>{w}</span>
                  </div>
                ))}
              </div>
              <div className="cb-wgroup">
                <div className="cb-wlabel">General</div>
                {WARMUP.general.map((w, i) => (
                  <div className="cb-witem" key={i}>
                    <span className="cb-wdot">▪</span>
                    <span>{w}</span>
                  </div>
                ))}
              </div>
              {day.hasLegs && (
                <div className="cb-wgroup">
                  <div className="cb-wlabel">Hips (leg day)</div>
                  {WARMUP.hips.map((w, i) => (
                    <div className="cb-witem" key={i}>
                      <span className="cb-wdot">▪</span>
                      <span>{w}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* How to run it */}
        <div className="cb-howto">
          <span className="cb-howto-b">How a superset works:</span> do the first move, then the
          second back-to-back — that's 1 round. Rest 60–90 s, then repeat. Aim for {phase.rounds}{" "}
          rounds per pair (≈ {phase.rounds} sets of each exercise), stopping each set 1–2 reps short
          of failure.
        </div>

        {/* Superset blocks */}
        {day.blocks.map((block, bi) => {
          const blockId = `${day.key}.${bi}`;
          const blockDone = block.every((slot, ri) => data.checks[slotId(bi, ri)]);
          if (blockDone && !openDone[blockId]) {
            return (
              <button
                key={bi}
                className="cb-ssdone"
                onClick={() => setOpenDone((o) => ({ ...o, [blockId]: true }))}
              >
                <span className="cb-ssdone-check">✓</span>
                <span className="cb-ssdone-name">
                  Superset {bi + 1} ·{" "}
                  {block.map((slot, ri) => currentExercise(bi, ri, slot.def)).join(" + ")}
                </span>
                <span className="cb-ssdone-hint">show</span>
              </button>
            );
          }
          return (
          <div className="cb-ss" key={bi}>
            <div className="cb-sslabel">
              Superset {bi + 1} · {phase.rounds} rounds
            </div>
            {block.map((slot, ri) => {
              const id = slotId(bi, ri);
              const val = currentExercise(bi, ri, slot.def);
              const done = !!data.checks[id];
              const isTime = /s$/.test(slot.reps.trim());
              const photos = exerciseImages(val);
              return (
                <React.Fragment key={ri}>
                  <div className={"cb-row" + (done ? " done" : "")}>
                    <div className="cb-rowtop">
                      <span className="cb-eyebrow">{LABELS[slot.k]}</span>
                      <span className="cb-reps">
                        <small>{isTime ? "hold" : "reps"}</small>
                        {slot.reps}
                      </span>
                    </div>
                    <div className="cb-rowmain">
                      <select
                        className="cb-select"
                        value={val}
                        onChange={(e) => chooseExercise(id, e.target.value)}
                        aria-label={LABELS[slot.k] + " exercise"}
                      >
                        {optionsFor(slot.k, slot.def).map((ex) => (
                          <option key={ex} value={ex}>
                            {ex}
                          </option>
                        ))}
                      </select>
                      {photos && (
                        <button
                          className={"cb-peekbtn" + (peek === id ? " on" : "")}
                          onClick={() => setPeek(peek === id ? null : id)}
                          aria-label={val + " photos"}
                          aria-expanded={peek === id}
                          title="How this exercise looks"
                        >
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <rect x="3" y="5" width="18" height="14" rx="2" />
                            <circle cx="9" cy="10" r="1.6" />
                            <path d="m21 15-4.2-4.2a1.5 1.5 0 0 0-2.1 0L7 19" />
                          </svg>
                        </button>
                      )}
                      <button
                        className={"cb-check" + (done ? " on" : "")}
                        onClick={() => toggleCheck(id)}
                        aria-label={done ? "Mark not done" : "Mark done"}
                        title={done ? "Done" : "Mark done"}
                      >
                        ✓
                      </button>
                    </div>
                    {peek === id && photos && (
                      <div className="cb-peek">
                        <img src={photos[0]} alt={val + " — start position"} />
                        <img src={photos[1]} alt={val + " — end position"} />
                      </div>
                    )}
                    <div className="cb-add">
                      {addOpen === id ? (
                        <div className="cb-addbar">
                          <input
                            autoFocus
                            value={addText}
                            placeholder={`Add a ${LABELS[slot.k].toLowerCase()} exercise…`}
                            onChange={(e) => setAddText(e.target.value)}
                            onKeyDown={(e) => e.key === "Enter" && addExercise(slot.k, id)}
                          />
                          <button onClick={() => addExercise(slot.k, id)}>Add</button>
                        </div>
                      ) : (
                        <button
                          className="cb-addbtn"
                          onClick={() => {
                            setAddOpen(id);
                            setAddText("");
                          }}
                        >
                          + add your own exercise
                        </button>
                      )}
                    </div>
                  </div>
                  {ri < block.length - 1 && (
                    <div className="cb-divider">
                      <span className="ln" />
                      <span className="tx">then, back-to-back</span>
                      <span className="ln" />
                    </div>
                  )}
                </React.Fragment>
              );
            })}
          </div>
          );
        })}

        {/* Footer */}
        <div className="cb-foot">
          <button className="cb-reset" onClick={resetChecks}>
            Reset today's checks
          </button>

          <div className="cb-card cb-log">
            <div className="cb-loghead">
              <button
                className="cb-planbtn"
                onClick={openTracker}
                title="Open tracker"
              >
                <span className="cb-h">Planner</span>
                <span className="cb-chev">›</span>
              </button>
              <span className="cb-logcount">{weekCount} this week</span>
            </div>
            <button className="cb-logbtn" onClick={logSession}>
              Log this session · {day.name}
            </button>
            <div className="cb-mcal">
              <div className="cb-mhead">
                <button className="cb-marrow" onClick={() => shiftMonth(-1)} aria-label="Previous month">
                  ‹
                </button>
                <button className="cb-mtitle" onClick={openTracker} title="Open tracker">
                  {monthLabel}
                </button>
                <button className="cb-marrow" onClick={() => shiftMonth(1)} aria-label="Next month">
                  ›
                </button>
              </div>
              <div className="cb-mdays" aria-hidden="true">
                {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
                  <span key={i}>{d}</span>
                ))}
              </div>
              {monthGrid.map((row, wi) => (
                <div className="cb-mrow" key={wi}>
                  {row.map((c) =>
                    c.inMonth ? (
                      <button
                        key={c.key}
                        title={c.key}
                        aria-label={"Add entry on " + c.key}
                        className={
                          "cb-mcell" +
                          (c.trained ? " on" : "") +
                          (c.today ? " today" : "") +
                          (c.future ? " future" : "")
                        }
                        onClick={() => {
                          setAddDate(c.key);
                          setAddLogOpen(true);
                        }}
                      >
                        {c.dayNum}
                      </button>
                    ) : (
                      <span className="cb-mcell blank" key={c.key} />
                    )
                  )}
                </div>
              ))}
            </div>
            {addLogOpen ? (
              <div className="cb-addform">
                <div className="cb-addrow">
                  <input
                    type="date"
                    value={addDate}
                    onChange={(e) => setAddDate(e.target.value)}
                    aria-label="Date"
                  />
                  <div className="cb-typeseg">
                    <button
                      className={addType === "workout" ? "on" : ""}
                      onClick={() => setAddType("workout")}
                    >
                      Workout
                    </button>
                    <button
                      className={addType === "activity" ? "on" : ""}
                      onClick={() => setAddType("activity")}
                    >
                      Activity
                    </button>
                  </div>
                </div>
                <div className="cb-addrow">
                  {addType === "workout" ? (
                    <select
                      className="cb-select"
                      value={addWorkout}
                      onChange={(e) => setAddWorkout(e.target.value)}
                      aria-label="Workout day"
                    >
                      {Object.entries(PHASES).map(([pk, p]) => (
                        <optgroup key={pk} label={p.tab}>
                          {p.days.map((d) => (
                            <option key={d.key} value={pk + ":" + d.key}>
                              {d.name}
                            </option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      autoFocus
                      value={addActivity}
                      placeholder="e.g. Bouldering, 5k run…"
                      onChange={(e) => setAddActivity(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && addManualEntry()}
                      aria-label="Activity name"
                    />
                  )}
                  <button className="cb-addgo" onClick={addManualEntry}>
                    Add
                  </button>
                  <button
                    className="cb-addcancel"
                    onClick={() => setAddLogOpen(false)}
                    aria-label="Cancel"
                  >
                    ×
                  </button>
                </div>
              </div>
            ) : (
              <button className="cb-addbtn" onClick={() => setAddLogOpen(true)}>
                + add a workout or activity (any date)
              </button>
            )}
            {log.length === 0 ? (
              <p className="cb-logempty">
                No sessions yet — hit the button when you finish a workout and it lands here.
              </p>
            ) : (
              log.map((e) => (
                <div className="cb-logitem" key={e.id}>
                  <span className="cb-logdate">{fmtLogDate(e.logged_at)}</span>
                  <span className="cb-logname">{e.day_name}</span>
                  <span className="cb-logmoves">
                    {e.phase === "activity"
                      ? "activity"
                      : (e.exercises || []).length
                        ? (e.exercises || []).length + " moves"
                        : "workout"}
                  </span>
                  <button
                    className="cb-logdel"
                    onClick={() => deleteLogEntry(e.id)}
                    aria-label="Delete log entry"
                  >
                    ×
                  </button>
                </div>
              ))
            )}
            {!supabase && (
              <p className="cb-logfine">
                Saved on this device only for now — add your Supabase keys to sync across devices.
              </p>
            )}
          </div>

          <div className="cb-card cb-opt">
            <div className="cb-h">Optional finisher · 5–8 min</div>
            <p>
              If you've got time and want extra conditioning, close with bike or incline-walk
              intervals. Short on time? Skip it — the supersets already carry the session.
            </p>
          </div>

          <div className="cb-fine">
            Swap any exercise from its dropdown, or add your own — swaps stay within the same muscle
            role, so nothing gets dropped. Your picks save automatically. Progress by adding weight
            (or a rep) when you hit the top of a rep range, and once 3 rounds feels easy, add a 4th
            on your main lifts. General info to get you moving — ease back in, keep the shoulder
            honest, and stop anything that causes sharp pain.
          </div>
        </div>
          </>
        )}
      </div>
    </div>
  );
}

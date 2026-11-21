/* ------------------------------------------------------------------ *
 * THE WORKOUT PLAN — everything personal about this app lives here.
 * To make a copy of the app for someone else, this is the only file
 * that needs to change (plus their own .env for Supabase).
 * ------------------------------------------------------------------ */

// App branding: title renders as APP.name[0] + accented APP.name[1]
export const APP = {
  name: ["Workout", "Planner"],
  sub: "Full gym · supersets · ~60 min a session",
  trackerName: ["Workout", "Tracker"],
  trackerSub: "your training, in numbers",
};

// Swap menus — keyed by muscle role. Swapping only ever offers
// exercises that train the same role, so muscle groups stay covered.
export const MENUS = {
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

export const LABELS = {
  quad: "Quads", ham: "Hamstrings", glute: "Glutes", calf: "Calves", adductor: "Adductors",
  hPush: "Chest", row: "Back / Row", vPull: "Lats", shoulder: "Shoulders", delt: "Delts",
  biceps: "Biceps", triceps: "Triceps", core: "Core",
};

const s = (k, reps, def) => ({ k, reps, def }); // slot helper

export const PHASES = {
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

export const WARMUP = {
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

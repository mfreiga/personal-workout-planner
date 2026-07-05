// Exercise photos from free-exercise-db (public domain):
// https://github.com/yuhonas/free-exercise-db
const BASE = "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/";

// App exercise name -> db image folder (each has two photos: start + end position)
const FOLDERS = {
  "Leg Press": "Leg_Press",
  "Hack Squat": "Hack_Squat",
  "Leg Extension": "Leg_Extensions",
  "Machine Squat": "Smith_Machine_Squat",
  "Seated Leg Curl": "Seated_Leg_Curl",
  "Lying Leg Curl": "Lying_Leg_Curls",
  "Standing Leg Curl": "Standing_Leg_Curl",
  "Hip Thrust": "Barbell_Hip_Thrust",
  "Glute Kickback (cable)": "One-Legged_Cable_Kickback",
  "Glute Machine": "Glute_Kickback",
  "Standing Calf Raise": "Standing_Calf_Raises",
  "Seated Calf Raise": "Seated_Calf_Raise",
  "Leg Press Calf Raise": "Calf_Press_On_The_Leg_Press_Machine",
  "Adductor Machine": "Thigh_Adductor",
  "Abductor Machine": "Thigh_Abductor",
  "Machine Chest Press": "Leverage_Chest_Press",
  "Incline Machine Press": "Leverage_Incline_Chest_Press",
  "DB Bench Press": "Dumbbell_Bench_Press",
  "Cable Chest Press": "Cable_Chest_Press",
  "Push-ups": "Pushups",
  "Seated Cable Row": "Seated_Cable_Rows",
  "Chest-Supported Row": "Dumbbell_Incline_Row",
  "Machine Row": "Leverage_Iso_Row",
  "DB Row": "One-Arm_Dumbbell_Row",
  "Lat Pulldown": "Wide-Grip_Lat_Pulldown",
  "Neutral-Grip Pulldown": "Close-Grip_Front_Lat_Pulldown",
  "Assisted Pull-up": "Band_Assisted_Pull-Up",
  "Straight-Arm Pulldown": "Straight-Arm_Pulldown",
  "Machine Shoulder Press": "Machine_Shoulder_Military_Press",
  "DB Shoulder Press": "Dumbbell_Shoulder_Press",
  "Face Pull": "Face_Pull",
  "Lateral Raise": "Side_Lateral_Raise",
  "Cable Lateral Raise": "Standing_Low-Pulley_Deltoid_Raise",
  "Rear Delt Fly": "Reverse_Machine_Flyes",
  "DB Curl": "Dumbbell_Bicep_Curl",
  "EZ-Bar Curl": "EZ-Bar_Curl",
  "Cable Curl": "Standing_Biceps_Cable_Curl",
  "Hammer Curl": "Alternate_Hammer_Curl",
  "Rope Pushdown": "Triceps_Pushdown_-_Rope_Attachment",
  "Overhead Rope Extension": "Cable_Rope_Overhead_Triceps_Extension",
  "Assisted Dips": "Dips_-_Triceps_Version",
  "Cable Kickback": "Tricep_Dumbbell_Kickback",
  "Cable Crunch": "Cable_Crunch",
  "Hanging Knee Raise": "Hanging_Leg_Raise",
  "Hanging Leg Raise": "Hanging_Leg_Raise",
  "Plank": "Plank",
  "Pallof Press": "Pallof_Press",
  "Ab Wheel": "Ab_Roller",
};

// Returns [startUrl, endUrl] or null when we have no photos for this exercise
export const exerciseImages = (name) => {
  const folder = FOLDERS[name];
  return folder ? [BASE + folder + "/0.jpg", BASE + folder + "/1.jpg"] : null;
};

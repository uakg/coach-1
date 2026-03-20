const CARDIO_KEYWORDS = [
  "cardio", "kardio", "ausdauer", "herz",
  "fahrrad", "radfahren", "rad fahren", "stationäres radfahren",
  "laufen", "joggen", "rennen", "gehen", "walking",
  "crosstrainer", "ergometer", "ruderergometer",
  "schwimmen", "seilspringen", "stepper",
  "cycling", "running", "swimming",
];

// Body areas that always indicate cardio
const CARDIO_AREAS = ["kardio", "cardio", "ausdauer"];

/**
 * Checks if an exercise is cardio based on body area (primary) or exercise name (fallback).
 */
export function isCardioExercise(exerciseName: string, bodyArea?: string): boolean {
  // Body area is the most reliable signal (e.g. "Kardio" from GymBook)
  if (bodyArea) {
    const areaLower = bodyArea.toLowerCase();
    if (CARDIO_AREAS.some(k => areaLower.includes(k))) return true;
  }
  // Fallback: check exercise name
  const lower = exerciseName.toLowerCase();
  if (CARDIO_KEYWORDS.some(k => lower.includes(k))) return true;
  return false;
}

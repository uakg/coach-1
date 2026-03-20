export interface ParsedSet {
  date: string; // YYYY-MM-DD
  sessionName: string;
  time: string;
  exerciseName: string;
  bodyArea: string;
  primaryMuscles: string;
  secondaryMuscles: string;
  setType: string;
  reps: number | null;
  durationMinutes: number | null;
  weightKg: number | null;
  notes: string;
  skipped: boolean;
}

export interface ParsedSession {
  date: string;
  name: string;
  sets: ParsedSet[];
}

function decodeUtf16Le(buffer: ArrayBuffer): string {
  const decoder = new TextDecoder("utf-16le");
  let text = decoder.decode(buffer);
  // Remove BOM if present
  if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
  return text;
}

function tryDecodeUtf8(buffer: ArrayBuffer): string {
  const decoder = new TextDecoder("utf-8");
  return decoder.decode(buffer);
}

function parseDate(dateStr: string): string {
  // DD/MM/YYYY → YYYY-MM-DD
  const parts = dateStr.trim().split("/");
  if (parts.length === 3) {
    return `${parts[2]}-${parts[1].padStart(2, "0")}-${parts[0].padStart(2, "0")}`;
  }
  return dateStr;
}

function parseWeight(weightStr: string): number | null {
  if (!weightStr || weightStr.trim() === "") return null;
  // "25,00 kg" → 25.00
  const cleaned = weightStr.replace(/\s*kg\s*/i, "").replace(",", ".").trim();
  const n = parseFloat(cleaned);
  return isNaN(n) ? null : n;
}

function parseRepsOrDuration(str: string): { reps: number | null; durationMinutes: number | null } {
  if (!str || str.trim() === "") return { reps: null, durationMinutes: null };
  const trimmed = str.trim();

  if (trimmed.toLowerCase().includes("minuten") || trimmed.toLowerCase().includes("minute")) {
    const n = parseFloat(trimmed.replace(",", "."));
    return { reps: null, durationMinutes: isNaN(n) ? null : n };
  }

  if (trimmed.toLowerCase().includes("wiederholung")) {
    const n = parseInt(trimmed);
    return { reps: isNaN(n) ? null : n, durationMinutes: null };
  }

  // Fallback: try as number
  const n = parseInt(trimmed);
  return { reps: isNaN(n) ? null : n, durationMinutes: null };
}

function splitCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === "," && !inQuotes) {
      result.push(current);
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current);
  return result;
}

export function parseGymBookCsv(buffer: ArrayBuffer): ParsedSession[] {
  // Try UTF-16LE first, fallback to UTF-8
  let text: string;
  const bytes = new Uint8Array(buffer);
  if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xfe) {
    text = decodeUtf16Le(buffer);
  } else {
    text = tryDecodeUtf8(buffer);
  }

  const lines = text.split(/\r?\n/).filter((l) => l.trim() !== "");
  if (lines.length < 2) return [];

  // Skip header
  const dataLines = lines.slice(1);

  const sessionMap = new Map<string, ParsedSession>();

  for (const line of dataLines) {
    const cols = splitCsvLine(line);
    if (cols.length < 12) continue;

    const date = parseDate(cols[0]);
    const sessionName = cols[1].trim();
    const time = cols[2].trim();
    const exerciseName = cols[3].trim();
    const bodyArea = cols[4].trim();
    const primaryMuscles = cols[5].trim();
    const secondaryMuscles = cols[6].trim();
    const setType = cols[7].trim();
    const { reps, durationMinutes } = parseRepsOrDuration(cols[8]);
    const weightKg = parseWeight(cols[9]);
    const notes = cols[10]?.trim() || "";
    const skipped = cols[11]?.trim().toLowerCase() === "ja" || cols[11]?.trim() === "1" || cols[11]?.trim().toLowerCase() === "true";

    if (!exerciseName) continue;

    const key = `${date}__${sessionName}`;
    if (!sessionMap.has(key)) {
      sessionMap.set(key, { date, name: sessionName, sets: [] });
    }

    sessionMap.get(key)!.sets.push({
      date,
      sessionName,
      time,
      exerciseName,
      bodyArea,
      primaryMuscles,
      secondaryMuscles,
      setType,
      reps,
      durationMinutes,
      weightKg,
      notes,
      skipped,
    });
  }

  return Array.from(sessionMap.values()).sort((a, b) => b.date.localeCompare(a.date));
}

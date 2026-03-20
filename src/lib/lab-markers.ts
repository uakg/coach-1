export interface LabMarkerPreset {
  name: string;
  unit: string;
  referenceMin: number | null;
  referenceMax: number | null;
}

export const LAB_MARKERS: LabMarkerPreset[] = [
  { name: "Cholesterin gesamt", unit: "mg/dl", referenceMin: null, referenceMax: 200 },
  { name: "LDL", unit: "mg/dl", referenceMin: null, referenceMax: 155 },
  { name: "HDL", unit: "mg/dl", referenceMin: 40, referenceMax: null },
  { name: "Triglyceride", unit: "mg/dl", referenceMin: null, referenceMax: 150 },
  { name: "Lp(a)", unit: "nmol/l", referenceMin: null, referenceMax: 75 },
  { name: "ApoB", unit: "g/l", referenceMin: 0.66, referenceMax: 1.33 },
  { name: "CRP", unit: "mg/l", referenceMin: null, referenceMax: 5 },
  { name: "Harnsäure", unit: "mg/dl", referenceMin: null, referenceMax: 7.0 },
  { name: "Testosteron", unit: "ng/dl", referenceMin: 197, referenceMax: 670 },
  { name: "Holo-TC / B12", unit: "pmol/l", referenceMin: 35, referenceMax: null },
  { name: "Folsäure", unit: "µg/l", referenceMin: 3.9, referenceMax: null },
  { name: "Ferritin", unit: "µg/l", referenceMin: 30, referenceMax: 400 },
  { name: "Glucose nüchtern", unit: "mg/dl", referenceMin: 60, referenceMax: 100 },
  { name: "HbA1c", unit: "%", referenceMin: null, referenceMax: 5.7 },
  { name: "TSH", unit: "mU/l", referenceMin: 0.27, referenceMax: 4.2 },
  { name: "Vitamin D", unit: "ng/ml", referenceMin: 30, referenceMax: 60 },
  { name: "Kreatinin", unit: "mg/dl", referenceMin: 0.7, referenceMax: 1.2 },
  { name: "GOT/AST", unit: "U/l", referenceMin: null, referenceMax: 50 },
  { name: "GPT/ALT", unit: "U/l", referenceMin: null, referenceMax: 50 },
  { name: "GGT", unit: "U/l", referenceMin: null, referenceMax: 60 },
];

export function calcLabStatus(
  value: number,
  refMin: number | null,
  refMax: number | null
): "normal" | "low" | "high" | "critical" {
  if (refMin !== null && value < refMin) {
    return value < refMin * 0.7 ? "critical" : "low";
  }
  if (refMax !== null && value > refMax) {
    return value > refMax * 1.5 ? "critical" : "high";
  }
  return "normal";
}

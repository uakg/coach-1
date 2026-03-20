import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { Plus, Heart, TrendingDown, TrendingUp, Minus, Scale, Ruler, Activity, Calculator, Trash2 } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { DetailedExportButton } from "@/components/DetailedExportButton";

interface Measurement {
  id: string;
  date: string;
  weight_kg: number;
  body_fat_pct: number | null;
  waist_cm: number | null;
  chest_cm: number | null;
  hip_cm: number | null;
  neck_cm: number | null;
  upper_arm_left_cm: number | null;
  upper_arm_right_cm: number | null;
  thigh_left_cm: number | null;
  thigh_right_cm: number | null;
  calf_left_cm: number | null;
  calf_right_cm: number | null;
  notes: string | null;
}

function calcBMI(weightKg: number, heightCm: number): number {
  const m = heightCm / 100;
  return Math.round((weightKg / (m * m)) * 10) / 10;
}

function bmiCategory(bmi: number): { label: string; color: string } {
  if (bmi < 18.5) return { label: "Untergewicht", color: "text-warning" };
  if (bmi < 25) return { label: "Normalgewicht", color: "text-success" };
  if (bmi < 30) return { label: "Übergewicht", color: "text-warning" };
  return { label: "Adipositas", color: "text-destructive" };
}

function calcNavyBodyFat(waist: number, neck: number, heightCm: number): number {
  const bf = 495 / (1.0324 - 0.19077 * Math.log10(waist - neck) + 0.15456 * Math.log10(heightCm)) - 450;
  return Math.round(bf * 10) / 10;
}

function calcFFMI(weightKg: number, heightCm: number, bodyFatPct: number): number {
  const leanMass = weightKg * (1 - bodyFatPct / 100);
  const m = heightCm / 100;
  return Math.round((leanMass / (m * m)) * 10) / 10;
}

function calcWaistToHip(waist: number, hip: number): number {
  return Math.round((waist / hip) * 100) / 100;
}

function formatDate(d: string) {
  const [y, m, day] = d.split("-");
  return `${day}.${m}.${y}`;
}

export default function BodyData() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [measurements, setMeasurements] = useState<Measurement[]>([]);
  const [profile, setProfile] = useState<{ height_cm: number | null }>({ height_cm: null });
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    date: new Date().toISOString().split("T")[0],
    weight_kg: "",
    body_fat_pct: "",
    waist_cm: "",
    chest_cm: "",
    hip_cm: "",
    neck_cm: "",
    upper_arm_left_cm: "",
    upper_arm_right_cm: "",
    thigh_left_cm: "",
    thigh_right_cm: "",
    calf_left_cm: "",
    calf_right_cm: "",
    notes: "",
  });

  const fetchData = async () => {
    if (!user) return;
    const { data: m } = await supabase
      .from("body_measurements")
      .select("*")
      .eq("user_id", user.id)
      .order("date", { ascending: false });
    if (m) setMeasurements(m as Measurement[]);

    const { data: p } = await supabase.from("profiles").select("height_cm").eq("id", user.id).single();
    if (p) setProfile(p);
  };

  useEffect(() => { fetchData(); }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    const numVal = (v: string) => v ? parseFloat(v.replace(",", ".")) : null;

    const { error } = await supabase.from("body_measurements").insert({
      user_id: user.id,
      date: form.date,
      weight_kg: numVal(form.weight_kg)!,
      body_fat_pct: numVal(form.body_fat_pct),
      waist_cm: numVal(form.waist_cm),
      chest_cm: numVal(form.chest_cm),
      hip_cm: numVal(form.hip_cm),
      neck_cm: numVal(form.neck_cm),
      upper_arm_left_cm: numVal(form.upper_arm_left_cm),
      upper_arm_right_cm: numVal(form.upper_arm_right_cm),
      thigh_left_cm: numVal(form.thigh_left_cm),
      thigh_right_cm: numVal(form.thigh_right_cm),
      calf_left_cm: numVal(form.calf_left_cm),
      calf_right_cm: numVal(form.calf_right_cm),
      notes: form.notes || null,
    });

    if (error) {
      toast({ title: "Fehler", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Gespeichert" });
      setOpen(false);
      setForm({
        date: new Date().toISOString().split("T")[0],
        weight_kg: "", body_fat_pct: "", waist_cm: "", chest_cm: "", hip_cm: "", neck_cm: "",
        upper_arm_left_cm: "", upper_arm_right_cm: "", thigh_left_cm: "", thigh_right_cm: "",
        calf_left_cm: "", calf_right_cm: "", notes: "",
      });
      fetchData();
    }
  };

  const weightChart = measurements
    .slice()
    .reverse()
    .map((m) => ({ date: formatDate(m.date), weight: Number(m.weight_kg) }));

  const latest = measurements[0];
  const bmi = latest && profile.height_cm ? calcBMI(Number(latest.weight_kg), profile.height_cm) : null;
  const bmiCat = bmi ? bmiCategory(bmi) : null;

  const navyBf = latest && profile.height_cm && latest.waist_cm && latest.neck_cm
    ? calcNavyBodyFat(Number(latest.waist_cm), Number(latest.neck_cm), profile.height_cm)
    : null;

  const bodyFat = latest?.body_fat_pct ? Number(latest.body_fat_pct) : navyBf;
  const ffmi = latest && profile.height_cm && bodyFat
    ? calcFFMI(Number(latest.weight_kg), profile.height_cm, bodyFat)
    : null;

  const whr = latest && latest.waist_cm && latest.hip_cm
    ? calcWaistToHip(Number(latest.waist_cm), Number(latest.hip_cm))
    : null;

  const whrRisk = whr
    ? whr > 0.95 ? { label: "Erhöht", color: "text-destructive" }
    : whr > 0.85 ? { label: "Moderat", color: "text-warning" }
    : { label: "Niedrig", color: "text-success" }
    : null;

  const firstM = measurements.length > 0 ? measurements[measurements.length - 1] : null;
  const lastM = measurements.length > 0 ? measurements[0] : null;

  const delta = (field: keyof Measurement) => {
    if (!firstM || !lastM || firstM[field] == null || lastM[field] == null) return null;
    return Math.round((Number(lastM[field]) - Number(firstM[field])) * 10) / 10;
  };

  const formFields: { label: string; key: string; group: string }[] = [
    { label: "Gewicht (kg) *", key: "weight_kg", group: "main" },
    { label: "Körperfett (%)", key: "body_fat_pct", group: "main" },
    { label: "Bauchumfang (cm)", key: "waist_cm", group: "umfang" },
    { label: "Hüftumfang (cm)", key: "hip_cm", group: "umfang" },
    { label: "Brustumfang (cm)", key: "chest_cm", group: "umfang" },
    { label: "Nackenumfang (cm)", key: "neck_cm", group: "umfang" },
    { label: "Oberarm L (cm)", key: "upper_arm_left_cm", group: "arme" },
    { label: "Oberarm R (cm)", key: "upper_arm_right_cm", group: "arme" },
    { label: "Oberschenkel L (cm)", key: "thigh_left_cm", group: "beine" },
    { label: "Oberschenkel R (cm)", key: "thigh_right_cm", group: "beine" },
    { label: "Wade L (cm)", key: "calf_left_cm", group: "beine" },
    { label: "Wade R (cm)", key: "calf_right_cm", group: "beine" },
  ];

  const groups = [
    { id: "main", label: "Grundwerte" },
    { id: "umfang", label: "Rumpf" },
    { id: "arme", label: "Arme" },
    { id: "beine", label: "Beine" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-display font-bold tracking-tight">Körperdaten</h1>
        <div className="flex gap-2">
          <DetailedExportButton data={measurements} filename="body_measurements" type="body" />
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button size="sm"><Plus className="mr-2 h-4 w-4" /> Neuer Eintrag</Button>
            </DialogTrigger>
          <DialogContent className="max-h-[85vh] overflow-y-auto scrollbar-thin">
            <DialogHeader>
              <DialogTitle className="font-display">Neue Messung</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-1">
                <Label>Datum</Label>
                <Input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} required lang="de-DE" />
              </div>

              {groups.map((g) => (
                <div key={g.id} className="space-y-3">
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{g.label}</p>
                  <div className="grid grid-cols-2 gap-3">
                    {formFields.filter(f => f.group === g.id).map((f) => (
                      <div key={f.key} className={`space-y-1 ${f.key === "weight_kg" ? "col-span-2" : ""}`}>
                        <Label className="text-xs">{f.label}</Label>
                        <Input
                          type="text"
                          inputMode="decimal"
                          placeholder="—"
                          value={(form as any)[f.key]}
                          onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
                          required={f.key === "weight_kg"}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              ))}

              <div className="space-y-1">
                <Label className="text-xs">Notizen</Label>
                <Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="z.B. morgens nüchtern gemessen" />
              </div>

              {!profile.height_cm && (
                <p className="text-xs text-warning bg-warning/10 rounded-lg px-3 py-2">
                  💡 Trage deine Größe im Profil ein, damit BMI, FFMI und Körperfett (Navy) automatisch berechnet werden.
                </p>
              )}

              <Button type="submit" className="w-full">Speichern</Button>
            </form>
          </DialogContent>
        </Dialog>
        </div>
      </div>

      {measurements.length === 0 && (
        <div className="flex flex-col items-center justify-center py-16 gap-4">
          <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center">
            <Heart className="h-8 w-8 text-primary" />
          </div>
          <div className="text-center">
            <p className="font-display font-semibold">Noch keine Messungen</p>
            <p className="text-sm text-muted-foreground mt-1">Trage dein erstes Gewicht ein.</p>
          </div>
          <Button onClick={() => setOpen(true)}>
            <Plus className="mr-2 h-4 w-4" /> Neue Messung
          </Button>
        </div>
      )}

      {/* Calculated Metrics */}
      {measurements.length > 0 && (
        <div className="grid grid-cols-2 gap-3">
          {bmi && (
            <Card className="border-border/50 bg-card/80">
              <CardContent className="pt-4 pb-3 px-4">
                <div className="flex items-center gap-2 mb-1">
                  <div className="h-7 w-7 rounded-md bg-primary/10 flex items-center justify-center">
                    <Scale className="h-3.5 w-3.5 text-primary" />
                  </div>
                  <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium">BMI</p>
                </div>
                <p className="text-2xl font-display font-bold">{bmi}</p>
                {bmiCat && <p className={`text-xs font-medium ${bmiCat.color}`}>{bmiCat.label}</p>}
              </CardContent>
            </Card>
          )}

          {bodyFat && (
            <Card className="border-border/50 bg-card/80">
              <CardContent className="pt-4 pb-3 px-4">
                <div className="flex items-center gap-2 mb-1">
                  <div className="h-7 w-7 rounded-md bg-primary/10 flex items-center justify-center">
                    <Activity className="h-3.5 w-3.5 text-primary" />
                  </div>
                  <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium">Körperfett</p>
                </div>
                <p className="text-2xl font-display font-bold">{bodyFat}%</p>
                <p className="text-xs text-muted-foreground">{latest?.body_fat_pct ? "Manuell" : "Navy-Methode"}</p>
              </CardContent>
            </Card>
          )}

          {ffmi && (
            <Card className="border-border/50 bg-card/80">
              <CardContent className="pt-4 pb-3 px-4">
                <div className="flex items-center gap-2 mb-1">
                  <div className="h-7 w-7 rounded-md bg-primary/10 flex items-center justify-center">
                    <Calculator className="h-3.5 w-3.5 text-primary" />
                  </div>
                  <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium">FFMI</p>
                </div>
                <p className="text-2xl font-display font-bold">{ffmi}</p>
                <p className="text-xs text-muted-foreground">
                  {ffmi < 18 ? "Unterdurchschnittlich" : ffmi < 20 ? "Durchschnittlich" : ffmi < 22 ? "Überdurchschnittlich" : ffmi < 25 ? "Fortgeschritten" : "Elite"}
                </p>
              </CardContent>
            </Card>
          )}

          {whr && (
            <Card className="border-border/50 bg-card/80">
              <CardContent className="pt-4 pb-3 px-4">
                <div className="flex items-center gap-2 mb-1">
                  <div className="h-7 w-7 rounded-md bg-primary/10 flex items-center justify-center">
                    <Ruler className="h-3.5 w-3.5 text-primary" />
                  </div>
                  <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium">Taille-Hüfte</p>
                </div>
                <p className="text-2xl font-display font-bold">{whr}</p>
                {whrRisk && <p className={`text-xs font-medium ${whrRisk.color}`}>Risiko: {whrRisk.label}</p>}
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* Weight Chart */}
      {weightChart.length > 1 && (
        <Card className="border-border/50">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-display">Gewichtsverlauf</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={weightChart}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} />
                <YAxis domain={["auto", "auto"]} tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} width={40} />
                <Tooltip
                  contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px", fontSize: "12px" }}
                  labelStyle={{ color: "hsl(var(--foreground))" }}
                />
                <Line type="monotone" dataKey="weight" stroke="hsl(var(--primary))" strokeWidth={2} dot={{ r: 3, fill: "hsl(var(--primary))" }} activeDot={{ r: 5 }} name="Gewicht (kg)" />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* Delta Card */}
      {lastM && firstM && measurements.length > 1 && (
        <Card className="border-border/50">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base font-display">Veränderung</CardTitle>
              <span className="text-[10px] text-muted-foreground">{formatDate(firstM.date)} → {formatDate(lastM.date)}</span>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-x-6 gap-y-2">
              {[
                { label: "Gewicht", key: "weight_kg" as keyof Measurement, unit: "kg" },
                { label: "Bauchumfang", key: "waist_cm" as keyof Measurement, unit: "cm" },
                { label: "Brustumfang", key: "chest_cm" as keyof Measurement, unit: "cm" },
                { label: "Hüftumfang", key: "hip_cm" as keyof Measurement, unit: "cm" },
                { label: "Oberarm L", key: "upper_arm_left_cm" as keyof Measurement, unit: "cm" },
                { label: "Oberarm R", key: "upper_arm_right_cm" as keyof Measurement, unit: "cm" },
                { label: "Oberschenkel L", key: "thigh_left_cm" as keyof Measurement, unit: "cm" },
                { label: "Oberschenkel R", key: "thigh_right_cm" as keyof Measurement, unit: "cm" },
              ].map((d) => {
                const v = delta(d.key);
                if (v === null) return null;
                return (
                  <div key={d.key} className="flex items-center justify-between py-1.5 border-b border-border/30 last:border-0">
                    <span className="text-xs text-muted-foreground">{d.label}</span>
                    <span className={`text-sm font-medium flex items-center gap-1 ${
                      d.key === "waist_cm" || d.key === "hip_cm"
                        ? (v > 0 ? "text-warning" : v < 0 ? "text-success" : "text-muted-foreground")
                        : (v > 0 ? "text-success" : v < 0 ? "text-warning" : "text-muted-foreground")
                    }`}>
                      {v > 0 ? <TrendingUp className="h-3 w-3" /> : v < 0 ? <TrendingDown className="h-3 w-3" /> : <Minus className="h-3 w-3" />}
                      {v > 0 ? "+" : ""}{v} {d.unit}
                    </span>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* All Measurements */}
      {measurements.length > 0 && (
        <Card className="border-border/50">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-display">Alle Messungen</CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto scrollbar-thin">
             <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-2 pr-3 text-muted-foreground font-medium">Datum</th>
                  <th className="text-right py-2 px-2 text-muted-foreground font-medium">Gewicht</th>
                  <th className="text-right py-2 px-2 text-muted-foreground font-medium">KFA</th>
                  <th className="text-right py-2 px-2 text-muted-foreground font-medium">Bauch</th>
                  <th className="text-right py-2 px-2 text-muted-foreground font-medium">BMI</th>
                  <th className="w-8"></th>
                </tr>
              </thead>
              <tbody>
                {measurements.map((m) => {
                  const rowBmi = profile.height_cm ? calcBMI(Number(m.weight_kg), profile.height_cm) : null;
                  return (
                    <tr key={m.id} className="border-b border-border/30 hover:bg-accent/20 transition-colors">
                      <td className="py-2.5 pr-3 font-medium">{formatDate(m.date)}</td>
                      <td className="text-right py-2.5 px-2">{m.weight_kg} kg</td>
                      <td className="text-right py-2.5 px-2">{m.body_fat_pct ? `${m.body_fat_pct}%` : "—"}</td>
                      <td className="text-right py-2.5 px-2">{m.waist_cm ? `${m.waist_cm} cm` : "—"}</td>
                      <td className="text-right py-2.5 px-2">{rowBmi ?? "—"}</td>
                      <td className="py-2.5">
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <button className="text-muted-foreground hover:text-destructive transition-colors p-1">
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Messung löschen?</AlertDialogTitle>
                              <AlertDialogDescription>
                                Messung vom {formatDate(m.date)} ({m.weight_kg} kg) wird unwiderruflich gelöscht.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Abbrechen</AlertDialogCancel>
                              <AlertDialogAction
                                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                onClick={async () => {
                                  const { error } = await supabase.from("body_measurements").delete().eq("id", m.id).eq("user_id", user!.id);
                                  if (error) toast({ title: "Fehler", description: error.message, variant: "destructive" });
                                  else { toast({ title: "Gelöscht" }); fetchData(); }
                                }}
                              >
                                Löschen
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

import { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { isCardioExercise } from "@/lib/cardio-utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Dumbbell, Weight, Trophy, Timer, Zap, TrendingUp, ChevronDown, ChevronUp, Trash2 } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, RadarChart, PolarGrid, PolarAngleAxis, Radar, PolarRadiusAxis } from "recharts";


interface ExerciseGroup {
  name: string;
  bodyArea: string;
  primaryMuscles: string;
  sets: { setType: string; reps: number | null; weightKg: number | null; skipped: boolean; durationMinutes: number | null }[];
  volume: number;
  maxWeight: number;
  isCardio: boolean;
  totalDuration: number;
}

const COLORS = [
  "hsl(var(--primary))",
  "hsl(var(--chart-3))",
  "hsl(var(--chart-4))",
  "hsl(var(--chart-5))",
  "hsl(var(--chart-2))",
  "hsl(38 70% 60%)",
];

function formatDate(d: string) {
  const [y, m, day] = d.split("-");
  const months = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
  return `${parseInt(day)}. ${months[parseInt(m) - 1]} ${y}`;
}

function ExerciseCard({ ex, index, globalMax }: { ex: ExerciseGroup; index: number; globalMax: number }) {
  const [expanded, setExpanded] = useState(false);
  const color = COLORS[index % COLORS.length];
  const intensityPct = globalMax > 0 ? (ex.maxWeight / globalMax) * 100 : 0;

  return (
    <Card className="border-border/50 overflow-hidden">
      <button className="w-full text-left" onClick={() => setExpanded(!expanded)}>
        <CardContent className="py-3 px-4">
          <div className="flex items-center gap-3">
            {/* Color accent + number */}
            <div
              className="h-10 w-10 rounded-lg flex items-center justify-center text-sm font-bold flex-shrink-0"
              style={{ backgroundColor: `${color}20`, color }}
            >
              {index + 1}
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-medium text-sm truncate">{ex.name}</p>
              <div className="flex items-center gap-2 mt-0.5">
                <Badge variant="secondary" className="text-[9px] px-1.5 py-0 h-4 font-normal">{ex.bodyArea}</Badge>
                <span className="text-[10px] text-muted-foreground">{ex.sets.length} {ex.sets.length === 1 ? "Satz" : "Sätze"}</span>
              </div>
            </div>
            <div className="text-right flex-shrink-0">
              {ex.isCardio ? (
                <>
                  <p className="text-sm font-bold tabular-nums" style={{ color }}>{ex.totalDuration} Min</p>
                </>
              ) : (
                <>
                  <p className="text-sm font-bold tabular-nums" style={{ color }}>{Math.round(ex.volume).toLocaleString("de-DE")} kg</p>
                  {ex.maxWeight > 0 && (
                    <p className="text-[10px] text-muted-foreground">Max {ex.maxWeight} kg</p>
                  )}
                </>
              )}
            </div>
            {expanded ? <ChevronUp className="h-4 w-4 text-muted-foreground flex-shrink-0" /> : <ChevronDown className="h-4 w-4 text-muted-foreground flex-shrink-0" />}
          </div>

          {/* Intensity bar */}
          <div className="mt-2 h-1.5 rounded-full bg-accent/30 overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{ width: `${intensityPct}%`, backgroundColor: color }}
            />
          </div>
        </CardContent>
      </button>

      {expanded && (
        <div className="px-4 pb-3">
        <div className="bg-accent/20 rounded-lg overflow-hidden divide-y divide-border/20">
            {ex.isCardio ? (
              <>
                <div className="grid grid-cols-[2rem_1fr_5rem] gap-1 px-3 py-1.5 text-[9px] text-muted-foreground uppercase tracking-wider font-medium">
                  <span>#</span>
                  <span>Typ</span>
                  <span className="text-right">Dauer</span>
                </div>
                {ex.sets.map((s, i) => (
                  <div key={i} className={`grid grid-cols-[2rem_1fr_5rem] gap-1 px-3 py-2 text-xs items-center ${s.skipped ? "opacity-40 line-through" : ""}`}>
                    <span className="text-muted-foreground font-mono text-[10px]">{i + 1}</span>
                    <span className="text-muted-foreground">{s.setType}</span>
                    <span className="text-right font-medium tabular-nums">
                      {s.durationMinutes !== null ? `${s.durationMinutes} Min` : "—"}
                    </span>
                  </div>
                ))}
              </>
            ) : (
              <>
                <div className="grid grid-cols-[2rem_1fr_4rem_4.5rem] gap-1 px-3 py-1.5 text-[9px] text-muted-foreground uppercase tracking-wider font-medium">
                  <span>#</span>
                  <span>Typ</span>
                  <span className="text-right">Wdh</span>
                  <span className="text-right">Gewicht</span>
                </div>
                {ex.sets.map((s, i) => (
                  <div key={i} className={`grid grid-cols-[2rem_1fr_4rem_4.5rem] gap-1 px-3 py-2 text-xs items-center ${s.skipped ? "opacity-40 line-through" : ""}`}>
                    <span className="text-muted-foreground font-mono text-[10px]">{i + 1}</span>
                    <span className="text-muted-foreground">{s.setType}</span>
                    <span className="text-right tabular-nums">
                      {s.reps !== null ? s.reps : ""}
                      {s.durationMinutes !== null ? `${s.durationMinutes}m` : ""}
                    </span>
                    <span className="text-right font-medium tabular-nums">
                      {s.weightKg !== null ? `${s.weightKg} kg` : "—"}
                    </span>
                  </div>
                ))}
              </>
            )}
          </div>
        </div>
      )}
    </Card>
  );
}

export default function TrainingDetail() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [session, setSession] = useState<{ date: string; name: string; notes: string | null } | null>(null);
  const [exercises, setExercises] = useState<ExerciseGroup[]>([]);
  const [totalVolume, setTotalVolume] = useState(0);
  const [totalSets, setTotalSets] = useState(0);
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    if (!user || !id) return;
    setDeleting(true);
    await supabase.from("training_sets").delete().eq("session_id", id).eq("user_id", user.id);
    const { error } = await supabase.from("training_sessions").delete().eq("id", id).eq("user_id", user.id);
    setDeleting(false);
    if (error) {
      toast({ title: "Fehler", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Training gelöscht" });
      navigate("/training", { replace: true });
    }
  };

  useEffect(() => {
    if (!user || !id) return;
    const fetchDetail = async () => {
      const { data: s } = await supabase
        .from("training_sessions")
        .select("date, name, notes")
        .eq("id", id)
        .eq("user_id", user.id)
        .single();

      if (!s) return;
      setSession(s);

      const { data: sets } = await supabase
        .from("training_sets")
        .select("*")
        .eq("session_id", id)
        .order("created_at");

      if (!sets) return;

      const groupMap = new Map<string, ExerciseGroup>();
      let vol = 0;
      let setCount = 0;

      for (const st of sets) {
        if (!groupMap.has(st.exercise_name)) {
          groupMap.set(st.exercise_name, {
            name: st.exercise_name,
            bodyArea: st.body_area,
            primaryMuscles: st.primary_muscles,
            sets: [],
            volume: 0,
            maxWeight: 0,
            isCardio: isCardioExercise(st.exercise_name, st.body_area),
            totalDuration: 0,
          });
        }
        const g = groupMap.get(st.exercise_name)!;
        const setVol = (st.reps || 0) * (Number(st.weight_kg) || 0);
        const w = Number(st.weight_kg) || 0;
        g.sets.push({
          setType: st.set_type,
          reps: st.reps,
          weightKg: w || null,
          skipped: st.skipped,
          durationMinutes: st.duration_minutes,
        });
        g.volume += setVol;
        g.totalDuration += st.duration_minutes || 0;
        if (w > g.maxWeight) g.maxWeight = w;
        vol += setVol;
        setCount++;
      }

      setExercises(Array.from(groupMap.values()));
      setTotalVolume(Math.round(vol));
      setTotalSets(setCount);
    };
    fetchDetail();
  }, [user, id]);

  if (!session) {
    return <div className="space-y-3">{[1, 2, 3].map(i => <div key={i} className="h-20 rounded-lg bg-card animate-pulse" />)}</div>;
  }

  const globalMax = Math.max(...exercises.map(e => e.maxWeight), 0);

  // Volume per exercise chart
  const exerciseVolumeData = exercises
    .filter((e) => e.volume > 0)
    .map((e, i) => ({
      name: e.name.length > 12 ? e.name.slice(0, 10) + "…" : e.name,
      fullName: e.name,
      vol: Math.round(e.volume),
      color: COLORS[i % COLORS.length],
    }))
    .sort((a, b) => b.vol - a.vol);

  // Radar data
  const areaMap = new Map<string, number>();
  exercises.forEach((e) => {
    areaMap.set(e.bodyArea, (areaMap.get(e.bodyArea) || 0) + e.volume);
  });
  const radarData = Array.from(areaMap.entries()).map(([area, v]) => ({ area, vol: Math.round(v) }));

  // Time distribution (how many sets per exercise — simple treemap-like display)
  const setDistribution = exercises.map((e, i) => ({
    name: e.name,
    sets: e.sets.filter(s => !s.skipped).length,
    color: COLORS[i % COLORS.length],
  }));
  const totalActiveSets = setDistribution.reduce((a, b) => a + b.sets, 0);

  return (
    <div className="space-y-5 max-w-2xl">
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="sm" asChild>
          <Link to="/training"><ArrowLeft className="mr-2 h-4 w-4" /> Zurück</Link>
        </Button>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive hover:bg-destructive/10">
              <Trash2 className="mr-2 h-4 w-4" /> Löschen
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Training löschen?</AlertDialogTitle>
              <AlertDialogDescription>
                „{session.name}" vom {formatDate(session.date)} wird unwiderruflich gelöscht — inklusive aller Sätze.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Abbrechen</AlertDialogCancel>
              <AlertDialogAction onClick={handleDelete} disabled={deleting} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                {deleting ? "Löschen..." : "Endgültig löschen"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>

      {/* Session header */}
      <div>
        <h1 className="text-xl font-display font-bold tracking-tight">{session.name}</h1>
        <p className="text-muted-foreground text-sm">{formatDate(session.date)}</p>
        {session.notes && <p className="text-sm text-muted-foreground mt-1 italic">{session.notes}</p>}
      </div>

      {/* Key metrics */}
      <div className="grid grid-cols-3 gap-2">
        <Card className="border-border/50 bg-gradient-to-br from-primary/8 to-transparent">
          <CardContent className="py-3 px-3 text-center">
            <Dumbbell className="h-4 w-4 text-primary mx-auto mb-1" />
            <p className="text-xl font-display font-bold">{exercises.length}</p>
            <p className="text-[9px] text-muted-foreground uppercase tracking-wider">Übungen</p>
          </CardContent>
        </Card>
        <Card className="border-border/50 bg-gradient-to-br from-primary/8 to-transparent">
          <CardContent className="py-3 px-3 text-center">
            <Weight className="h-4 w-4 text-primary mx-auto mb-1" />
            <p className="text-xl font-display font-bold">{(totalVolume / 1000).toFixed(1)}<span className="text-xs text-primary/60">t</span></p>
            <p className="text-[9px] text-muted-foreground uppercase tracking-wider">Volumen</p>
          </CardContent>
        </Card>
        <Card className="border-border/50 bg-gradient-to-br from-primary/8 to-transparent">
          <CardContent className="py-3 px-3 text-center">
            <Zap className="h-4 w-4 text-primary mx-auto mb-1" />
            <p className="text-xl font-display font-bold">{totalSets}</p>
            <p className="text-[9px] text-muted-foreground uppercase tracking-wider">Sätze</p>
          </CardContent>
        </Card>
      </div>

      {/* Set distribution treemap-like visualization */}
      {totalActiveSets > 0 && (
        <Card className="border-border/50">
          <CardHeader className="pb-2 pt-4">
            <CardTitle className="text-sm font-display">Satz-Verteilung</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex gap-0.5 h-8 rounded-lg overflow-hidden">
              {setDistribution.map((item, i) => (
                <div
                  key={item.name}
                  className="h-full flex items-center justify-center text-[8px] font-bold transition-all hover:opacity-80 relative group"
                  style={{
                    width: `${(item.sets / totalActiveSets) * 100}%`,
                    backgroundColor: item.color,
                    color: "hsl(var(--primary-foreground))",
                    minWidth: item.sets > 0 ? "16px" : "0",
                  }}
                  title={`${item.name}: ${item.sets} Sätze`}
                >
                  {(item.sets / totalActiveSets) > 0.12 && item.sets}
                </div>
              ))}
            </div>
            <div className="flex flex-wrap gap-x-3 gap-y-1 mt-2">
              {setDistribution.map((item, i) => (
                <div key={item.name} className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
                  <span className="h-2 w-2 rounded-full flex-shrink-0" style={{ backgroundColor: item.color }} />
                  <span className="truncate max-w-[100px]">{item.name}</span>
                  <span className="font-medium text-foreground">{item.sets}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Volume per exercise bar chart */}
      {exerciseVolumeData.length > 0 && (
        <Card className="border-border/50">
          <CardHeader className="pb-2 pt-4">
            <CardTitle className="text-sm font-display flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-primary" /> Volumen pro Übung
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={Math.max(140, exerciseVolumeData.length * 32)}>
              <BarChart data={exerciseVolumeData} layout="vertical" margin={{ left: 0, right: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 9, fill: "hsl(var(--muted-foreground))" }} unit=" kg" />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 9, fill: "hsl(var(--muted-foreground))" }} width={85} />
                <Tooltip
                  contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }}
                  formatter={(v: number, _: string, props: any) => [`${v.toLocaleString("de-DE")} kg`, props.payload.fullName]}
                />
                <Bar dataKey="vol" radius={[0, 6, 6, 0]}>
                  {exerciseVolumeData.map((entry, i) => (
                    <Cell key={i} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* Radar: Body Areas */}
      {radarData.length >= 3 && (
        <Card className="border-border/50">
          <CardHeader className="pb-2 pt-4">
            <CardTitle className="text-sm font-display flex items-center gap-2">
              <Dumbbell className="h-4 w-4 text-primary" /> Muskelgruppen
            </CardTitle>
          </CardHeader>
          <CardContent className="flex justify-center">
            <ResponsiveContainer width="100%" height={220}>
              <RadarChart data={radarData} cx="50%" cy="50%" outerRadius="70%">
                <PolarGrid stroke="hsl(var(--border))" />
                <PolarAngleAxis dataKey="area" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} />
                <PolarRadiusAxis tick={false} axisLine={false} />
                <Radar dataKey="vol" stroke="hsl(var(--primary))" fill="hsl(var(--primary))" fillOpacity={0.2} strokeWidth={2} dot={{ r: 3, fill: "hsl(var(--primary))" }} />
                <Tooltip
                  contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }}
                  formatter={(v: number) => [`${v.toLocaleString("de-DE")} kg`, "Volumen"]}
                />
              </RadarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* Top lifts */}
      {exercises.some(e => e.maxWeight > 0) && (
        <Card className="border-border/50">
          <CardHeader className="pb-2 pt-4">
            <CardTitle className="text-sm font-display flex items-center gap-2">
              <Trophy className="h-4 w-4 text-yellow-500" /> Top Gewichte
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {exercises
                .filter(e => e.maxWeight > 0)
                .sort((a, b) => b.maxWeight - a.maxWeight)
                .slice(0, 5)
                .map((ex, i) => (
                  <div key={ex.name} className="flex items-center gap-3">
                    <span className="text-lg font-display font-bold text-muted-foreground/50 w-6">{i + 1}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs truncate">{ex.name}</p>
                      <div className="mt-1 h-2 rounded-full bg-accent/30 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-700"
                          style={{
                            width: `${(ex.maxWeight / globalMax) * 100}%`,
                            backgroundColor: COLORS[i % COLORS.length],
                          }}
                        />
                      </div>
                    </div>
                    <span className="text-sm font-bold tabular-nums text-primary flex-shrink-0">{ex.maxWeight} kg</span>
                  </div>
                ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Exercises Detail — collapsible */}
      <div className="space-y-2">
        <h2 className="text-sm font-display font-semibold text-muted-foreground uppercase tracking-wider px-1">Alle Übungen</h2>
        {exercises.map((ex, i) => (
          <ExerciseCard key={ex.name} ex={ex} index={i} globalMax={globalMax} />
        ))}
      </div>
    </div>
  );
}

import { useEffect, useState, useMemo } from "react"; // training overview
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { isCardioExercise } from "@/lib/cardio-utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dumbbell, Upload, ChevronRight, Calendar, Weight, TrendingUp, Target, Flame, Trophy, Zap, ArrowUpRight, ArrowDownRight, Minus, Activity, ChevronLeft } from "lucide-react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { DetailedExportButton } from "@/components/DetailedExportButton";

interface SessionSummary {
  id: string;
  date: string;
  name: string;
  exercises: number;
  volume: number;
  topExercises: string[];
  bodyAreas: string[];
}

interface RawSet {
  date: string;
  body_area: string;
  primary_muscles: string;
  skipped: boolean;
  duration_minutes: number | null;
  exercise_name: string;
}

function formatDate(d: string) {
  const [y, m, day] = d.split("-");
  return `${day}.${m}.${y}`;
}

function relativeDate(d: string): string {
  const now = new Date();
  const date = new Date(d);
  const diffDays = Math.round((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays === 0) return "Heute";
  if (diffDays === 1) return "Gestern";
  if (diffDays < 7) return `Vor ${diffDays} Tagen`;
  return formatDate(d);
}

// Training frequency heatmap — last 12 weeks
function TrainingHeatmap({ sessions }: { sessions: SessionSummary[] }) {
  const weeks = 12;
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // Build date count map
  const dateCount = new Map<string, number>();
  sessions.forEach((s) => {
    dateCount.set(s.date, (dateCount.get(s.date) || 0) + 1);
  });

  // Generate grid: 7 rows (Mon-Sun) x N weeks
  const grid: { date: string; count: number; dayOfWeek: number; weekIdx: number }[] = [];
  const dayOfWeek = (today.getDay() + 6) % 7; // Mon=0

  for (let w = weeks - 1; w >= 0; w--) {
    for (let d = 0; d < 7; d++) {
      const offset = w * 7 + (dayOfWeek - d);
      const cellDate = new Date(today);
      cellDate.setDate(today.getDate() - offset - (6 - d));
      // Recalculate properly
      const totalBack = (weeks - 1 - w) * 7 + (6 - d) + (6 - dayOfWeek);
      const cd = new Date(today);
      cd.setDate(today.getDate() - totalBack + (weeks - 1) * 7);
    }
  }

  // Simpler approach: iterate day by day for last weeks*7 days
  const days: { date: string; count: number; col: number; row: number }[] = [];
  const startDate = new Date(today);
  startDate.setDate(today.getDate() - weeks * 7 + 1);
  // Align to Monday
  const startDow = (startDate.getDay() + 6) % 7;
  startDate.setDate(startDate.getDate() - startDow);

  let col = 0;
  const cursor = new Date(startDate);
  while (cursor <= today) {
    const row = (cursor.getDay() + 6) % 7;
    const iso = cursor.toISOString().split("T")[0];
    days.push({ date: iso, count: dateCount.get(iso) || 0, col, row });
    cursor.setDate(cursor.getDate() + 1);
    if (row === 6) col++;
  }

  const maxCol = Math.max(...days.map((d) => d.col));
  const cellSize = 14;
  const gap = 2;

  const getColor = (count: number) => {
    if (count === 0) return "hsl(var(--accent))";
    if (count === 1) return "hsl(var(--primary) / 0.4)";
    if (count === 2) return "hsl(var(--primary) / 0.7)";
    return "hsl(var(--primary))";
  };

  const dayLabels = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];

  return (
    <div className="flex gap-1.5">
      <div className="flex flex-col gap-[2px] pt-0">
        {dayLabels.map((l, i) => (
          <div key={i} className="h-[14px] flex items-center">
            <span className="text-[7px] text-muted-foreground w-5">{l}</span>
          </div>
        ))}
      </div>
      <div className="overflow-x-auto scrollbar-thin flex-1">
        <svg width={(maxCol + 1) * (cellSize + gap)} height={7 * (cellSize + gap)}>
          {days.map((d, i) => (
            <rect
              key={i}
              x={d.col * (cellSize + gap)}
              y={d.row * (cellSize + gap)}
              width={cellSize}
              height={cellSize}
              rx={3}
              fill={getColor(d.count)}
              className="transition-colors"
            >
              <title>{d.date}: {d.count} Session{d.count !== 1 ? "s" : ""}</title>
            </rect>
          ))}
        </svg>
      </div>
    </div>
  );
}

// Streak calculator
function calcStreak(sessions: SessionSummary[]): { current: number; best: number } {
  if (sessions.length === 0) return { current: 0, best: 0 };

  const dates = [...new Set(sessions.map((s) => s.date))].sort().reverse();
  const today = new Date().toISOString().split("T")[0];

  // Current streak (consecutive weeks with at least 1 session)
  const weekOf = (d: string) => {
    const dt = new Date(d);
    const jan1 = new Date(dt.getFullYear(), 0, 1);
    return Math.ceil((((dt.getTime() - jan1.getTime()) / 86400000) + jan1.getDay() + 1) / 7);
  };

  const sessionWeeks = [...new Set(dates.map((d) => `${d.split("-")[0]}-${weekOf(d)}`))].sort().reverse();
  let current = 0;
  const todayWeek = `${today.split("-")[0]}-${weekOf(today)}`;

  for (let i = 0; i < sessionWeeks.length; i++) {
    const expectedWeek = `${today.split("-")[0]}-${weekOf(today) - i}`;
    if (sessionWeeks[i] === expectedWeek || i === 0) {
      current++;
    } else break;
  }

  return { current: Math.min(current, sessionWeeks.length), best: sessionWeeks.length };
}

// Personal records
function getPersonalRecords(sessions: SessionSummary[]) {
  if (sessions.length === 0) return null;
  const maxVolumeSession = sessions.reduce((a, b) => a.volume > b.volume ? a : b);
  const maxExerciseSession = sessions.reduce((a, b) => a.exercises > b.exercises ? a : b);
  return { maxVolumeSession, maxExerciseSession };
}

export default function Training() {
  const { user } = useAuth();
  const [sessions, setSessions] = useState<SessionSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [volumeByArea, setVolumeByArea] = useState<{ name: string; value: number }[]>([]);
  const [rawSets, setRawSets] = useState<RawSet[]>([]);
  const [weekOffset, setWeekOffset] = useState(0);

  useEffect(() => {
    if (!user) return;
    const fetchData = async () => {
      const { data } = await supabase
        .from("training_sessions")
        .select("id, date, name")
        .eq("user_id", user.id)
        .order("date", { ascending: false });

      if (!data) { setLoading(false); return; }

      const summaries: SessionSummary[] = [];
      const areaMap = new Map<string, number>();

      const allRawSets: RawSet[] = [];

      for (const s of data) {
        const { data: sets } = await supabase
          .from("training_sets")
          .select("exercise_name, reps, weight_kg, body_area, primary_muscles, skipped, duration_minutes")
          .eq("session_id", s.id);

        const exerciseNames = [...new Set(sets?.map((st) => st.exercise_name) || [])];
        const bodyAreas = [...new Set(sets?.map((st) => st.body_area) || [])];
        const volume = sets?.reduce((sum, st) => sum + (st.reps || 0) * (Number(st.weight_kg) || 0), 0) || 0;

        sets?.forEach((st) => {
          const vol = (st.reps || 0) * (Number(st.weight_kg) || 0);
          areaMap.set(st.body_area, (areaMap.get(st.body_area) || 0) + vol);
          allRawSets.push({
            date: s.date,
            body_area: st.body_area,
            primary_muscles: st.primary_muscles,
            skipped: st.skipped,
            duration_minutes: st.duration_minutes,
            exercise_name: st.exercise_name,
          });
        });

        summaries.push({
          id: s.id, date: s.date, name: s.name,
          exercises: exerciseNames.length,
          volume: Math.round(volume),
          topExercises: exerciseNames.slice(0, 3),
          bodyAreas,
        });
      }

      setSessions(summaries);
      setRawSets(allRawSets);
      const totalVol = Array.from(areaMap.values()).reduce((a, b) => a + b, 0);
      setVolumeByArea(
        Array.from(areaMap.entries())
          .map(([name, value]) => ({ name, value, pct: totalVol > 0 ? Math.round((value / totalVol) * 100) : 0 }))
          .sort((a, b) => b.value - a.value)
      );
      setLoading(false);
    };
    fetchData();
  }, [user]);

  const grouped = sessions.reduce<Record<string, SessionSummary[]>>((acc, s) => {
    const [y, m] = s.date.split("-");
    const key = `${y}-${m}`;
    (acc[key] = acc[key] || []).push(s);
    return acc;
  }, {});

  const monthLabel = (key: string) => {
    const [y, m] = key.split("-");
    const months = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
    return `${months[parseInt(m) - 1]} ${y}`;
  };

  const volumeTrend = useMemo(() =>
    [...sessions]
      .reverse()
      .map((s) => ({ date: formatDate(s.date), vol: +(s.volume / 1000).toFixed(1) })),
    [sessions]
  );

  const streak = useMemo(() => calcStreak(sessions), [sessions]);

  // Week-over-week comparison
  const weekComparison = useMemo(() => {
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    const dayOfWeek = (now.getDay() + 6) % 7; // Mon=0
    
    // Current week: Monday to today
    const thisWeekStart = new Date(now);
    thisWeekStart.setDate(now.getDate() - dayOfWeek);
    
    // Last week: previous Monday to previous Sunday
    const lastWeekStart = new Date(thisWeekStart);
    lastWeekStart.setDate(lastWeekStart.getDate() - 7);
    const lastWeekEnd = new Date(thisWeekStart);
    lastWeekEnd.setDate(lastWeekEnd.getDate() - 1);

    const thisWeek = sessions.filter(s => {
      const d = new Date(s.date);
      return d >= thisWeekStart && d <= now;
    });
    const lastWeek = sessions.filter(s => {
      const d = new Date(s.date);
      return d >= lastWeekStart && d <= lastWeekEnd;
    });

    const thisVol = thisWeek.reduce((a, b) => a + b.volume, 0);
    const lastVol = lastWeek.reduce((a, b) => a + b.volume, 0);
    const thisSessions = thisWeek.length;
    const lastSessions = lastWeek.length;
    const thisExercises = new Set(thisWeek.flatMap(s => s.topExercises)).size;
    const lastExercises = new Set(lastWeek.flatMap(s => s.topExercises)).size;

    // Intensity: avg volume per session
    const thisIntensity = thisSessions > 0 ? Math.round(thisVol / thisSessions) : 0;
    const lastIntensity = lastSessions > 0 ? Math.round(lastVol / lastSessions) : 0;

    // Muscle variety score (body areas hit)
    const thisAreas = new Set(thisWeek.flatMap(s => s.bodyAreas)).size;
    const lastAreas = new Set(lastWeek.flatMap(s => s.bodyAreas)).size;

    return {
      thisVol, lastVol,
      thisSessions, lastSessions,
      thisExercises, lastExercises,
      thisIntensity, lastIntensity,
      thisAreas, lastAreas,
      thisWeekSessions: thisWeek,
      lastWeekSessions: lastWeek,
    };
  }, [sessions]);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-display font-bold tracking-tight">Training</h1>
        <div className="flex gap-2">
          <DetailedExportButton data={sessions} filename="training_sessions" type="training" />
          <Button variant="outline" size="sm" asChild>
            <Link to="/training/progress">
              <TrendingUp className="mr-2 h-4 w-4" /> Fortschritt
            </Link>
          </Button>
          <Button asChild size="sm">
            <Link to="/training/import">
              <Upload className="mr-2 h-4 w-4" /> Import
            </Link>
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 rounded-lg bg-card animate-pulse" />
          ))}
        </div>
      ) : sessions.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 gap-4">
          <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center">
            <Dumbbell className="h-8 w-8 text-primary" />
          </div>
          <div className="text-center">
            <p className="font-display font-semibold">Noch keine Trainings</p>
            <p className="text-sm text-muted-foreground mt-1">Importiere deine erste GymBook CSV-Datei.</p>
          </div>
          <Button asChild>
            <Link to="/training/import"><Upload className="mr-2 h-4 w-4" /> CSV importieren</Link>
          </Button>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Week-over-Week Comparison */}
          <Card className="border-border/50 bg-gradient-to-br from-primary/5 to-transparent">
            <CardContent className="py-4 px-4">
              <div className="flex items-center justify-between mb-3">
                <p className="text-xs font-display font-semibold uppercase tracking-wider text-muted-foreground">Diese Woche vs. Letzte</p>
                <div className="flex items-center gap-1.5">
                  <Flame className="h-4 w-4 text-primary" />
                  <span className="text-xs font-bold">{streak.current} Wo. Streak</span>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-x-4 gap-y-3">
                {[
                  { label: "Sessions", thisVal: weekComparison.thisSessions, lastVal: weekComparison.lastSessions, unit: "", icon: Dumbbell },
                  { label: "Volumen", thisVal: Math.round(weekComparison.thisVol / 1000), lastVal: Math.round(weekComparison.lastVol / 1000), unit: "t", icon: Weight },
                  { label: "Intensität", thisVal: Math.round(weekComparison.thisIntensity / 1000), lastVal: Math.round(weekComparison.lastIntensity / 1000), unit: "t/S", icon: Zap },
                  { label: "Muskelgruppen", thisVal: weekComparison.thisAreas, lastVal: weekComparison.lastAreas, unit: "", icon: Target },
                ].map(({ label, thisVal, lastVal, unit, icon: Icon }) => {
                  const diff = thisVal - lastVal;
                  const isUp = diff > 0;
                  const isDown = diff < 0;
                  return (
                    <div key={label} className="flex items-center gap-2.5">
                      <div className="h-8 w-8 rounded-lg bg-accent/50 flex items-center justify-center flex-shrink-0">
                        <Icon className="h-3.5 w-3.5 text-muted-foreground" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-[10px] text-muted-foreground uppercase tracking-wider">{label}</p>
                        <div className="flex items-baseline gap-1.5">
                          <span className="text-base font-display font-bold">{thisVal}{unit}</span>
                          {lastVal > 0 || thisVal > 0 ? (
                            <span className={`text-[10px] flex items-center gap-0.5 ${isUp ? "text-green-400" : isDown ? "text-red-400" : "text-muted-foreground"}`}>
                              {isUp ? <ArrowUpRight className="h-2.5 w-2.5" /> : isDown ? <ArrowDownRight className="h-2.5 w-2.5" /> : <Minus className="h-2.5 w-2.5" />}
                              {isUp ? "+" : ""}{diff}{unit}
                            </span>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* Heatmap */}
          <Card className="border-border/50">
            <CardHeader className="pb-2 pt-4">
              <CardTitle className="text-sm font-display flex items-center gap-2">
                <Calendar className="h-4 w-4 text-primary" /> Trainingsfrequenz
              </CardTitle>
            </CardHeader>
            <CardContent className="pb-3">
              <TrainingHeatmap sessions={sessions} />
              <div className="flex items-center justify-end gap-1.5 mt-2">
                <span className="text-[9px] text-muted-foreground">Weniger</span>
                {[0, 1, 2, 3].map((c) => (
                  <div
                    key={c}
                    className="h-2.5 w-2.5 rounded-[2px]"
                    style={{
                      backgroundColor:
                        c === 0 ? "hsl(var(--accent))" :
                        c === 1 ? "hsl(var(--primary) / 0.4)" :
                        c === 2 ? "hsl(var(--primary) / 0.7)" :
                        "hsl(var(--primary))"
                    }}
                  />
                ))}
                <span className="text-[9px] text-muted-foreground">Mehr</span>
              </div>
            </CardContent>
          </Card>

          {/* Volume Trend */}
          {volumeTrend.length >= 2 && (
            <Card className="border-border/50">
              <CardHeader className="pb-2 pt-4">
                <CardTitle className="text-sm font-display flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-primary" /> Volumen-Verlauf
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={180}>
                  <AreaChart data={volumeTrend}>
                    <defs>
                      <linearGradient id="volGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="date" tick={{ fontSize: 9, fill: "hsl(var(--muted-foreground))" }} interval="preserveStartEnd" />
                    <YAxis tick={{ fontSize: 9, fill: "hsl(var(--muted-foreground))" }} unit="t" width={35} />
                    <Tooltip
                      contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }}
                      formatter={(v: number) => [`${v} t`, "Volumen"]}
                    />
                    <Area type="monotone" dataKey="vol" stroke="hsl(var(--primary))" strokeWidth={2} fill="url(#volGrad)" dot={{ r: 3, fill: "hsl(var(--primary))" }} />
                  </AreaChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          )}

          {/* Muscle Balance — Science-based Sets/Week */}
          {rawSets.length > 0 && (() => {
            const isCardio = (bodyArea: string, exerciseName?: string) => isCardioExercise(exerciseName || bodyArea, bodyArea);

            // MEV/MRV ranges (Renaissance Periodization — Dr. Mike Israetel)
            const muscleRanges: Record<string, { mev: number; optimal: number; mrv: number }> = {
              "Brust":              { mev: 8,  optimal: 14, mrv: 22 },
              "Rücken":             { mev: 8,  optimal: 15, mrv: 25 },
              "Schultern":          { mev: 6,  optimal: 12, mrv: 20 },
              "Quadrizeps":         { mev: 6,  optimal: 14, mrv: 20 },
              "Oberschenkelbeuger": { mev: 4,  optimal: 10, mrv: 16 },
              "Arme":               { mev: 4,  optimal: 10, mrv: 18 },
              "Bauch":              { mev: 0,  optimal: 8,  mrv: 16 },
              "Bizeps":             { mev: 4,  optimal: 10, mrv: 18 },
              "Trizeps":            { mev: 4,  optimal: 10, mrv: 18 },
              "Waden":              { mev: 6,  optimal: 12, mrv: 16 },
              "Gesäß":              { mev: 4,  optimal: 10, mrv: 16 },
            };

            // Calendar week: Monday to Sunday, with offset
            const now = new Date();
            now.setHours(0, 0, 0, 0);
            const dow = (now.getDay() + 6) % 7; // Mon=0
            const thisMonday = new Date(now);
            thisMonday.setDate(now.getDate() - dow + weekOffset * 7);
            const thisSunday = new Date(thisMonday);
            thisSunday.setDate(thisMonday.getDate() + 6);
            const lastMonday = new Date(thisMonday);
            lastMonday.setDate(thisMonday.getDate() - 7);
            const lastSunday = new Date(thisMonday);
            lastSunday.setDate(thisMonday.getDate() - 1);

            const thisMondayStr = thisMonday.toLocaleDateString('sv-SE');
            const thisSundayStr = thisSunday.toLocaleDateString('sv-SE');
            const lastMondayStr = lastMonday.toLocaleDateString('sv-SE');
            const lastSundayStr = lastSunday.toLocaleDateString('sv-SE');

            // Calendar week number
            const getISOWeek = (d: Date) => {
              const tmp = new Date(d.getTime());
              tmp.setHours(0, 0, 0, 0);
              tmp.setDate(tmp.getDate() + 3 - ((tmp.getDay() + 6) % 7));
              const week1 = new Date(tmp.getFullYear(), 0, 4);
              return 1 + Math.round(((tmp.getTime() - week1.getTime()) / 86400000 - 3 + ((week1.getDay() + 6) % 7)) / 7);
            };
            const selectedKW = getISOWeek(thisMonday);
            const isCurrentWeek = weekOffset === 0;

            const strengthSets = rawSets.filter(s => !s.skipped && !isCardio(s.body_area, s.exercise_name));
            const thisWeekSets = strengthSets.filter(s => s.date >= thisMondayStr && s.date <= thisSundayStr);
            const lastWeekSets = strengthSets.filter(s => s.date >= lastMondayStr && s.date <= lastSundayStr);

            const weekSetsByArea = new Map<string, number>();
            thisWeekSets.forEach(s => {
              weekSetsByArea.set(s.body_area, (weekSetsByArea.get(s.body_area) || 0) + 1);
            });

            const lastWeekSetsByArea = new Map<string, number>();
            lastWeekSets.forEach(s => {
              lastWeekSetsByArea.set(s.body_area, (lastWeekSetsByArea.get(s.body_area) || 0) + 1);
            });

            // Always show all standard muscle groups (deduplicated)
            const standardGroups = ["Rücken", "Schultern", "Arme", "Brust", "Quadrizeps", "Oberschenkelbeuger", "Gesäß", "Waden", "Bauch", "Bizeps", "Trizeps"];
            // Merge user's actual body areas but skip "Beine" and "Core" (mapped into standard groups)
            const skipAreas = new Set(["Beine", "Core", "Kardio"]);
            const userAreas = strengthSets.map(s => s.body_area).filter(a => !skipAreas.has(a));
            const allMuscleAreas = [...new Set([...standardGroups, ...userAreas])];
            allMuscleAreas.forEach(a => {
              if (!weekSetsByArea.has(a)) weekSetsByArea.set(a, 0);
            });
            // Map "Beine" sets into Quadrizeps, "Core" into Bauch
            const beineSets = (weekSetsByArea.get("Beine") || 0);
            if (beineSets > 0) {
              weekSetsByArea.set("Quadrizeps", (weekSetsByArea.get("Quadrizeps") || 0) + beineSets);
              weekSetsByArea.delete("Beine");
            }
            const coreSets = (weekSetsByArea.get("Core") || 0);
            if (coreSets > 0) {
              weekSetsByArea.set("Bauch", (weekSetsByArea.get("Bauch") || 0) + coreSets);
              weekSetsByArea.delete("Core");
            }
            // Same for lastWeek
            const lastBeine = (lastWeekSetsByArea.get("Beine") || 0);
            if (lastBeine > 0) {
              lastWeekSetsByArea.set("Quadrizeps", (lastWeekSetsByArea.get("Quadrizeps") || 0) + lastBeine);
              lastWeekSetsByArea.delete("Beine");
            }
            const lastCore = (lastWeekSetsByArea.get("Core") || 0);
            if (lastCore > 0) {
              lastWeekSetsByArea.set("Bauch", (lastWeekSetsByArea.get("Bauch") || 0) + lastCore);
              lastWeekSetsByArea.delete("Core");
            }

            const balanceData = Array.from(weekSetsByArea.entries())
              .map(([area, sets]) => {
                const rangeKey = Object.keys(muscleRanges).find(
                  k => area.toLowerCase().includes(k.toLowerCase()) || k.toLowerCase().includes(area.toLowerCase())
                );
                const range = rangeKey ? muscleRanges[rangeKey] : { mev: 6, optimal: 12, mrv: 20 };
                const lastSetsForArea = lastWeekSetsByArea.get(area) || 0;
                const delta = sets - lastSetsForArea;
                let zone: "under" | "mev" | "optimal" | "over";
                if (sets < range.mev) zone = "under";
                else if (sets <= range.optimal) zone = "mev";
                else if (sets <= range.mrv) zone = "optimal";
                else zone = "over";
                return { area, sets, ...range, zone, delta };
              })
              .sort((a, b) => {
                const p = { under: 0, mev: 1, optimal: 2, over: 3 };
                return p[a.zone] - p[b.zone] || b.sets - a.sets;
              });

            const getZoneColor = (zone: string) => {
              switch (zone) {
                case "under": return "hsl(var(--destructive))";
                case "mev": return "hsl(var(--primary))";
                case "optimal": return "hsl(var(--success))";
                case "over": return "hsl(var(--warning))";
                default: return "hsl(var(--muted-foreground))";
              }
            };
            const getZoneEmoji = (zone: string) => {
              switch (zone) {
                case "under": return "🔴";
                case "mev": return "🟡";
                case "optimal": return "🟢";
                case "over": return "⚠️";
                default: return "";
              }
            };

            // Cardio
            const cardioSets = rawSets.filter(s => !s.skipped && isCardio(s.body_area, s.exercise_name));
            const thisWeekCardio = cardioSets.filter(s => s.date >= thisMondayStr && s.date <= thisSundayStr);
            const weekCardioMinutes = thisWeekCardio.reduce((a, s) => a + (s.duration_minutes || 0), 0);
            const weekCardioSessions = new Set(thisWeekCardio.map(s => s.date)).size;
            const totalCardioMinutes = cardioSets.reduce((a, s) => a + (s.duration_minutes || 0), 0);
            const whoTarget = 150;
            const whoPct = Math.min(Math.round((weekCardioMinutes / whoTarget) * 100), 100);

            return (
              <>
                <Card className="border-border/50">
                  <CardHeader className="pb-2 pt-4">
                    <CardTitle className="text-sm font-display flex items-center gap-2">
                      <Target className="h-4 w-4 text-primary" /> Muskel-Balance
                    </CardTitle>
                    <div className="flex items-center justify-between mt-1">
                      <p className="text-[10px] text-muted-foreground">
                        Sets/Woche · MEV/MRV nach Dr. Mike Israetel
                      </p>
                      <div className="flex items-center gap-1">
                        <button onClick={() => setWeekOffset(o => o - 1)} className="p-0.5 rounded hover:bg-accent/50 transition-colors">
                          <ChevronLeft className="h-4 w-4 text-muted-foreground" />
                        </button>
                        <span className="text-[10px] font-medium tabular-nums min-w-[3rem] text-center">
                          KW {selectedKW}
                        </span>
                        <button
                          onClick={() => setWeekOffset(o => Math.min(o + 1, 0))}
                          disabled={isCurrentWeek}
                          className="p-0.5 rounded hover:bg-accent/50 transition-colors disabled:opacity-30"
                        >
                          <ChevronRight className="h-4 w-4 text-muted-foreground" />
                        </button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex flex-wrap gap-x-3 gap-y-1 pb-1 border-b border-border/30">
                      {[
                        { label: "Unter MEV", color: "hsl(var(--destructive))" },
                        { label: "MEV–Optimal", color: "hsl(var(--primary))" },
                        { label: "Optimal–MRV", color: "hsl(var(--success))" },
                        { label: "Über MRV", color: "hsl(var(--warning))" },
                      ].map(l => (
                        <div key={l.label} className="flex items-center gap-1 text-[9px] text-muted-foreground">
                          <span className="h-2 w-2 rounded-full flex-shrink-0" style={{ backgroundColor: l.color }} />
                          {l.label}
                        </div>
                      ))}
                    </div>

                    {balanceData.map((item) => {
                      const maxScale = item.mrv * 1.2;
                      const mevPct = (item.mev / maxScale) * 100;
                      const optPct = (item.optimal / maxScale) * 100;
                      const mrvPct = (item.mrv / maxScale) * 100;
                      const currentPct = Math.min((item.sets / maxScale) * 100, 100);

                      return (
                        <div key={item.area}>
                          <div className="flex items-center justify-between mb-1">
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs">{getZoneEmoji(item.zone)}</span>
                              <span className="text-xs font-medium">{item.area}</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              {item.delta !== 0 && (
                                <span className={`text-[9px] tabular-nums ${item.delta > 0 ? "text-green-400" : "text-red-400"}`}>
                                  {item.delta > 0 ? "+" : ""}{item.delta}
                                </span>
                              )}
                              <span
                                className="text-[10px] font-bold px-1.5 py-0.5 rounded-full tabular-nums"
                                style={{ backgroundColor: `${getZoneColor(item.zone)}20`, color: getZoneColor(item.zone) }}
                              >
                                {item.sets} Sets
                              </span>
                            </div>
                          </div>
                          <div className="relative h-3.5 rounded-full overflow-hidden bg-accent/20">
                            <div className="absolute h-full bg-destructive/10" style={{ left: 0, width: `${mevPct}%` }} />
                            <div className="absolute h-full bg-primary/10" style={{ left: `${mevPct}%`, width: `${optPct - mevPct}%` }} />
                            <div className="absolute h-full bg-success/10" style={{ left: `${optPct}%`, width: `${mrvPct - optPct}%` }} />
                            <div className="absolute h-full bg-warning/10" style={{ left: `${mrvPct}%`, width: `${100 - mrvPct}%` }} />
                            <div
                              className="absolute h-full rounded-full transition-all duration-700"
                              style={{ width: `${currentPct}%`, backgroundColor: getZoneColor(item.zone), opacity: 0.65 }}
                            />
                            <div className="absolute top-0 bottom-0 w-px bg-foreground/20" style={{ left: `${mevPct}%` }} />
                            <div className="absolute top-0 bottom-0 w-px bg-foreground/20" style={{ left: `${optPct}%` }} />
                            <div className="absolute top-0 bottom-0 w-px bg-foreground/30" style={{ left: `${mrvPct}%` }} />
                          </div>
                          <div className="flex justify-between mt-0.5">
                            <span className="text-[8px] text-muted-foreground">MEV {item.mev}</span>
                            <span className="text-[8px] text-muted-foreground">Optimal {item.optimal}</span>
                            <span className="text-[8px] text-muted-foreground">MRV {item.mrv}</span>
                          </div>
                        </div>
                      );
                    })}

                    {balanceData.length === 0 && (
                      <p className="text-xs text-muted-foreground text-center py-4">Keine Krafttraining-Daten diese Woche</p>
                    )}
                  </CardContent>
                </Card>

                {/* Cardio */}
                {cardioSets.length > 0 && (
                  <Card className="border-border/50">
                    <CardHeader className="pb-2 pt-4">
                      <CardTitle className="text-sm font-display flex items-center gap-2">
                        <Activity className="h-4 w-4" style={{ color: "hsl(var(--chart-3))" }} /> Cardio
                        <span className="text-[10px] text-muted-foreground font-normal ml-1">(KW {selectedKW})</span>
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs text-muted-foreground">WHO-Empfehlung (150 Min/Wo)</span>
                          <span className="text-xs font-bold" style={{ color: whoPct >= 100 ? "hsl(var(--success))" : whoPct >= 50 ? "hsl(var(--primary))" : "hsl(var(--destructive))" }}>
                            {weekCardioMinutes} / {whoTarget} Min
                          </span>
                        </div>
                        <div className="h-3 rounded-full bg-accent/30 overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-700"
                            style={{
                              width: `${whoPct}%`,
                              backgroundColor: whoPct >= 100 ? "hsl(var(--success))" : whoPct >= 50 ? "hsl(var(--chart-3))" : "hsl(var(--destructive))",
                            }}
                          />
                        </div>
                        <p className="text-[9px] text-muted-foreground mt-0.5">
                          {whoPct >= 100 ? "✅ Empfehlung erreicht!" : `Noch ${whoTarget - weekCardioMinutes} Min bis zur Empfehlung`}
                        </p>
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        <div className="bg-accent/30 rounded-lg p-2.5 text-center">
                          <p className="text-base font-display font-bold" style={{ color: "hsl(var(--chart-3))" }}>{weekCardioMinutes}</p>
                          <p className="text-[9px] text-muted-foreground">Min/Woche</p>
                        </div>
                        <div className="bg-accent/30 rounded-lg p-2.5 text-center">
                          <p className="text-base font-display font-bold" style={{ color: "hsl(var(--chart-3))" }}>{weekCardioSessions}x</p>
                          <p className="text-[9px] text-muted-foreground">diese Woche</p>
                        </div>
                        <div className="bg-accent/30 rounded-lg p-2.5 text-center">
                          <p className="text-base font-display font-bold" style={{ color: "hsl(var(--chart-3))" }}>{totalCardioMinutes}</p>
                          <p className="text-[9px] text-muted-foreground">Min gesamt</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </>
            );
          })()}



          {/* Sessions grouped by month */}
          {Object.entries(grouped).map(([monthKey, monthSessions]) => (
            <div key={monthKey} className="space-y-2">
              <div className="flex items-center justify-between px-1">
                <p className="text-xs font-display font-semibold text-muted-foreground uppercase tracking-wider">{monthLabel(monthKey)}</p>
                <Badge variant="secondary" className="text-[10px] h-5 font-normal">{monthSessions.length} {monthSessions.length === 1 ? "Session" : "Sessions"}</Badge>
              </div>
              <div className="space-y-2">
                {monthSessions.map((s) => (
                  <Link key={s.id} to={`/training/${s.id}`}>
                    <Card className="hover:bg-accent/30 hover:border-primary/20 transition-all cursor-pointer border-border/50 group">
                      <CardContent className="py-3.5 px-4">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-sm truncate group-hover:text-primary transition-colors">{s.name}</p>
                            <p className="text-xs text-muted-foreground mt-0.5">{relativeDate(s.date)}</p>
                          </div>
                          <div className="flex items-center gap-3">
                            <div className="text-right">
                              <p className="text-sm font-display font-bold text-primary">{(s.volume / 1000).toFixed(1)}t</p>
                              <p className="text-[10px] text-muted-foreground">{s.exercises} Übungen</p>
                            </div>
                            <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
                          </div>
                        </div>
                        {/* Mini body area bar */}
                        <div className="flex gap-0.5 h-1 rounded-full overflow-hidden bg-accent/30">
                          {s.bodyAreas.map((area, i) => (
                            <div
                              key={area}
                              className="h-full flex-1 rounded-full"
                              style={{
                                backgroundColor: [
                                  "hsl(var(--primary))", "hsl(var(--chart-3))",
                                  "hsl(var(--chart-4))", "hsl(var(--chart-5))", "hsl(var(--chart-2))"
                                ][i % 5],
                              }}
                              title={area}
                            />
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

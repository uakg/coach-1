import { useEffect, useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, TrendingUp, Trophy, Dumbbell, Target, ArrowUpRight, ArrowDownRight, Minus } from "lucide-react";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, Cell, AreaChart, Area,
  RadarChart, PolarGrid, PolarAngleAxis, Radar, PolarRadiusAxis,
} from "recharts";

const COLORS = [
  "hsl(var(--primary))",
  "hsl(var(--chart-3))",
  "hsl(var(--chart-4))",
  "hsl(var(--chart-5))",
  "hsl(var(--chart-2))",
];

interface PRRecord {
  exercise: string;
  weight: number;
  date: string;
  bodyArea: string;
}

export default function TrainingProgress() {
  const { user } = useAuth();
  const [exercises, setExercises] = useState<string[]>([]);
  const [selected, setSelected] = useState<string>("");
  const [chartData, setChartData] = useState<{ date: string; weight: number; volume: number }[]>([]);
  const [prs, setPrs] = useState<PRRecord[]>([]);
  const [volumeByAreaOverTime, setVolumeByAreaOverTime] = useState<any[]>([]);
  const [allAreas, setAllAreas] = useState<string[]>([]);
  const [weeklyFrequency, setWeeklyFrequency] = useState<{ week: string; count: number }[]>([]);

  useEffect(() => {
    if (!user) return;

    // Fetch all sets with session dates
    const fetchAll = async () => {
      const { data: sets } = await supabase
        .from("training_sets")
        .select("exercise_name, weight_kg, reps, body_area, session_id")
        .eq("user_id", user.id);

      const { data: sessions } = await supabase
        .from("training_sessions")
        .select("id, date")
        .eq("user_id", user.id)
        .order("date");

      if (!sets || !sessions) return;

      const sessionDateMap = new Map(sessions.map(s => [s.id, s.date]));

      // Unique exercises
      const unique = [...new Set(sets.map(s => s.exercise_name))].sort();
      setExercises(unique);
      if (unique.length > 0 && !selected) setSelected(unique[0]);

      // Personal records per exercise
      const prMap = new Map<string, PRRecord>();
      sets.forEach(s => {
        const w = Number(s.weight_kg) || 0;
        const date = sessionDateMap.get(s.session_id) || "";
        if (w > 0) {
          const existing = prMap.get(s.exercise_name);
          if (!existing || w > existing.weight) {
            prMap.set(s.exercise_name, { exercise: s.exercise_name, weight: w, date, bodyArea: s.body_area });
          }
        }
      });
      setPrs(Array.from(prMap.values()).sort((a, b) => b.weight - a.weight));

      // Volume by area over time (monthly)
      const monthAreaVol = new Map<string, Map<string, number>>();
      const areaSet = new Set<string>();
      sets.forEach(s => {
        const date = sessionDateMap.get(s.session_id);
        if (!date) return;
        const month = date.substring(0, 7);
        const vol = (s.reps || 0) * (Number(s.weight_kg) || 0);
        areaSet.add(s.body_area);
        if (!monthAreaVol.has(month)) monthAreaVol.set(month, new Map());
        const m = monthAreaVol.get(month)!;
        m.set(s.body_area, (m.get(s.body_area) || 0) + vol);
      });

      const areas = [...areaSet].sort();
      setAllAreas(areas);
      const sortedMonths = [...monthAreaVol.keys()].sort();
      setVolumeByAreaOverTime(
        sortedMonths.map(month => {
          const m = monthAreaVol.get(month)!;
          const entry: any = { month };
          areas.forEach(a => { entry[a] = Math.round((m.get(a) || 0) / 1000); });
          return entry;
        })
      );

      // Weekly training frequency
      const weekMap = new Map<string, Set<string>>();
      sessions.forEach(s => {
        const d = new Date(s.date);
        const jan1 = new Date(d.getFullYear(), 0, 1);
        const weekNum = Math.ceil((((d.getTime() - jan1.getTime()) / 86400000) + jan1.getDay() + 1) / 7);
        const key = `KW${weekNum}`;
        if (!weekMap.has(key)) weekMap.set(key, new Set());
        weekMap.get(key)!.add(s.date);
      });
      const last12Weeks = [...weekMap.entries()]
        .map(([week, dates]) => ({ week, count: dates.size }))
        .slice(-12);
      setWeeklyFrequency(last12Weeks);
    };

    fetchAll();
  }, [user]);

  // Fetch per-exercise data when selected changes
  useEffect(() => {
    if (!user || !selected) return;

    const fetchExercise = async () => {
      const { data: sets } = await supabase
        .from("training_sets")
        .select("weight_kg, reps, session_id")
        .eq("user_id", user.id)
        .eq("exercise_name", selected)
        .not("weight_kg", "is", null);

      if (!sets || sets.length === 0) { setChartData([]); return; }

      const sessionIds = [...new Set(sets.map(s => s.session_id))];
      const { data: sessions } = await supabase
        .from("training_sessions")
        .select("id, date")
        .in("id", sessionIds)
        .order("date");

      if (!sessions) { setChartData([]); return; }

      const sessionDateMap = new Map(sessions.map(s => [s.id, s.date]));
      const dateStats = new Map<string, { maxWeight: number; volume: number }>();

      for (const s of sets) {
        const date = sessionDateMap.get(s.session_id);
        if (!date) continue;
        const w = Number(s.weight_kg);
        const vol = (s.reps || 0) * w;
        const existing = dateStats.get(date) || { maxWeight: 0, volume: 0 };
        existing.maxWeight = Math.max(existing.maxWeight, w);
        existing.volume += vol;
        dateStats.set(date, existing);
      }

      setChartData(
        Array.from(dateStats.entries())
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([date, stats]) => ({
            date: date.substring(5),
            weight: stats.maxWeight,
            volume: Math.round(stats.volume),
          }))
      );
    };

    fetchExercise();
  }, [user, selected]);

  // Trend indicator for selected exercise
  const trend = useMemo(() => {
    if (chartData.length < 2) return null;
    const last = chartData[chartData.length - 1].weight;
    const prev = chartData[chartData.length - 2].weight;
    const diff = last - prev;
    return { diff, pct: prev > 0 ? Math.round((diff / prev) * 100) : 0 };
  }, [chartData]);

  return (
    <div className="space-y-5 max-w-2xl">
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="sm" asChild>
          <Link to="/training"><ArrowLeft className="mr-2 h-4 w-4" /> Training</Link>
        </Button>
      </div>

      <h1 className="text-2xl font-display font-bold tracking-tight">Fortschritt</h1>

      {/* Personal Records */}
      {prs.length > 0 && (
        <Card className="border-border/50 bg-gradient-to-br from-yellow-500/5 to-transparent">
          <CardHeader className="pb-2 pt-4">
            <CardTitle className="text-sm font-display flex items-center gap-2">
              <Trophy className="h-4 w-4 text-yellow-500" /> Persönliche Rekorde
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {prs.slice(0, 5).map((pr, i) => (
                <div key={pr.exercise} className="flex items-center gap-3">
                  <div
                    className="h-8 w-8 rounded-lg flex items-center justify-center text-xs font-bold flex-shrink-0"
                    style={{
                      backgroundColor: i === 0 ? "hsl(45 90% 50% / 0.15)" : i === 1 ? "hsl(0 0% 70% / 0.15)" : i === 2 ? "hsl(25 70% 45% / 0.15)" : "hsl(var(--accent))",
                      color: i === 0 ? "hsl(45 90% 50%)" : i === 1 ? "hsl(0 0% 70%)" : i === 2 ? "hsl(25 70% 45%)" : "hsl(var(--muted-foreground))",
                    }}
                  >
                    {i + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium truncate">{pr.exercise}</p>
                    <p className="text-[10px] text-muted-foreground">{pr.bodyArea} · {pr.date.substring(5)}</p>
                  </div>
                  <span className="text-sm font-bold text-primary tabular-nums">{pr.weight} kg</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Exercise Strength Curve */}
      <Card className="border-border/50">
        <CardHeader className="pb-2 pt-4">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm font-display flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-primary" /> Kraft-Verlauf
            </CardTitle>
            {trend && (
              <Badge variant={trend.diff > 0 ? "default" : trend.diff < 0 ? "destructive" : "secondary"} className="text-[10px] h-5 gap-1">
                {trend.diff > 0 ? <ArrowUpRight className="h-3 w-3" /> : trend.diff < 0 ? <ArrowDownRight className="h-3 w-3" /> : <Minus className="h-3 w-3" />}
                {trend.diff > 0 ? "+" : ""}{trend.diff} kg
              </Badge>
            )}
          </div>
          <Select value={selected} onValueChange={setSelected}>
            <SelectTrigger className="w-full mt-2">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {exercises.map((e) => (
                <SelectItem key={e} value={e}>{e}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardHeader>
        <CardContent>
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={chartData}>
                <defs>
                  <linearGradient id="weightGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="date" tick={{ fontSize: 9, fill: "hsl(var(--muted-foreground))" }} />
                <YAxis tick={{ fontSize: 9, fill: "hsl(var(--muted-foreground))" }} unit=" kg" width={45} />
                <Tooltip
                  contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }}
                  formatter={(v: number, name: string) => [
                    `${v} ${name === "weight" ? "kg" : "kg"}`,
                    name === "weight" ? "Max Gewicht" : "Volumen"
                  ]}
                />
                <Line type="monotone" dataKey="weight" stroke="hsl(var(--primary))" strokeWidth={2.5} dot={{ r: 4, fill: "hsl(var(--primary))", strokeWidth: 2, stroke: "hsl(var(--card))" }} activeDot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-sm text-muted-foreground py-8 text-center">Keine Daten für diese Übung</p>
          )}
        </CardContent>
      </Card>

      {/* Volume per exercise (same exercise, over time) */}
      {chartData.length > 0 && (
        <Card className="border-border/50">
          <CardHeader className="pb-2 pt-4">
            <CardTitle className="text-sm font-display">Volumen-Verlauf: {selected.length > 20 ? selected.slice(0, 18) + "…" : selected}</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={160}>
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="exVolGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(var(--chart-3))" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="hsl(var(--chart-3))" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="date" tick={{ fontSize: 9, fill: "hsl(var(--muted-foreground))" }} />
                <YAxis tick={{ fontSize: 9, fill: "hsl(var(--muted-foreground))" }} unit=" kg" width={45} />
                <Tooltip
                  contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }}
                  formatter={(v: number) => [`${v.toLocaleString("de-DE")} kg`, "Volumen"]}
                />
                <Area type="monotone" dataKey="volume" stroke="hsl(var(--chart-3))" strokeWidth={2} fill="url(#exVolGrad)" dot={{ r: 3, fill: "hsl(var(--chart-3))" }} />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* Weekly Frequency */}
      {weeklyFrequency.length > 0 && (
        <Card className="border-border/50">
          <CardHeader className="pb-2 pt-4">
            <CardTitle className="text-sm font-display flex items-center gap-2">
              <Dumbbell className="h-4 w-4 text-primary" /> Trainingsfrequenz pro Woche
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={120}>
              <BarChart data={weeklyFrequency}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
                <XAxis dataKey="week" tick={{ fontSize: 8, fill: "hsl(var(--muted-foreground))" }} />
                <YAxis tick={{ fontSize: 9, fill: "hsl(var(--muted-foreground))" }} allowDecimals={false} width={20} />
                <Tooltip
                  contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }}
                  formatter={(v: number) => [`${v}x`, "Sessions"]}
                />
                <Bar dataKey="count" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]}>
                  {weeklyFrequency.map((entry, i) => (
                    <Cell key={i} fill={entry.count >= 3 ? "hsl(var(--primary))" : entry.count >= 2 ? "hsl(var(--primary) / 0.7)" : "hsl(var(--primary) / 0.4)"} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* Volume by muscle group over time (stacked) */}
      {volumeByAreaOverTime.length > 1 && allAreas.length > 0 && (
        <Card className="border-border/50">
          <CardHeader className="pb-2 pt-4">
            <CardTitle className="text-sm font-display flex items-center gap-2">
              <Target className="h-4 w-4 text-primary" /> Muskelgruppen über Zeit
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={volumeByAreaOverTime}>
                {allAreas.map((area, i) => (
                  <defs key={area}>
                    <linearGradient id={`areaGrad${i}`} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={COLORS[i % COLORS.length]} stopOpacity={0.4} />
                      <stop offset="95%" stopColor={COLORS[i % COLORS.length]} stopOpacity={0.05} />
                    </linearGradient>
                  </defs>
                ))}
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="month" tick={{ fontSize: 9, fill: "hsl(var(--muted-foreground))" }} />
                <YAxis tick={{ fontSize: 9, fill: "hsl(var(--muted-foreground))" }} unit="t" width={35} />
                <Tooltip
                  contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }}
                  formatter={(v: number, name: string) => [`${v}t`, name]}
                />
                {allAreas.map((area, i) => (
                  <Area
                    key={area}
                    type="monotone"
                    dataKey={area}
                    stackId="1"
                    stroke={COLORS[i % COLORS.length]}
                    fill={`url(#areaGrad${i})`}
                    strokeWidth={1.5}
                  />
                ))}
              </AreaChart>
            </ResponsiveContainer>
            <div className="flex flex-wrap gap-x-3 gap-y-1 mt-2">
              {allAreas.map((area, i) => (
                <div key={area} className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                  {area}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

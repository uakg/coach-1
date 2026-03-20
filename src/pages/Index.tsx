import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { Dumbbell, Scale, Clock, StickyNote, Upload, MessageCircle, TrendingDown, TrendingUp, Minus, ChevronRight, Flame, Activity, Zap, Target } from "lucide-react";
import { Button } from "@/components/ui/button";

interface DashboardData {
  lastSession: { date: string; name: string; exercises: number; volume: number } | null;
  currentWeight: { value: number; trend: "up" | "down" | "stable"; diff: number } | null;
  daysSinceTraining: number | null;
  activeNotes: number;
  weekSessions: number;
  totalVolume7d: number;
  userName: string;
  totalSessions: number;
}

export default function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState<DashboardData>({
    lastSession: null,
    currentWeight: null,
    daysSinceTraining: null,
    activeNotes: 0,
    weekSessions: 0,
    totalVolume7d: 0,
    userName: "",
    totalSessions: 0,
  });

  useEffect(() => {
    if (!user) return;

    const fetchDashboard = async () => {
      // Fetch user name
      const { data: profile } = await supabase
        .from("profiles")
        .select("name")
        .eq("id", user.id)
        .single();

      // Current week (Mon-Sun)
      const now = new Date();
      const dow = (now.getDay() + 6) % 7;
      const monday = new Date(now);
      monday.setDate(now.getDate() - dow);
      const mondayStr = monday.toLocaleDateString("sv-SE");
      const sundayStr = new Date(monday.getTime() + 6 * 86400000).toLocaleDateString("sv-SE");

      const { data: sessions } = await supabase
        .from("training_sessions")
        .select("id, date, name")
        .eq("user_id", user.id)
        .order("date", { ascending: false })
        .limit(50);

      let lastSession = null;
      let daysSinceTraining = null;
      let weekSessions = 0;
      const totalSessions = sessions?.length || 0;

      if (sessions && sessions.length > 0) {
        const s = sessions[0];
        const { data: sets } = await supabase
          .from("training_sets")
          .select("exercise_name, reps, weight_kg")
          .eq("session_id", s.id);

        const exercises = new Set(sets?.map((st) => st.exercise_name)).size;
        const volume = sets?.reduce((sum, st) => sum + (st.reps || 0) * (Number(st.weight_kg) || 0), 0) || 0;
        lastSession = { date: s.date, name: s.name, exercises, volume: Math.round(volume) };

        const [sy, sm, sd] = s.date.split("-").map(Number);
        const sessionDate = new Date(sy, sm - 1, sd);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        daysSinceTraining = Math.floor((today.getTime() - sessionDate.getTime()) / (1000 * 60 * 60 * 24));

        weekSessions = sessions.filter(
          (sess) => sess.date >= mondayStr && sess.date <= sundayStr
        ).length;
      }

      // Week volume
      let totalVolume7d = 0;
      if (sessions) {
        const weekSessionIds = sessions
          .filter((s) => s.date >= mondayStr && s.date <= sundayStr)
          .map((s) => s.id);
        if (weekSessionIds.length > 0) {
          const { data: weekSets } = await supabase
            .from("training_sets")
            .select("reps, weight_kg")
            .in("session_id", weekSessionIds);
          totalVolume7d = weekSets?.reduce((sum, st) => sum + (st.reps || 0) * (Number(st.weight_kg) || 0), 0) || 0;
        }
      }

      const { data: weights } = await supabase
        .from("body_measurements")
        .select("weight_kg")
        .eq("user_id", user.id)
        .order("date", { ascending: false })
        .limit(2);

      let currentWeight = null;
      if (weights && weights.length > 0) {
        const curr = Number(weights[0].weight_kg);
        const prev = weights.length > 1 ? Number(weights[1].weight_kg) : curr;
        const diff = Math.round((curr - prev) * 10) / 10;
        currentWeight = {
          value: curr,
          trend: curr > prev ? "up" as const : curr < prev ? "down" as const : "stable" as const,
          diff,
        };
      }

      const { count } = await supabase
        .from("personal_notes")
        .select("*", { count: "exact", head: true })
        .eq("user_id", user.id)
        .eq("is_active", true);

      setData({
        lastSession,
        currentWeight,
        daysSinceTraining,
        activeNotes: count || 0,
        weekSessions,
        totalVolume7d: Math.round(totalVolume7d),
        userName: profile?.name || "",
        totalSessions,
      });
    };

    fetchDashboard();
  }, [user]);

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 5) return "Gute Nacht";
    if (h < 12) return "Guten Morgen";
    if (h < 18) return "Guten Tag";
    return "Guten Abend";
  };

  const getMotivation = () => {
    if (data.daysSinceTraining === null) return "Starte dein erstes Training 💪";
    if (data.daysSinceTraining === 0) return "Stark! Heute schon trainiert 🔥";
    if (data.daysSinceTraining === 1) return "Gute Regeneration — morgen wieder? 💪";
    if (data.daysSinceTraining <= 3) return "Zeit für die nächste Session 🎯";
    return "Dein Körper wartet auf dich 🚀";
  };

  const pauseColor = data.daysSinceTraining !== null
    ? data.daysSinceTraining <= 1
      ? "text-green-400"
      : data.daysSinceTraining <= 3
        ? "text-primary"
        : "text-destructive"
    : "text-muted-foreground";

  const displayName = data.userName
    ? data.userName.split(" ")[0]
    : "";

  return (
    <div className="space-y-4 pb-4">
      {/* Hero — compact & personal */}
      <div className="flex items-start justify-between">
        <div>
          <p className="text-muted-foreground text-sm">{greeting()}{displayName ? `, ${displayName}` : ""}</p>
          <h1 className="text-2xl font-display font-bold text-foreground mt-0.5">Dashboard</h1>
          <p className="text-xs text-muted-foreground mt-1">
            KW {getISOWeek()} · {new Date().toLocaleDateString("de-DE", { weekday: "short", day: "numeric", month: "short" })}
          </p>
        </div>
        {data.totalSessions > 0 && (
          <div className="flex items-center gap-1.5 bg-primary/10 border border-primary/20 rounded-full px-3 py-1.5 mt-1">
            <Target className="h-3.5 w-3.5 text-primary" />
            <span className="text-xs font-bold text-primary">{data.totalSessions}</span>
            <span className="text-[10px] text-primary/70">Sessions</span>
          </div>
        )}
      </div>


      {/* Quick Stats Row */}
      <div className="grid grid-cols-3 gap-2.5">
        <StatPill
          icon={<Flame className="h-3.5 w-3.5" />}
          label="Sessions"
          value={data.weekSessions.toString()}
          sub="diese Woche"
          accent
        />
        <StatPill
          icon={<Activity className="h-3.5 w-3.5" />}
          label="Volumen"
          value={data.totalVolume7d > 0 ? `${(data.totalVolume7d / 1000).toFixed(1)}t` : "—"}
          sub="diese Woche"
        />
        <StatPill
          icon={<Clock className="h-3.5 w-3.5" />}
          label="Pause"
          value={data.daysSinceTraining !== null ? `${data.daysSinceTraining}d` : "—"}
          sub="seit letztem"
          valueClass={pauseColor}
        />
      </div>

      {/* Last Session Card */}
      <Link to="/training" className="block group">
        <div className="rounded-xl border border-border bg-card p-4 transition-all group-hover:border-primary/40 group-hover:shadow-lg group-hover:shadow-primary/5">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center">
                <Dumbbell className="h-4 w-4 text-primary" />
              </div>
              <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-widest">Letztes Training</span>
            </div>
            <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
          </div>
          {data.lastSession ? (
            <div>
              <p className="font-display font-bold text-foreground truncate">{data.lastSession.name}</p>
              <div className="flex items-center gap-3 mt-1.5">
                <span className="text-xs text-muted-foreground">
                  {(() => {
                    const [y, m, d] = data.lastSession.date.split("-");
                    return `${d}.${m}.${y}`;
                  })()}
                </span>
                <span className="w-1 h-1 rounded-full bg-muted-foreground/40" />
                <span className="text-xs text-muted-foreground">{data.lastSession.exercises} Übungen</span>
                <span className="w-1 h-1 rounded-full bg-muted-foreground/40" />
                <span className="text-xs text-primary font-medium">{data.lastSession.volume.toLocaleString("de-DE")} kg</span>
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Noch kein Training importiert</p>
          )}
        </div>
      </Link>

      {/* Weight & Notes Row */}
      <div className="grid grid-cols-2 gap-2.5">
        <Link to="/body" className="group">
          <div className="rounded-xl border border-border bg-card p-4 h-full transition-all group-hover:border-primary/40">
            <div className="flex items-center gap-2 mb-2">
              <Scale className="h-3.5 w-3.5 text-muted-foreground" />
              <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-widest">Gewicht</span>
            </div>
            {data.currentWeight ? (
              <div>
                <div className="flex items-baseline gap-1">
                  <span className="text-2xl font-display font-bold text-foreground">
                    {data.currentWeight.value.toLocaleString("de-DE")}
                  </span>
                  <span className="text-xs text-muted-foreground">kg</span>
                </div>
                <div className="flex items-center gap-1 mt-1">
                  {data.currentWeight.trend === "down" && <TrendingDown className="h-3 w-3 text-green-400" />}
                  {data.currentWeight.trend === "up" && <TrendingUp className="h-3 w-3 text-primary" />}
                  {data.currentWeight.trend === "stable" && <Minus className="h-3 w-3 text-muted-foreground" />}
                  <span className={`text-[10px] font-medium ${data.currentWeight.diff > 0 ? "text-primary" : data.currentWeight.diff < 0 ? "text-green-400" : "text-muted-foreground"}`}>
                    {data.currentWeight.diff > 0 ? "+" : ""}{data.currentWeight.diff} kg
                  </span>
                </div>
              </div>
            ) : (
              <p className="text-xs text-muted-foreground mt-2">Keine Messung</p>
            )}
          </div>
        </Link>

        <Link to="/profile" className="group">
          <div className="rounded-xl border border-border bg-card p-4 h-full transition-all group-hover:border-primary/40">
            <div className="flex items-center gap-2 mb-2">
              <StickyNote className="h-3.5 w-3.5 text-muted-foreground" />
              <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-widest">Hinweise</span>
            </div>
            <span className="text-2xl font-display font-bold text-foreground">{data.activeNotes}</span>
            <p className="text-[10px] text-muted-foreground mt-1">{data.activeNotes === 1 ? "aktive Notiz" : "aktive Notizen"}</p>
          </div>
        </Link>
      </div>

      {/* Action Buttons */}
      <div className="grid grid-cols-2 gap-2.5">
        <Button asChild size="lg" className="rounded-xl h-12 font-medium">
          <Link to="/training/import">
            <Upload className="mr-2 h-4 w-4" />
            CSV Import
          </Link>
        </Button>
        <Button asChild variant="secondary" size="lg" className="rounded-xl h-12 font-medium border border-border">
          <Link to="/coach">
            <MessageCircle className="mr-2 h-4 w-4" />
            KI-Coach
          </Link>
        </Button>
      </div>
    </div>
  );
}

function getISOWeek() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + 3 - ((d.getDay() + 6) % 7));
  const week1 = new Date(d.getFullYear(), 0, 4);
  return 1 + Math.round(((d.getTime() - week1.getTime()) / 86400000 - 3 + ((week1.getDay() + 6) % 7)) / 7);
}

function StatPill({ icon, label, value, sub, accent, valueClass }: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub: string;
  accent?: boolean;
  valueClass?: string;
}) {
  return (
    <div className={`rounded-xl border p-3 text-center transition-all ${accent ? "border-primary/30 bg-primary/5" : "border-border bg-card"}`}>
      <div className={`mx-auto mb-1.5 flex items-center justify-center ${accent ? "text-primary" : "text-muted-foreground"}`}>
        {icon}
      </div>
      <p className={`text-lg font-display font-bold leading-none ${valueClass || (accent ? "text-primary" : "text-foreground")}`}>{value}</p>
      <p className="text-[9px] text-muted-foreground mt-1 uppercase tracking-wider">{sub}</p>
    </div>
  );
}

import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { TestTubes, Plus, ChevronRight, CheckCircle2, AlertTriangle, AlertCircle } from "lucide-react";
import { DetailedExportButton } from "@/components/DetailedExportButton";

interface LabResult {
  id: string;
  date: string;
  label: string | null;
  valuesCount: number;
  normalCount: number;
  warningCount: number;
  criticalCount: number;
}

function formatDate(d: string) {
  const [y, m, day] = d.split("-");
  return `${day}.${m}.${y}`;
}

export default function LabResults() {
  const { user } = useAuth();
  const [results, setResults] = useState<LabResult[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const fetchResults = async () => {
      setLoading(true);
      const { data } = await supabase
        .from("lab_results")
        .select("id, date, label")
        .eq("user_id", user.id)
        .order("date", { ascending: false });

      if (!data) { setLoading(false); return; }

      const enriched: LabResult[] = [];
      for (const r of data) {
        const { data: vals } = await supabase
          .from("lab_values")
          .select("status")
          .eq("lab_result_id", r.id);

        const statuses = vals || [];
        enriched.push({
          ...r,
          valuesCount: statuses.length,
          normalCount: statuses.filter(v => v.status === "normal").length,
          warningCount: statuses.filter(v => v.status === "low" || v.status === "high").length,
          criticalCount: statuses.filter(v => v.status === "critical").length,
        });
      }
      setResults(enriched);
      setLoading(false);
    };
    fetchResults();
  }, [user]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-display font-bold tracking-tight">Blutwerte</h1>
        <div className="flex gap-2">
          <DetailedExportButton data={results} filename="lab_results" type="lab" />
          <Button asChild size="sm">
            <Link to="/lab/new"><Plus className="mr-2 h-4 w-4" /> Neues Ergebnis</Link>
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-20 rounded-lg bg-card animate-pulse" />
          ))}
        </div>
      ) : results.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 gap-4">
          <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center">
            <TestTubes className="h-8 w-8 text-primary" />
          </div>
          <div className="text-center">
            <p className="font-display font-semibold">Noch keine Laborergebnisse</p>
            <p className="text-sm text-muted-foreground mt-1">Lege dein erstes Blutergebnis an.</p>
          </div>
          <Button asChild>
            <Link to="/lab/new"><Plus className="mr-2 h-4 w-4" /> Neues Ergebnis</Link>
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {results.map((r) => (
            <Link key={r.id} to={`/lab/${r.id}`}>
              <Card className="hover:bg-accent/30 hover:border-primary/20 transition-all cursor-pointer border-border/50">
                <CardContent className="py-4 px-4">
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <p className="font-medium text-sm">{r.label || "Laborergebnis"}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">{formatDate(r.date)} · {r.valuesCount} Werte</p>
                    </div>
                    <ChevronRight className="h-4 w-4 text-muted-foreground mt-0.5" />
                  </div>

                  {r.valuesCount > 0 && (
                    <div className="flex items-center gap-2">
                      {r.normalCount > 0 && (
                        <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-5 font-normal gap-1 bg-success/10 text-success border-0">
                          <CheckCircle2 className="h-2.5 w-2.5" /> {r.normalCount}
                        </Badge>
                      )}
                      {r.warningCount > 0 && (
                        <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-5 font-normal gap-1 bg-warning/10 text-warning border-0">
                          <AlertTriangle className="h-2.5 w-2.5" /> {r.warningCount}
                        </Badge>
                      )}
                      {r.criticalCount > 0 && (
                        <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-5 font-normal gap-1 bg-destructive/10 text-destructive border-0">
                          <AlertCircle className="h-2.5 w-2.5" /> {r.criticalCount}
                        </Badge>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

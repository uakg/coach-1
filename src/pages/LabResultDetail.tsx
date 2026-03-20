import { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, CheckCircle2, AlertTriangle, AlertCircle, Trash2 } from "lucide-react";

interface LabValue {
  id: string;
  marker_name: string;
  value: number;
  unit: string;
  reference_min: number | null;
  reference_max: number | null;
  status: string;
}

interface LabImage {
  id: string;
  storage_path: string;
}

const statusConfig: Record<string, { label: string; color: string; bgColor: string; icon: typeof CheckCircle2 }> = {
  normal: { label: "Normal", color: "text-success", bgColor: "bg-success/10", icon: CheckCircle2 },
  low: { label: "Niedrig", color: "text-warning", bgColor: "bg-warning/10", icon: AlertTriangle },
  high: { label: "Erhöht", color: "text-warning", bgColor: "bg-warning/10", icon: AlertTriangle },
  critical: { label: "Kritisch", color: "text-destructive", bgColor: "bg-destructive/10", icon: AlertCircle },
};

function formatDate(d: string) {
  const [y, m, day] = d.split("-");
  const months = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
  return `${parseInt(day)}. ${months[parseInt(m) - 1]} ${y}`;
}

function calcProgress(value: number, min: number | null, max: number | null): number {
  if (min === null || max === null) return 50;
  const range = max - min;
  const margin = range * 0.3;
  const low = min - margin;
  const high = max + margin;
  const pct = ((value - low) / (high - low)) * 100;
  return Math.max(0, Math.min(100, pct));
}

export default function LabResultDetail() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [result, setResult] = useState<{ date: string; label: string | null; notes: string | null } | null>(null);
  const [values, setValues] = useState<LabValue[]>([]);
  const [images, setImages] = useState<{ id: string; url: string }[]>([]);
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    if (!user || !id) return;
    setDeleting(true);
    await supabase.from("lab_values").delete().eq("lab_result_id", id).eq("user_id", user.id);
    await supabase.from("lab_images").delete().eq("lab_result_id", id).eq("user_id", user.id);
    const { error } = await supabase.from("lab_results").delete().eq("id", id).eq("user_id", user.id);
    setDeleting(false);
    if (error) {
      toast({ title: "Fehler", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Laborergebnis gelöscht" });
      navigate("/lab", { replace: true });
    }
  };

  useEffect(() => {
    if (!user || !id) return;
    const fetch = async () => {
      const { data: r } = await supabase
        .from("lab_results")
        .select("date, label, notes")
        .eq("id", id)
        .eq("user_id", user.id)
        .single();
      if (r) setResult(r);

      const { data: v } = await supabase
        .from("lab_values")
        .select("*")
        .eq("lab_result_id", id)
        .order("marker_name");
      if (v) setValues(v as LabValue[]);

      const { data: imgs } = await supabase
        .from("lab_images")
        .select("id, storage_path")
        .eq("lab_result_id", id);

      if (imgs && imgs.length > 0) {
        const withUrls = await Promise.all(
          imgs.map(async (img) => {
            const { data } = await supabase.storage.from("lab-images").createSignedUrl(img.storage_path, 3600);
            return { id: img.id, url: data?.signedUrl || "" };
          })
        );
        setImages(withUrls.filter(img => img.url));
      }
    };
    fetch();
  }, [user, id]);

  if (!result) return <div className="h-20 rounded-lg bg-card animate-pulse" />;

  const normalCount = values.filter(v => v.status === "normal").length;
  const warningCount = values.filter(v => v.status === "low" || v.status === "high").length;
  const criticalCount = values.filter(v => v.status === "critical").length;

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="sm" asChild>
          <Link to="/lab"><ArrowLeft className="mr-2 h-4 w-4" /> Zurück</Link>
        </Button>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive hover:bg-destructive/10">
              <Trash2 className="mr-2 h-4 w-4" /> Löschen
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Laborergebnis löschen?</AlertDialogTitle>
              <AlertDialogDescription>
                „{result.label || "Laborergebnis"}" vom {formatDate(result.date)} wird unwiderruflich gelöscht — inklusive aller Werte und Bilder.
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

      <div>
        <h1 className="text-2xl font-display font-bold tracking-tight">{result.label || "Laborergebnis"}</h1>
        <p className="text-muted-foreground text-sm">{formatDate(result.date)}</p>
        {result.notes && <p className="text-sm mt-1 text-muted-foreground italic">{result.notes}</p>}
      </div>

      {/* Summary badges */}
      {values.length > 0 && (
        <div className="flex items-center gap-3">
          {normalCount > 0 && (
            <div className="flex items-center gap-1.5 text-success">
              <CheckCircle2 className="h-4 w-4" />
              <span className="text-sm font-medium">{normalCount} Normal</span>
            </div>
          )}
          {warningCount > 0 && (
            <div className="flex items-center gap-1.5 text-warning">
              <AlertTriangle className="h-4 w-4" />
              <span className="text-sm font-medium">{warningCount} Auffällig</span>
            </div>
          )}
          {criticalCount > 0 && (
            <div className="flex items-center gap-1.5 text-destructive">
              <AlertCircle className="h-4 w-4" />
              <span className="text-sm font-medium">{criticalCount} Kritisch</span>
            </div>
          )}
        </div>
      )}

      {/* Values */}
      {values.length > 0 && (
        <div className="space-y-3">
          {values.map((v) => {
            const config = statusConfig[v.status] || statusConfig.normal;
            const Icon = config.icon;
            const progress = calcProgress(v.value, v.reference_min, v.reference_max);

            return (
              <Card key={v.id} className="border-border/50 overflow-hidden">
                <CardContent className="py-4 px-4">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <p className="font-medium text-sm">{v.marker_name}</p>
                      <p className="text-xl font-display font-bold mt-0.5">
                        {v.value} <span className="text-sm font-normal text-muted-foreground">{v.unit}</span>
                      </p>
                    </div>
                    <Badge className={`${config.bgColor} ${config.color} border-0 gap-1`}>
                      <Icon className="h-3 w-3" />
                      {config.label}
                    </Badge>
                  </div>

                  {(v.reference_min !== null || v.reference_max !== null) && (
                    <div>
                      <div className="relative h-2 rounded-full bg-accent overflow-hidden">
                        {/* Normal range indicator */}
                        <div
                          className="absolute h-full bg-success/20 rounded-full"
                          style={{
                            left: `${v.reference_min !== null ? calcProgress(v.reference_min, v.reference_min, v.reference_max) : 0}%`,
                            right: `${v.reference_max !== null ? 100 - calcProgress(v.reference_max, v.reference_min, v.reference_max) : 0}%`,
                          }}
                        />
                        {/* Value dot */}
                        <div
                          className={`absolute top-1/2 -translate-y-1/2 h-3 w-3 rounded-full border-2 border-background ${
                            v.status === "normal" ? "bg-success" : v.status === "critical" ? "bg-destructive" : "bg-warning"
                          }`}
                          style={{ left: `${progress}%`, transform: "translate(-50%, -50%)" }}
                        />
                      </div>
                      <div className="flex justify-between mt-1">
                        <span className="text-[10px] text-muted-foreground">{v.reference_min ?? ""}</span>
                        <span className="text-[10px] text-muted-foreground">{v.reference_max ?? ""}</span>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {images.length > 0 && (
        <Card className="border-border/50">
          <CardHeader>
            <CardTitle className="text-base font-display">Laborzettel</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {images.map((img) => (
              <a key={img.id} href={img.url} target="_blank" rel="noopener noreferrer">
                <img src={img.url} alt="Laborzettel" className="rounded-lg w-full object-cover hover:opacity-80 transition-opacity" />
              </a>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

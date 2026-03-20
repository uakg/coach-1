import { useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { parseGymBookCsv, type ParsedSession } from "@/lib/csv-parser";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Upload, Check, AlertTriangle } from "lucide-react";

export default function TrainingImport() {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [sessions, setSessions] = useState<ParsedSession[]>([]);
  const [duplicates, setDuplicates] = useState<Set<string>>(new Set());
  const [importing, setImporting] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  const processFile = useCallback(
    async (file: File) => {
      if (!user) return;
      const buffer = await file.arrayBuffer();
      const parsed = parseGymBookCsv(buffer);
      setSessions(parsed);

      // Check duplicates
      const { data: existing } = await supabase
        .from("training_sessions")
        .select("date, name")
        .eq("user_id", user.id);

      const existingKeys = new Set(existing?.map((e) => `${e.date}__${e.name}`) || []);
      const dupes = new Set<string>();
      for (const s of parsed) {
        if (existingKeys.has(`${s.date}__${s.name}`)) dupes.add(`${s.date}__${s.name}`);
      }
      setDuplicates(dupes);
    },
    [user]
  );

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processFile(file);
  };

  const handleImport = async () => {
    if (!user) return;
    setImporting(true);

    try {
      for (const session of sessions) {
        const key = `${session.date}__${session.name}`;
        if (duplicates.has(key)) continue;

        const { data: inserted, error: sessionError } = await supabase
          .from("training_sessions")
          .insert({ user_id: user.id, date: session.date, name: session.name })
          .select("id")
          .single();

        if (sessionError || !inserted) throw sessionError;

        const setsToInsert = session.sets.map((s) => ({
          session_id: inserted.id,
          user_id: user.id,
          exercise_name: s.exerciseName,
          body_area: s.bodyArea,
          primary_muscles: s.primaryMuscles,
          secondary_muscles: s.secondaryMuscles || null,
          set_type: s.setType,
          reps: s.reps,
          duration_minutes: s.durationMinutes,
          weight_kg: s.weightKg,
          skipped: s.skipped,
          time_logged: s.time || null,
        }));

        const { error: setsError } = await supabase.from("training_sets").insert(setsToInsert);
        if (setsError) throw setsError;
      }

      toast({ title: "Import erfolgreich", description: `${sessions.length - duplicates.size} Sessions importiert.` });
      navigate("/training");
    } catch (err: any) {
      toast({ title: "Import fehlgeschlagen", description: err.message, variant: "destructive" });
    } finally {
      setImporting(false);
    }
  };

  const newSessions = sessions.filter((s) => !duplicates.has(`${s.date}__${s.name}`));

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-display font-bold tracking-tight">CSV Import</h1>
        <p className="text-muted-foreground text-sm mt-1">GymBook CSV-Export hochladen</p>
      </div>

      <div
        className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors cursor-pointer ${
          dragOver ? "border-primary bg-primary/5" : "border-border hover:border-muted-foreground"
        }`}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onClick={() => document.getElementById("csv-input")?.click()}
      >
        <Upload className="h-10 w-10 mx-auto text-muted-foreground mb-3" />
        <p className="text-sm text-muted-foreground">CSV-Datei hierher ziehen oder klicken</p>
        <input id="csv-input" type="file" accept=".csv" className="hidden" onChange={handleFileChange} />
      </div>

      {sessions.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-lg font-display font-semibold">Erkannte Sessions ({sessions.length})</h2>
          {sessions.map((s) => {
            const key = `${s.date}__${s.name}`;
            const isDupe = duplicates.has(key);
            return (
              <Card key={key} className={isDupe ? "opacity-50" : ""}>
                <CardContent className="flex items-center justify-between py-3 px-4">
                  <div>
                    <p className="font-medium text-sm">{s.name}</p>
                    <p className="text-xs text-muted-foreground">{s.date} · {s.sets.length} Sätze</p>
                  </div>
                  {isDupe ? (
                    <span className="flex items-center gap-1 text-xs text-warning">
                      <AlertTriangle className="h-3 w-3" /> Duplikat
                    </span>
                  ) : (
                    <Check className="h-4 w-4 text-success" />
                  )}
                </CardContent>
              </Card>
            );
          })}

          <Button onClick={handleImport} disabled={importing || newSessions.length === 0} className="w-full">
            {importing ? "Importiere..." : `${newSessions.length} Sessions importieren`}
          </Button>
        </div>
      )}
    </div>
  );
}

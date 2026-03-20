import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { LAB_MARKERS, calcLabStatus, type LabMarkerPreset } from "@/lib/lab-markers";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Plus, Trash2, Upload, ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";

interface LabValueEntry {
  id: string;
  marker_name: string;
  value: string;
  unit: string;
  reference_min: string;
  reference_max: string;
}

export default function LabResultNew() {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [label, setLabel] = useState("");
  const [notes, setNotes] = useState("");
  const [values, setValues] = useState<LabValueEntry[]>([]);
  const [files, setFiles] = useState<File[]>([]);
  const [saving, setSaving] = useState(false);

  const addValue = () => {
    setValues([...values, {
      id: crypto.randomUUID(),
      marker_name: "",
      value: "",
      unit: "",
      reference_min: "",
      reference_max: "",
    }]);
  };

  const updateValue = (id: string, field: keyof LabValueEntry, val: string) => {
    setValues(values.map((v) => v.id === id ? { ...v, [field]: val } : v));
  };

  const selectPreset = (id: string, preset: LabMarkerPreset) => {
    setValues(values.map((v) =>
      v.id === id
        ? {
            ...v,
            marker_name: preset.name,
            unit: preset.unit,
            reference_min: preset.referenceMin?.toString() || "",
            reference_max: preset.referenceMax?.toString() || "",
          }
        : v
    ));
  };

  const removeValue = (id: string) => {
    setValues(values.filter((v) => v.id !== id));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);

    try {
      const { data: result, error } = await supabase
        .from("lab_results")
        .insert({ user_id: user.id, date, label: label || null, notes: notes || null })
        .select("id")
        .single();

      if (error || !result) throw error;

      // Insert values
      if (values.length > 0) {
        const toInsert = values
          .filter((v) => v.marker_name && v.value)
          .map((v) => {
            const numVal = parseFloat(v.value.replace(",", "."));
            const refMin = v.reference_min ? parseFloat(v.reference_min.replace(",", ".")) : null;
            const refMax = v.reference_max ? parseFloat(v.reference_max.replace(",", ".")) : null;
            return {
              lab_result_id: result.id,
              user_id: user.id,
              marker_name: v.marker_name,
              value: numVal,
              unit: v.unit,
              reference_min: refMin,
              reference_max: refMax,
              status: calcLabStatus(numVal, refMin, refMax),
            };
          });

        if (toInsert.length > 0) {
          const { error: valError } = await supabase.from("lab_values").insert(toInsert);
          if (valError) throw valError;
        }
      }

      // Upload images
      for (const file of files.slice(0, 3)) {
        const path = `${user.id}/${result.id}/${file.name}`;
        const { error: uploadError } = await supabase.storage.from("lab-images").upload(path, file);
        if (uploadError) {
          console.error("Upload error:", uploadError);
          continue;
        }
        await supabase.from("lab_images").insert({
          lab_result_id: result.id,
          user_id: user.id,
          storage_path: path,
        });
      }

      toast({ title: "Laborergebnis gespeichert" });
      navigate(`/lab/${result.id}`);
    } catch (err: any) {
      toast({ title: "Fehler", description: err?.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <Button variant="ghost" size="sm" asChild>
        <Link to="/lab"><ArrowLeft className="mr-2 h-4 w-4" /> Zurück</Link>
      </Button>

      <h1 className="text-2xl font-display font-bold tracking-tight">Neues Laborergebnis</h1>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1">
            <Label>Datum *</Label>
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
          </div>
          <div className="space-y-1">
            <Label>Bezeichnung</Label>
            <Input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="z.B. Großes Blutbild März 2026" />
          </div>
        </div>

        <div className="space-y-1">
          <Label>Notizen</Label>
          <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} />
        </div>

        {/* Image upload */}
        <div className="space-y-2">
          <Label>Fotos des Laborzettels (max. 3)</Label>
          <div
            className="border-2 border-dashed rounded-lg p-4 text-center cursor-pointer hover:border-muted-foreground transition-colors"
            onClick={() => document.getElementById("lab-images")?.click()}
          >
            <Upload className="h-6 w-6 mx-auto text-muted-foreground mb-1" />
            <p className="text-xs text-muted-foreground">Bilder auswählen</p>
            <input
              id="lab-images"
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => setFiles(Array.from(e.target.files || []).slice(0, 3))}
            />
          </div>
          {files.length > 0 && (
            <p className="text-xs text-muted-foreground">{files.length} Datei(en) ausgewählt</p>
          )}
        </div>

        {/* Lab values */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <Label className="text-base">Werte</Label>
            <Button type="button" variant="secondary" size="sm" onClick={addValue}>
              <Plus className="mr-1 h-3 w-3" /> Wert hinzufügen
            </Button>
          </div>

          {values.map((v) => (
            <Card key={v.id}>
              <CardContent className="pt-4 space-y-3">
                <div className="flex gap-2">
                  <div className="flex-1 space-y-1">
                    <Label className="text-xs">Marker</Label>
                    <Select
                      value={LAB_MARKERS.find((m) => m.name === v.marker_name) ? v.marker_name : "__custom"}
                      onValueChange={(val) => {
                        if (val === "__custom") return;
                        const preset = LAB_MARKERS.find((m) => m.name === val);
                        if (preset) selectPreset(v.id, preset);
                      }}
                    >
                      <SelectTrigger><SelectValue placeholder="Marker wählen" /></SelectTrigger>
                      <SelectContent>
                        {LAB_MARKERS.map((m) => (
                          <SelectItem key={m.name} value={m.name}>{m.name}</SelectItem>
                        ))}
                        <SelectItem value="__custom">Eigener Marker...</SelectItem>
                      </SelectContent>
                    </Select>
                    {(!LAB_MARKERS.find((m) => m.name === v.marker_name) || v.marker_name === "") && (
                      <Input
                        value={v.marker_name}
                        onChange={(e) => updateValue(v.id, "marker_name", e.target.value)}
                        placeholder="Markername"
                        className="mt-1"
                      />
                    )}
                  </div>
                  <Button type="button" variant="ghost" size="icon" onClick={() => removeValue(v.id)} className="self-start mt-5">
                    <Trash2 className="h-4 w-4 text-muted-foreground" />
                  </Button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <div className="space-y-1">
                    <Label className="text-xs">Wert *</Label>
                    <Input value={v.value} onChange={(e) => updateValue(v.id, "value", e.target.value)} inputMode="decimal" />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Einheit</Label>
                    <Input value={v.unit} onChange={(e) => updateValue(v.id, "unit", e.target.value)} />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Ref min</Label>
                    <Input value={v.reference_min} onChange={(e) => updateValue(v.id, "reference_min", e.target.value)} inputMode="decimal" />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Ref max</Label>
                    <Input value={v.reference_max} onChange={(e) => updateValue(v.id, "reference_max", e.target.value)} inputMode="decimal" />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <Button type="submit" className="w-full" disabled={saving}>
          {saving ? "Speichern..." : "Laborergebnis speichern"}
        </Button>
      </form>
    </div>
  );
}

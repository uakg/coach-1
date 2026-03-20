import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { Plus, LogOut, Trash2, AlertTriangle } from "lucide-react";

interface PersonalNote {
  id: string;
  category: string;
  content: string;
  is_active: boolean;
  created_at: string;
}

const CATEGORIES = [
  { value: "injury", label: "Verletzung / Einschränkung", bg: "bg-destructive/15 text-destructive border-destructive/20" },
  { value: "condition", label: "Gesundheitszustand", bg: "bg-warning/15 text-warning border-warning/20" },
  { value: "goal", label: "Ziel", bg: "bg-primary/15 text-primary border-primary/20" },
  { value: "allergy", label: "Allergie / Unverträglichkeit", bg: "bg-warning/15 text-warning border-warning/20" },
  { value: "general", label: "Allgemein", bg: "bg-muted text-muted-foreground border-border" },
];

export default function Profile() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [profile, setProfile] = useState({ name: "", birthdate: "", height_cm: "" });
  const [notes, setNotes] = useState<PersonalNote[]>([]);
  const [noteOpen, setNoteOpen] = useState(false);
  const [newNote, setNewNote] = useState({ category: "general", content: "" });
  const [saving, setSaving] = useState(false);

  const fetchData = async () => {
    if (!user) return;
    const { data: p } = await supabase.from("profiles").select("name, birthdate, height_cm").eq("id", user.id).single();
    if (p) setProfile({ name: p.name || "", birthdate: p.birthdate || "", height_cm: p.height_cm?.toString() || "" });

    const { data: n } = await supabase
      .from("personal_notes")
      .select("*")
      .eq("user_id", user.id)
      .order("is_active", { ascending: false })
      .order("created_at", { ascending: false });
    if (n) setNotes(n as PersonalNote[]);
  };

  useEffect(() => { fetchData(); }, [user]);

  const saveProfile = async () => {
    if (!user) return;
    setSaving(true);
    const { error } = await supabase.from("profiles").update({
      name: profile.name || null,
      birthdate: profile.birthdate || null,
      height_cm: profile.height_cm ? parseInt(profile.height_cm) : null,
    }).eq("id", user.id);
    setSaving(false);
    if (error) toast({ title: "Fehler", description: error.message, variant: "destructive" });
    else toast({ title: "Profil gespeichert" });
  };

  const addNote = async () => {
    if (!user || !newNote.content) return;
    const { error } = await supabase.from("personal_notes").insert({
      user_id: user.id,
      category: newNote.category,
      content: newNote.content,
    });
    if (error) toast({ title: "Fehler", description: error.message, variant: "destructive" });
    else {
      toast({ title: "Hinweis gespeichert" });
      setNoteOpen(false);
      setNewNote({ category: "general", content: "" });
      fetchData();
    }
  };

  const toggleNote = async (id: string, currentActive: boolean) => {
    await supabase.from("personal_notes").update({ is_active: !currentActive }).eq("id", id);
    fetchData();
  };

  const activeNotes = notes.filter((n) => n.is_active);
  const inactiveNotes = notes.filter((n) => !n.is_active);

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-display font-bold tracking-tight">Profil</h1>
        {user?.email && <p className="text-xs text-muted-foreground">{user.email}</p>}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base font-display">Persönliche Daten</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="space-y-1">
            <Label>Name</Label>
            <Input value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} />
          </div>
          <div className="space-y-1">
            <Label>Geburtsdatum (TT.MM.JJJJ)</Label>
            <Input
              type="date"
              value={profile.birthdate}
              onChange={(e) => setProfile({ ...profile, birthdate: e.target.value })}
              placeholder="TT.MM.JJJJ"
              lang="de-DE"
            />
          </div>
          <div className="space-y-1">
            <Label>Größe (cm)</Label>
            <Input type="number" value={profile.height_cm} onChange={(e) => setProfile({ ...profile, height_cm: e.target.value })} />
          </div>
          <Button onClick={saveProfile} disabled={saving}>{saving ? "Speichern..." : "Speichern"}</Button>
        </CardContent>
      </Card>

      <div className="flex items-center justify-between">
        <h2 className="text-lg font-display font-semibold">Persönliche Hinweise</h2>
        <Dialog open={noteOpen} onOpenChange={setNoteOpen}>
          <DialogTrigger asChild>
            <Button size="sm"><Plus className="mr-2 h-4 w-4" /> Neuer Eintrag</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="font-display">Neuer Hinweis</DialogTitle>
            </DialogHeader>
            <div className="space-y-3">
              <div className="space-y-1">
                <Label>Kategorie</Label>
                <Select value={newNote.category} onValueChange={(v) => setNewNote({ ...newNote, category: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map((c) => (
                      <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Beschreibung</Label>
                <Textarea value={newNote.content} onChange={(e) => setNewNote({ ...newNote, content: e.target.value })} placeholder="z.B. Nabelbruch — kein schweres Kreuzheben" />
              </div>
              <Button onClick={addNote} className="w-full">Speichern</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {CATEGORIES.map((cat) => {
        const catNotes = activeNotes.filter((n) => n.category === cat.value);
        if (catNotes.length === 0) return null;
        return (
          <div key={cat.value} className="space-y-2">
            <div className="flex items-center gap-2">
              <Badge variant="outline" className={`text-[10px] ${cat.bg}`}>{cat.label}</Badge>
            </div>
            {catNotes.map((n) => (
              <Card key={n.id}>
                <CardContent className="flex items-center justify-between py-3 px-4">
                  <p className="text-sm">{n.content}</p>
                  <Button variant="ghost" size="sm" onClick={() => toggleNote(n.id, true)} className="text-xs text-muted-foreground">
                    Deaktivieren
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        );
      })}

      {inactiveNotes.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-medium text-muted-foreground">Deaktiviert</h3>
          {inactiveNotes.map((n) => (
            <Card key={n.id} className="opacity-50">
              <CardContent className="flex items-center justify-between py-3 px-4">
                <p className="text-sm">{n.content}</p>
                <Button variant="ghost" size="sm" onClick={() => toggleNote(n.id, false)} className="text-xs">
                  Aktivieren
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
      {/* Danger Zone */}
      <div className="pt-4 border-t border-border/30 space-y-3">
        <div className="flex items-center gap-2 mb-2">
          <AlertTriangle className="h-4 w-4 text-destructive" />
          <h2 className="text-sm font-display font-semibold text-destructive">Gefahrenzone</h2>
        </div>

        <ResetButton
          label="Alle Trainingsdaten löschen"
          description="Alle Trainingseinheiten und Sätze werden unwiderruflich gelöscht."
          onConfirm={async () => {
            if (!user) return;
            await supabase.from("training_sets").delete().eq("user_id", user.id);
            await supabase.from("training_sessions").delete().eq("user_id", user.id);
            toast({ title: "Trainingsdaten gelöscht" });
          }}
        />
        <ResetButton
          label="Alle Körperdaten löschen"
          description="Alle Messungen (Gewicht, Umfänge, etc.) werden unwiderruflich gelöscht."
          onConfirm={async () => {
            if (!user) return;
            await supabase.from("body_measurements").delete().eq("user_id", user.id);
            toast({ title: "Körperdaten gelöscht" });
          }}
        />
        <ResetButton
          label="Alle Blutwerte löschen"
          description="Alle Laborergebnisse, Werte und Bilder werden unwiderruflich gelöscht."
          onConfirm={async () => {
            if (!user) return;
            await supabase.from("lab_values").delete().eq("user_id", user.id);
            await supabase.from("lab_images").delete().eq("user_id", user.id);
            await supabase.from("lab_results").delete().eq("user_id", user.id);
            toast({ title: "Blutwerte gelöscht" });
          }}
        />
      </div>

      {/* Logout */}
      <div className="pt-4 border-t border-border/30">
        <Button
          variant="outline"
          className="w-full text-destructive border-destructive/30 hover:bg-destructive/10"
          onClick={async () => {
            await supabase.auth.signOut();
            navigate("/auth");
          }}
        >
          <LogOut className="mr-2 h-4 w-4" /> Abmelden
        </Button>
      </div>
    </div>
  );
}

function ResetButton({ label, description, onConfirm }: { label: string; description: string; onConfirm: () => Promise<void> }) {
  const [loading, setLoading] = useState(false);
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="outline" size="sm" className="w-full justify-start text-destructive border-destructive/20 hover:bg-destructive/10">
          <Trash2 className="mr-2 h-4 w-4" /> {label}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{label}?</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Abbrechen</AlertDialogCancel>
          <AlertDialogAction
            disabled={loading}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            onClick={async () => { setLoading(true); await onConfirm(); setLoading(false); }}
          >
            {loading ? "Löschen..." : "Endgültig löschen"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

import { supabase } from "@/integrations/supabase/client";

export interface TrainingExportData {
  session_id: string;
  session_date: string;
  session_name: string;
  exercise_name: string;
  body_area: string;
  primary_muscles: string;
  set_number: number;
  weight_kg: number | null;
  reps: number | null;
  duration_minutes: number | null;
  distance_km: number | null;
  skipped: boolean;
  notes: string | null;
  created_at: string;
}

export async function exportTrainingData(userId: string): Promise<TrainingExportData[]> {
  const { data, error } = await supabase
    .from("training_sessions")
    .select(`
      id,
      date,
      name,
      training_sets (
        exercise_name,
        body_area,
        primary_muscles,
        set_number,
        weight_kg,
        reps,
        duration_minutes,
        distance_km,
        skipped,
        notes,
        created_at
      )
    `)
    .eq("user_id", userId)
    .order("date", { ascending: false });

  if (error) {
    throw new Error(`Export failed: ${error.message}`);
  }

  const exportData: TrainingExportData[] = [];

  data?.forEach((session: any) => {
    session.training_sets?.forEach((set: any) => {
      exportData.push({
        session_id: session.id,
        session_date: session.date,
        session_name: session.name,
        exercise_name: set.exercise_name,
        body_area: set.body_area,
        primary_muscles: set.primary_muscles,
        set_number: set.set_number,
        weight_kg: set.weight_kg,
        reps: set.reps,
        duration_minutes: set.duration_minutes,
        distance_km: set.distance_km,
        skipped: set.skipped,
        notes: set.notes,
        created_at: set.created_at,
      });
    });
  });

  return exportData;
}
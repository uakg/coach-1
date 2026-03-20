import { supabase } from "@/integrations/supabase/client";

export interface LabExportData {
  result_id: string;
  result_date: string;
  result_label: string | null;
  parameter_name: string;
  value: number;
  unit: string;
  reference_min: number | null;
  reference_max: number | null;
  status: string;
  notes: string | null;
  created_at: string;
}

export async function exportLabData(userId: string): Promise<LabExportData[]> {
  const { data, error } = await supabase
    .from("lab_results")
    .select(`
      id,
      date,
      label,
      lab_values (
        parameter_name,
        value,
        unit,
        reference_min,
        reference_max,
        status,
        notes,
        created_at
      )
    `)
    .eq("user_id", userId)
    .order("date", { ascending: false });

  if (error) {
    throw new Error(`Export failed: ${error.message}`);
  }

  const exportData: LabExportData[] = [];

  data?.forEach((result: any) => {
    result.lab_values?.forEach((value: any) => {
      exportData.push({
        result_id: result.id,
        result_date: result.date,
        result_label: result.label,
        parameter_name: value.parameter_name,
        value: value.value,
        unit: value.unit,
        reference_min: value.reference_min,
        reference_max: value.reference_max,
        status: value.status,
        notes: value.notes,
        created_at: value.created_at,
      });
    });
  });

  return exportData;
}
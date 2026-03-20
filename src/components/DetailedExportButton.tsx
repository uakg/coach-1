import { useState } from "react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Download, FileSpreadsheet, FileJson, Database } from "lucide-react";
import { downloadCSV, downloadJSON, formatDateForFilename } from "@/lib/export-utils";
import { exportTrainingData } from "@/lib/training-export";
import { exportLabData } from "@/lib/lab-export";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/lib/auth-context";

interface DetailedExportButtonProps {
  data: any[];
  filename: string;
  type: 'training' | 'body' | 'lab';
  disabled?: boolean;
}

export function DetailedExportButton({ data, filename, type, disabled = false }: DetailedExportButtonProps) {
  const [isExporting, setIsExporting] = useState(false);
  const { toast } = useToast();
  const { user } = useAuth();

  const handleBasicExport = async (format: 'csv' | 'json') => {
    if (data.length === 0) {
      toast({
        title: "Keine Daten zum Exportieren",
        description: "Es sind keine Daten verfügbar, die exportiert werden können.",
        variant: "destructive",
      });
      return;
    }

    setIsExporting(true);
    try {
      const dateStr = formatDateForFilename();
      const fullFilename = `${filename}_basic_${dateStr}`;

      if (format === 'csv') {
        downloadCSV(data, fullFilename);
        toast({
          title: "CSV Export erfolgreich",
          description: `${data.length} Einträge als ${fullFilename}.csv exportiert.`,
        });
      } else {
        downloadJSON(data, fullFilename);
        toast({
          title: "JSON Export erfolgreich",
          description: `${data.length} Einträge als ${fullFilename}.json exportiert.`,
        });
      }
    } catch (error) {
      toast({
        title: "Export fehlgeschlagen",
        description: "Beim Exportieren der Daten ist ein Fehler aufgetreten.",
        variant: "destructive",
      });
    } finally {
      setIsExporting(false);
    }
  };

  const handleDetailedExport = async (format: 'csv' | 'json') => {
    if (!user) return;

    setIsExporting(true);
    try {
      let detailedData: any[] = [];
      const dateStr = formatDateForFilename();

      if (type === 'training') {
        detailedData = await exportTrainingData(user.id);
      } else if (type === 'lab') {
        detailedData = await exportLabData(user.id);
      } else {
        // Für body data verwenden wir die basic data, da sie bereits detailliert sind
        detailedData = data;
      }

      if (detailedData.length === 0) {
        toast({
          title: "Keine Daten zum Exportieren",
          description: "Es sind keine detaillierten Daten verfügbar.",
          variant: "destructive",
        });
        return;
      }

      const fullFilename = `${filename}_detailed_${dateStr}`;

      if (format === 'csv') {
        downloadCSV(detailedData, fullFilename);
        toast({
          title: "Detaillierter CSV Export erfolgreich",
          description: `${detailedData.length} Einträge als ${fullFilename}.csv exportiert.`,
        });
      } else {
        downloadJSON(detailedData, fullFilename);
        toast({
          title: "Detaillierter JSON Export erfolgreich",
          description: `${detailedData.length} Einträge als ${fullFilename}.json exportiert.`,
        });
      }
    } catch (error) {
      toast({
        title: "Export fehlgeschlagen",
        description: "Beim Exportieren der detaillierten Daten ist ein Fehler aufgetreten.",
        variant: "destructive",
      });
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" disabled={disabled || isExporting}>
          <Download className="w-4 h-4 mr-2" />
          {isExporting ? "Exportiere..." : "Exportieren"}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem onClick={() => handleBasicExport('csv')}>
          <FileSpreadsheet className="w-4 h-4 mr-2" />
          Übersicht als CSV
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => handleBasicExport('json')}>
          <FileJson className="w-4 h-4 mr-2" />
          Übersicht als JSON
        </DropdownMenuItem>
        {(type === 'training' || type === 'lab') && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => handleDetailedExport('csv')}>
              <Database className="w-4 h-4 mr-2" />
              Detailliert als CSV
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => handleDetailedExport('json')}>
              <Database className="w-4 h-4 mr-2" />
              Detailliert als JSON
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
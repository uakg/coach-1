import { useState } from "react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Download, FileSpreadsheet, FileJson } from "lucide-react";
import { downloadCSV, downloadJSON, formatDateForFilename } from "@/lib/export-utils";
import { useToast } from "@/hooks/use-toast";

interface ExportButtonProps {
  data: any[];
  filename: string;
  disabled?: boolean;
}

export function ExportButton({ data, filename, disabled = false }: ExportButtonProps) {
  const [isExporting, setIsExporting] = useState(false);
  const { toast } = useToast();

  const handleExport = async (format: 'csv' | 'json') => {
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
      const fullFilename = `${filename}_${dateStr}`;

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

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" disabled={disabled || isExporting}>
          <Download className="w-4 h-4 mr-2" />
          {isExporting ? "Exportiere..." : "Exportieren"}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem onClick={() => handleExport('csv')}>
          <FileSpreadsheet className="w-4 h-4 mr-2" />
          Als CSV
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => handleExport('json')}>
          <FileJson className="w-4 h-4 mr-2" />
          Als JSON
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
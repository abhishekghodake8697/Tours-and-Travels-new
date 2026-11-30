"use client";

import { useState } from "react";
import { FileSpreadsheet, Loader2 } from "lucide-react";

interface ExportEnquiriesButtonProps {
  disabled?: boolean;
}

/**
 * Triggers download of all customer enquiries as an Excel (.xlsx) spreadsheet.
 */
export function ExportEnquiriesButton({
  disabled = false,
}: ExportEnquiriesButtonProps) {
  const [exporting, setExporting] = useState(false);

  const handleExport = async () => {
    if (exporting || disabled) return;
    setExporting(true);

    try {
      const res = await fetch("/api/admin/enquiries/export", {
        method: "GET",
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => null);
        throw new Error(errData?.error || "Failed to export enquiries.");
      }

      const blob = await res.blob();
      const disposition = res.headers.get("Content-Disposition") || "";
      const match = disposition.match(/filename="([^"]+)"/);
      const filename =
        match?.[1] ||
        `customer-enquiries-${new Date().toISOString().slice(0, 10)}.xlsx`;

      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      alert(
        err instanceof Error
          ? err.message
          : "Unable to export enquiries to Excel right now."
      );
    } finally {
      setExporting(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleExport}
      disabled={exporting || disabled}
      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 disabled:opacity-50 disabled:cursor-not-allowed text-emerald-300 border border-emerald-500/30 text-xs font-bold transition-all cursor-pointer"
      title="Download all customer enquiries as an Excel (.xlsx) file"
    >
      {exporting ? (
        <Loader2 className="w-3.5 h-3.5 animate-spin" />
      ) : (
        <FileSpreadsheet className="w-3.5 h-3.5" />
      )}
      <span>{exporting ? "Exporting..." : "Export to Excel"}</span>
    </button>
  );
}

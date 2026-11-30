"use client";

import { useState, useEffect } from "react";
import {
  FileText,
  Save,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Plus,
  Trash2,
  Info,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import { RateConfig } from "@/types";

export default function AdminBillingTermsPage() {
  const [terms, setTerms] = useState<string[]>([]);
  const [notes, setNotes] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [newTerm, setNewTerm] = useState("");
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    fetchBillingTerms();
  }, []);

  const fetchBillingTerms = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/admin/rates");
      if (!res.ok) throw new Error("Failed to load billing terms.");
      const data: RateConfig = await res.json();
      setTerms(Array.isArray(data.terms) ? data.terms : []);
      setNotes(data.notes ?? "");
    } catch {
      setMessage({
        type: "error",
        text: "Failed to load billing terms & conditions.",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);

    const cleanedTerms = terms.map((t) => t.trim()).filter(Boolean);
    const cleanedNotes = notes.trim();

    try {
      const res = await fetch("/api/admin/rates", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          terms: cleanedTerms,
          notes: cleanedNotes,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed");

      setTerms(cleanedTerms);
      setNotes(cleanedNotes);
      setMessage({
        type: "success",
        text: "Billing Terms & Transparent Conditions published! The live website reflects these updates immediately.",
      });
    } catch (err: unknown) {
      setMessage({
        type: "error",
        text:
          err instanceof Error
            ? err.message
            : "Failed to update billing terms.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleAddTerm = () => {
    const trimmed = newTerm.trim();
    if (!trimmed) return;
    setTerms((prev) => [...prev, trimmed]);
    setNewTerm("");
  };

  const handleUpdateTerm = (index: number, value: string) => {
    setTerms((prev) => prev.map((t, i) => (i === index ? value : t)));
  };

  const handleMoveTerm = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= terms.length) return;
    setTerms((prev) => {
      const copy = [...prev];
      [copy[index], copy[target]] = [copy[target], copy[index]];
      return copy;
    });
  };

  const handleRemoveTerm = (index: number) => {
    setTerms((prev) => prev.filter((_, i) => i !== index));
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 text-amber-400 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-white/10">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight flex items-center gap-2">
            <FileText className="w-6 h-6 text-amber-400" />
            <span>Billing Terms &amp; Transparent Conditions</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Manage the billing rules, KM calculation terms, and quotation disclaimers displayed on the website.
          </p>
        </div>

        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-black text-sm shadow-xl shadow-amber-400/20 transition-all hover:scale-[1.02] disabled:opacity-50"
        >
          {saving ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Saving...</span>
            </>
          ) : (
            <>
              <Save className="w-4 h-4" />
              <span>Save &amp; Publish</span>
            </>
          )}
        </button>
      </div>

      {message && (
        <div
          className={`p-4 rounded-2xl flex items-center gap-3 text-sm animate-in fade-in ${
            message.type === "success"
              ? "bg-emerald-500/10 border border-emerald-500/30 text-emerald-300"
              : "bg-rose-500/10 border border-rose-500/30 text-rose-300"
          }`}
        >
          {message.type === "success" ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 text-rose-400 shrink-0" />
          )}
          <span>{message.text}</span>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        {/* Editable Conditions List */}
        <div className="glass-panel rounded-3xl p-6 sm:p-8 border border-white/10 space-y-5">
          <div className="flex items-center justify-between border-b border-white/10 pb-4">
            <div className="flex items-center gap-2 text-amber-400 font-bold text-sm uppercase tracking-wider">
              <FileText className="w-4 h-4" />
              <span>Billing Terms &amp; Conditions ({terms.length})</span>
            </div>
          </div>

          <div className="space-y-3">
            {terms.map((term, idx) => (
              <div
                key={idx}
                className="flex items-center gap-2 bg-slate-900/70 border border-slate-700/80 rounded-xl p-2"
              >
                <span className="w-7 h-7 rounded-lg bg-amber-400/10 border border-amber-400/20 text-amber-400 text-xs font-bold flex items-center justify-center shrink-0">
                  {idx + 1}
                </span>

                <input
                  type="text"
                  value={term}
                  onChange={(e) => handleUpdateTerm(idx, e.target.value)}
                  placeholder="Enter billing condition..."
                  className="flex-1 bg-transparent px-2 py-1.5 text-sm text-white focus:outline-none"
                />

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleMoveTerm(idx, -1)}
                    disabled={idx === 0}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 disabled:opacity-30"
                    title="Move up"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMoveTerm(idx, 1)}
                    disabled={idx === terms.length - 1}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 disabled:opacity-30"
                    title="Move down"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemoveTerm(idx)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10"
                    title="Delete condition"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Add new condition */}
          <div className="flex flex-col sm:flex-row gap-2 pt-2">
            <input
              type="text"
              value={newTerm}
              onChange={(e) => setNewTerm(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleAddTerm();
                }
              }}
              placeholder="Add a new billing term or condition..."
              className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
            />
            <button
              type="button"
              onClick={handleAddTerm}
              className="flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-400 border border-slate-700 text-xs font-bold transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Add Condition</span>
            </button>
          </div>
        </div>

        {/* Disclaimer Note */}
        <div className="glass-panel rounded-3xl p-6 sm:p-8 border border-white/10 space-y-4">
          <label className="flex items-center gap-2 text-amber-400 font-bold text-sm uppercase tracking-wider">
            <Info className="w-4 h-4" />
            <span>Quotation Disclaimer Note</span>
          </label>
          <textarea
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g. Prices shown are per-KM rates. All rates exclude Toll, TP, Tax and Parking. Final quotation is confirmed upon route review and date availability."
            className="w-full bg-slate-900 border border-slate-700 rounded-xl p-3.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
          />
        </div>

        {/* Live Website Preview */}
        <div className="glass-panel rounded-3xl p-6 sm:p-8 border border-amber-400/20 space-y-4">
          <div className="flex items-center gap-2 text-amber-400 font-extrabold text-sm uppercase tracking-wider">
            <FileText className="w-4 h-4" />
            <span>Website Preview — Billing Terms &amp; Transparent Conditions</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-slate-300">
            {terms
              .map((t) => t.trim())
              .filter(Boolean)
              .map((term, idx) => (
                <div key={idx} className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400 mt-1.5 shrink-0" />
                  <span>{term}</span>
                </div>
              ))}
          </div>

          {notes.trim() && (
            <div className="p-3 rounded-xl bg-amber-400/5 border border-amber-400/20 text-xs text-amber-300/90 flex items-start gap-2 mt-4">
              <Info className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{notes.trim()}</span>
            </div>
          )}
        </div>
      </form>
    </div>
  );
}

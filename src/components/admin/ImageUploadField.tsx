"use client";

/**
 * ImageUploadField
 *
 * A reusable admin image input that lets admins:
 *  1. Upload a JPG / JPEG / PNG file (drag-and-drop or click to browse).
 *  2. Fall back to pasting a URL if they prefer.
 *
 * On file selection it POSTs to /api/admin/upload-image, commits the file to
 * the GitHub repo, and returns the raw.githubusercontent.com CDN URL which is
 * stored as the image value — no external database needed.
 */

import { useRef, useState } from "react";
import Image from "next/image";
import { UploadCloud, Link2, X, Loader2, AlertCircle, CheckCircle2 } from "lucide-react";

interface ImageUploadFieldProps {
  /** Current image URL (controlled) */
  value: string;
  /** Called with the new URL after a successful upload or URL paste */
  onChange: (url: string) => void;
  /** Whether the field is required (default: false) */
  required?: boolean;
  /** Label shown above the field */
  label?: string;
}

type InputMode = "upload" | "url";

export function ImageUploadField({
  value,
  onChange,
  required = false,
  label = "Image",
}: ImageUploadFieldProps) {
  const [mode, setMode] = useState<InputMode>("upload");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = async (file: File) => {
    setUploadError(null);
    setUploadSuccess(false);

    // Client-side validation
    const allowed = ["image/jpeg", "image/jpg", "image/png"];
    if (!allowed.includes(file.type)) {
      setUploadError("Only JPG and PNG files are allowed.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setUploadError("File must be under 5 MB.");
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/admin/upload-image", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed.");

      onChange(data.url);
      setUploadSuccess(true);
    } catch (err: unknown) {
      setUploadError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
    // Reset so re-selecting the same file still triggers onChange
    e.target.value = "";
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  };

  const handleClear = () => {
    onChange("");
    setUploadSuccess(false);
    setUploadError(null);
  };

  return (
    <div className="space-y-2">
      {/* Label + mode toggle */}
      <div className="flex items-center justify-between">
        <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
          {label}
          {required && <span className="text-rose-400 ml-1">*</span>}
        </label>
        <div className="flex items-center gap-1 bg-slate-900 border border-slate-700 rounded-lg p-0.5">
          <button
            type="button"
            onClick={() => { setMode("upload"); setUploadError(null); }}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-[10px] font-bold transition-all ${
              mode === "upload"
                ? "bg-amber-400 text-slate-950"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <UploadCloud className="w-3 h-3" />
            Upload
          </button>
          <button
            type="button"
            onClick={() => { setMode("url"); setUploadError(null); }}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-[10px] font-bold transition-all ${
              mode === "url"
                ? "bg-amber-400 text-slate-950"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <Link2 className="w-3 h-3" />
            URL
          </button>
        </div>
      </div>

      {/* Upload mode */}
      {mode === "upload" && (
        <div
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          onClick={() => !uploading && fileInputRef.current?.click()}
          className={`relative flex flex-col items-center justify-center gap-2 border-2 border-dashed rounded-xl p-5 cursor-pointer transition-all ${
            dragOver
              ? "border-amber-400 bg-amber-400/10"
              : "border-slate-700 hover:border-amber-400/60 hover:bg-white/5"
          } ${uploading ? "opacity-70 cursor-wait" : ""}`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".jpg,.jpeg,.png,image/jpeg,image/png"
            className="hidden"
            onChange={handleInputChange}
          />

          {uploading ? (
            <>
              <Loader2 className="w-7 h-7 text-amber-400 animate-spin" />
              <span className="text-xs text-slate-400">Uploading to GitHub…</span>
            </>
          ) : (
            <>
              <UploadCloud className="w-7 h-7 text-slate-500" />
              <div className="text-center">
                <p className="text-xs font-semibold text-slate-300">
                  Drag & drop or <span className="text-amber-400 underline">click to browse</span>
                </p>
                <p className="text-[10px] text-slate-500 mt-0.5">JPG, JPEG or PNG — max 5 MB</p>
              </div>
            </>
          )}
        </div>
      )}

      {/* URL mode */}
      {mode === "url" && (
        <input
          type="url"
          required={required && !value}
          placeholder="https://images.unsplash.com/…"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-amber-400"
        />
      )}

      {/* Status messages */}
      {uploadError && (
        <div className="flex items-center gap-1.5 text-rose-400 text-xs">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          {uploadError}
        </div>
      )}
      {uploadSuccess && !uploadError && (
        <div className="flex items-center gap-1.5 text-emerald-400 text-xs">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          Image uploaded to GitHub successfully!
        </div>
      )}

      {/* Preview */}
      {value && (
        <div className="relative rounded-xl overflow-hidden border border-white/10 h-36 w-full bg-slate-900 group">
          <Image
            src={value}
            alt="Preview"
            fill
            className="object-cover"
            unoptimized={value.startsWith("https://raw.githubusercontent.com")}
          />
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); handleClear(); }}
            className="absolute top-2 right-2 p-1.5 rounded-full bg-slate-950/80 text-slate-300 hover:text-rose-400 hover:bg-rose-500/20 opacity-0 group-hover:opacity-100 transition-opacity"
            title="Remove image"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}

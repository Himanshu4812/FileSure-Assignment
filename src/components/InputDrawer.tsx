import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { Play, Upload, X } from 'lucide-react';
import { SAMPLE_PRESETS } from '../utils/storyFormat.js';

interface InputDrawerProps {
  open: boolean;
  currentJson: string;
  onClose: () => void;
  onApplyJson: (jsonText: string, label: string, isDefault?: boolean) => void;
}

export function InputDrawer({
  open,
  currentJson,
  onClose,
  onApplyJson,
}: InputDrawerProps) {
  const [draft, setDraft] = useState(currentJson);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setDraft(currentJson);
      setUploadError(null);
    }
  }, [open, currentJson]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      setUploadError('File is larger than 10 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      setUploadError(null);
      onApplyJson(text, file.name, false);
      onClose();
    };
    reader.onerror = () => {
      setUploadError('Could not read the selected file.');
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Load filings JSON"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-brand-950/45 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Drawer panel */}
      <div className="relative z-10 flex h-full w-full max-w-lg flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-brand-100 px-5 py-4">
          <div>
            <h2 className="font-display text-base font-bold text-brand-950">
              Load or test filings JSON
            </h2>
            <p className="text-xs text-slate-500">
              Upload a file, paste JSON, or try an edge-case preset.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-brand-50 hover:text-brand-900"
            aria-label="Close panel"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {/* File upload */}
          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json,text/plain"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed border-brand-200 bg-brand-50/40 px-4 py-5 text-center transition-colors hover:border-brand-400 hover:bg-brand-50"
            >
              <Upload className="h-5 w-5 text-brand-700" aria-hidden="true" />
              <span className="mt-2 text-xs font-semibold text-brand-950">
                Choose a `.json` filings file
              </span>
              <span className="mt-0.5 text-[11px] text-slate-500">
                Processed completely in your browser — nothing is uploaded anywhere.
              </span>
            </button>
            {uploadError && (
              <p className="mt-1.5 text-xs font-medium text-red-700">
                {uploadError}
              </p>
            )}
          </div>

          {/* Edge-case presets */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Quick test presets
            </h3>
            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {SAMPLE_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    onApplyJson(
                      preset.getText(),
                      preset.label,
                      preset.id === 'default',
                    );
                    onClose();
                  }}
                  className="rounded-xl border border-brand-100 bg-white p-3 text-left transition-colors hover:border-brand-300 hover:bg-brand-50/50"
                >
                  <p className="text-xs font-semibold text-brand-950">
                    {preset.label}
                  </p>
                  <p className="mt-0.5 text-[11px] leading-snug text-slate-500">
                    {preset.description}
                  </p>
                </button>
              ))}
            </div>
          </div>

          {/* Raw JSON paste */}
          <div>
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="json-paste-area"
                className="text-xs font-semibold uppercase tracking-wider text-slate-500"
              >
                Or paste JSON directly
              </label>
              <button
                type="button"
                onClick={() => setDraft('')}
                className="text-[11px] font-medium text-slate-500 hover:text-red-700"
              >
                Clear
              </button>
            </div>
            <textarea
              id="json-paste-area"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              spellCheck={false}
              rows={9}
              placeholder='{ "company": "Example Co", "filings": [ ... ] }'
              className="mt-2 w-full rounded-xl border border-brand-900 bg-brand-950 p-3 font-mono text-[11px] leading-relaxed text-brand-50 placeholder:text-brand-200/40 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/30"
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-brand-100 bg-brand-50/50 px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-brand-200 bg-white px-4 py-2 text-xs font-medium text-brand-800 hover:bg-brand-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onApplyJson(draft, 'Custom JSON input', false);
              onClose();
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-brand-800 px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-brand-900"
          >
            <Play className="h-3.5 w-3.5" aria-hidden="true" />
            Analyze JSON
          </button>
        </div>
      </div>
    </div>
  );
}

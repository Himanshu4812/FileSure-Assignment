import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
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
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setDraft(currentJson);
      setUploadError(null);
      setIsDragging(false);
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

  const readFile = (file: File) => {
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
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    readFile(file);
    e.target.value = '';
  };

  const handleDrop = (e: DragEvent<HTMLButtonElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) readFile(file);
  };

  return (
    <div
      className="fixed inset-0 z-[130] flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Load filings JSON"
    >
      {/* Backdrop */}
      <div
        className="drawer-scrim fixed inset-0 bg-deep/60 backdrop-blur-[4px]"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Drawer panel */}
      <div className="drawer-panel relative z-10 flex h-full w-full max-w-[620px] flex-col bg-paper text-ink shadow-[-40px_0_90px_rgba(23,10,43,0.45)]">
        <div className="flex items-start gap-4 border-b border-line px-6 py-6 sm:px-7">
          <div>
            <h2 className="font-display text-2xl font-medium leading-tight text-ink sm:text-[28px]">
              Load or test filings JSON
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
              Upload a file, paste JSON, or try an edge-case preset.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="ml-auto grid h-11 w-11 shrink-0 place-items-center rounded-full border-[1.5px] border-line text-ink transition-all duration-300 hover:rotate-90 hover:border-orchid hover:text-orchid"
            aria-label="Close panel"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-7 overflow-y-auto px-6 py-6 sm:px-7">
          {/* File upload dropzone */}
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
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`flex w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-8 text-center transition-all duration-300 hover:-translate-y-0.5 hover:border-orchid hover:shadow-[0_18px_36px_-20px_rgba(23,10,43,0.45)] ${
                isDragging
                  ? 'border-orchid bg-mint/45'
                  : 'border-plum/45 bg-canvas'
              }`}
            >
              <Upload className="h-6 w-6 text-orchid" aria-hidden="true" />
              <span className="mt-3 font-display text-lg font-medium text-ink">
                Drop or choose a <code className="font-mono text-sm">.json</code> filings file
              </span>
              <span className="mt-1.5 text-xs text-ink-muted">
                Processed completely in your browser — nothing leaves your device.
              </span>
            </button>
            {uploadError && (
              <p className="mt-2 rounded-xl border border-alert/35 bg-alert/10 px-4 py-2.5 text-xs font-semibold text-alert">
                {uploadError}
              </p>
            )}
          </div>

          {/* Edge-case presets */}
          <div>
            <h3 className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.24em] text-orchid">
              Quick test presets
            </h3>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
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
                  className="rounded-2xl border-[1.5px] border-line bg-canvas p-4 text-left transition-all duration-300 hover:-translate-y-0.5 hover:border-orchid hover:shadow-[0_18px_36px_-20px_rgba(23,10,43,0.45)]"
                >
                  <p className="font-display text-base font-medium leading-snug text-ink">
                    {preset.label}
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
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
                className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.24em] text-orchid"
              >
                Or paste JSON directly
              </label>
              <button
                type="button"
                onClick={() => setDraft('')}
                className="min-h-[44px] px-2 text-xs font-bold text-orchid hover:underline"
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
              className="mt-2 w-full resize-y rounded-2xl border-0 bg-deep p-5 font-mono text-xs leading-relaxed text-[#e6dcf5] placeholder:text-[#e6dcf5]/40 outline-none focus:shadow-[0_0_0_4px_rgba(139,61,206,0.35)]"
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-line bg-paper px-6 py-4 sm:px-7">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] rounded-full border-[1.5px] border-ink bg-transparent px-6 text-xs font-bold uppercase tracking-[0.06em] text-ink transition-transform hover:-translate-y-0.5"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onApplyJson(draft, 'Custom JSON input', false);
              onClose();
            }}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-orchid px-6 text-xs font-bold uppercase tracking-[0.06em] text-white shadow-[0_10px_24px_-10px_rgba(139,61,206,0.65)] transition-all hover:-translate-y-0.5 hover:bg-deep"
          >
            <Play className="h-3.5 w-3.5" aria-hidden="true" />
            Analyze JSON
          </button>
        </div>
      </div>
    </div>
  );
}

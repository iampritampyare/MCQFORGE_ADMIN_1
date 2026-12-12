import { useState } from "react";
import { ChevronDown, ChevronRight, Code2, Copy, Check } from "lucide-react";

const SAMPLE_PAYLOAD = `{
  "qnum": "",
  "question": "What is the SI unit of electric current?",
  "option1": "Volt",
  "option2": "Ampere",
  "option3": "Ohm",
  "option4": "Watt",
  "answer": "B",
  "classid": "01",
  "subjectid": "01",
  "subsubjectid": "01",
  "chapterid": "0001",
  "actve": "Y"
}`;

const FORMDATA_SNIPPET = `const submissionData = new FormData();
for (const key in formData) {
  if (Object.prototype.hasOwnProperty.call(formData, key) && formData[key] !== null) {
    submissionData.append(key, formData[key]);
  }
}
if (selectedFile) {
  submissionData.append("qimage", selectedFile);
}

const res = await fetch(\`\${import.meta.env.VITE_API_BASE_URL}/add-question-questionBank\`, {
  method: "POST",
  headers: {
    Authorization: \`Bearer \${token}\`,
  },
  body: submissionData,
});`;

function CopyCodeBlock({ title, code }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API fallback ignored if unavailable
    }
  };

  return (
    <div className="rounded-xl border border-slate-200 overflow-hidden bg-slate-900 text-slate-100">
      <div className="px-3.5 py-2 bg-slate-800/90 border-b border-slate-700 flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-slate-300">{title}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-700 hover:bg-slate-600 text-xs font-medium text-slate-100 transition-colors"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-400" />
              Copied
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" />
              Copy
            </>
          )}
        </button>
      </div>
      <pre className="p-3.5 text-xs leading-relaxed overflow-x-auto font-mono text-slate-200">
        <code>{code}</code>
      </pre>
    </div>
  );
}

export function QuestionCreationLogicPanel() {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left hover:bg-slate-50/70 transition-colors"
        aria-expanded={expanded}
      >
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <Code2 className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Question Creation Logic</h3>
            <p className="text-xs text-slate-500">
              Schema, field mapping, validation rules, and API payload reference
            </p>
          </div>
        </div>
        <span className="text-slate-400">
          {expanded ? <ChevronDown className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />}
        </span>
      </button>

      {expanded && (
        <div className="px-5 pb-5 pt-2 border-t border-slate-100 space-y-5 text-sm text-slate-700">
          {/* Schema & Required Fields */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Expected Question Structure & Required Fields
              </h4>
              <ul className="text-xs space-y-1.5 text-slate-600">
                <li>
                  <code className="font-mono text-slate-800">question</code> — Required question text
                  (supports English &amp; Odia / Noto Sans Oriya).
                </li>
                <li>
                  <code className="font-mono text-slate-800">option1..option4</code> — Required 4
                  option strings (max 500 chars each).
                </li>
                <li>
                  <code className="font-mono text-slate-800">answer</code> — Required single letter:{" "}
                  <code className="font-mono text-emerald-700">"A"</code>,{" "}
                  <code className="font-mono text-emerald-700">"B"</code>,{" "}
                  <code className="font-mono text-emerald-700">"C"</code>, or{" "}
                  <code className="font-mono text-emerald-700">"D"</code>.
                </li>
                <li>
                  <code className="font-mono text-slate-800">chapterid</code> — Required target
                  chapter ID (resolved via Class → Subject → Sub-Subject → Chapter).
                </li>
                <li>
                  <code className="font-mono text-slate-800">classid, subjectid, subsubjectid</code>{" "}
                  — Curriculum hierarchy IDs attached from dropdown selection.
                </li>
                <li>
                  <code className="font-mono text-slate-800">qnum</code> — Empty for creation
                  (server generates <code className="font-mono">A000000</code>–
                  <code className="font-mono">Z999999</code>); existing <code className="font-mono">qnum</code> updates the record.
                </li>
                <li>
                  <code className="font-mono text-slate-800">actve</code> — Defaults to{" "}
                  <code className="font-mono">"Y"</code>.
                </li>
              </ul>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-3">
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                  Option &amp; Answer Mapping
                </h4>
                <div className="grid grid-cols-2 gap-1.5 text-xs">
                  <div className="px-2.5 py-1.5 rounded bg-white border border-slate-200">
                    <span className="font-mono font-semibold">option1</span> →{" "}
                    <span className="font-semibold text-indigo-600">A</span>
                  </div>
                  <div className="px-2.5 py-1.5 rounded bg-white border border-slate-200">
                    <span className="font-mono font-semibold">option2</span> →{" "}
                    <span className="font-semibold text-indigo-600">B</span>
                  </div>
                  <div className="px-2.5 py-1.5 rounded bg-white border border-slate-200">
                    <span className="font-mono font-semibold">option3</span> →{" "}
                    <span className="font-semibold text-indigo-600">C</span>
                  </div>
                  <div className="px-2.5 py-1.5 rounded bg-white border border-slate-200">
                    <span className="font-mono font-semibold">option4</span> →{" "}
                    <span className="font-semibold text-indigo-600">D</span>
                  </div>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                  Validation Rules
                </h4>
                <ul className="text-xs space-y-1 text-slate-600 list-disc list-inside">
                  <li>
                    All 4 options (<code className="font-mono">option1</code>–
                    <code className="font-mono">option4</code>) and{" "}
                    <code className="font-mono">answer</code> must be non-empty before saving.
                  </li>
                  <li>
                    Optional <code className="font-mono">qimage</code> accepts{" "}
                    <code className="font-mono">png, jpeg, jpg, gif, webp, svg</code> only.
                  </li>
                  <li>
                    Maximum image size: <span className="font-medium">5 MB</span> (5,242,880 bytes).
                  </li>
                  <li>
                    Payload is sent as <code className="font-mono">multipart/form-data</code> (
                    <code className="font-mono">FormData</code>) to{" "}
                    <code className="font-mono">POST /add-question-questionBank</code>.
                  </li>
                </ul>
              </div>
            </div>
          </div>

          {/* Code Snippets with Copy */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <CopyCodeBlock title="Sample Question Structure" code={SAMPLE_PAYLOAD} />
            <CopyCodeBlock
              title="FormData Submission (add-question-questionBank)"
              code={FORMDATA_SNIPPET}
            />
          </div>
        </div>
      )}
    </div>
  );
}

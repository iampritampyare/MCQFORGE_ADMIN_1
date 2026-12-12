import { useEffect, useRef, useState } from "react";
import { Check, ChevronLeft, ChevronRight, ImagePlus, Save, Send, Trash2 } from "lucide-react";
import { useQuestions } from "../../hooks/useQuestions";
import { useToast } from "../../hooks/useToast";
import { resolveQuestionImageSrc, validateImageFile } from "../../utils/imageUtils";
import { Button } from "../common/Button";
import { Textarea } from "../common/Input";

const OPTION_KEYS = [
  { key: "option1", id: "A" },
  { key: "option2", id: "B" },
  { key: "option3", id: "C" },
  { key: "option4", id: "D" },
];

export function QuestionForm({
  data,
  index = 0,
  total = 1,
  onSave,
  onNext,
  onPrev,
  onSubmit,
  submitLabel = "Submit All Questions",
  resetAfterCreate = false,
}) {
  const { saveQuestion } = useQuestions();
  const toast = useToast();

  const [formData, setFormData] = useState(data);
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewImage, setPreviewImage] = useState(() => resolveQuestionImageSrc(data?.qimage));
  const [saving, setSaving] = useState(false);
  const [submittingAll, setSubmittingAll] = useState(false);
  const [validationError, setValidationError] = useState("");
  const fileInputRef = useRef(null);

  useEffect(() => {
    setFormData(data);
    setSelectedFile(null);
    setPreviewImage(resolveQuestionImageSrc(data?.qimage));
    setValidationError("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }, [data]);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) {
      setSelectedFile(null);
      setPreviewImage(resolveQuestionImageSrc(formData?.qimage));
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    const check = validateImageFile(file);
    if (!check.valid) {
      toast.error(check.error);
      setSelectedFile(null);
      setPreviewImage(resolveQuestionImageSrc(formData?.qimage));
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    setSelectedFile(file);
    setPreviewImage(URL.createObjectURL(file));
  };

  const handleRemoveImage = () => {
    setSelectedFile(null);
    setPreviewImage(null);
    setFormData((prev) => ({ ...prev, qimage: null }));
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (validationError) setValidationError("");
  };

  const handleCorrectAnswerChange = (optionId) => {
    setFormData((prev) => ({ ...prev, answer: optionId }));
    if (validationError) setValidationError("");
  };

  const handleSaveClick = async (e) => {
    e?.preventDefault();

    if (!formData?.chapterid) {
      const msg = "Please select a class, subject, sub-subject, and chapter first.";
      setValidationError(msg);
      toast.warning(msg);
      return;
    }

    if (!formData?.question?.trim()) {
      const msg = "Please enter the question text.";
      setValidationError(msg);
      return;
    }

    if (
      !formData.answer ||
      !formData.option1?.trim() ||
      !formData.option2?.trim() ||
      !formData.option3?.trim() ||
      !formData.option4?.trim()
    ) {
      const msg = "Please enter all four options and select the correct answer.";
      setValidationError(msg);
      toast.warning(msg);
      return;
    }

    setSaving(true);
    setValidationError("");
    try {
      const res = await saveQuestion(formData, selectedFile);
      if (res.ok) {
        const savedQnum = res.data?.qnum || formData.qnum;
        const updatedData = {
          ...formData,
          qnum: savedQnum,
          qimage: res.data?.qimage ?? formData.qimage ?? null,
        };

        if (resetAfterCreate && !formData.qnum) {
          const blankNext = {
            qnum: "",
            question: "",
            option1: "",
            option2: "",
            option3: "",
            option4: "",
            answer: "",
            qimage: null,
            classid: formData.classid,
            subjectid: formData.subjectid,
            subsubjectid: formData.subsubjectid,
            chapterid: formData.chapterid,
            actve: "Y",
          };
          setFormData(blankNext);
          setSelectedFile(null);
          setPreviewImage(null);
        } else {
          setFormData(updatedData);
          if (res.data?.qimage) {
            setPreviewImage(resolveQuestionImageSrc(res.data.qimage));
          }
          setSelectedFile(null);
        }

        if (fileInputRef.current) {
          fileInputRef.current.value = "";
        }

        toast.success(`${res.message}${savedQnum ? ` (ID: ${savedQnum})` : ""}`);
        onSave?.(index, updatedData);
      } else {
        setValidationError(res.message);
        toast.error(res.message);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleSubmitAllClick = async () => {
    if (!onSubmit) return;
    setSubmittingAll(true);
    try {
      await onSubmit();
    } finally {
      setSubmittingAll(false);
    }
  };

  return (
    <form onSubmit={handleSaveClick} className="space-y-5">
      {/* Header bar for multi-question flows */}
      {total > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <span className="text-sm font-semibold text-slate-900">
              Question {index + 1} of {total}
            </span>
            {formData?.qnum ? (
              <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                Saved · {formData.qnum}
              </span>
            ) : (
              <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200">
                Unsaved
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={onPrev}
              disabled={index === 0}
            >
              <ChevronLeft className="w-4 h-4" />
              Previous
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={onNext}
              disabled={index === total - 1}
            >
              Next
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      )}

      {validationError && (
        <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs sm:text-sm text-rose-700">
          {validationError}
        </div>
      )}

      {/* Question Text */}
      <Textarea
        label="Question Text"
        required
        name="question"
        value={formData?.question || ""}
        onChange={handleChange}
        rows={4}
        placeholder="Enter the question text (supports English and Odia)..."
        className="font-odia min-h-[110px]"
      />

      {/* Optional Image */}
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1.5">
          Optional Image{" "}
          <span className="text-xs font-normal text-slate-400">
            (PNG, JPG, GIF, WEBP, SVG · Max 5MB)
          </span>
        </label>
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer transition-colors w-fit">
            <ImagePlus className="w-4 h-4 text-indigo-600" />
            <span>{previewImage ? "Replace Image" : "Choose Image"}</span>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>
          {selectedFile && (
            <span className="text-xs text-slate-500 truncate">
              {selectedFile.name} ({Math.round(selectedFile.size / 1024)} KB)
            </span>
          )}
        </div>

        {previewImage && (
          <div className="mt-3 p-3 rounded-xl border border-slate-200 bg-slate-50/70 inline-flex flex-col items-start gap-2.5">
            <img
              src={previewImage}
              alt="Question attachment preview"
              className="max-w-xs max-h-48 rounded-lg object-contain bg-white border border-slate-200"
            />
            <Button variant="danger" size="sm" onClick={handleRemoveImage}>
              <Trash2 className="w-3.5 h-3.5" />
              Remove Image
            </Button>
          </div>
        )}
      </div>

      {/* Options + Correct Answer */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="block text-sm font-medium text-slate-700">
            Options & Correct Answer <span className="text-rose-500">*</span>
          </label>
          <span className="text-xs text-slate-500">Select the radio button for the right answer</span>
        </div>

        <div className="space-y-2.5">
          {OPTION_KEYS.map(({ key, id }) => {
            const isCorrect = formData?.answer === id;
            return (
              <div
                key={key}
                className={`flex flex-col sm:flex-row sm:items-center gap-2.5 p-2.5 rounded-xl border transition-colors ${
                  isCorrect
                    ? "border-emerald-300 bg-emerald-50/40"
                    : "border-slate-200 bg-white"
                }`}
              >
                <div className="flex items-center gap-2.5 flex-1 min-w-0">
                  <span
                    className={`w-8 h-8 rounded-lg text-xs font-bold flex items-center justify-center shrink-0 ${
                      isCorrect
                        ? "bg-emerald-600 text-white"
                        : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {id}
                  </span>
                  <input
                    type="text"
                    name={key}
                    value={formData?.[key] || ""}
                    onChange={handleChange}
                    placeholder={`Enter Option ${id}`}
                    className="flex-1 min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 font-odia"
                  />
                </div>

                <label
                  className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer select-none transition-colors shrink-0 ${
                    isCorrect
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200/70"
                  }`}
                >
                  <input
                    type="radio"
                    name={`correct-answer-${index}`}
                    checked={isCorrect}
                    onChange={() => handleCorrectAnswerChange(id)}
                    className="accent-emerald-600"
                  />
                  {isCorrect && <Check className="w-3.5 h-3.5 text-emerald-700" />}
                  <span>Correct</span>
                </label>
              </div>
            );
          })}
        </div>
      </div>

      {/* Actions */}
      <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
        <Button type="submit" loading={saving}>
          <Save className="w-4 h-4" />
          {formData?.qnum ? "Update Question" : "Save Question"}
        </Button>

        {total > 1 && index === total - 1 && onSubmit && (
          <Button
            variant="success"
            onClick={handleSubmitAllClick}
            loading={submittingAll}
          >
            <Send className="w-4 h-4" />
            {submitLabel}
          </Button>
        )}
      </div>
    </form>
  );
}

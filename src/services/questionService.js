import { apiRequest, extractErrorMessage } from "./apiClient";

export const questionAPI = {
  viewQuestionsByChapter: async (token, chapterId) => {
    const { ok, data } = await apiRequest(`/view-questions/${chapterId}`, {
      method: "GET",
      token,
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
      },
    });
    return ok && Array.isArray(data) ? data : [];
  },

  saveQuestion: async (token, formData, selectedFile = null) => {
    const submissionData = new FormData();
    Object.keys(formData).forEach((key) => {
      if (Object.prototype.hasOwnProperty.call(formData, key) && formData[key] !== null && formData[key] !== undefined) {
        // Avoid sending raw base64/URL string back as qimage File unless a new file is selected
        if (key === "qimage" && typeof formData[key] === "string") {
          return;
        }
        submissionData.append(key, formData[key]);
      }
    });

    if (selectedFile) {
      submissionData.append("qimage", selectedFile);
    }

    const { ok, data } = await apiRequest("/add-question-questionBank", {
      method: "POST",
      token,
      body: submissionData,
    });

    return {
      ok,
      message: ok
        ? data?.message || (formData.qnum ? "Question updated successfully!" : "Question saved successfully!")
        : extractErrorMessage(data, "Failed to save question."),
      data,
    };
  },

  deleteQuestion: async (token, qnum) => {
    const { ok, data } = await apiRequest(`/delete-question/${qnum}`, {
      method: "DELETE",
      token,
    });
    return {
      ok,
      message: ok ? data?.message || "Question deleted successfully!" : extractErrorMessage(data, "Failed to delete question."),
    };
  },

  submitCsvQuestions: async (token, payload) => {
    const { ok, data } = await apiRequest("/submit-questions", {
      method: "POST",
      token,
      body: payload,
    });
    return {
      ok,
      message: ok ? data?.message || "Questions submitted!" : extractErrorMessage(data, "Failed to submit questions."),
      data,
    };
  },
};

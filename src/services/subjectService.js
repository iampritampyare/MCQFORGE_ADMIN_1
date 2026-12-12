import { apiRequest, extractErrorMessage } from "./apiClient";

export const subjectAPI = {
  addSubject: async (token, body) => {
    const { ok, data } = await apiRequest("/add-subject", {
      method: "POST",
      token,
      body,
    });
    return {
      ok,
      message: ok ? data?.message || "Subject added successfully!" : extractErrorMessage(data, "Error adding subject."),
      data,
    };
  },

  viewSubjects: async (token, class_id) => {
    const { ok, data } = await apiRequest(`/view-subjects/${class_id}`, {
      method: "GET",
      token,
    });
    return ok && Array.isArray(data) ? data : [];
  },

  updateSubject: async (token, subject_id, body) => {
    const { ok, data } = await apiRequest(`/update-subject/${subject_id}`, {
      method: "PUT",
      token,
      body,
    });
    return {
      ok,
      message: ok ? data?.message || "Subject updated successfully!" : extractErrorMessage(data, "Error updating subject."),
      data,
    };
  },

  deleteSubject: async (token, subject_id) => {
    const { ok, data } = await apiRequest(`/delete-subject/${subject_id}`, {
      method: "DELETE",
      token,
    });
    return {
      ok,
      message: ok ? data?.message || "Subject deleted successfully!" : extractErrorMessage(data, "Failed to delete subject."),
    };
  },
};

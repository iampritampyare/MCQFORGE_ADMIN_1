import { apiRequest, extractErrorMessage } from "./apiClient";

export const subsubjectAPI = {
  addSubsubject: async (token, body) => {
    const { ok, data } = await apiRequest("/add-subsubject", {
      method: "POST",
      token,
      body,
    });
    return {
      ok,
      message: ok ? data?.message || "Subsubject added successfully!" : extractErrorMessage(data, "Error adding subsubject."),
      data,
    };
  },

  viewSubsubject: async (token, _class_id, subject_id) => {
    const { ok, data } = await apiRequest(`/view-subsubjects/${subject_id}`, {
      method: "GET",
      token,
    });
    return ok && Array.isArray(data) ? data : [];
  },

  updateSubsubject: async (token, subsubject_id, body) => {
    const { ok, data } = await apiRequest(`/update-subsubject/${subsubject_id}`, {
      method: "PUT",
      token,
      body,
    });
    return {
      ok,
      message: ok ? data?.message || "Subsubject updated successfully!" : extractErrorMessage(data, "Error updating subsubject."),
      data,
    };
  },

  deleteSubsubject: async (token, subsubject_id) => {
    const { ok, data } = await apiRequest(`/delete-subsubject/${subsubject_id}`, {
      method: "DELETE",
      token,
    });
    return {
      ok,
      message: ok ? data?.message || "Subsubject deleted successfully!" : extractErrorMessage(data, "Failed to delete subsubject."),
    };
  },
};

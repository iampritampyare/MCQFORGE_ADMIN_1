import { apiRequest, extractErrorMessage } from "./apiClient";

export const chapterAPI = {
  addChapter: async (token, body) => {
    const { ok, data } = await apiRequest("/add-chapter", {
      method: "POST",
      token,
      body,
    });
    return {
      ok,
      message: ok ? data?.message || "Chapter added successfully!" : extractErrorMessage(data, "Error adding chapter."),
      data,
    };
  },

  viewChapters: async (token, subsubject_id) => {
    const { ok, data } = await apiRequest(`/view-chapters/${subsubject_id}`, {
      method: "GET",
      token,
    });
    return ok && Array.isArray(data) ? data : [];
  },

  updateChapter: async (token, chapter_id, body) => {
    const { ok, data } = await apiRequest(`/update-chapter/${chapter_id}`, {
      method: "PUT",
      token,
      body,
    });
    return {
      ok,
      message: ok ? data?.message || "Chapter updated successfully!" : extractErrorMessage(data, "Error updating chapter."),
      data,
    };
  },

  deleteChapter: async (token, chapter_id) => {
    const { ok, data } = await apiRequest(`/delete-chapter/${chapter_id}`, {
      method: "DELETE",
      token,
    });
    return {
      ok,
      message: ok ? data?.message || "Chapter deleted successfully!" : extractErrorMessage(data, "Failed to delete chapter."),
    };
  },
};

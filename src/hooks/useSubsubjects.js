import { useCallback } from "react";
import { useAuth } from "../context/AuthContext";
import { subsubjectAPI } from "../services/subsubjectService";

export const useSubsubjects = () => {
  const { token } = useAuth();

  const addSubsubject = useCallback(
    async ({ class_id, subject_id, sub_subject_name, description = "" }) => {
      try {
        return await subsubjectAPI.addSubsubject(token, {
          class_id,
          subject_id,
          sub_subject_name,
          description,
        });
      } catch {
        return { ok: false, message: "Network error adding subsubject." };
      }
    },
    [token]
  );

  const fetchSubsubjects = useCallback(
    async (class_id, subject_id) => {
      try {
        return await subsubjectAPI.viewSubsubject(token, class_id, subject_id);
      } catch {
        return [];
      }
    },
    [token]
  );

  const updateSubsubject = useCallback(
    async (subsubject_id, updatedData) => {
      try {
        return await subsubjectAPI.updateSubsubject(token, subsubject_id, updatedData);
      } catch {
        return { ok: false, message: "Network error updating subsubject." };
      }
    },
    [token]
  );

  const deleteSubsubject = useCallback(
    async (subsubject_id) => {
      try {
        return await subsubjectAPI.deleteSubsubject(token, subsubject_id);
      } catch {
        return { ok: false, message: "Network error deleting subsubject." };
      }
    },
    [token]
  );

  return { addSubsubject, fetchSubsubjects, updateSubsubject, deleteSubsubject };
};

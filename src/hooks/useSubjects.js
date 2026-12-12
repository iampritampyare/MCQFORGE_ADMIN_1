import { useCallback } from "react";
import { useAuth } from "../context/AuthContext";
import { subjectAPI } from "../services/subjectService";

export const useSubjects = () => {
  const { token } = useAuth();

  const addSubject = useCallback(
    async ({ class_id, subject_name, description = "" }) => {
      try {
        return await subjectAPI.addSubject(token, { class_id, subject_name, description });
      } catch {
        return { ok: false, message: "Network error adding subject." };
      }
    },
    [token]
  );

  const fetchSubjects = useCallback(
    async (class_id) => {
      try {
        return await subjectAPI.viewSubjects(token, class_id);
      } catch {
        return [];
      }
    },
    [token]
  );

  const updateSubject = useCallback(
    async (subject_id, updatedData) => {
      try {
        return await subjectAPI.updateSubject(token, subject_id, updatedData);
      } catch {
        return { ok: false, message: "Network error updating subject." };
      }
    },
    [token]
  );

  const deleteSubject = useCallback(
    async (subject_id) => {
      try {
        return await subjectAPI.deleteSubject(token, subject_id);
      } catch {
        return { ok: false, message: "Network error deleting subject." };
      }
    },
    [token]
  );

  return { addSubject, fetchSubjects, updateSubject, deleteSubject };
};

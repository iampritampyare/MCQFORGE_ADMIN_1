export const ALLOWED_IMAGE_TYPES = [
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/gif",
  "image/webp",
  "image/svg+xml",
];

export const MAX_IMAGE_SIZE_BYTES = 1024 * 1024 * 5; // 5MB

export function validateImageFile(file) {
  if (!file) {
    return { valid: true };
  }
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return {
      valid: false,
      error: "Please select a valid image file (png, jpg, jpeg, gif, webp, svg).",
    };
  }
  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    return {
      valid: false,
      error: "File size exceeds 5MB limit.",
    };
  }
  return { valid: true };
}

export function resolveQuestionImageSrc(qimage) {
  if (!qimage || typeof qimage !== "string") return null;
  const trimmed = qimage.trim();
  if (!trimmed) return null;
  if (
    trimmed.startsWith("data:") ||
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("blob:") ||
    trimmed.startsWith("/")
  ) {
    return trimmed;
  }
  // Detect common base64 image signatures returned from BinaryField
  if (trimmed.startsWith("iVBOR")) return `data:image/png;base64,${trimmed}`;
  if (trimmed.startsWith("R0lGOD")) return `data:image/gif;base64,${trimmed}`;
  if (trimmed.startsWith("UklGR")) return `data:image/webp;base64,${trimmed}`;
  if (trimmed.startsWith("PHN2")) return `data:image/svg+xml;base64,${trimmed}`;
  return `data:image/jpeg;base64,${trimmed}`;
}

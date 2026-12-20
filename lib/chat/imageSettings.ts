export const DEFAULT_CHAT_IMAGE_SIZE = "3840x2160";

export const CHAT_IMAGE_SIZES = [
  { id: DEFAULT_CHAT_IMAGE_SIZE, label: "Paisagem 4K · 3840 × 2160" },
  { id: "2160x3840", label: "Retrato 4K · 2160 × 3840" },
  { id: "2880x2880", label: "Quadrada · 2880 × 2880" },
  { id: "1024x1024", label: "Quadrada 1024" },
  { id: "1536x1024", label: "Paisagem 1536x1024" },
  { id: "1024x1536", label: "Retrato 1024x1536" },
  { id: "auto", label: "Auto" },
] as const;

export type ChatImageSize = (typeof CHAT_IMAGE_SIZES)[number]["id"];

import type { MetadataRoute } from "next";
import icon192 from "@/public/icons/icon-192.png";
import icon512 from "@/public/icons/icon-512.png";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "gpt-ai",
    name: "GPT - Cliente IA Multi-Modal",
    short_name: "GPT",
    description: "Cliente pessoal de IA com controle total",
    start_url: `${BASE}/`,
    scope: `${BASE}/`,
    display: "standalone",
    background_color: "#111827",
    theme_color: "#0f6f86",
    orientation: "portrait-primary",
    categories: ["productivity", "utilities"],
    icons: [
      {
        src: icon192.src,
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: icon512.src,
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
    ],
  };
}

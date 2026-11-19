import type { MetadataRoute } from "next";

import { product } from "@/config/product";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: product.name,
    short_name: "Radar",
    description: "Auditoría y gestión financiera personal para México.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#080b0f",
    theme_color: "#080b0f",
    orientation: "portrait-primary",
    categories: ["finance", "productivity"],
    icons: [
      {
        src: "/radar-icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
      {
        src: "/radar-icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "maskable",
      },
    ],
  };
}

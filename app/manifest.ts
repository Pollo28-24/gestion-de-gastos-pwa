import type { MetadataRoute } from "next";

const ANY_ICON_SIZES = [
  "72x72",
  "96x96",
  "128x128",
  "144x144",
  "152x152",
  "192x192",
  "384x384",
  "512x512",
] as const;

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Gestión de Gastos",
    short_name: "MisGastos",
    description:
      "Cartera digital personal offline-first para administrar ingresos, gastos diarios y alertas de presupuesto.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#F8FAFC",
    theme_color: "#059669",
    lang: "es-MX",
    categories: ["finance", "productivity", "utilities"],
    icons: [
      ...ANY_ICON_SIZES.map((size) => ({
        src: `/icons/icon-${size}.png`,
        sizes: size,
        type: "image/png",
        purpose: "any" as const,
      })),
      {
        src: "/icons/icon-maskable-192x192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/icons/icon-maskable-512x512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    shortcuts: [
      {
        name: "Registrar movimiento",
        short_name: "Registrar",
        description: "Abrir tu cartera para agregar un ingreso o gasto sin conexión",
        url: "/",
        icons: [{ src: "/icons/icon-96x96.png", sizes: "96x96", type: "image/png" }],
      },
    ],
  };
}

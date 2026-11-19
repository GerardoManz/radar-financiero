export const product = {
  name: "Radar Financiero",
  shortName: "Radar",
  description: "Auditoría y gestión financiera personal para México.",
  locale: "es-MX",
  currency: "MXN",
  timezone: process.env.APP_TIMEZONE ?? "America/Mexico_City",
} as const;

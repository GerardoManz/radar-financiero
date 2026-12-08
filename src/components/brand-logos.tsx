"use client";

import { motion } from "motion/react";

export type BrandKey =
  | "spotify"
  | "apple-music"
  | "youtube-music"
  | "amazon-music"
  | "netflix"
  | "prime-video"
  | "disney"
  | "max"
  | "crunchyroll"
  | "paramount"
  | "chatgpt"
  | "claude"
  | "google-one"
  | "copilot"
  | "icloud"
  | "oxxo"
  | "coffee"
  | "tacos"
  | "beverage"
  | "delivery"
  | "rideshare"
  | "parking"
  | "topup"
  | "fees"
  | "cfe"
  | "gasolina"
  | "internet"
  | "supermarket"
  | "housing"
  | "water-gas"
  | "pharmacy"
  | "transit"
  | "gym"
  | "pets"
  | "cinema"
  | "ticketmaster"
  | "walmart"
  | "costco"
  | "generic";

export function detectBrandKey(name: string, category?: string): BrandKey {
  const lower = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

  // Music
  if (lower.includes("spotify")) return "spotify";
  if (lower.includes("apple music")) return "apple-music";
  if (lower.includes("youtube")) return "youtube-music";
  if (lower.includes("amazon music")) return "amazon-music";

  // Streaming
  if (lower.includes("netflix")) return "netflix";
  if (lower.includes("prime")) return "prime-video";
  if (lower.includes("disney")) return "disney";
  if (/\bmax\b/.test(lower) || lower.includes("hbo")) return "max";
  if (lower.includes("crunchyroll")) return "crunchyroll";
  if (lower.includes("paramount")) return "paramount";

  // AI & Cloud
  if (lower.includes("chatgpt") || lower.includes("openai")) return "chatgpt";
  if (lower.includes("claude") || lower.includes("anthropic")) return "claude";
  if (lower.includes("google") || lower.includes("gemini")) return "google-one";
  if (lower.includes("copilot") || lower.includes("github")) return "copilot";
  if (lower.includes("icloud")) return "icloud";

  // Entertainment & Retail
  if (lower.includes("cinepolis") || lower.includes("cinemex") || /\bcine\b/.test(lower)) return "cinema";
  if (lower.includes("ticketmaster") || lower.includes("superboletos") || lower.includes("boletia") || lower.includes("concierto")) return "ticketmaster";
  if (lower.includes("walmart") || lower.includes("bodega aurrera")) return "walmart";
  if (lower.includes("costco")) return "costco";

  // Everyday household & services (MX)
  if (/\bcfe\b/.test(lower) || lower.includes("electricidad") || lower.includes("recibo de luz") || /\bluz\b/.test(lower)) return "cfe";
  if (lower.includes("gasolina") || lower.includes("combustible") || lower.includes("pemex") || lower.includes("shell") || lower.includes("mobil") || lower.includes("gasolinera")) return "gasolina";
  if (lower.includes("internet") || lower.includes("telmex") || lower.includes("totalplay") || lower.includes("izzi") || lower.includes("megacable") || lower.includes("telefonia") || lower.includes("wifi")) return "internet";
  if (lower.includes("supermercado") || lower.includes("despensa") || lower.includes("walmart") || lower.includes("chedraui") || lower.includes("soriana") || lower.includes("costco") || lower.includes("heb") || lower.includes("bodega")) return "supermarket";
  if (lower.includes("renta") || lower.includes("hipoteca") || lower.includes("vivienda") || lower.includes("mantenimiento") || lower.includes("departamento")) return "housing";
  if (lower.includes("agua y gas") || lower.includes("gas lp") || lower.includes("gas natural") || lower.includes("recibo de agua") || lower.includes("sacmex")) return "water-gas";
  if (lower.includes("farmacia") || lower.includes("salud") || lower.includes("medicamento") || lower.includes("doctor") || lower.includes("medico") || lower.includes("consulta") || lower.includes("similares")) return "pharmacy";
  if (lower.includes("transporte") || lower.includes("metro") || lower.includes("metrobus") || lower.includes("camion") || lower.includes("autobus") || lower.includes("caseta")) return "transit";
  if (lower.includes("gimnasio") || lower.includes("gym") || lower.includes("smart fit") || lower.includes("deporte")) return "gym";
  if (lower.includes("mascota") || lower.includes("veterinario") || lower.includes("croquetas") || lower.includes("perro") || lower.includes("gato")) return "pets";

  // Everyday Mexican ant-expenses
  if (lower.includes("oxxo") || lower.includes("7-eleven") || lower.includes("seven") || lower.includes("tiendita") || lower.includes("snack") || lower.includes("botana")) return "oxxo";
  if (lower.includes("cafe") || lower.includes("starbucks") || lower.includes("cafeteria") || lower.includes("latte")) return "coffee";
  if (lower.includes("taco") || lower.includes("antojo") || lower.includes("pan ") || lower.includes("pan dulce") || lower.includes("tamal") || lower.includes("elote") || lower.includes("comida")) return "tacos";
  if (lower.includes("refresco") || lower.includes("agua") || lower.includes("bebida") || lower.includes("coca") || lower.includes("jugo")) return "beverage";
  if (lower.includes("uber eats") || lower.includes("rappi") || lower.includes("didi food") || lower.includes("delivery") || lower.includes("envio")) return "delivery";
  if (lower.includes("uber") || lower.includes("didi") || lower.includes("taxi") || lower.includes("viaje")) return "rideshare";
  if (lower.includes("estacionamiento") || lower.includes("parquimetro") || lower.includes("viene")) return "parking";
  if (lower.includes("recarga") || lower.includes("telcel") || lower.includes("datos") || lower.includes("saldo")) return "topup";
  if (lower.includes("comision") || lower.includes("cajero") || lower.includes("propina")) return "fees";

  if (category === "music") return "spotify";
  if (category === "streaming") return "netflix";
  if (category === "ai") return "chatgpt";
  if (category === "ant") return "coffee";
  if (category === "essentials") return "cfe";
  return "generic";
}

export function getBrandAccent(brand: BrandKey): string {
  switch (brand) {
    case "spotify": return "#1DB954";
    case "apple-music": return "#FA2D48";
    case "youtube-music": return "#FF0033";
    case "amazon-music": return "#00A8E1";
    case "netflix": return "#E50914";
    case "prime-video": return "#00A8E1";
    case "disney": return "#1D4ED8";
    case "max": return "#2563EB";
    case "crunchyroll": return "#F47521";
    case "paramount": return "#0064FF";
    case "chatgpt": return "#10A37F";
    case "claude": return "#D97757";
    case "google-one": return "#4285F4";
    case "copilot": return "#8B5CF6";
    case "icloud": return "#38BDF8";
    case "oxxo": return "#E11D48";
    case "coffee": return "#D97706";
    case "tacos": return "#F97316";
    case "beverage": return "#0EA5E9";
    case "delivery": return "#10B981";
    case "rideshare": return "#14B8A6";
    case "parking": return "#2563EB";
    case "topup": return "#6366F1";
    case "fees": return "#EAB308";
    case "cfe": return "#008E5B";
    case "gasolina": return "#EF4444";
    case "internet": return "#0284C7";
    case "supermarket": return "#16A34A";
    case "housing": return "#6366F1";
    case "water-gas": return "#06B6D4";
    case "pharmacy": return "#10B981";
    case "transit": return "#F97316";
    case "gym": return "#F59E0B";
    case "pets": return "#FB7185";
    case "cinema": return "#2563EB";
    case "ticketmaster": return "#026CDF";
    case "walmart": return "#0071CE";
    case "costco": return "#E31837";
    case "generic": return "#34D399";
  }
}

export function BrandLogo({
  name,
  category,
  size = "md",
  active = true,
}: {
  name: string;
  category?: string;
  size?: "sm" | "md" | "lg";
  active?: boolean;
}) {
  const brand = detectBrandKey(name, category);
  const accent = getBrandAccent(brand);
  const dims =
    size === "sm"
      ? "size-8 rounded-xl"
      : size === "lg"
        ? "size-13 rounded-2xl"
        : "size-11 rounded-2xl";

  return (
    <motion.span
      whileHover={{ scale: 1.1, rotate: active ? -4 : 0 }}
      whileTap={{ scale: 0.92 }}
      transition={{ type: "spring", stiffness: 450, damping: 22 }}
      className={`relative grid shrink-0 place-items-center overflow-hidden border border-white/15 shadow-lg ${dims}`}
      style={{
        boxShadow: active ? `0 8px 24px -6px ${accent}66` : undefined,
        opacity: active ? 1 : 0.55,
      }}
      aria-hidden="true"
    >
      <BrandMark brand={brand} active={active} />
      {active ? (
        <motion.span
          animate={{ x: ["-130%", "230%"] }}
          transition={{ duration: 3.4, repeat: Infinity, repeatDelay: 2.8, ease: "easeInOut" }}
          className="pointer-events-none absolute inset-y-0 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/25 to-transparent"
        />
      ) : null}
    </motion.span>
  );
}

function BrandMark({ brand, active }: { brand: BrandKey; active: boolean }) {
  switch (brand) {
    case "spotify":
      return (
        <svg viewBox="0 0 40 40" className="size-full">
          <rect width="40" height="40" fill="#1DB954" />
          <path d="M9.5 15.2C16.2 13.2 25.4 13.5 31 16.9" stroke="#08130C" strokeWidth="3.2" strokeLinecap="round" fill="none" />
          <path d="M11.2 21.1C16.8 19.4 24.4 19.7 29.1 22.6" stroke="#08130C" strokeWidth="2.7" strokeLinecap="round" fill="none" />
          <path d="M12.8 26.6C17.4 25.2 23.3 25.5 27.2 27.9" stroke="#08130C" strokeWidth="2.3" strokeLinecap="round" fill="none" />
        </svg>
      );

    case "apple-music":
      return (
        <svg viewBox="0 0 40 40" className="size-full">
          <defs>
            <linearGradient id="am-grad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FB5C74" />
              <stop offset="100%" stopColor="#FA233B" />
            </linearGradient>
          </defs>
          <rect width="40" height="40" fill="url(#am-grad)" />
          <path d="M17 26.5V13.8l12-2.6v12.4" stroke="#FFF" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <path d="M17 17.5l12-2.6" stroke="#FFF" strokeWidth="2.4" fill="none" />
          <ellipse cx="14.3" cy="27.2" rx="3.4" ry="2.5" fill="#FFF" />
          <ellipse cx="26.3" cy="24.5" rx="3.4" ry="2.5" fill="#FFF" />
        </svg>
      );

    case "youtube-music":
      return (
        <svg viewBox="0 0 40 40" className="size-full">
          <rect width="40" height="40" fill="#FF0033" />
          <circle cx="20" cy="20" r="12.5" fill="none" stroke="#FFF" strokeWidth="2" opacity="0.92" />
          <polygon points="17,14.5 26.8,20 17,25.5" fill="#FFF" />
        </svg>
      );

    case "amazon-music":
      return (
        <svg viewBox="0 0 40 40" className="size-full">
          <defs>
            <linearGradient id="azm-grad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#0F2C4C" />
              <stop offset="100%" stopColor="#00A8E1" />
            </linearGradient>
          </defs>
          <rect width="40" height="40" fill="url(#azm-grad)" />
          <path d="M10 18h2.5v5H10zm4.5-4H17v9h-2.5zm4.5 2h2.5v7H19zm4.5-3H26v10h-2.5zm4.5 4H30v6h-2z" fill="#E0F7FF" />
          <path d="M11 27.5c5.5 3.2 12.8 3.2 18.2-.2" stroke="#38BDF8" strokeWidth="2.4" strokeLinecap="round" fill="none" />
          <path d="M27.3 25.9l2.4 1.2-1 2.4" stroke="#38BDF8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </svg>
      );

    case "netflix":
      return (
        <svg viewBox="0 0 40 40" className="size-full">
          <rect width="40" height="40" fill="#141414" />
          <rect x="11" y="8" width="5" height="24" fill="#B20710" />
          <rect x="24" y="8" width="5" height="24" fill="#B20710" />
          <polygon points="11,8 16.2,8 29,32 23.8,32" fill="#E50914" />
        </svg>
      );

    case "prime-video":
      return (
        <svg viewBox="0 0 40 40" className="size-full">
          <defs>
            <linearGradient id="pv-grad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#00A8E1" />
              <stop offset="100%" stopColor="#0066B2" />
            </linearGradient>
          </defs>
          <rect width="40" height="40" fill="url(#pv-grad)" />
          <polygon points="16.5,11 26.5,17 16.5,23" fill="#FFF" />
          <path d="M10 26.8c6 3.5 14 3.5 20 0" stroke="#FFF" strokeWidth="2.6" strokeLinecap="round" fill="none" />
          <path d="M27.6 25.4l2.8 1.2-1.1 2.7" stroke="#FFF" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </svg>
      );

    case "disney":
      return (
        <svg viewBox="0 0 40 40" className="size-full">
          <defs>
            <linearGradient id="dp-grad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#081642" />
              <stop offset="100%" stopColor="#1748D8" />
            </linearGradient>
          </defs>
          <rect width="40" height="40" fill="url(#dp-grad)" />
          <path d="M8 18.5C13 9.5 28 9.5 32.5 17" stroke="#7DD3FC" strokeWidth="2" strokeLinecap="round" fill="none" />
          <text x="11" y="29" fill="#FFF" fontSize="14.5" fontWeight="800" fontFamily="system-ui, sans-serif">D+</text>
        </svg>
      );

    case "max":
      return (
        <svg viewBox="0 0 40 40" className="size-full">
          <defs>
            <linearGradient id="max-grad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#002BE7" />
              <stop offset="100%" stopColor="#040D3A" />
            </linearGradient>
          </defs>
          <rect width="40" height="40" fill="url(#max-grad)" />
          <text x="6.5" y="24.5" fill="#FFF" fontSize="13.5" fontWeight="900" letterSpacing="-0.5" fontFamily="system-ui, sans-serif">max</text>
        </svg>
      );

    case "crunchyroll":
      return (
        <svg viewBox="0 0 40 40" className="size-full">
          <rect width="40" height="40" fill="#F47521" />
          <circle cx="20" cy="20" r="11.5" fill="#FFF" />
          <circle cx="22.5" cy="20" r="8.2" fill="#F47521" />
          <circle cx="25.5" cy="18.2" r="3" fill="#FFF" />
        </svg>
      );

    case "paramount":
      return (
        <svg viewBox="0 0 40 40" className="size-full">
          <defs>
            <linearGradient id="pm-grad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0064FF" />
              <stop offset="100%" stopColor="#002885" />
            </linearGradient>
          </defs>
          <rect width="40" height="40" fill="url(#pm-grad)" />
          <polygon points="20,13 30,29 10,29" fill="#FFF" opacity="0.95" />
          <path d="M10.5 16.5a11 11 0 0 1 19 0" stroke="#93C5FD" strokeWidth="1.8" strokeDasharray="2 3" fill="none" />
        </svg>
      );

    case "chatgpt":
      return (
        <svg viewBox="0 0 40 40" className="size-full">
          <rect width="40" height="40" fill="#10A37F" />
          <g transform="translate(20 20)" stroke="#FFF" strokeWidth="2.1" fill="none">
            {[0, 60, 120, 180, 240, 300].map((angle) => (
              <path
                key={angle}
                transform={`rotate(${angle})`}
                d="M-3.2,-9.5 C1,-11.5 6.8,-9 6.8,-3.5 L6.8,3.2"
                strokeLinecap="round"
              />
            ))}
          </g>
        </svg>
      );

    case "claude":
      return (
        <svg viewBox="0 0 40 40" className="size-full">
          <rect width="40" height="40" fill="#D97757" />
          <g transform="translate(20 20)" stroke="#FFF5F0" strokeWidth="2.4" strokeLinecap="round">
            {[0, 36, 72, 108, 144, 180, 216, 252, 288, 324].map((angle) => (
              <line key={angle} transform={`rotate(${angle})`} x1="0" y1="-3.5" x2="0" y2="-11.5" />
            ))}
          </g>
        </svg>
      );

    case "google-one":
      return (
        <svg viewBox="0 0 40 40" className="size-full">
          <rect width="40" height="40" fill="#111827" />
          <circle cx="20" cy="20" r="12" fill="none" stroke="#4285F4" strokeWidth="3" strokeDasharray="19 60" strokeDashoffset="0" />
          <circle cx="20" cy="20" r="12" fill="none" stroke="#EA4335" strokeWidth="3" strokeDasharray="19 60" strokeDashoffset="-19" />
          <circle cx="20" cy="20" r="12" fill="none" stroke="#FBBC05" strokeWidth="3" strokeDasharray="19 60" strokeDashoffset="-38" />
          <circle cx="20" cy="20" r="12" fill="none" stroke="#34A853" strokeWidth="3" strokeDasharray="19 60" strokeDashoffset="-57" />
          <path d="M20 12.5 L22.1 17.9 L27.5 20 L22.1 22.1 L20 27.5 L17.9 22.1 L12.5 20 L17.9 17.9 Z" fill="#A78BFA" />
        </svg>
      );

    case "copilot":
      return (
        <svg viewBox="0 0 40 40" className="size-full">
          <defs>
            <linearGradient id="cp-grad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#1F2328" />
              <stop offset="100%" stopColor="#6E40C9" />
            </linearGradient>
          </defs>
          <rect width="40" height="40" fill="url(#cp-grad)" />
          <rect x="8.5" y="14" width="10" height="10" rx="4" fill="#FFF" />
          <rect x="21.5" y="14" width="10" height="10" rx="4" fill="#FFF" />
          <rect x="12" y="17.5" width="3" height="4" rx="1.5" fill="#1F2328" />
          <rect x="25" y="17.5" width="3" height="4" rx="1.5" fill="#1F2328" />
          <path d="M18.5 18.5h3" stroke="#FFF" strokeWidth="2.2" />
        </svg>
      );

    case "icloud":
      return (
        <svg viewBox="0 0 40 40" className="size-full">
          <defs>
            <linearGradient id="ic-grad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#38BDF8" />
              <stop offset="100%" stopColor="#0284C7" />
            </linearGradient>
          </defs>
          <rect width="40" height="40" fill="url(#ic-grad)" />
          <path d="M13 27h14.5a5.5 5.5 0 0 0 .5-11 7 7 0 0 0-13.5-1.5A5 5 0 0 0 13 27z" fill="#FFF" />
        </svg>
      );

    // --- Everyday Mexican Household & Essential Logos ---
    case "cfe":
      return (
        <svg viewBox="0 0 40 40" className="size-full">
          <defs>
            <linearGradient id="cfe-grad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#009E60" />
              <stop offset="100%" stopColor="#006642" />
            </linearGradient>
          </defs>
          <rect width="40" height="40" fill="url(#cfe-grad)" />
          <polygon points="29,6 22,17 26.5,17 21.5,27 32,14.5 27,14.5" fill="#FDE047" opacity="0.92" />
          <text x="5.5" y="30" fill="#FFF" fontSize="12.5" fontWeight="900" letterSpacing="0.3" fontFamily="system-ui, sans-serif">CFE</text>
        </svg>
      );

    case "gasolina":
      return (
        <svg viewBox="0 0 40 40" className="size-full">
          <defs>
            <linearGradient id="gas-grad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#DC2626" />
              <stop offset="100%" stopColor="#991B1B" />
            </linearGradient>
          </defs>
          <rect width="40" height="40" fill="url(#gas-grad)" />
          {/* Fuel pump */}
          <rect x="9" y="10" width="14" height="21" rx="2.5" fill="#FFF" />
          <rect x="11.5" y="12.5" width="9" height="6" rx="1.2" fill="#16A34A" />
          <path d="M23 15h3.5a2 2 0 0 1 2 2v8a2 2 0 0 0 4 0v-6.5l-2.5-3" stroke="#FDE047" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <rect x="7.5" y="30" width="17" height="2.8" rx="1" fill="#FDE047" />
        </svg>
      );

    case "internet":
      return (
        <svg viewBox="0 0 40 40" className="size-full">
          <defs>
            <linearGradient id="net-grad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#0284C7" />
              <stop offset="100%" stopColor="#1E3A8A" />
            </linearGradient>
          </defs>
          <rect width="40" height="40" fill="url(#net-grad)" />
          <path d="M8.5 17a16.5 16.5 0 0 1 23 0" stroke="#BAE6FD" strokeWidth="2.6" strokeLinecap="round" fill="none" />
          <path d="M13 21.8a10 10 0 0 1 14 0" stroke="#FFF" strokeWidth="2.6" strokeLinecap="round" fill="none" />
          <circle cx="20" cy="27.5" r="2.8" fill="#38BDF8" />
        </svg>
      );

    case "supermarket":
      return (
        <svg viewBox="0 0 40 40" className="size-full">
          <defs>
            <linearGradient id="sup-grad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#16A34A" />
              <stop offset="100%" stopColor="#15803D" />
            </linearGradient>
          </defs>
          <rect width="40" height="40" fill="url(#sup-grad)" />
          <path d="M8 11h4l3 14h13.5l3-10H13" stroke="#FFF" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <circle cx="16.5" cy="29.5" r="2.2" fill="#FDE047" />
          <circle cx="26.5" cy="29.5" r="2.2" fill="#FDE047" />
        </svg>
      );

    case "housing":
      return (
        <svg viewBox="0 0 40 40" className="size-full">
          <defs>
            <linearGradient id="hs-grad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#4F46E5" />
              <stop offset="100%" stopColor="#312E81" />
            </linearGradient>
          </defs>
          <rect width="40" height="40" fill="url(#hs-grad)" />
          <path d="M8 20.5L20 10l12 10.5" stroke="#FFF" strokeWidth="2.7" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <path d="M12.5 19v11.5h15V19" stroke="#E0E7FF" strokeWidth="2.4" strokeLinejoin="round" fill="none" />
          <rect x="17.5" y="23.5" width="5" height="7" rx="1" fill="#A5B4FC" />
        </svg>
      );

    case "water-gas":
      return (
        <svg viewBox="0 0 40 40" className="size-full">
          <defs>
            <linearGradient id="wg-grad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#0891B2" />
              <stop offset="100%" stopColor="#0E7490" />
            </linearGradient>
          </defs>
          <rect width="40" height="40" fill="url(#wg-grad)" />
          <path d="M15.5 10.5C15.5 10.5 9.5 18.5 9.5 23a6 6 0 0 0 12 0c0-4.5-6-12.5-6-12.5z" fill="#BAE6FD" />
          <path d="M26.5 14.5c2 3.2 4.5 6 4.5 9.5a4.8 4.8 0 0 1-9.6 0c0-2.5 1.8-5.2 5.1-9.5z" fill="#FDBA74" />
        </svg>
      );

    case "pharmacy":
      return (
        <svg viewBox="0 0 40 40" className="size-full">
          <defs>
            <linearGradient id="ph-grad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#059669" />
              <stop offset="100%" stopColor="#047857" />
            </linearGradient>
          </defs>
          <rect width="40" height="40" fill="url(#ph-grad)" />
          <rect x="16.5" y="9.5" width="7" height="21" rx="2" fill="#FFF" />
          <rect x="9.5" y="16.5" width="21" height="7" rx="2" fill="#FFF" />
        </svg>
      );

    case "transit":
      return (
        <svg viewBox="0 0 40 40" className="size-full">
          <defs>
            <linearGradient id="tr-grad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#EA580C" />
              <stop offset="100%" stopColor="#C2410C" />
            </linearGradient>
          </defs>
          <rect width="40" height="40" fill="url(#tr-grad)" />
          <rect x="11" y="9" width="18" height="19" rx="4" fill="#FFF" />
          <rect x="13.5" y="12.5" width="13" height="7.5" rx="1.5" fill="#1E293B" />
          <circle cx="15" cy="24" r="1.6" fill="#EA580C" />
          <circle cx="25" cy="24" r="1.6" fill="#EA580C" />
          <path d="M14 28l-2 4M26 28l2 4" stroke="#FED7AA" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );

    case "gym":
      return (
        <svg viewBox="0 0 40 40" className="size-full">
          <defs>
            <linearGradient id="gm-grad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#18181B" />
              <stop offset="100%" stopColor="#B45309" />
            </linearGradient>
          </defs>
          <rect width="40" height="40" fill="url(#gm-grad)" />
          <rect x="7" y="15" width="3.5" height="10" rx="1.5" fill="#FBBF24" />
          <rect x="11.5" y="12.5" width="3.5" height="15" rx="1.5" fill="#FFF" />
          <rect x="15" y="18.2" width="10" height="3.6" fill="#FBBF24" />
          <rect x="25" y="12.5" width="3.5" height="15" rx="1.5" fill="#FFF" />
          <rect x="29.5" y="15" width="3.5" height="10" rx="1.5" fill="#FBBF24" />
        </svg>
      );

    case "pets":
      return (
        <svg viewBox="0 0 40 40" className="size-full">
          <defs>
            <linearGradient id="pt-grad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#E11D48" />
              <stop offset="100%" stopColor="#FB7185" />
            </linearGradient>
          </defs>
          <rect width="40" height="40" fill="url(#pt-grad)" />
          <circle cx="13" cy="16" r="2.7" fill="#FFF" />
          <circle cx="18" cy="12.5" r="2.7" fill="#FFF" />
          <circle cx="24" cy="13" r="2.7" fill="#FFF" />
          <circle cx="28" cy="17.5" r="2.6" fill="#FFF" />
          <path d="M14.5 26.5c0-3.8 2.8-6.5 5.8-6.5s5.8 2.7 5.8 6.5c0 2-1.8 3.2-3.7 2.8-1.4-.3-2.8-.3-4.2 0-1.9.4-3.7-.8-3.7-2.8z" fill="#FFF" />
        </svg>
      );

    case "cinema":
      return (
        <svg viewBox="0 0 40 40" className="size-full">
          <defs>
            <linearGradient id="cn-grad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#0F2A75" />
              <stop offset="100%" stopColor="#2563EB" />
            </linearGradient>
          </defs>
          <rect width="40" height="40" fill="url(#cn-grad)" />
          {/* Movie ticket + star */}
          <path d="M7.5 13.5h25v4.2a2.5 2.5 0 0 0 0 4.6v4.2h-25v-4.2a2.5 2.5 0 0 0 0-4.6z" fill="#FACC15" />
          <polygon points="20,15.5 21.4,18.6 24.8,18.9 22.2,21.1 23,24.4 20,22.6 17,24.4 17.8,21.1 15.2,18.9 18.6,18.6" fill="#0F2A75" />
        </svg>
      );

    case "ticketmaster":
      return (
        <svg viewBox="0 0 40 40" className="size-full">
          <rect width="40" height="40" fill="#026CDF" />
          <text x="11" y="29" fill="#FFF" fontSize="24" fontWeight="900" fontStyle="italic" fontFamily="system-ui, sans-serif">t</text>
          <circle cx="29" cy="12" r="3" fill="#93C5FD" />
        </svg>
      );

    case "walmart":
      return (
        <svg viewBox="0 0 40 40" className="size-full">
          <rect width="40" height="40" fill="#0071CE" />
          <g transform="translate(20 20)" stroke="#FFC220" strokeWidth="3.2" strokeLinecap="round">
            {[0, 60, 120, 180, 240, 300].map((angle) => (
              <line key={angle} transform={`rotate(${angle})`} x1="0" y1="-5.5" x2="0" y2="-11.5" />
            ))}
          </g>
        </svg>
      );

    case "costco":
      return (
        <svg viewBox="0 0 40 40" className="size-full">
          <rect width="40" height="40" fill="#111827" />
          <rect y="27" width="40" height="3.2" fill="#005DAA" />
          <rect y="31.5" width="40" height="2.2" fill="#E31837" />
          <text x="4.5" y="22.5" fill="#E31837" fontSize="9.2" fontWeight="900" fontStyle="italic" fontFamily="system-ui, sans-serif">COSTCO</text>
        </svg>
      );

    // --- Everyday Mexican Ant-Expense Logos ---
    case "oxxo":
      return (
        <svg viewBox="0 0 40 40" className="size-full">
          <defs>
            <linearGradient id="ox-grad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#E11D48" />
              <stop offset="100%" stopColor="#B91C1C" />
            </linearGradient>
          </defs>
          <rect width="40" height="40" fill="url(#ox-grad)" />
          <rect y="6" width="40" height="3.2" fill="#FACC15" />
          <rect y="30.8" width="40" height="3.2" fill="#FACC15" />
          <rect x="4" y="13" width="32" height="14" rx="4" fill="#FFF" opacity="0.14" stroke="#FDE047" strokeWidth="1.2" />
          <text x="6.2" y="23.8" fill="#FFF" fontSize="10" fontWeight="900" letterSpacing="0.4" fontFamily="system-ui, sans-serif">OXXO</text>
        </svg>
      );

    case "coffee":
      return (
        <svg viewBox="0 0 40 40" className="size-full">
          <defs>
            <linearGradient id="cf-grad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#451A03" />
              <stop offset="100%" stopColor="#D97706" />
            </linearGradient>
          </defs>
          <rect width="40" height="40" fill="url(#cf-grad)" />
          <motion.path
            animate={active ? { y: [0, -2.5, 0], opacity: [0.45, 1, 0.45] } : { opacity: 0.35 }}
            transition={{ duration: 1.9, repeat: Infinity, ease: "easeInOut" }}
            d="M16.5 11.5c0-1.8 1.5-2 1.5-3.8M22 11.5c0-1.8 1.5-2 1.5-3.8"
            stroke="#FDE68A"
            strokeWidth="1.8"
            strokeLinecap="round"
            fill="none"
          />
          <path d="M11.5 14.5h17l-1 2.5h-15z" fill="#FEF3C7" />
          <path d="M13 17h14l-1.8 15.5a2 2 0 0 1-2 1.8h-6.4a2 2 0 0 1-2-1.8z" fill="#FFFBEB" />
          <path d="M13.6 21.5h12.8l-.6 5.5H14.2z" fill="#059669" />
          <circle cx="20" cy="24.2" r="2" fill="#ECFDF5" />
        </svg>
      );

    case "tacos":
      return (
        <svg viewBox="0 0 40 40" className="size-full">
          <defs>
            <linearGradient id="tc-grad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#C2410C" />
              <stop offset="100%" stopColor="#F97316" />
            </linearGradient>
          </defs>
          <rect width="40" height="40" fill="url(#tc-grad)" />
          <circle cx="14.5" cy="18.5" r="3" fill="#22C55E" />
          <circle cx="20" cy="16.5" r="3.2" fill="#EF4444" />
          <circle cx="25.5" cy="18.5" r="3" fill="#4ADE80" />
          <path d="M8 26.5c0-7.2 5.4-11.5 12-11.5s12 4.3 12 11.5c0 1.4-1.1 2.5-2.5 2.5h-19C9.1 29 8 27.9 8 26.5z" fill="#FDE047" />
          <path d="M11 26c1-4.8 4.6-7.5 9-7.5s8 2.7 9 7.5" stroke="#CA8A04" strokeWidth="1.4" strokeDasharray="2 3" fill="none" />
          <circle cx="29.5" cy="12" r="3.2" fill="#84CC16" stroke="#ECFCCB" strokeWidth="1.2" />
        </svg>
      );

    case "beverage":
      return (
        <svg viewBox="0 0 40 40" className="size-full">
          <defs>
            <linearGradient id="bv-grad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#0369A1" />
              <stop offset="100%" stopColor="#06B6D4" />
            </linearGradient>
          </defs>
          <rect width="40" height="40" fill="url(#bv-grad)" />
          <rect x="17" y="7.5" width="6" height="3.2" rx="1" fill="#E0F2FE" />
          <path d="M17.5 11h5l2.5 5v14a2.5 2.5 0 0 1-2.5 2.5h-5A2.5 2.5 0 0 1 15 30V16z" fill="#F0F9FF" />
          <rect x="15" y="19.5" width="10" height="5.5" fill="#0284C7" />
          <motion.circle
            animate={active ? { y: [0, -3, 0], opacity: [0.5, 1, 0.5] } : { opacity: 0.4 }}
            transition={{ duration: 1.7, repeat: Infinity, ease: "easeInOut" }}
            cx="29"
            cy="14"
            r="2"
            fill="#BAE6FD"
          />
          <motion.circle
            animate={active ? { y: [0, -2.5, 0], opacity: [0.4, 0.95, 0.4] } : { opacity: 0.3 }}
            transition={{ duration: 2.1, delay: 0.4, repeat: Infinity, ease: "easeInOut" }}
            cx="11"
            cy="18"
            r="1.6"
            fill="#BAE6FD"
          />
        </svg>
      );

    case "delivery":
      return (
        <svg viewBox="0 0 40 40" className="size-full">
          <defs>
            <linearGradient id="dl-grad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#065F46" />
              <stop offset="100%" stopColor="#10B981" />
            </linearGradient>
          </defs>
          <rect width="40" height="40" fill="url(#dl-grad)" />
          <path d="M6.5 18h4M5.5 22.5h5M7.5 27h3" stroke="#A7F3D0" strokeWidth="1.8" strokeLinecap="round" />
          <rect x="13" y="13.5" width="18" height="17" rx="3.5" fill="#FFF" />
          <path d="M17.5 13.5v-2.2a4.5 4.5 0 0 1 9 0v2.2" stroke="#FFF" strokeWidth="2.3" fill="none" />
          <path d="M18.5 22l2.3 2.3 4.8-4.8" stroke="#059669" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </svg>
      );

    case "rideshare":
      return (
        <svg viewBox="0 0 40 40" className="size-full">
          <defs>
            <linearGradient id="rs-grad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#090D16" />
              <stop offset="100%" stopColor="#0F766E" />
            </linearGradient>
          </defs>
          <rect width="40" height="40" fill="url(#rs-grad)" />
          <path d="M10 23.5l2.5-6.2A3 3 0 0 1 15.3 15.5h9.4a3 3 0 0 1 2.8 1.8l2.5 6.2v4a1.5 1.5 0 0 1-1.5 1.5h-1.5a1.5 1.5 0 0 1-1.5-1.5V26h-11v1.5A1.5 1.5 0 0 1 13 29h-1.5A1.5 1.5 0 0 1 10 27.5z" fill="#F0FDFA" />
          <circle cx="14.2" cy="22.5" r="1.6" fill="#0F766E" />
          <circle cx="25.8" cy="22.5" r="1.6" fill="#0F766E" />
          <path d="M14 11h12" stroke="#5EEAD4" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case "parking":
      return (
        <svg viewBox="0 0 40 40" className="size-full">
          <defs>
            <linearGradient id="pk-grad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#1D4ED8" />
              <stop offset="100%" stopColor="#0EA5E9" />
            </linearGradient>
          </defs>
          <rect width="40" height="40" fill="url(#pk-grad)" />
          <rect x="7.5" y="7.5" width="25" height="25" rx="6" fill="none" stroke="#FFF" strokeWidth="2.2" />
          <text x="14.5" y="26.5" fill="#FFF" fontSize="18" fontWeight="900" fontFamily="system-ui, sans-serif">P</text>
          <circle cx="30" cy="30" r="5" fill="#FACC15" stroke="#1E3A8A" strokeWidth="1.4" />
          <text x="27.8" y="32.5" fill="#1E3A8A" fontSize="7.2" fontWeight="900" fontFamily="system-ui, sans-serif">$</text>
        </svg>
      );

    case "topup":
      return (
        <svg viewBox="0 0 40 40" className="size-full">
          <defs>
            <linearGradient id="tp-grad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#4338CA" />
              <stop offset="100%" stopColor="#6366F1" />
            </linearGradient>
          </defs>
          <rect width="40" height="40" fill="url(#tp-grad)" />
          <rect x="12.5" y="7" width="15" height="26" rx="3.2" fill="#EEF2FF" />
          <polygon points="21.5,12.5 16,20.5 20,20.5 18.5,27.5 24,19.5 20,19.5" fill="#4338CA" />
        </svg>
      );

    case "fees":
      return (
        <svg viewBox="0 0 40 40" className="size-full">
          <defs>
            <linearGradient id="fe-grad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#A16207" />
              <stop offset="100%" stopColor="#EAB308" />
            </linearGradient>
          </defs>
          <rect width="40" height="40" fill="url(#fe-grad)" />
          <circle cx="20" cy="20" r="11.5" fill="#FEF9C3" opacity="0.2" stroke="#FEF08A" strokeWidth="2.2" />
          <text x="13.5" y="25.5" fill="#FFFBEB" fontSize="15" fontWeight="900" fontFamily="system-ui, sans-serif">%</text>
        </svg>
      );

    default:
      return (
        <svg viewBox="0 0 40 40" className="size-full">
          <rect width="40" height="40" fill="#10B981" />
          <circle cx="20" cy="20" r="9" fill="none" stroke="#052E16" strokeWidth="2.5" />
          <circle cx="20" cy="20" r="3" fill="#052E16" />
        </svg>
      );
  }
}

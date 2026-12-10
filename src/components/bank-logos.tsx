"use client";

import type { FinancialAccountType } from "@/lib/financial-account";
import {
  detectMexicanBank,
  type MexicanBankKey,
} from "@/lib/mexican-banks";

export function BankLogo({
  bankKey,
  institution,
  accountName,
  accountType,
  size = "md",
}: {
  bankKey?: MexicanBankKey | null;
  institution?: string | null;
  accountName?: string | null;
  accountType?: FinancialAccountType;
  size?: "xs" | "sm" | "md" | "lg";
}) {
  const resolvedBank = bankKey ?? detectMexicanBank(institution, accountName)?.key ?? null;
  const sizeClass =
    size === "xs"
      ? "size-5 rounded-md"
      : size === "sm"
        ? "size-7 rounded-lg"
        : size === "lg"
          ? "size-11 rounded-2xl"
          : "size-9 rounded-xl";

  return (
    <span
      aria-hidden="true"
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden shadow-xs ring-1 ring-black/8 ${sizeClass}`}
    >
      {resolvedBank ? (
        <MexicanBankSvg bank={resolvedBank} />
      ) : accountType === "CASH" ? (
        <CashBanknoteSvg />
      ) : (
        <CustomInstitutionSvg label={institution || accountName || "MX"} isCard={accountType === "CREDIT_CARD"} />
      )}
    </span>
  );
}

function MexicanBankSvg({ bank }: { bank: MexicanBankKey }) {
  switch (bank) {
    case "bbva":
      return (
        <svg viewBox="0 0 40 40" className="size-full">
          <rect width="40" height="40" fill="#072146" />
          <text
            x="20"
            y="24"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="10.5"
            fontWeight="900"
            letterSpacing="0.5"
            fontFamily="system-ui, sans-serif"
          >
            BBVA
          </text>
          <rect x="9" y="27.5" width="22" height="2" rx="1" fill="#2DCCCD" />
        </svg>
      );

    case "banamex":
      return (
        <svg viewBox="0 0 40 40" className="size-full">
          <rect width="40" height="40" fill="#003B70" />
          {/* Iconic red 5-petal rosette + arch */}
          <circle cx="20" cy="15.5" r="5.2" fill="#E31837" />
          <circle cx="20" cy="15.5" r="2" fill="#FFFFFF" />
          <text
            x="20"
            y="30"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="7.3"
            fontWeight="800"
            letterSpacing="0.2"
            fontFamily="system-ui, sans-serif"
          >
            Banamex
          </text>
        </svg>
      );

    case "banorte":
      return (
        <svg viewBox="0 0 40 40" className="size-full">
          <rect width="40" height="40" fill="#EB0029" />
          <circle cx="20" cy="20" r="11.5" fill="none" stroke="#FFFFFF" strokeWidth="2.4" />
          <path d="M11 20h18M20 11v18" stroke="#FFFFFF" strokeWidth="2" />
          <circle cx="20" cy="20" r="4" fill="#EB0029" stroke="#FFFFFF" strokeWidth="2" />
        </svg>
      );

    case "santander":
      return (
        <svg viewBox="0 0 40 40" className="size-full">
          <rect width="40" height="40" fill="#EC0000" />
          {/* Signature Santander flame */}
          <path
            d="M20.5 9.5c2.2 3.4-.8 5.8 1.5 8.6 1.5 1.8 4.5 2.7 4.5 6.1 0 3.7-3.4 6.3-7.5 6.3-4.3 0-7.5-2.5-7.5-6 0-2.8 2.1-4.8 4.1-6.2-.5 2.1.7 3.5 2.2 4.3-.9-2.4-.2-4.8 2.7-13.1z"
            fill="#FFFFFF"
          />
        </svg>
      );

    case "hsbc":
      return (
        <svg viewBox="0 0 40 40" className="size-full">
          <rect width="40" height="40" fill="#FFFFFF" />
          {/* Iconic HSBC red/white bowtie hexagon */}
          <polygon points="13,13 27,13 20,20" fill="#DB0011" />
          <polygon points="13,27 27,27 20,20" fill="#DB0011" />
          <polygon points="6.5,20 13,13 13,27" fill="#DB0011" />
          <polygon points="33.5,20 27,13 27,27" fill="#DB0011" />
        </svg>
      );

    case "scotiabank":
      return (
        <svg viewBox="0 0 40 40" className="size-full">
          <rect width="40" height="40" fill="#EC111A" />
          <circle cx="20" cy="20" r="5.2" fill="none" stroke="#FFFFFF" strokeWidth="2" opacity="0.85" />
          <path
            d="M25.5 12.5c-2.2-1.4-6.8-1.5-8.8.8-1.9 2.2.2 4.6 3.5 5.8 3.6 1.3 5.5 3.4 3.7 6.1-1.9 2.8-6.8 2.7-9.5 1.1"
            stroke="#FFFFFF"
            strokeWidth="3"
            strokeLinecap="round"
            fill="none"
          />
        </svg>
      );

    case "nu":
      return (
        <svg viewBox="0 0 40 40" className="size-full">
          <rect width="40" height="40" fill="#820AD1" />
          <path
            d="M9.5 25.5v-6.8a4.2 4.2 0 0 1 8.4 0v6.8M22.2 14.5v6.8a4.2 4.2 0 0 0 8.4 0v-6.8"
            stroke="#FFFFFF"
            strokeWidth="3.1"
            strokeLinecap="round"
            fill="none"
          />
        </svg>
      );

    case "mercadopago":
      return (
        <svg viewBox="0 0 40 40" className="size-full">
          <rect width="40" height="40" fill="#009EE3" />
          <ellipse cx="20" cy="20" rx="13" ry="9.5" fill="#FFFFFF" />
          <path
            d="M13 20.3c2.1-2.6 4.8-3 7-1.1 2.2-1.9 4.9-1.5 7 1.1"
            stroke="#009EE3"
            strokeWidth="2.4"
            strokeLinecap="round"
            fill="none"
          />
          <path d="M16 23h8" stroke="#009EE3" strokeWidth="2.1" strokeLinecap="round" />
        </svg>
      );

    case "azteca":
      return (
        <svg viewBox="0 0 40 40" className="size-full">
          <rect width="40" height="40" fill="#006341" />
          <path d="M8 26.5L19 11l4.5 6.5L32 11l-5.5 15.5z" fill="#FFFFFF" />
          <path d="M10 29.5h20" stroke="#E31837" strokeWidth="2.8" strokeLinecap="round" />
        </svg>
      );

    case "bancoppel":
      return (
        <svg viewBox="0 0 40 40" className="size-full">
          <rect width="40" height="40" fill="#FFD100" />
          <circle cx="15.5" cy="20" r="5.5" fill="none" stroke="#0033A0" strokeWidth="3" />
          <path d="M21 20h10.5M27.5 20v4.2M31 20v4.2" stroke="#0033A0" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );

    case "inbursa":
      return (
        <svg viewBox="0 0 40 40" className="size-full">
          <rect width="40" height="40" fill="#002D72" />
          <polygon points="20,9.5 31,28.5 9,28.5" fill="none" stroke="#FFFFFF" strokeWidth="2.6" strokeLinejoin="round" />
          <circle cx="20" cy="22" r="3.2" fill="#38BDF8" />
        </svg>
      );

    case "banregio":
      return (
        <svg viewBox="0 0 40 40" className="size-full">
          <rect width="40" height="40" fill="#FF671F" />
          <text
            x="20"
            y="25.5"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="16"
            fontWeight="900"
            fontFamily="system-ui, sans-serif"
          >
            br
          </text>
        </svg>
      );

    case "heybanco":
      return (
        <svg viewBox="0 0 40 40" className="size-full">
          <rect width="40" height="40" fill="#141416" />
          <text
            x="19"
            y="24.5"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="12.5"
            fontWeight="900"
            fontFamily="system-ui, sans-serif"
          >
            hey
          </text>
          <circle cx="31.5" cy="15.5" r="2.4" fill="#00E5A3" />
        </svg>
      );

    case "banbajio":
      return (
        <svg viewBox="0 0 40 40" className="size-full">
          <rect width="40" height="40" fill="#4B286D" />
          <rect x="10" y="10" width="20" height="20" rx="5" fill="none" stroke="#E9D5FF" strokeWidth="2.2" />
          <text
            x="20"
            y="25"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="13.5"
            fontWeight="900"
            fontFamily="system-ui, sans-serif"
          >
            BB
          </text>
        </svg>
      );

    case "amex":
      return (
        <svg viewBox="0 0 40 40" className="size-full">
          <rect width="40" height="40" fill="#006FCF" />
          <rect x="5" y="13" width="30" height="14" rx="2.5" fill="none" stroke="#FFFFFF" strokeWidth="1.8" />
          <text
            x="20"
            y="23.2"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="8.8"
            fontWeight="900"
            letterSpacing="0.4"
            fontFamily="system-ui, sans-serif"
          >
            AMEX
          </text>
        </svg>
      );
  }
}

function CashBanknoteSvg() {
  return (
    <svg viewBox="0 0 40 40" className="size-full">
      <rect width="40" height="40" fill="#155E4B" />
      <rect x="7" y="12" width="26" height="16" rx="2.5" fill="#EAF3EF" />
      <circle cx="20" cy="20" r="4.2" fill="#155E4B" />
      <text
        x="20"
        y="22.6"
        textAnchor="middle"
        fill="#FFFFFF"
        fontSize="7.5"
        fontWeight="900"
        fontFamily="system-ui, sans-serif"
      >
        $
      </text>
    </svg>
  );
}

function CustomInstitutionSvg({ label, isCard }: { label: string; isCard?: boolean }) {
  const clean = label.trim();
  const initials = clean
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("") || "MX";

  return (
    <svg viewBox="0 0 40 40" className="size-full">
      <rect width="40" height="40" fill={isCard ? "#2B4C7E" : "#3F3C36"} />
      <text
        x="20"
        y="24.5"
        textAnchor="middle"
        fill="#FFFFFF"
        fontSize="12.5"
        fontWeight="800"
        fontFamily="system-ui, sans-serif"
      >
        {initials}
      </text>
    </svg>
  );
}

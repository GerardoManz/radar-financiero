import type { FinancialAccountType } from "@/lib/financial-account";

export type MexicanBankKey =
  | "bbva"
  | "banamex"
  | "banorte"
  | "santander"
  | "hsbc"
  | "scotiabank"
  | "nu"
  | "mercadopago"
  | "azteca"
  | "bancoppel"
  | "inbursa"
  | "banregio"
  | "heybanco"
  | "banbajio"
  | "amex";

export type MexicanBankMeta = {
  key: MexicanBankKey;
  name: string;
  shortName: string;
  accent: string;
  cardGradient: string;
  aliases: ReadonlyArray<string>;
};

export const MEXICAN_BANKS: ReadonlyArray<MexicanBankMeta> = [
  {
    key: "bbva",
    name: "BBVA",
    shortName: "BBVA",
    accent: "#072146",
    cardGradient: "from-[#072146] to-[#004481]",
    aliases: ["bbva", "bancomer"],
  },
  {
    key: "banamex",
    name: "Banamex",
    shortName: "Banamex",
    accent: "#003B70",
    cardGradient: "from-[#003B70] to-[#002244]",
    aliases: ["banamex", "citibanamex"],
  },
  {
    key: "banorte",
    name: "Banorte",
    shortName: "Banorte",
    accent: "#EB0029",
    cardGradient: "from-[#EB0029] to-[#9E001C]",
    aliases: ["banorte", "ixe"],
  },
  {
    key: "santander",
    name: "Santander",
    shortName: "Santander",
    accent: "#EC0000",
    cardGradient: "from-[#EC0000] to-[#990000]",
    aliases: ["santander", "likeu"],
  },
  {
    key: "hsbc",
    name: "HSBC",
    shortName: "HSBC",
    accent: "#DB0011",
    cardGradient: "from-[#232323] to-[#111111]",
    aliases: ["hsbc", "2now"],
  },
  {
    key: "scotiabank",
    name: "Scotiabank",
    shortName: "Scotiabank",
    accent: "#EC111A",
    cardGradient: "from-[#EC111A] to-[#9E0B12]",
    aliases: ["scotiabank", "scotia"],
  },
  {
    key: "nu",
    name: "Nu",
    shortName: "Nu",
    accent: "#820AD1",
    cardGradient: "from-[#820AD1] to-[#4C067A]",
    aliases: ["nu mexico", "nubank", "cuenta nu", "tarjeta nu"],
  },
  {
    key: "mercadopago",
    name: "Mercado Pago",
    shortName: "Mercado Pago",
    accent: "#009EE3",
    cardGradient: "from-[#009EE3] to-[#006699]",
    aliases: ["mercado pago", "mercadopago"],
  },
  {
    key: "azteca",
    name: "Banco Azteca",
    shortName: "Azteca",
    accent: "#006341",
    cardGradient: "from-[#006341] to-[#003D28]",
    aliases: ["banco azteca", "azteca", "guardadito"],
  },
  {
    key: "bancoppel",
    name: "BanCoppel",
    shortName: "BanCoppel",
    accent: "#0033A0",
    cardGradient: "from-[#0033A0] to-[#001F66]",
    aliases: ["bancoppel", "coppel"],
  },
  {
    key: "inbursa",
    name: "Inbursa",
    shortName: "Inbursa",
    accent: "#002D72",
    cardGradient: "from-[#002D72] to-[#001840]",
    aliases: ["inbursa"],
  },
  {
    key: "banregio",
    name: "Banregio",
    shortName: "Banregio",
    accent: "#FF671F",
    cardGradient: "from-[#FF671F] to-[#C2450A]",
    aliases: ["banregio"],
  },
  {
    key: "heybanco",
    name: "Hey Banco",
    shortName: "Hey Banco",
    accent: "#18181B",
    cardGradient: "from-[#18181B] to-[#323238]",
    aliases: ["hey banco", "heybanco"],
  },
  {
    key: "banbajio",
    name: "BanBajío",
    shortName: "BanBajío",
    accent: "#4B286D",
    cardGradient: "from-[#4B286D] to-[#2C1642]",
    aliases: ["banbajio", "banco del bajio", "bajio"],
  },
  {
    key: "amex",
    name: "American Express",
    shortName: "Amex",
    accent: "#006FCF",
    cardGradient: "from-[#006FCF] to-[#004685]",
    aliases: ["american express", "amex"],
  },
];

function normalizeBankText(value: string | null | undefined): string {
  if (!value) return "";
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function detectMexicanBank(
  institution?: string | null,
  accountName?: string | null,
): MexicanBankMeta | null {
  const candidates = [normalizeBankText(institution), normalizeBankText(accountName)].filter(Boolean);

  for (const text of candidates) {
    // Exact or word-boundary check for short name "nu" so words like "anual" or "nuevo" never match
    if (text === "nu" || /\bnu\b/.test(text)) {
      const nuBank = MEXICAN_BANKS.find((b) => b.key === "nu");
      if (nuBank) return nuBank;
    }

    for (const bank of MEXICAN_BANKS) {
      if (bank.aliases.some((alias) => text.includes(alias))) {
        return bank;
      }
    }
  }

  return null;
}

export function resolveAccountInstitutionLabel(input: {
  institution?: string | null;
  accountName?: string | null;
  accountType: FinancialAccountType;
}): {
  bank: MexicanBankMeta | null;
  displayLabel: string;
  isCashFallback: boolean;
} {
  const bank = detectMexicanBank(input.institution, input.accountName);
  const cleanInstitution = input.institution?.trim() || "";

  if (bank) {
    return {
      bank,
      displayLabel: cleanInstitution || bank.name,
      isCashFallback: false,
    };
  }

  if (cleanInstitution) {
    return {
      bank: null,
      displayLabel: cleanInstitution,
      isCashFallback: false,
    };
  }

  if (input.accountType === "CASH") {
    return {
      bank: null,
      displayLabel: "Efectivo en mano",
      isCashFallback: true,
    };
  }

  return {
    bank: null,
    displayLabel: "Sin banco especificado",
    isCashFallback: false,
  };
}

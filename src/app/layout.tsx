import type { Metadata, Viewport } from "next";
import { Geist_Mono, Plus_Jakarta_Sans } from "next/font/google";

import { LocaleSync } from "@/components/locale-provider";
import { MotionProvider } from "@/components/motion-provider";
import { PwaRegistrar } from "@/components/pwa-registrar";
import { ThemeSync } from "@/components/theme-mode";

import "./globals.css";

const jakartaSans = Plus_Jakarta_Sans({
  variable: "--font-jakarta-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Radar Financiero",
  description: "Control claro y cotidiano de tus cuentas, gastos, tarjetas y suscripciones en México.",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Radar Financiero",
  },
  formatDetection: {
    telephone: false,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f6f2" },
    { media: "(prefers-color-scheme: dark)", color: "#141413" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="es-MX"
      suppressHydrationWarning
      data-scroll-behavior="smooth"
      className={`${jakartaSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-dvh flex flex-col bg-[#f7f6f2] text-[#181816]">
        <MotionProvider>
          <LocaleSync />
          <ThemeSync />
          <PwaRegistrar />
          {children}
        </MotionProvider>
      </body>
    </html>
  );
}

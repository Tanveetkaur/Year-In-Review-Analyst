import type { Metadata } from "next";
import { Instrument_Sans, Mulish, Spline_Sans_Mono } from "next/font/google";
import Script from "next/script";
import React from "react";
import { AppHeader } from "@/components/layout/AppHeader";
import { LiveRegion } from "@/components/layout/LiveRegion";
import { ProgressStepper } from "@/components/layout/ProgressStepper";
import { SkipLink } from "@/components/layout/SkipLink";
import { I18nProvider } from "@/lib/i18n/I18nProvider";
import { ReviewProvider } from "@/lib/state/ReviewProvider";
import { ThemeProvider } from "@/lib/theme/ThemeProvider";
import "./globals.css";

const mulish = Mulish({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-display",
  display: "swap",
});

const instrumentSans = Instrument_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

const splineMono = Spline_Sans_Mono({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Year-in-Review Analyst",
  description:
    "Evidence-linked year-in-review reflections, interactive challenge Q&A, year-ahead plans, and deterministic privacy-filtered stories.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`dark ${mulish.variable} ${instrumentSans.variable} ${splineMono.variable}`}
    >
      <head>
        <Script src="/theme-init.js" strategy="beforeInteractive" />
      </head>
      <body className="flex min-h-screen flex-col">
        <ThemeProvider>
          <I18nProvider>
            <ReviewProvider>
              <SkipLink />
              <LiveRegion />
              <AppHeader />
              <ProgressStepper />
              <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8 focus:outline-none">
                {children}
              </main>
            </ReviewProvider>
          </I18nProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}

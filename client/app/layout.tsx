import type { Metadata } from "next";
import { Anek_Latin, Big_Shoulders } from "next/font/google";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import SearchPalette from "@/components/SearchPalette";
import { CurrencyProvider } from "@/components/CurrencyProvider";
import type { Currency } from "@/lib/format";
import "./globals.css";

// Anek Latin is by Ek Type in Mumbai and has a proper rupee sign. Big Shoulders is for scoreboard-style headings.
const anek = Anek_Latin({ subsets: ["latin", "latin-ext"], axes: ["wdth"], variable: "--font-anek" });
const shoulders = Big_Shoulders({ subsets: ["latin", "latin-ext"], axes: ["opsz"], variable: "--font-shoulders" });

export const metadata: Metadata = {
  title: { default: "CricMarket: IPL auction prices and squads", template: "%s | CricMarket" },
  description: "IPL auction prices, squads and team purses for every season since 2021, with IPL and T20 international stats.",
};

const FALLBACK_RATES: Record<Currency, number> = { INR: 1, USD: 0.012, GBP: 0.0094, AUD: 0.018 };

async function getExchangeRates(): Promise<Record<Currency, number>> {
  try {
    const res = await fetch('https://open.er-api.com/v6/latest/INR', { next: { revalidate: 3600 } });
    const { rates } = await res.json();
    if (!rates?.USD || !rates?.GBP || !rates?.AUD) throw new Error('Incomplete rates');
    return { INR: 1, USD: rates.USD, GBP: rates.GBP, AUD: rates.AUD };
  } catch (error) {
    console.error("Failed to fetch exchange rates:", error);
    return FALLBACK_RATES;
  }
}

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${anek.variable} ${shoulders.variable}`}>
      <body className="flex min-h-screen flex-col bg-night font-sans text-chalk antialiased">
        <CurrencyProvider rates={await getExchangeRates()}>
          <Navbar />
          <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-16 pt-8 sm:px-6 sm:pt-10 lg:px-8">{children}</main>
          <Footer />
          <SearchPalette />
        </CurrencyProvider>
      </body>
    </html>
  );
}

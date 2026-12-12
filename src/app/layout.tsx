import type { Metadata } from "next";
import { AirbnbStoreProvider } from "@/components/sites/airbnb/AirbnbStoreProvider";
import { TawkChat } from "@/components/sites/airbnb/TawkChat";
import "./globals.css";

export const metadata: Metadata = {
  title: "Airbnb USA Stays | Vacation rentals, cabins, beach houses & more",
  description:
    "Discover 224 verified Superhost vacation homes across 28 major US cities with interactive map search, verified accounts, and 80% deposit fast booking.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full bg-white text-[#222222] font-sans selection:bg-[#FF385C]/15 selection:text-[#222222]">
        <AirbnbStoreProvider>
          {children}
          <TawkChat />
        </AirbnbStoreProvider>
      </body>
    </html>
  );
}

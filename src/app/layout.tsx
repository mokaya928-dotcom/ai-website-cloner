import type { Metadata } from "next";
import { AirbnbStoreProvider } from "@/components/sites/airbnb/AirbnbStoreProvider";
import { CrispChat } from "@/components/sites/airbnb/CrispChat";
import "./globals.css";

export const metadata: Metadata = {
  title: "Airbnb | Vacation rentals, cabins, beach houses, & more",
  description:
    "Get an Airbnb for every kind of trip → 8 million vacation rentals → 2 million Guest Favorites → 220+ countries and regions worldwide.",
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
          <CrispChat />
        </AirbnbStoreProvider>
      </body>
    </html>
  );
}

import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import Header from "./components/Header";
import { Footer } from "@/components/layout/Footer";
import Providers from "./providers";
import { CartProvider } from "../context/CartContext";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta",
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Merkato — Ethiopian Multi-Vendor Marketplace",
    template: "%s | Merkato",
  },
  description:
    "Shop verified Ethiopian merchants in one unified cart with Chapa-powered ETB checkout.",
  applicationName: "Merkato",
  icons: {
    icon: [{ url: "/merkato-logo.svg", type: "image/svg+xml" }],
    shortcut: ["/merkato-logo.svg"],
    apple: [{ url: "/merkato-logo.svg", type: "image/svg+xml" }],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={plusJakarta.variable}>
      <body className="min-h-screen bg-slate-50 text-slate-900 font-sans antialiased">
        <Providers>
          <CartProvider>
            <Header />
            <main className="w-full mx-auto">{children}</main>
            <Footer />
          </CartProvider>
        </Providers>
      </body>
    </html>
  );
}

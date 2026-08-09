import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { ToastProvider } from "@/components/ToastContext";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

export const metadata: Metadata = {
  title: {
    default: "GameVerse Store — Premium Games, Instant Delivery",
    template: "%s · GameVerse Store",
  },
  description:
    "GameVerse Store — browse, wishlist and buy premium PC & console games. Neon-week deals, instant keys, order tracking.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-void text-ink font-body antialiased">
        <div className="app-ambient" aria-hidden />
        <ToastProvider>
          <Navbar />
          <main className="min-h-[60vh]">{children}</main>
          <Footer />
        </ToastProvider>
      </body>
    </html>
  );
}

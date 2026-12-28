import type { Metadata, Viewport } from "next";
import { Fredoka, Nunito } from "next/font/google";
import type { ReactNode } from "react";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { Providers } from "@/components/Providers";
import { fetchApi } from "@/lib/server-api";
import type { Category } from "@/lib/types";
import "./globals.css";
import "@/styles/layout.css";
import "@/styles/products.css";
import "@/styles/home.css";
import "@/styles/pages.css";

const fredoka = Fredoka({ subsets: ["latin"], variable: "--font-fredoka", display: "swap" });
const nunito = Nunito({ subsets: ["latin"], variable: "--font-nunito", display: "swap" });

export const metadata: Metadata = {
  title: { default: "ToyLand · Toys that spark joy", template: "%s · ToyLand" },
  description:
    "Shop plush friends, building sets, RC cars, puzzles, arts & crafts and STEM toys. Free shipping over $50 and free gift wrapping.",
};

export const viewport: Viewport = {
  themeColor: "#FF5C8A",
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const { data } = await fetchApi<{ items: Category[] }>("/api/categories");
  const categories = data?.items ?? [];

  return (
    <html lang="en" className={`${fredoka.variable} ${nunito.variable}`}>
      <body>
        <Providers>
          <Header categories={categories} />
          <main className="site-main">{children}</main>
          <Footer categories={categories} />
        </Providers>
      </body>
    </html>
  );
}

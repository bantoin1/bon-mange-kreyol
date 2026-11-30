import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import{Suspense} from "react";
import "./globals.css";
import Navbar from"@/components/Navbar";
import ThemeProvider from "@/components/ThemeProvider";
const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Bon manje Kreyol",
  description: "Best haitian food around",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <ThemeProvider>
        <Suspense fallback={null}>
          <Navbar />
        </Suspense>
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}

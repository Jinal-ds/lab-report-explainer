import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "MedGemma Lab Explainer — Understand Your Lab Reports Instantly",
  description:
    "Free AI-powered lab report explainer. Upload your CBC, LFT, or Lipid Panel and get instant explanations in English and Hindi. Powered by Google's MedGemma model.",
  keywords: [
    "lab report explainer",
    "CBC report",
    "blood test explanation",
    "MedGemma",
    "medical AI",
    "India",
    "Hindi",
    "free lab report",
  ],
  authors: [{ name: "MedGemma Lab Explainer" }],
  openGraph: {
    title: "MedGemma Lab Explainer — Understand Your Lab Reports Instantly",
    description:
      "Free AI-powered lab report explainer for Indian patients. English + Hindi support.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="scroll-smooth">
      <body className={`${inter.variable} font-sans antialiased min-h-screen flex flex-col`}>
        <Navbar />
        <main className="flex-1">{children}</main>
        <Footer />
        <Toaster />
      </body>
    </html>
  );
}

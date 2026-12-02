import type { Metadata, Viewport } from "next";
import { Petrona, Public_Sans } from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";

const petrona = Petrona({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  variable: "--font-petrona",
  display: "swap",
});

const publicSans = Public_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-public-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Wardan POS | Warkop Andalan 19",
  description:
    "Aplikasi kasir dan buku kas Warkop Andalan 19 dengan cetak nota thermal 58mm dan laporan omzet.",
  icons: {
    icon: "/logo-wardan.jpg",
    apple: "/logo-wardan.jpg",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${petrona.variable} ${publicSans.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-night text-paper font-sans flex flex-col">
        {children}
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: "#1a2e24",
              color: "#ffffff",
              border: "1px solid #2c4538",
              borderRadius: "14px",
              fontFamily: "var(--font-public-sans), sans-serif",
            },
          }}
        />
      </body>
    </html>
  );
}

import type { Metadata, Viewport } from "next";
import { Grand_Hotel, Hind_Siliguri, Inter } from "next/font/google";
import "./globals.css";

const grandHotel = Grand_Hotel({
  variable: "--font-ig-logo",
  weight: "400",
  subsets: ["latin"],
});

const inter = Inter({
  variable: "--font-ig-sans",
  subsets: ["latin"],
});

const hindSiliguri = Hind_Siliguri({
  variable: "--font-ig-bn",
  subsets: ["bengali", "latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Badsha Bike Accessories",
  description: "Badsha Bike Accessories",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${grandHotel.variable} ${inter.variable} ${hindSiliguri.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col font-sans">{children}</body>
    </html>
  );
}

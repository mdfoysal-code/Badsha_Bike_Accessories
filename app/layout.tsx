import type { Metadata } from "next";
import { Grand_Hotel, Inter, Noto_Sans_Bengali } from "next/font/google";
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

const notoSansBengali = Noto_Sans_Bengali({
  variable: "--font-ig-bn",
  subsets: ["bengali"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Badsha Bike Accessories",
  description: "Badsha Bike Accessories",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${grandHotel.variable} ${inter.variable} ${notoSansBengali.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col font-sans">{children}</body>
    </html>
  );
}

import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { AppConnectivity } from "@/components/AppConnectivity";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({ variable: "--font-jakarta", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Blue Date: Dating for blue collar pros", template: "%s · Blue Date" },
  description:
    "A members-only dating community for hardworking, verified blue collar singles and the people who value them. Find someone whose free time fits yours.",
  applicationName: "Blue Date",
  appleWebApp: { capable: true, title: "Blue Date", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#1e5eff",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${jakarta.variable} h-full antialiased`}>
      <body className="min-h-full font-sans">
        <AppConnectivity />
        {children}
      </body>
    </html>
  );
}

import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Providers } from "@/components/Providers";
import { Topbar } from "@/components/Topbar";

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"
  ),
  title: "Selah Coding and Robotics - Coding & Robotics for Kids (CAPS Grade R-3)",
  description:
    "Selah Coding and Robotics - CAPS-compliant Coding & Robotics LMS for South African ECD and Foundation Phase learners (Grade R-3).",
  applicationName: "Selah Coding and Robotics",
  icons: {
    icon: [{ url: "/favicon.webp", type: "image/webp" }],
    shortcut: ["/favicon.webp"],
    apple: [{ url: "/favicon.webp" }],
  },
  openGraph: {
    title: "Selah Coding and Robotics - Coding & Robotics for Kids",
    description:
      "CAPS Foundation Phase Coding & Robotics for Grade R-3: patterns, coding, robotics and digital concepts.",
    images: ["/logo.webp"],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#fff7ec",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <Providers>
          <Topbar />
          {children}
        </Providers>
      </body>
    </html>
  );
}

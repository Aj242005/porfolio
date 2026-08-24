import type { Metadata, Viewport } from "next";
import { JetBrains_Mono } from "next/font/google";
import { Analytics } from "@vercel/analytics/react";
import "./globals.css";

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-jetbrains",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Akshit Jain",
  description:
    "A mission portfolio. You have been assigned a task: get the rover to the safest location. AI/ML engineer Akshit Jain builds agentic systems — dock at every station to see the work.",
  openGraph: {
    title: "Akshit Jain",
    description:
      "You are the last hope of humanity. Dock at every station. — the portfolio of Akshit Jain, AI/ML engineer.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#030604",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={jetbrains.variable}>
      <body>
        {children}
        <Analytics />
        <noscript>
          <div
            style={{
              position: "fixed",
              inset: 0,
              zIndex: 999,
              background: "#030604",
              color: "#39ff6a",
              fontFamily: "ui-monospace, Consolas, monospace",
              padding: "48px 24px",
              textAlign: "center",
            }}
          >
            <p style={{ letterSpacing: "0.2em", marginBottom: 18 }}>
              NO SIGNAL — THIS TRANSMISSION REQUIRES JAVASCRIPT.
            </p>
            <a href="/resume" style={{ color: "#7defff" }}>
              → READ THE PLAIN-TEXT RESUME INSTEAD
            </a>
          </div>
        </noscript>
      </body>
    </html>
  );
}

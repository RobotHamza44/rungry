import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "RUNGRY — Treadmill Calorie Calculator",
  description:
    "Calculate treadmill distance, time, pace, speed, and calorie burn with the ACSM workload equations.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://rungry.hamzaabbas0519.workers.dev"),
  title: "RUNGRY — Run/Walk Calorie Burn Calculator",
  description:
    "Calculate run or walk distance, time, pace, speed, and estimated calorie burn from any two workout values.",
  openGraph: {
    type: "website",
    title: "RUNGRY — Run/Walk Calorie Burn Calculator",
    description:
      "Calculate run or walk distance, time, pace, speed, and estimated calorie burn from any two workout values.",
    siteName: "RUNGRY",
    images: [{ url: "/og.png", width: 1536, height: 1024, alt: "RUNGRY calculator" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "RUNGRY — Run/Walk Calorie Burn Calculator",
    description:
      "Calculate run or walk distance, time, pace, speed, and estimated calorie burn from any two workout values.",
    images: ["/og.png"],
  },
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

import type { Metadata } from "next";
import "./globals.css";
import "./barli-theme.css";

export const metadata: Metadata = {
  title: "بارلی گالری — پوشاک مدرن",
  description: "فروشگاه مدرن پوشاک زنانه",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fa" dir="rtl" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}

import type { Metadata } from "next";
import "./globals.css";
import DemoFetchProvider from "@/components/DemoFetchProvider";
import ShellLayout from "@/components/ShellLayout";

export const metadata: Metadata = {
  title: "MonBerita - Sistem Monitoring Berita & Fenomena Sosial Ekonomi (Demo)",
  description:
    "Demo interaktif Sistem Monitoring Berita & Fenomena Sosial Ekonomi dengan data simulasi per sesi.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" suppressHydrationWarning>
      <body className="antialiased">
        <DemoFetchProvider>
          <ShellLayout>{children}</ShellLayout>
        </DemoFetchProvider>
      </body>
    </html>
  );
}

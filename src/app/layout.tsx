import "~/styles/globals.css";
import { type Metadata, type Viewport } from "next";
import { TRPCReactProvider } from "~/trpc/react";

export const metadata: Metadata = {
  title: "MiniMars",
  description:
    "MiniMars: recorré el cráter Gale con datos reales de Curiosity, o salí a jugar tu propia expedición en Marte.",
  icons: {
    icon: "/minimars-icon.png",
    shortcut: "/minimars-icon.png",
    apple: "/minimars-icon.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#0B0C16",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es" className="dark">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Sora:wght@500;600;700&family=Inter:wght@400;500;600&display=swap"
        />
      </head>
      <body className="font-sans antialiased selection:bg-sage selection:text-void">
        <TRPCReactProvider>{children}</TRPCReactProvider>
      </body>
    </html>
  );
}

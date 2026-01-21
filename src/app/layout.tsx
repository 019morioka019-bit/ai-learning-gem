"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import "./globals.css";
import "@/styles/transition.css";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const pathname = usePathname();
  const [key, setKey] = useState(pathname);

  useEffect(() => {
    setKey(pathname);
  }, [pathname]);

  return (
    <html lang="ja">
      <body>
        <main className="min-h-screen py-20 px-6 max-w-2xl mx-auto flex flex-col items-center">
          <div key={key} className="w-full page-enter page-enter-active">
            {children}
          </div>
        </main>
      </body>
    </html>
  );
}

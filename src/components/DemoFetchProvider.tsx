"use client";

import React, { useEffect } from "react";
import { handleDemoApiRequest } from "@/lib/demoStore";

let demoFetchPatched = false;

function installDemoFetchInterceptor() {
  if (typeof window === "undefined" || demoFetchPatched) return;
  const realFetch = window.fetch.bind(window);
  demoFetchPatched = true;

  window.fetch = async (
    input: RequestInfo | URL,
    init?: RequestInit
  ): Promise<Response> => {
    try {
      const demoRes = await handleDemoApiRequest(input, init, realFetch);
      if (demoRes) return demoRes;
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan pada layanan demo.";
      return new Response(
        JSON.stringify({
          success: false,
          error: message,
        }),
        {
          status: 500,
          headers: { "Content-Type": "application/json" },
        }
      );
    }
    return realFetch(input, init);
  };
}

// Patch window.fetch saat modul dimuat agar request awal dari komponen halaman tidak lolos sebelum effect provider berjalan.
if (typeof window !== "undefined") {
  installDemoFetchInterceptor();
}

export default function DemoFetchProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  useEffect(() => {
    installDemoFetchInterceptor();
  }, []);

  return <>{children}</>;
}

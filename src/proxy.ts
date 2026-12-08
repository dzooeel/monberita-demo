import { NextRequest, NextResponse } from "next/server";

const DEMO_COOKIE_NAME = "monberita_demo_session";

function decodeDemoSession(token?: string): {
  id: number;
  username: string;
  namaLengkap: string;
  role: "super_admin" | "admin";
  exp: number;
} | null {
  if (!token) return null;
  try {
    const padded = token
      .replace(/-/g, "+")
      .replace(/_/g, "/")
      .padEnd(token.length + ((4 - (token.length % 4)) % 4), "=");
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    const jsonStr = new TextDecoder().decode(bytes);
    const payload = JSON.parse(jsonStr);
    if (!payload || !payload.username || !payload.role) return null;
    if (payload.exp && Date.now() > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api") ||
    pathname.includes(".")
  ) {
    return NextResponse.next();
  }

  const token = req.cookies.get(DEMO_COOKIE_NAME)?.value;
  const session = decodeDemoSession(token);

  if (!session && pathname !== "/login") {
    return NextResponse.redirect(new URL("/login", req.url));
  }

  if (session && pathname === "/login") {
    return NextResponse.redirect(new URL("/", req.url));
  }

  if (
    session &&
    pathname.startsWith("/users") &&
    session.role !== "super_admin"
  ) {
    return NextResponse.redirect(new URL("/", req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};

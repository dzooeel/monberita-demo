import { NextRequest, NextResponse } from "next/server";

const DEMO_COOKIE_NAME = "monberita_demo_session";

function encodeSession(payload: Record<string, unknown>): string {
  return Buffer.from(JSON.stringify(payload), "utf-8").toString("base64url");
}

function decodeSession(token?: string) {
  if (!token) return null;
  try {
    const payload = JSON.parse(
      Buffer.from(token, "base64url").toString("utf-8")
    );
    if (!payload?.username || !payload?.role) return null;
    if (payload.exp && Date.now() > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

export async function GET(req: NextRequest) {
  const token = req.cookies.get(DEMO_COOKIE_NAME)?.value;
  const session = decodeSession(token);
  if (!session) {
    return NextResponse.json({ authenticated: false, user: null });
  }
  return NextResponse.json({
    authenticated: true,
    user: {
      id: session.id,
      username: session.username,
      namaLengkap: session.namaLengkap,
      role: session.role,
    },
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const user = body?.demoUser;
    if (!user || !user.username || !user.role) {
      return NextResponse.json(
        { success: false, error: "Sesi demo tidak valid." },
        { status: 400 }
      );
    }

    const token = encodeSession({
      id: Number(user.id) || 1,
      username: String(user.username),
      namaLengkap: String(user.namaLengkap || user.username),
      role: user.role === "super_admin" ? "super_admin" : "admin",
      exp: Date.now() + 24 * 60 * 60 * 1000,
    });

    const res = NextResponse.json({
      success: true,
      user: {
        id: Number(user.id) || 1,
        username: String(user.username),
        namaLengkap: String(user.namaLengkap || user.username),
        role: user.role === "super_admin" ? "super_admin" : "admin",
      },
    });

    res.cookies.set(DEMO_COOKIE_NAME, token, {
      httpOnly: false,
      sameSite: "lax",
      path: "/",
      maxAge: 24 * 60 * 60,
    });
    return res;
  } catch {
    return NextResponse.json(
      { success: false, error: "Gagal memulai sesi demo." },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  const res = NextResponse.json({ success: true });
  res.cookies.set(DEMO_COOKIE_NAME, "", {
    httpOnly: false,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return res;
}

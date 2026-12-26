import { NextRequest, NextResponse } from "next/server";
import { callSVP } from "../../lib/svp_api";
const COOKIE_NAME = "svp_session";

const ALLOWED_ACTIONS = [
  "dashboard",
  "filterUrl",
  "users",
  "createUser",
  "updateUser",
  "resetUserPassword",
  "setUserStatus",
  "changePassword",
  "logout",
];

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action, payload = {} } = body;

    if (!action) {
      return NextResponse.json(
        { success: false, error: "Missing action." },
        { status: 400 }
      );
    }

    // LOGIN
    if (action === "authenticate") {
      const result = await callSVP("authenticate", {
        username: payload.username,
        password: payload.password,
      });

      if (!result?.success || !result?.token) {
        return NextResponse.json({
          success: false,
          error: "Login failed.",
        });
      }

      const response = NextResponse.json({
        success: true,
        user: result.user,
      });

      response.cookies.set(COOKIE_NAME, result.token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 6,
      });

      return response;
    }

    // CHECK ALLOWED ACTIONS
    if (!ALLOWED_ACTIONS.includes(action)) {
      return NextResponse.json(
        { success: false, error: "Invalid action." },
        { status: 400 }
      );
    }

    const sessionToken = request.cookies.get(COOKIE_NAME)?.value;

    if (!sessionToken) {
      return NextResponse.json(
        { success: false, error: "Your session has expired. Please sign in again." },
        { status: 401 }
      );
    }

    // LOGOUT
    if (action === "logout") {
      await callSVP("logout", { sessionToken });

      const response = NextResponse.json({ success: true });
      response.cookies.delete(COOKIE_NAME);

      return response;
    }

    // ALL OTHER AUTHENTICATED ACTIONS
    const result = await callSVP(action, {
      ...payload,
      sessionToken,
    });

    return NextResponse.json({
      success: true,
      data: result,
    });

  } catch (error) {
    console.error("SVP API error:", error);

    return NextResponse.json(
      {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "An unexpected error occurred.",
      },
      { status: 500 }
    );
  }
}
import { NextResponse, type NextRequest } from "next/server";

export async function proxy(request: NextRequest) {
  const response = NextResponse.next({ request });
  const demoMode = true; // Public prototype mode; replace with tenant auth before production use.
  const demoWorkspace = request.cookies.get("baraka_demo_workspace")?.value;
  const pathname = request.nextUrl.pathname;

  if (pathname.startsWith("/demo/")) {
    return response;
  }
  if (pathname === "/login") {
    return NextResponse.redirect(new URL("/", request.url));
  }
  if (demoMode && !demoWorkspace) {
    const target = pathname === "/employee" ? "employee" : "manager";
    response.cookies.set("baraka_demo_workspace", target, { httpOnly: false, maxAge: 60 * 60 * 8, path: "/", sameSite: "lax", secure: process.env.NODE_ENV === "production" });
    return response;
  }
  if (demoWorkspace === "manager" || demoWorkspace === "employee") {
    if (demoWorkspace === "employee") {
      const employeeAllowed = pathname === "/employee"
        || pathname === "/operations/sales"
        || pathname === "/operations/inventory"
        || pathname === "/operations/transfers"
        || pathname === "/procurement/requests"
        || pathname === "/procurement/receiving"
        || pathname === "/control/exceptions"
        || pathname.startsWith("/control/exceptions/");
      if (!employeeAllowed) {
        return NextResponse.redirect(new URL("/employee", request.url));
      }
    }
    return response;
  }
  return response;
}

export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico|images/|api/ocr).*)"] };

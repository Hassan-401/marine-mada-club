import { NextResponse, type NextRequest } from "next/server";
import { defaultLocale, localePath, splitLocale } from "@/i18n/config";

/**
 * 1. Language routing — Arabic (default) is served at the root, English under
 *    /en. Unprefixed URLs are rewritten to the internal /ar/... route; an
 *    explicit /ar/... URL redirects to its canonical unprefixed form.
 * 2. Optimistic gate — the whole site is for members. Visitors without a session
 *    cookie only reach the front door (/welcome: reserve · sign in · create account),
 *    the sign-up / sign-in pages and QR links; everything else
 *    bounces to /welcome (private areas to the sign-in page). The (site) layout and
 *    src/services re-check the real session (role + ownership) on every request.
 */
const OPEN = /^\/(welcome|signup|portal\/login|portal\/access\/[^/]+|p\/[^/]+)\/?$/;

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (pathname === `/${defaultLocale}` || pathname.startsWith(`/${defaultLocale}/`)) {
    const url = request.nextUrl.clone();
    url.pathname = pathname.slice(defaultLocale.length + 1) || "/";
    return NextResponse.redirect(url, 308);
  }

  const { locale, path } = splitLocale(pathname);
  // the old long registration form is replaced by the account sign-up
  if (path === "/register" || path === "/book-a-trial") {
    const url = request.nextUrl.clone();
    url.pathname = localePath(locale, "/signup");
    url.search = "";
    return NextResponse.redirect(url, 308);
  }
  if (!OPEN.test(path) && !request.cookies.has("mm_session")) {
    const url = request.nextUrl.clone();
    const isPrivate = path.startsWith("/portal") || path.startsWith("/admin");
    url.pathname = localePath(locale, isPrivate ? "/portal/login" : "/welcome");
    url.search = isPrivate ? `?next=${encodeURIComponent(pathname + search)}` : "";
    return NextResponse.redirect(url);
  }

  if (locale !== defaultLocale) return NextResponse.next();
  const url = request.nextUrl.clone();
  url.pathname = `/${defaultLocale}${pathname === "/" ? "" : pathname}`;
  return NextResponse.rewrite(url);
}

export const config = {
  // everything except Next internals, static media and files with an extension
  matcher: ["/((?!_next|media|brand|api|.*\\..*).*)"],
};

import { NextResponse, type NextRequest } from "next/server";

/** כתובת עם תו NUL מפילה את מסד הנתונים, ולכן נדחית מראש. */
export function middleware(req: NextRequest) {
  return req.nextUrl.href.includes("%00") ? new NextResponse("Bad request", { status: 400 }) : NextResponse.next();
}

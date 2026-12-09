// Server-side proxy to Gagan's NCERT catalogue service
// (https://ncert-service.vercel.app). The teacher's browser calls this
// route, not the service directly, so there is no CORS problem and the
// service URL lives in one place. The service has 257 NCERT books;
// it filters by class and subject but has no text search, so the
// picker fetches a whole class and filters by title in the browser.
const NCERT_SERVICE = "https://ncert-service.vercel.app";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const classNum = Number(searchParams.get("class"));
  if (!Number.isInteger(classNum) || classNum < 1 || classNum > 12) {
    return Response.json(
      { error: "Class must be from 1 to 12." },
      { status: 400 }
    );
  }

  const url = `${NCERT_SERVICE}/api/books?class=${classNum}`;
  let res: Response;
  try {
    res = await fetch(url, { next: { revalidate: 3600 } });
  } catch {
    return Response.json(
      { error: "Could not reach the NCERT catalogue. Try again." },
      { status: 502 }
    );
  }
  if (!res.ok) {
    return Response.json(
      { error: "The NCERT catalogue returned an error. Try again." },
      { status: 502 }
    );
  }
  const data = await res.json().catch(() => null);
  if (!data || !Array.isArray(data.books)) {
    return Response.json(
      { error: "The NCERT catalogue returned an unexpected reply." },
      { status: 502 }
    );
  }
  return Response.json({ books: data.books });
}

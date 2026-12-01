// Same-origin proxy for chapter PDFs that the browser cannot fetch
// directly (no CORS headers). Only two kinds of PDF are allowed, so this
// cannot be used as a general-purpose proxy:
//  - the official NCERT chapter PDFs on ncert.nic.in, and
//  - PDFs teachers uploaded to this project's own Vercel Blob store.
// The PDF bytes stay where they are — nothing is copied or stored here —
// and the response is cached by the CDN, so the source is only hit the
// first time a chapter is opened.
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const raw = searchParams.get("url");
  if (!raw) {
    return Response.json({ error: "Missing url" }, { status: 400 });
  }

  let target: URL;
  try {
    target = new URL(raw);
  } catch {
    return Response.json({ error: "Bad url" }, { status: 400 });
  }

  // Only official NCERT chapter PDFs, e.g.
  // https://ncert.nic.in/textbook/pdf/hecu101.pdf
  const isNcertPdf =
    target.protocol === "https:" &&
    target.hostname === "ncert.nic.in" &&
    /^\/textbook\/pdf\/[a-z]{2,6}\d{2,4}\.pdf$/.test(target.pathname);
  // Or a PDF in this project's own Vercel Blob store, e.g.
  // https://<store>.public.blob.vercel-storage.com/<file>.pdf
  const isBlobPdf =
    target.protocol === "https:" &&
    target.hostname.endsWith(".public.blob.vercel-storage.com") &&
    target.pathname.toLowerCase().endsWith(".pdf");
  if (!isNcertPdf && !isBlobPdf) {
    return Response.json(
      { error: "Only NCERT chapter PDFs and uploaded PDFs are allowed" },
      { status: 400 }
    );
  }

  let res: Response;
  try {
    // NCERT only serves the file to what looks like a real browser
    // visiting from its own textbook page, so send a browser
    // User-Agent and that page as the referer.
    res = await fetch(target.toString(), {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        Referer: "https://ncert.nic.in/textbook.php",
        Accept: "application/pdf,*/*",
      },
    });
  } catch {
    return Response.json(
      { error: "Could not reach the PDF" },
      { status: 502 }
    );
  }
  if (!res.ok || !res.body) {
    return Response.json(
      { error: `The PDF server returned ${res.status}` },
      { status: 502 }
    );
  }

  const headers = new Headers();
  headers.set("Content-Type", "application/pdf");
  // The PDFs never change, so the CDN can cache them for a year.
  headers.set(
    "Cache-Control",
    "public, s-maxage=31536000, max-age=31536000, immutable"
  );
  const len = res.headers.get("content-length");
  if (len) headers.set("Content-Length", len);
  return new Response(res.body, { status: 200, headers });
}

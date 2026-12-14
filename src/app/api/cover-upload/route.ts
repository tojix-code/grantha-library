import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";

// Client-upload token route for book cover images.
//
// A teacher adding a book may optionally upload a cover image. The
// browser uploads it straight to Vercel Blob, so the file never
// passes through a serverless function. This route only hands out
// the upload token, and only to a signed-in teacher or admin.
// Images only (JPEG, PNG, WebP), max 2 MB. The cover is displayed
// in a 2:3 box with object-fit: cover, so any image shape is
// cropped to fit the cover size.
export async function POST(request: Request): Promise<NextResponse> {
  const body = (await request.json()) as HandleUploadBody;
  try {
    const jsonResponse = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async () => {
        const user = await getCurrentUser();
        if (!user || (user.role !== "TEACHER" && user.role !== "ADMIN")) {
          throw new Error("Only teachers can upload book covers.");
        }
        return {
          allowedContentTypes: ["image/jpeg", "image/png", "image/webp"],
          maximumSizeInBytes: 2 * 1024 * 1024,
          tokenPayload: JSON.stringify({ userId: user.id }),
        };
      },
      onUploadCompleted: async () => {
        // The client sends the finished Blob URL with the book form
        // to /api/teacher/books, which stores it as the book's cover.
      },
    });
    return NextResponse.json(jsonResponse);
  } catch (error) {
    return NextResponse.json(
      { error: (error as Error).message },
      { status: 400 }
    );
  }
}

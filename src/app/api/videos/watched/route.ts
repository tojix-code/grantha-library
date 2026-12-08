import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { recordActivity } from "@/lib/gamification";


/** POST { videoId } — mark a video as watched. */
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not signed in." }, { status: 401 });

  let body: { videoId?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  if (!body.videoId) {
    return NextResponse.json({ error: "videoId is required." }, { status: 400 });
  }

  const video = await prisma.video.findUnique({
    where: { id: body.videoId },
    include: { book: { select: { status: true, createdById: true } } },
  });
  if (!video) return NextResponse.json({ error: "Video not found." }, { status: 404 });
  // Pending videos (and videos on pending books) are off-limits except to
  // their owner and admins.
  const isOwner =
    video.createdById === user.id || video.book?.createdById === user.id;
  const videoApproved = video.status === "APPROVED";
  const bookApproved = !video.book || video.book.status === "APPROVED";
  if ((!videoApproved || !bookApproved) && user.role !== "ADMIN" && !isOwner) {
    return NextResponse.json({ error: "This video is not approved yet." }, { status: 403 });
  }

  await prisma.videoWatch.upsert({
    where: { userId_videoId: { userId: user.id, videoId: video.id } },
    create: { userId: user.id, videoId: video.id },
    update: {},
  });
  await recordActivity(user.id);

  return NextResponse.json({ ok: true, watched: true });
}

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

  const video = await prisma.video.findUnique({ where: { id: body.videoId } });
  if (!video) return NextResponse.json({ error: "Video not found." }, { status: 404 });

  await prisma.videoWatch.upsert({
    where: { userId_videoId: { userId: user.id, videoId: video.id } },
    create: { userId: user.id, videoId: video.id },
    update: {},
  });
  await recordActivity(user.id);

  return NextResponse.json({ ok: true, watched: true });
}

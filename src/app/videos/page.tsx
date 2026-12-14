import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import WatchedButton from "@/components/WatchedButton";


type SearchParams = {
  language?: string;
  subject?: string;
};

export default async function VideosPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const sp = await searchParams;
  const language = sp.language || "";
  const subject = sp.subject || "";
  // The signed-in user and the filter values do not depend on each
  // other, so fetch them at the same time.
  const [user, allApproved] = await Promise.all([
    getCurrentUser(),
    prisma.video.findMany({
      where: { status: "APPROVED" },
      select: { language: true, subject: true },
    }),
  ]);
  const languages = Array.from(
    new Set(allApproved.map((v) => v.language))
  ).sort();
  const subjects = Array.from(new Set(allApproved.map((v) => v.subject))).sort();

  const [videos, watchedRows] = await Promise.all([
    prisma.video.findMany({
      where: {
        status: "APPROVED",
        ...(language ? { language } : {}),
        ...(subject ? { subject } : {}),
      },
      include: { book: { select: { title: true, slug: true } } },
      orderBy: { createdAt: "desc" },
    }),
    user
      ? prisma.videoWatch.findMany({
          where: { userId: user.id },
          select: { videoId: true },
        })
      : Promise.resolve([]),
  ]);

  const watched = new Set(watchedRows.map((w) => w.videoId));

  function href(overrides: Partial<SearchParams>): string {
    const params = new URLSearchParams();
    const next: SearchParams = { language, subject, ...overrides };
    if (next.language) params.set("language", next.language);
    if (next.subject) params.set("subject", next.subject);
    const s = params.toString();
    return s ? `/videos?${s}` : "/videos";
  }

  return (
    <div>
      <h1>Video lessons</h1>
      <p className="muted">
        {videos.length} video{videos.length === 1 ? "" : "s"} · watch and learn
      </p>

      <div className="tabs">
        <Link href={href({ language: undefined })} className={language ? "" : "active"}>
          All languages
        </Link>
        {languages.map((lang) => (
          <Link
            key={lang}
            href={href({ language: lang })}
            className={language === lang ? "active" : ""}
          >
            {lang}
          </Link>
        ))}
      </div>

      <div className="tabs">
        <Link href={href({ subject: undefined })} className={subject ? "" : "active"}>
          All subjects
        </Link>
        {subjects.map((sub) => (
          <Link
            key={sub}
            href={href({ subject: sub })}
            className={subject === sub ? "active" : ""}
          >
            {sub}
          </Link>
        ))}
      </div>

      {videos.length === 0 ? (
        <div className="card">
          <p>No videos match these filters.</p>
          <p>
            <Link href="/videos" className="btn ghost">
              Clear filters
            </Link>
          </p>
        </div>
      ) : (
        <div className="grid grid-2">
          {videos.map((v) => (
            <div className="card" key={v.id}>
              <div
                style={{
                  position: "relative",
                  paddingBottom: "56.25%",
                  height: 0,
                  marginBottom: 12,
                }}
              >
                <iframe
                  src={`https://www.youtube.com/embed/${v.youtubeId}`}
                  title={v.title}
                  loading="lazy"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  style={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    width: "100%",
                    height: "100%",
                    border: 0,
                    borderRadius: 8,
                  }}
                />
              </div>
              <h3>{v.title}</h3>
              <p>
                <span className="chip">{v.language}</span>
                <span className="chip">{v.subject}</span>
                <span className="chip amber">{v.classLabel}</span>
                {watched.has(v.id) && (
                  <span className="chip">✓ Watched</span>
                )}
              </p>
              {v.book && (
                <p className="small">
                  From the book:{" "}
                  <Link href={`/library/${v.book.slug}`}>{v.book.title}</Link>
                </p>
              )}
              <p>
                {user ? (
                  <WatchedButton
                    videoId={v.id}
                    initialWatched={watched.has(v.id)}
                  />
                ) : (
                  <Link href="/login" className="btn small ghost">
                    Log in to track watched videos
                  </Link>
                )}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

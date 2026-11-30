import Link from "next/link";

function HeroArt() {
  return (
    <svg
      className="hero-art"
      width="250"
      height="190"
      viewBox="0 0 250 190"
      fill="none"
      aria-hidden="true"
    >
      {/* open book */}
      <path d="M125 34 L80 22 V58 L125 70 Z" fill="#fdf8ec" />
      <path d="M125 34 L170 22 V58 L125 70 Z" fill="#f5d76a" />
      <line x1="125" y1="34" x2="125" y2="70" stroke="#c7cbb8" strokeWidth="2" />
      <line x1="90" y1="32" x2="115" y2="38" stroke="#c7cbb8" strokeWidth="2" strokeLinecap="round" />
      <line x1="90" y1="42" x2="115" y2="48" stroke="#c7cbb8" strokeWidth="2" strokeLinecap="round" />
      <line x1="135" y1="38" x2="160" y2="32" stroke="#b78400" strokeWidth="2" strokeLinecap="round" />
      <line x1="135" y1="48" x2="160" y2="42" stroke="#b78400" strokeWidth="2" strokeLinecap="round" />
      {/* bookmark */}
      <rect x="152" y="58" width="10" height="28" rx="2" fill="#a83d5a" />
      {/* stacked books */}
      <rect x="62" y="96" width="126" height="24" rx="4" fill="#f5d76a" />
      <rect x="62" y="96" width="14" height="24" rx="4" fill="#b78400" />
      <rect x="48" y="122" width="140" height="24" rx="4" fill="#6b7f67" />
      <rect x="48" y="122" width="14" height="24" rx="4" fill="#3e5a3f" />
      <rect x="34" y="148" width="154" height="24" rx="4" fill="#b78400" />
      <rect x="34" y="148" width="14" height="24" rx="4" fill="#8a6400" />
      <line x1="56" y1="160" x2="176" y2="160" stroke="#f5d76a" strokeWidth="2" strokeLinecap="round" opacity="0.8" />
      {/* shelf */}
      <line x1="14" y1="180" x2="236" y2="180" stroke="#f5d76a" strokeWidth="3" strokeLinecap="round" opacity="0.7" />
    </svg>
  );
}

function Icon({
  children,
  label,
}: {
  children: React.ReactNode;
  label: string;
}) {
  return (
    <span className="stat-icon" aria-hidden="true">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        {children}
      </svg>
      <span style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)" }}>{label}</span>
    </span>
  );
}

export default function HomePage() {
  return (
    <div>
      <div className="card hero">
        <div className="hero-text">
          <h1 style={{ fontSize: "2rem" }}>Grantha Library</h1>
          <p style={{ fontSize: "1.1rem" }}>
            Digital Library and Knowledge Sharing Platform for Government
            Schools
          </p>
          <p>
            E-books, educational videos and quizzes in Kannada, Hindi and
            English — for Classes 6 to 12. Teachers share their own material
            across schools, and admins see what is being read.
          </p>
          <p>
            <Link href="/login" className="btn amber">
              Log in to start reading
            </Link>{" "}
            <Link
              href="/register"
              className="btn ghost"
              style={{ color: "#fff", borderColor: "#fff" }}
            >
              Create an account
            </Link>
          </p>
        </div>
        <HeroArt />
      </div>

      <div className="stat-grid">
        <div className="stat">
          <Icon label="Books">
            <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
            <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
          </Icon>
          <b>16</b>
          <span>books · Classes 6–12</span>
        </div>
        <div className="stat">
          <Icon label="Quiz questions">
            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
            <polyline points="22 4 12 14.01 9 11.01" />
          </Icon>
          <b>83</b>
          <span>quiz questions</span>
        </div>
        <div className="stat">
          <Icon label="Video lessons">
            <polygon points="23 7 16 12 23 17 23 7" />
            <rect x="1" y="5" width="15" height="14" rx="2" />
          </Icon>
          <b>8</b>
          <span>video lessons</span>
        </div>
        <div className="stat">
          <Icon label="Languages">
            <circle cx="12" cy="12" r="10" />
            <line x1="2" y1="12" x2="22" y2="12" />
            <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
          </Icon>
          <b>3</b>
          <span>languages</span>
        </div>
      </div>

      <div className="grid grid-2">
        <div className="card">
          <span className="audience-icon" aria-hidden="true">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
              <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
            </svg>
          </span>
          <h2>For students</h2>
          <p>
            Read e-books by class and subject, watch video lessons, take
            quizzes linked to each book, track your progress, earn points and
            badges, and keep a daily reading streak.
          </p>
        </div>
        <div className="card">
          <span className="audience-icon" aria-hidden="true">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
              <path d="M16 3.13a4 4 0 0 1 0 7.75" />
            </svg>
          </span>
          <h2>For teachers</h2>
          <p>
            Add books, notes and videos, build quiz questions in the Question
            Bank, pick books for your class on the Teacher&apos;s Picks shelf,
            and share material with other schools.
          </p>
        </div>
        <div className="card">
          <span className="audience-icon" aria-hidden="true">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <line x1="12" y1="20" x2="12" y2="10" />
              <line x1="18" y1="20" x2="18" y2="4" />
              <line x1="6" y1="20" x2="6" y2="16" />
            </svg>
          </span>
          <h2>For admins</h2>
          <p>
            Approve teacher-submitted content, see users, most-read books and
            language-wise usage across schools.
          </p>
        </div>
        <div className="card">
          <span className="audience-icon" aria-hidden="true">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <polyline points="12 6 12 12 16 14" />
            </svg>
          </span>
          <h2>Exam Prep</h2>
          <p>
            Timed practice sets by subject and class — mock-test style, with
            per-question review after you finish.
          </p>
        </div>
      </div>

      <div className="card">
        <h2>Demo accounts</h2>
        <p className="small muted">
          Seeded by the demo data. Use these to explore every role.
        </p>
        <table className="table">
          <thead>
            <tr>
              <th>Role</th>
              <th>Email</th>
              <th>Password</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                <span className="role-badge">Student</span> Aditya
              </td>
              <td>aditya@grantha.local</td>
              <td>student123</td>
            </tr>
            <tr>
              <td>
                <span className="role-badge">Teacher</span>
              </td>
              <td>teacher@grantha.local</td>
              <td>teacher123</td>
            </tr>
            <tr>
              <td>
                <span className="role-badge">Admin</span>
              </td>
              <td>admin@grantha.local</td>
              <td>admin123</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}

import Link from "next/link";

export default function HomePage() {
  return (
    <div>
      <div className="card" style={{ background: "#0f766e", color: "#fff", border: "none" }}>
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

      <div className="stat-grid">
        <div className="stat">
          <b>16</b>
          <span>books · Classes 6–12</span>
        </div>
        <div className="stat">
          <b>83</b>
          <span>quiz questions</span>
        </div>
        <div className="stat">
          <b>8</b>
          <span>video lessons</span>
        </div>
        <div className="stat">
          <b>3</b>
          <span>languages</span>
        </div>
      </div>

      <div className="grid grid-2">
        <div className="card">
          <h2>For students</h2>
          <p>
            Read e-books by class and subject, watch video lessons, take
            quizzes linked to each book, track your progress, earn points and
            badges, and keep a daily reading streak.
          </p>
        </div>
        <div className="card">
          <h2>For teachers</h2>
          <p>
            Add books, notes and videos, build quiz questions in the Question
            Bank, pick books for your class on the Teacher&apos;s Picks shelf,
            and share material with other schools.
          </p>
        </div>
        <div className="card">
          <h2>For admins</h2>
          <p>
            Approve teacher-submitted content, see users, most-read books and
            language-wise usage across schools.
          </p>
        </div>
        <div className="card">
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
              <td>Student (Aditya)</td>
              <td>aditya@grantha.local</td>
              <td>student123</td>
            </tr>
            <tr>
              <td>Teacher</td>
              <td>teacher@grantha.local</td>
              <td>teacher123</td>
            </tr>
            <tr>
              <td>Admin</td>
              <td>admin@grantha.local</td>
              <td>admin123</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}

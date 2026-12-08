import { useState, useEffect, FormEvent } from "react";
import { Student } from "./types";
import StudentItem from "./components/StudentItem";
import StudentEditForm from "./components/StudentEditForm";

const API_BASE = process.env.REACT_APP_API_BASE_URL || "/api";

export default function App() {
  const [students, setStudents] = useState<Student[]>([]);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string>("");
  const [favoriteBook, setFavoriteBook] = useState("");
  const [favoriteAuthor, setFavoriteAuthor] = useState("");
  const [genre, setGenre] = useState("Any genre");
  const [interests, setInterests] = useState("");
  const [recommendations, setRecommendations] = useState<Array<{ title: string; author: string; reason: string }>>([]);
  const [recommendationError, setRecommendationError] = useState("");
  const [recommendationLoading, setRecommendationLoading] = useState(false);

  useEffect(() => {
    fetchStudents();
  }, []);

  const fetchStudents = async () => {
    try {
      setLoading(true);
      const res = await fetch(`${API_BASE}/students`);
      if (!res.ok) throw new Error("Failed to load students");
      const data = await res.json();
      setStudents(data);
    } catch (err: any) {
      setErrorMessage(err.message);
    } finally {
      setLoading(false);
    }
  };

  const getRecommendations = async (event: FormEvent) => {
    event.preventDefault();
    setRecommendationLoading(true);
    setRecommendationError("");
    setRecommendations([]);
    try {
      const res = await fetch(`${API_BASE}/ai/recommendations`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: favoriteBook, author: favoriteAuthor, genre, interests }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Unable to generate recommendations.");
      setRecommendations(data.recommendations || []);
    } catch (err: any) {
      setRecommendationError(err.message || "Something went wrong. Please try again.");
    } finally {
      setRecommendationLoading(false);
    }
  };

  const handleUpdate = async (updatedData: Student) => {
    try {
      const res = await fetch(`${API_BASE}/students/${updatedData.studentId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updatedData),
      });

      if (!res.ok) throw new Error("Update failed");

      const savedStudent = await res.json();
      setStudents((prev) =>
        prev.map((s) => (s.studentId === savedStudent.studentId ? savedStudent : s))
      );
      setEditingStudent(null);
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleSoftDelete = async (studentId: number) => {
    const confirmed = window.confirm(
      "Are you sure? This will remove the student from active lists and anonymize their personal data."
    );
    if (!confirmed) return;

    try {
      const res = await fetch(`${API_BASE}/students/${studentId}/soft-delete`, {
        method: "POST",
      });

      if (!res.ok) throw new Error("Soft delete failed");

      setStudents((prev) => prev.filter((s) => s.studentId !== studentId));
    } catch (err: any) {
      alert(err.message);
    }
  };

  return (
    <div style={{ fontFamily: "sans-serif", maxWidth: "600px", margin: "20px auto" }}>
      <h2>Student Reading Tracker Directory</h2>
      <p>Live data managed via Neon PostgreSQL & Prisma</p>

      <section aria-labelledby="recommendation-heading" style={{ border: "1px solid #cbd5e1", borderRadius: "12px", padding: "18px", margin: "24px 0", background: "#f8fafc" }}>
        <h3 id="recommendation-heading">AI Book Recommendations</h3>
        <p>Tell our AI librarian about a book you enjoyed and discover three books you might like next.</p>
        <form onSubmit={getRecommendations}>
          <label htmlFor="favorite-book" style={{ display: "block", marginTop: "10px" }}>A book you enjoyed *</label>
          <input id="favorite-book" value={favoriteBook} onChange={(e) => setFavoriteBook(e.target.value)} required maxLength={150} placeholder="Example: The Hunger Games" style={{ width: "100%", boxSizing: "border-box", padding: "9px", marginTop: "5px" }} />
          <label htmlFor="favorite-author" style={{ display: "block", marginTop: "10px" }}>Author (optional)</label>
          <input id="favorite-author" value={favoriteAuthor} onChange={(e) => setFavoriteAuthor(e.target.value)} maxLength={100} placeholder="Example: Suzanne Collins" style={{ width: "100%", boxSizing: "border-box", padding: "9px", marginTop: "5px" }} />
          <label htmlFor="genre" style={{ display: "block", marginTop: "10px" }}>Preferred genre</label>
          <select id="genre" value={genre} onChange={(e) => setGenre(e.target.value)} style={{ width: "100%", padding: "9px", marginTop: "5px" }}>
            { ["Any genre", "Fantasy", "Mystery", "Science fiction", "Adventure", "Romance", "Historical fiction", "Nonfiction", "Realistic fiction"] .map((item) => <option key={item}>{item}</option>) }
          </select>
          <label htmlFor="interests" style={{ display: "block", marginTop: "10px" }}>Other interests (optional)</label>
          <textarea id="interests" value={interests} onChange={(e) => setInterests(e.target.value)} maxLength={300} rows={2} placeholder="What topics, characters, or themes do you enjoy?" style={{ width: "100%", boxSizing: "border-box", padding: "9px", marginTop: "5px" }} />
          <button type="submit" disabled={recommendationLoading} style={{ marginTop: "12px", padding: "10px 16px", cursor: recommendationLoading ? "wait" : "pointer" }}>
            {recommendationLoading ? "Finding books..." : "Get AI recommendations"}
          </button>
        </form>
        {recommendationError && <p role="alert" style={{ color: "#b91c1c" }}>{recommendationError}</p>}
        {recommendations.length > 0 && <div aria-live="polite" style={{ marginTop: "18px" }}>
          <h4>Books picked for you</h4>
          {recommendations.map((book, index) => <article key={`${book.title}-${index}`} style={{ background: "white", border: "1px solid #e2e8f0", borderRadius: "8px", padding: "12px", marginBottom: "10px" }}>
            <strong>{index + 1}. {book.title}</strong><div>by {book.author}</div><p style={{ marginBottom: 0 }}>{book.reason}</p>
          </article>)}
          <small>AI suggestions are a starting point. Check that each book is suitable for your reading level and interests.</small>
        </div>}
      </section>

      {errorMessage && <p style={{ color: "red" }}>{errorMessage}</p>}

      {editingStudent && (
        <StudentEditForm
          student={editingStudent}
          onSave={handleUpdate}
          onCancel={() => setEditingStudent(null)}
        />
      )}

      {loading ? (
        <p>Loading active students...</p>
      ) : (
        <ul style={{ paddingLeft: 0 }}>
          {students.map((student) => (
            <StudentItem
              key={student.studentId}
              student={student}
              onEdit={setEditingStudent}
              onSoftDelete={handleSoftDelete}
            />
          ))}
          {students.length === 0 && <p>No active students found.</p>}
        </ul>
      )}
    </div>
  );
}
import { useState } from "react";
import { api } from "../services/api.js";

export default function Practice({ profiles, selected, setSelected }) {
  const [count, setCount] = useState(5);
  const [set, setSet] = useState(null);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [feedback, setFeedback] = useState("");
  const [loading, setLoading] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const [error, setError] = useState("");

  async function generate() {
    setLoading(true);
    setError("");
    setFeedback("");
    try {
      const result = await api.generate({ profileId: selected, questionCount: Number(count) });
      setSet(result);
      const firstQuestion = result.questionsText.split("\n")[0].replace(/^\d+[.)]\s*/, "");
      setQuestion(firstQuestion);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function review() {
    setReviewing(true);
    setError("");
    try {
      const result = await api.review({ profileId: selected, question, answer });
      setFeedback(result.feedback);
      setAnswer("");
    } catch (err) {
      setError(err.message);
    } finally {
      setReviewing(false);
    }
  }

  return (
    <section>
      <div className="row">
        <label htmlFor="profile">Profile</label>
        <select id="profile" value={selected} onChange={(event) => setSelected(event.target.value)}>
          {profiles.length === 0 && <option value="">No profiles yet</option>}
          {profiles.map((profile) => (
            <option key={profile._id} value={profile._id}>
              {profile.role} ({profile.experienceLevel})
            </option>
          ))}
        </select>
        <label htmlFor="count">Questions</label>
        <input
          id="count"
          type="number"
          min="1"
          max="10"
          value={count}
          onChange={(event) => setCount(event.target.value)}
          style={{ width: "72px" }}
        />
        <button onClick={generate} disabled={!selected || loading}>
          {loading ? "Generating..." : "Generate questions"}
        </button>
      </div>

      {error && <p className="error">{error}</p>}

      {set && (
        <article className="card">
          <div className="card-head">
            <strong>Question set</strong>
            <span className="hint">{new Date(set.createdAt).toLocaleString()}</span>
          </div>
          <pre>{set.questionsText}</pre>
          <button
            className="secondary"
            onClick={() => setQuestion(set.questionsText.split("\n")[0].replace(/^\d+[.)]\s*/, ""))}
          >
            Use the first question
          </button>
        </article>
      )}

      <article className="card">
        <h2>Answer and get feedback</h2>
        <div className="row">
          <label htmlFor="question">Question</label>
          <input id="question" value={question} onChange={(event) => setQuestion(event.target.value)} />
        </div>
        <textarea
          rows={6}
          value={answer}
          onChange={(event) => setAnswer(event.target.value)}
          placeholder="Type your answer as you would say it in an interview."
        />
        <div className="row">
          <button onClick={review} disabled={!selected || !question.trim() || !answer.trim() || reviewing}>
            {reviewing ? "Evaluating..." : "Get feedback"}
          </button>
        </div>
        {feedback && (
          <div className="feedback">
            <strong>Feedback</strong>
            <p>{feedback}</p>
          </div>
        )}
      </article>
    </section>
  );
}

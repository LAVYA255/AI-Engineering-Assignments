import { useEffect, useState } from "react";
import { api } from "../services/api.js";

export default function History({ profiles, selected, setSelected }) {
  const [reviews, setReviews] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!selected) return;
    setError("");
    api
      .listReviews(selected)
      .then(setReviews)
      .catch((err) => setError(err.message));
  }, [selected]);

  return (
    <section>
      <div className="row">
        <label htmlFor="profile">Profile</label>
        <select id="profile" value={selected} onChange={(event) => setSelected(event.target.value)}>
          {profiles.length === 0 && <option value="">No profiles yet</option>}
          {profiles.map((profile) => (
            <option key={profile._id} value={profile._id}>
              {profile.role}
            </option>
          ))}
        </select>
      </div>

      {error && <p className="error">{error}</p>}
      {reviews.length === 0 && <p className="hint">No saved feedback for this profile yet.</p>}

      {reviews.map((review) => (
        <article key={review._id} className="card">
          <div className="card-head">
            <strong>{review.question}</strong>
            <span className="hint">{new Date(review.createdAt).toLocaleString()}</span>
          </div>
          <p className="meta">Your answer: {review.answer}</p>
          <p>{review.feedback}</p>
        </article>
      ))}
    </section>
  );
}

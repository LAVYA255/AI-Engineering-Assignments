import { useEffect, useState } from "react";
import { api } from "./services/api.js";

export default function App() {
  const [rubrics, setRubrics] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [selected, setSelected] = useState("");
  const [reviews, setReviews] = useState([]);
  const [draft, setDraft] = useState("");
  const [draftText, setDraftText] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [notice, setNotice] = useState("");

  async function refresh() {
    try {
      const [rubricList, submissionList] = await Promise.all([api.listRubrics(), api.listSubmissions()]);
      setRubrics(rubricList);
      setSubmissions(submissionList);
      if (!selected && submissionList.length > 0) setSelected(submissionList[0]._id);
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!selected) return;
    setDraft(null);
    setDraftText("");
    setNotice("");
    api
      .listReviews(selected)
      .then(setReviews)
      .catch((err) => setError(err.message));
  }, [selected]);

  async function generate() {
    setBusy("generate");
    setError("");
    setNotice("");
    try {
      const review = await api.createDraft(selected);
      setDraft(review);
      setDraftText(review.draftFeedback);
      setReviews([review, ...reviews]);
      setNotice("Draft created. It is not approved yet.");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy("");
    }
  }

  async function approve() {
    if (!draft) return;
    setBusy("approve");
    setError("");
    try {
      const approved = await api.approve(draft._id, draftText);
      setDraft(null);
      setDraftText("");
      setReviews([approved, ...reviews.filter((review) => review._id !== approved._id)]);
      setNotice("Approved. The submission is marked reviewed.");
      await refresh();
    } catch (err) {
      setError(err.status === 409 ? "This review is already approved." : err.message);
    } finally {
      setBusy("");
    }
  }

  const submission = submissions.find((item) => item._id === selected);
  const rubric = rubrics.find((item) => item._id === submission?.rubricId);

  return (
    <div className="page">
      <header>
        <h1>Project Review Dashboard</h1>
        <p className="subtitle">Draft against the saved rubric, edit, then approve. Nothing is released until you approve.</p>
      </header>

      {error && <p className="error">{error}</p>}
      {notice && <p className="notice">{notice}</p>}

      <div className="row">
        <label htmlFor="submission">Submission</label>
        <select id="submission" value={selected} onChange={(event) => setSelected(event.target.value)}>
          {submissions.length === 0 && <option value="">No submissions yet</option>}
          {submissions.map((item) => (
            <option key={item._id} value={item._id}>
              {item.projectName} ({item.status})
            </option>
          ))}
        </select>
        <button onClick={generate} disabled={!selected || busy === "generate"}>
          {busy === "generate" ? "Drafting..." : "Generate draft review"}
        </button>
      </div>

      {submission && (
        <article className="card">
          <div className="card-head">
            <strong>{submission.projectName}</strong>
            <span className="hint">{rubric ? rubric.title : "no rubric"}</span>
          </div>
          <p className="meta">{submission.summary}</p>
          {submission.codeExcerpt && <pre>{submission.codeExcerpt}</pre>}
        </article>
      )}

      {draft && (
        <article className="card">
          <div className="card-head">
            <strong>Draft (not approved)</strong>
            <span className="hint">Edit before approving if needed</span>
          </div>
          <textarea rows={12} value={draftText} onChange={(event) => setDraftText(event.target.value)} />
          <div className="row">
            <button onClick={approve} disabled={busy === "approve" || !draftText.trim()}>
              {busy === "approve" ? "Approving..." : "Approve and release"}
            </button>
            <button className="secondary" onClick={() => { setDraft(null); setDraftText(""); }}>
              Discard draft
            </button>
          </div>
        </article>
      )}

      <h2>Review history</h2>
      {reviews.length === 0 && <p className="hint">No reviews for this submission yet.</p>}
      {reviews.map((review) => (
        <article key={review._id} className="card">
          <div className="card-head">
            <strong>{review.status === "approved" ? "Approved" : "Draft"}</strong>
            <span className="hint">{new Date(review.createdAt).toLocaleString()}</span>
          </div>
          <p className="meta">Draft</p>
          <pre>{review.draftFeedback}</pre>
          {review.finalFeedback && (
            <>
              <p className="meta">Approved text</p>
              <pre>{review.finalFeedback}</pre>
            </>
          )}
        </article>
      ))}
    </div>
  );
}

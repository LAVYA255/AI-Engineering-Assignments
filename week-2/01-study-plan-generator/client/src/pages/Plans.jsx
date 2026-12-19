import { useEffect, useState } from "react";
import { api } from "../services/api.js";

export default function Plans() {
  const [goals, setGoals] = useState([]);
  const [goalId, setGoalId] = useState("");
  const [preview, setPreview] = useState(null);
  const [draft, setDraft] = useState("");
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    api
      .listGoals()
      .then((data) => {
        setGoals(data);
        if (data.length > 0) setGoalId(data[0]._id);
      })
      .catch((err) => setError(err.message));
  }, []);

  useEffect(() => {
    if (!goalId) return;
    setPreview(null);
    setDraft("");
    setNotice("");
    setError("");
    api
      .listPlans(goalId)
      .then(setPlans)
      .catch((err) => setError(err.message));
  }, [goalId]);

  async function generate() {
    setLoading(true);
    setError("");
    setNotice("");
    try {
      const result = await api.preview(goalId);
      setPreview(result);
      setDraft(result.generatedPlan);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function save() {
    if (!preview) return;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const saved = await api.confirm({
        goalId,
        goalVersion: preview.goalVersion,
        generatedPlan: draft,
      });
      setPlans([saved, ...plans]);
      setPreview(null);
      setDraft("");
      setNotice("Plan saved.");
    } catch (err) {
      if (err.status === 409) {
        setPreview(null);
        setDraft("");
        setError("The goal changed since this preview. Generate a new preview before saving.");
      } else {
        setError(err.message);
      }
    } finally {
      setSaving(false);
    }
  }

  const goal = goals.find((item) => item._id === goalId);

  return (
    <section>
      <div className="row">
        <label htmlFor="goal">Study goal</label>
        <select id="goal" value={goalId} onChange={(event) => setGoalId(event.target.value)}>
          {goals.length === 0 && <option value="">No goals yet</option>}
          {goals.map((item) => (
            <option key={item._id} value={item._id}>
              {item.subject} - {item.topics.join(", ")}
            </option>
          ))}
        </select>
        <button onClick={generate} disabled={!goalId || loading}>
          {loading ? "Generating..." : preview ? "Regenerate" : "Preview plan"}
        </button>
      </div>

      {goal && (
        <p className="meta">
          Deadline {new Date(goal.deadline).toISOString().slice(0, 10)} | {goal.hoursPerDay} h/day | {goal.proficiency}
        </p>
      )}

      {error && <p className="error">{error}</p>}
      {notice && <p className="notice">{notice}</p>}

      {preview && (
        <div className="card">
          <div className="card-head">
            <strong>
              Preview: {preview.days} days, {preview.availableHours} hours total
            </strong>
            <span className="hint">Not saved yet. Edit anything, then confirm.</span>
          </div>
          <textarea
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            rows={16}
            spellCheck={false}
          />
          <div className="row">
            <button onClick={save} disabled={saving || !draft.trim()}>
              {saving ? "Saving..." : "Confirm and save"}
            </button>
            <button className="secondary" onClick={() => { setPreview(null); setDraft(""); }}>
              Discard preview
            </button>
            <span className="hint">{draft.length} / 50,000 characters</span>
          </div>
        </div>
      )}

      <h2>Saved plans</h2>
      {plans.length === 0 && <p className="hint">No saved plans for this goal yet.</p>}
      {plans.map((plan) => (
        <article key={plan._id} className="card">
          <div className="card-head">
            <strong>{plan.title}</strong>
            <span className="hint">{new Date(plan.createdAt).toLocaleString()}</span>
          </div>
          <pre>{plan.generatedPlan}</pre>
        </article>
      ))}
    </section>
  );
}

import { useEffect, useState } from "react";
import { api } from "../services/api.js";

const LEVELS = ["Beginner", "Intermediate", "Advanced"];

export default function Profiles({ profiles, setProfiles, selected, setSelected }) {
  const [role, setRole] = useState("");
  const [experienceLevel, setExperienceLevel] = useState("Beginner");
  const [topics, setTopics] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api
      .listProfiles()
      .then((data) => {
        setProfiles(data);
        if (!selected && data.length > 0) setSelected(data[0]._id);
      })
      .catch((err) => setError(err.message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const profile = await api.createProfile({
        role,
        experienceLevel,
        topics: topics.split(",").map((topic) => topic.trim()).filter(Boolean),
      });
      setProfiles([profile, ...profiles]);
      setSelected(profile._id);
      setRole("");
      setTopics("");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <section>
      <form className="card" onSubmit={submit}>
        <h2>New profile</h2>
        <div className="row">
          <label htmlFor="role">Role</label>
          <input id="role" value={role} onChange={(event) => setRole(event.target.value)} placeholder="Frontend Developer" />
        </div>
        <div className="row">
          <label htmlFor="level">Level</label>
          <select id="level" value={experienceLevel} onChange={(event) => setExperienceLevel(event.target.value)}>
            {LEVELS.map((level) => (
              <option key={level}>{level}</option>
            ))}
          </select>
        </div>
        <div className="row">
          <label htmlFor="topics">Topics</label>
          <input
            id="topics"
            value={topics}
            onChange={(event) => setTopics(event.target.value)}
            placeholder="JavaScript, React, Browser APIs"
          />
        </div>
        {error && <p className="error">{error}</p>}
        <button disabled={saving || !role.trim() || !topics.trim()}>{saving ? "Saving..." : "Save profile"}</button>
      </form>

      <h2>Saved profiles</h2>
      {profiles.length === 0 && <p className="hint">No profiles yet.</p>}
      {profiles.map((profile) => (
        <article
          key={profile._id}
          className={selected === profile._id ? "card selected" : "card"}
          onClick={() => setSelected(profile._id)}
        >
          <div className="card-head">
            <strong>{profile.role}</strong>
            <span className="hint">{profile.experienceLevel}</span>
          </div>
          <p className="meta">{profile.topics.join(", ")}</p>
        </article>
      ))}
    </section>
  );
}

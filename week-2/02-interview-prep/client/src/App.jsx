import { useState } from "react";
import Profiles from "./pages/Profiles.jsx";
import Practice from "./pages/Practice.jsx";
import History from "./pages/History.jsx";

const TABS = ["Profiles", "Practice", "History"];

export default function App() {
  const [tab, setTab] = useState("Profiles");
  const [profiles, setProfiles] = useState([]);
  const [selected, setSelected] = useState("");

  return (
    <div className="page">
      <header>
        <h1>Interview Prep Workspace</h1>
        <p className="subtitle">Save a profile, generate questions for it, and keep the feedback.</p>
      </header>

      <nav className="tabs">
        {TABS.map((name) => (
          <button key={name} className={tab === name ? "tab active" : "tab"} onClick={() => setTab(name)}>
            {name}
          </button>
        ))}
      </nav>

      {tab === "Profiles" && (
        <Profiles profiles={profiles} setProfiles={setProfiles} selected={selected} setSelected={setSelected} />
      )}
      {tab === "Practice" && <Practice profiles={profiles} selected={selected} setSelected={setSelected} />}
      {tab === "History" && <History profiles={profiles} selected={selected} setSelected={setSelected} />}
    </div>
  );
}

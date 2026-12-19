import Plans from "./pages/Plans.jsx";

export default function App() {
  return (
    <div className="page">
      <header>
        <h1>StudyPilot</h1>
        <p className="subtitle">Preview a plan, adjust it, then save it. Nothing is stored until you confirm.</p>
      </header>
      <Plans />
    </div>
  );
}

import "./App.css";
import { Demo } from "./pages/demonstration/Demonstration";
function App() {
  return (
    <div className="App">
      <header className="site-header">
        <a className="brand" href="/">
          auto<span>complete</span>
          <span className="brand-dot" aria-hidden="true" />
        </a>
        <a
          href="https://github.com/okanselami/autocomplete-component"
          target="_blank"
          rel="noreferrer"
        >
          Source on GitHub ↗
        </a>
      </header>
      <main>
        <section className="intro">
          <p className="intro-note">
            React autocomplete, with a browser-native AI mode
          </p>
          <h1>
            Find the right words.
            <br />
            Or just the right meaning.
          </h1>
          <p>
            A familiar search box that understands a little more.
            <br className="desktop-break" /> Explore 10,000 real products by
            name or describe what you need, in English.
          </p>
        </section>
        <Demo />
      </main>
      <footer>
        Built by <a href="https://github.com/okanselami">Okan</a>
        <span>React + TypeScript + Transformers.js</span>
      </footer>
    </div>
  );
}
export default App;

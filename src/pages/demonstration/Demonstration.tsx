import { useCallback, useEffect, useRef, useState } from "react";
import Autocomplete, {
  AutoCompleteOptionItem,
} from "../../components/autocomplete";
import {
  createBrowserSearch,
  ModelProgress,
} from "../../semantic/browserSearch";
import { loadProducts, productIndexUrl } from "../../semantic/products";

type Engine = ReturnType<typeof createBrowserSearch>;
export const Demo = () => {
  const engine = useRef<Engine>();
  const mounted = useRef(true);
  const [products, setProducts] =
    useState<Awaited<ReturnType<typeof loadProducts>>>();
  const [catalogError, setCatalogError] = useState("");
  const [mode, setMode] = useState("text");
  const [state, setState] = useState("idle");
  const [progress, setProgress] = useState<ModelProgress>();
  const [message, setMessage] = useState("");
  const [selected, setSelected] = useState<AutoCompleteOptionItem | null>(null);
  const [example, setExample] = useState("");
  const [generation, setGeneration] = useState(0);
  const [elapsed, setElapsed] = useState<number>();
  const refreshProducts = useCallback(async () => {
    setCatalogError("");
    try {
      const loaded = await loadProducts();
      if (mounted.current) setProducts(loaded);
    } catch {
      if (mounted.current)
        setCatalogError("The product catalog could not load. Please retry.");
    }
  }, []);
  useEffect(() => {
    mounted.current = true;
    void refreshProducts();
    return () => {
      mounted.current = false;
      engine.current?.dispose();
      engine.current = undefined;
    };
  }, [refreshProducts]);
  async function enable() {
    if (!products) return;
    engine.current?.dispose();
    let instance: Engine | undefined;
    setState("loading");
    setMessage("");
    setProgress(undefined);
    try {
      instance = createBrowserSearch(setProgress);
      engine.current = instance;
      await instance.initialize(products.items, {
        url: productIndexUrl,
        manifest: products.manifest,
      });
      if (engine.current !== instance) return;
      setState("ready");
      setMode("semantic");
    } catch (error) {
      if (instance && engine.current !== instance) return;
      setState("error");
      setMessage(
        error instanceof Error
          ? error.message
          : "Model loading failed. You can still use text search.",
      );
      instance?.dispose();
      engine.current = undefined;
    }
  }
  const search = useCallback(
    async (query: string) => {
      const start = performance.now();
      const results =
        mode === "semantic" && engine.current
          ? await engine.current.search(query)
          : (products?.items ?? []).filter((item) =>
              item.name.toLocaleLowerCase().includes(query.toLocaleLowerCase()),
            );
      setElapsed(Math.round(performance.now() - start));
      return results;
    },
    [mode, products],
  );
  const selectedProduct = products?.items.find(
    (item) => item.id === selected?.id,
  );
  return (
    <>
      <div className="workspace">
        <div className="workspace-heading">
          <span className="catalog-name">Amazon Berkeley Objects</span>
          <span className="catalog-count">
            {products
              ? `${products.items.length.toLocaleString()} products`
              : "Loading catalog…"}
          </span>
        </div>
        <div className="model-panel">
          <div>
            <h3>
              <span
                className={`status-dot ${state === "ready" ? "ready" : ""}`}
              />
              {state === "ready"
                ? "Model ready in your browser"
                : "Give your search a little understanding."}
            </h3>
            <p>
              {state === "ready"
                ? "Multilingual MiniLM ranks the catalog by your description. Switch between AI and text search to compare results."
                : "Download an embedding model once. Search queries run locally in a Web Worker."}
            </p>
            <small>
              First load downloads about 118 MB of model weights plus runtime
              files from Hugging Face and jsDelivr. The precomputed index adds
              15.4 MB. Product images load from Amazon.
            </small>
          </div>
          <button
            className="enable-button"
            onClick={() => void enable()}
            disabled={!products || state === "loading" || state === "ready"}
          >
            {state === "loading"
              ? "Loading model…"
              : state === "ready"
                ? "Ready"
                : state === "error"
                  ? "Retry model download"
                  : "Enable AI search"}
          </button>
          <div className="model-status" role="status" aria-live="polite">
            {state === "loading" &&
              (progress
                ? `${progress.file}${progress.progress === undefined ? "" : ` · ${progress.progress}%`}`
                : "Preparing download…")}
            {message}
          </div>
        </div>
        <div className="search-area">
          <div className="search-label">
            <h2>What are you looking for?</h2>
            <div className="modes" aria-label="Search mode">
              <button
                className={mode === "text" ? "active" : ""}
                aria-pressed={mode === "text"}
                onClick={() => {
                  setMode("text");
                  setSelected(null);
                }}
              >
                Text
              </button>
              <button
                className={mode === "semantic" ? "active" : ""}
                aria-pressed={mode === "semantic"}
                disabled={state !== "ready"}
                onClick={() => {
                  setMode("semantic");
                  setSelected(null);
                }}
              >
                AI meaning
              </button>
            </div>
          </div>
          <Autocomplete
            key={generation}
            onSearch={search}
            defaultValue={example}
            onSelect={setSelected}
            placeholder="Describe a product, material or occasion…"
            debounceTime={250}
            maxSuggestions={5}
          />
          <div className="search-help">
            <span>
              {mode === "semantic"
                ? "Ranked by meaning and title matches"
                : "Matches names containing your text"}
            </span>
            <span>
              {elapsed === undefined ? "↑ ↓ to navigate" : `${elapsed} ms`}{" "}
              <span aria-hidden="true"> · </span> ↵ to select
            </span>
          </div>
          {!products && (
            <p role="status" className="catalog-status">
              {catalogError || "Loading 10,000 product descriptions…"}
              {catalogError && (
                <button onClick={() => void refreshProducts()}>
                  Retry catalog
                </button>
              )}
            </p>
          )}
          <div className="examples">
            <span>Try a need</span>
            {[
              "small wooden desk",
              "ergonomic office chair",
              "cotton throw blanket",
            ].map((query) => (
              <button
                key={query}
                onClick={() => {
                  setExample(query);
                  setGeneration((value) => value + 1);
                  setSelected(null);
                }}
              >
                {query}
              </button>
            ))}
          </div>
          {selectedProduct && (
            <div className="selection" role="status">
              <span className="selected-label">Selected</span>
              <strong>{selectedProduct.name}</strong>
              <a href={selectedProduct.url} target="_blank" rel="noreferrer">
                Open product ↗
              </a>
            </div>
          )}
        </div>
      </div>
      <p className="attribution">
        10,000 sampled English listings from{" "}
        <a
          href="https://amazon-berkeley-objects.s3.amazonaws.com/index.html"
          target="_blank"
          rel="noreferrer"
        >
          Amazon Berkeley Objects
        </a>
        . Data and images © Amazon.com and the ABO dataset contributors,{" "}
        <a
          href="https://creativecommons.org/licenses/by/4.0/"
          target="_blank"
          rel="noreferrer"
        >
          CC BY 4.0
        </a>
        . Descriptions shortened and embeddings added. Historical catalog;
        availability and prices are not supplied.
      </p>
      <section className="how-it-works">
        <h2>Same component. A different way to search.</h2>
        <div>
          <p>
            <b>Type what you mean.</b> A local embedding model compares your
            query with 10,000 precomputed product vectors.
          </p>
          <p>
            <b>Pick a real result.</b> Suggestions come from the catalog. A high
            ranking does not guarantee every requested attribute is satisfied.
          </p>
          <p>
            <b>Keep the familiar controls.</b> Debouncing, keyboard navigation
            and the existing <code>onSearch</code> callback work in both modes.
          </p>
        </div>
      </section>
    </>
  );
};

import { useCallback, useEffect, useRef, useState } from "react";
import Autocomplete, {
  AutoCompleteOptionItem,
} from "../../components/autocomplete";
import people from "../../db/db.json";
import { catalog, SearchDocument } from "../../semantic/catalog";
import {
  createBrowserSearch,
  ModelProgress,
} from "../../semantic/browserSearch";

import { loadProducts, productIndexUrl } from "../../semantic/products";

type Engine = ReturnType<typeof createBrowserSearch>;
export const Demo = () => {
  const engine = useRef<Engine>();
  const [dataset, setDataset] = useState("products");
  const [products, setProducts] =
    useState<Awaited<ReturnType<typeof loadProducts>>>();
  const [catalogError, setCatalogError] = useState("");
  const mounted = useRef(true);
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
    };
  }, [refreshProducts]);
  const [mode, setMode] = useState("text");
  const [state, setState] = useState("idle");
  const [progress, setProgress] = useState<ModelProgress>();
  const [message, setMessage] = useState("");
  const [selected, setSelected] = useState<AutoCompleteOptionItem | null>(null);
  const [example, setExample] = useState("");
  const [generation, setGeneration] = useState(0);
  const [elapsed, setElapsed] = useState<number>();
  useEffect(
    () => () => {
      engine.current?.dispose();
      engine.current = undefined;
    },
    [],
  );
  async function enable() {
    engine.current?.dispose();
    let instance: Engine | undefined;
    setState("loading");
    setMessage("");
    setProgress(undefined);
    try {
      instance = createBrowserSearch(setProgress);
      engine.current = instance;
      if (dataset === "products") {
        if (!products)
          throw new Error("Wait for the product catalog to finish loading.");
        await instance.initialize(products.items, {
          url: productIndexUrl,
          manifest: products.manifest,
        });
      } else {
        await instance.initialize(catalog);
      }
      if (engine.current !== instance) return;
      setState("ready");
      setMode("semantic");
      setGeneration((value) => value + 1);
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
      let results: AutoCompleteOptionItem[];
      if (dataset !== "people" && mode === "semantic" && engine.current) {
        results = await engine.current.search(query);
      } else {
        const items =
          dataset === "products"
            ? (products?.items ?? [])
            : dataset === "people"
              ? people
              : catalog;
        results = items.filter((item) =>
          item.name.toLocaleLowerCase().includes(query.toLocaleLowerCase()),
        );
      }
      setElapsed(Math.round(performance.now() - start));
      return results;
    },
    [dataset, mode, products],
  );
  function changeDataset(value: string) {
    engine.current?.dispose();
    engine.current = undefined;
    setState("idle");
    setMessage("");
    setDataset(value);
    setMode("text");
    setSelected(null);
    setExample("");
    setElapsed(undefined);
  }
  const selectedDocument =
    dataset !== "people" ? (selected as SearchDocument | null) : null;
  return (
    <>
      <div className="workspace">
        <div className="workspace-heading">
          <div className="tabs" aria-label="Search dataset">
            <button
              className={dataset === "products" ? "active" : ""}
              onClick={() => changeDataset("products")}
            >
              Products
            </button>
            <button
              className={dataset === "tools" ? "active" : ""}
              onClick={() => changeDataset("tools")}
            >
              AI tools
            </button>
            <button
              className={dataset === "people" ? "active" : ""}
              onClick={() => changeDataset("people")}
            >
              People
            </button>
          </div>
          <span className="catalog-count">
            {dataset === "products"
              ? products
                ? `${products.items.length.toLocaleString()} products`
                : "Loading catalog…"
              : dataset === "tools"
                ? "12 tools"
                : `${people.length} people`}
          </span>
        </div>
        {dataset !== "people" && (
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
                  ? "Multilingual MiniLM ranks the catalog by your description. You can switch between AI and text search."
                  : "Download a multilingual embedding model once. Search queries run locally in a Web Worker."}
              </p>
              <small>
                First load downloads about 118 MB of weights plus runtime files.
                Queries stay on this device. Model files load from Hugging Face
                and jsDelivr.{" "}
                {dataset === "products" &&
                  "The precomputed product index adds 15.4 MB; product images load from Amazon."}
              </small>
            </div>
            <button
              className="enable-button"
              onClick={() => void enable()}
              disabled={
                state === "loading" ||
                state === "ready" ||
                (dataset === "products" && !products)
              }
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
        )}
        <div className="search-area">
          <div className="search-label">
            <h2>
              {dataset === "products"
                ? "What are you looking for?"
                : dataset === "tools"
                  ? "What do you want to build?"
                  : "Find a person"}
            </h2>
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
                disabled={state !== "ready" || dataset === "people"}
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
            key={`${dataset}-${mode}-${generation}`}
            onSearch={search}
            defaultValue={example}
            onSelect={setSelected}
            placeholder={
              dataset === "products"
                ? "Describe a product, material or occasion…"
                : dataset === "tools"
                  ? "Describe a need, or search a tool…"
                  : "Search for a person…"
            }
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
          {dataset === "products" && !products && (
            <p role="status" className="catalog-status">
              {catalogError || "Loading 10,000 product descriptions…"}
              {catalogError && (
                <button onClick={() => void refreshProducts()}>
                  Retry catalog
                </button>
              )}
            </p>
          )}
          {dataset !== "people" && (
            <div className="examples">
              <span>Try a need</span>
              {(dataset === "products"
                ? [
                    "small wooden desk",
                    "ergonomic office chair",
                    "cotton throw blanket",
                  ]
                : [
                    "mask personal data",
                    "run a model in my browser",
                    "improve interface design",
                  ]
              ).map((query) => (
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
          )}
          {selected && (
            <div className="selection" role="status">
              <span className="selected-label">Selected</span>
              <strong>{selected.name}</strong>
              {selectedDocument?.url && (
                <a href={selectedDocument.url} target="_blank" rel="noreferrer">
                  {dataset === "products"
                    ? "Open product ↗"
                    : "View repository ↗"}
                </a>
              )}
            </div>
          )}
        </div>
      </div>
      {dataset === "products" && (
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
      )}
      <section className="how-it-works">
        <h2>Same component. A different way to search.</h2>
        <div>
          <p>
            <b>Type what you mean.</b> An embedding model compares your query
            with the descriptions of a fixed catalog.
          </p>
          <p>
            <b>Pick a real result.</b> Suggestions always come from the supplied
            options. Similarity scores describe a ranking, not a guarantee of
            relevance.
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

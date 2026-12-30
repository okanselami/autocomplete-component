/* Model execution stays off the UI thread. Downloads start only on initialize. */
let extractor;
let documents = [];
let embeddings = [];
let queue = Promise.resolve();

async function initialize(items) {
  const { pipeline, env } = await import(
    "https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1/dist/transformers.min.js"
  );
  env.allowLocalModels = false;
  env.backends.onnx.wasm.numThreads = 1;
  extractor = await pipeline(
    "feature-extraction",
    "Xenova/paraphrase-multilingual-MiniLM-L12-v2",
    {
      revision: "2c4055b12046f11709e9df2c122e59ffbdc2f900",
      device: "wasm",
      dtype: "q8",
      progress_callback: (progress) => {
        if (progress.status === "progress") {
          self.postMessage({
            type: "progress",
            progress: Math.round(progress.progress),
            file: progress.file,
          });
        }
      },
    },
  );
  self.postMessage({ type: "progress", file: "Indexing search options" });
  const output = await extractor(
    items.map((item) => `${item.name}. ${item.description}`),
    {
      pooling: "mean",
      normalize: true,
    },
  );
  documents = items;
  embeddings = output.tolist();
}

async function search(query) {
  if (!extractor || !embeddings.length) throw new Error("Model not ready");
  if (!query.trim()) return documents;
  const output = await extractor(query.slice(0, 512), {
    pooling: "mean",
    normalize: true,
  });
  const vector = output.tolist()[0];
  return documents
    .map((item, index) => ({
      item,
      score: embeddings[index].reduce(
        (sum, value, i) => sum + value * vector[i],
        0,
      ),
    }))
    .sort((a, b) => b.score - a.score || a.item.id - b.item.id)
    .map(({ item }) => item);
}

self.onmessage = ({ data }) => {
  // ONNX sessions are used serially, including indexing and subsequent queries.
  queue = queue.then(async () => {
    try {
      const results =
        data.type === "initialize"
          ? await initialize(data.items)
          : await search(data.query);
      self.postMessage({ id: data.id, type: "result", results });
    } catch {
      self.postMessage({
        id: data.id,
        type: "error",
        message:
          "AI search could not run. Check the connection or use text search.",
      });
    }
  });
};

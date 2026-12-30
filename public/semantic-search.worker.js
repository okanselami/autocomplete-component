/* Model execution stays off the UI thread. Downloads start only on initialize. */
let extractor;
let documents = [];
let titleTokens = [];
const stopWords = new Set([
  "the",
  "a",
  "an",
  "for",
  "with",
  "and",
  "of",
  "to",
  "in",
  "on",
]);
function words(text) {
  return [
    ...new Set(
      (text.toLowerCase().match(/\p{L}[\p{L}\p{N}]*/gu) || []).filter(
        (word) => !stopWords.has(word),
      ),
    ),
  ];
}
let embeddings = [];
let queue = Promise.resolve();
let dimensions = 384;
const modelId = "Xenova/paraphrase-multilingual-MiniLM-L12-v2";
const modelRevision = "2c4055b12046f11709e9df2c122e59ffbdc2f900";

async function initialize(items, index) {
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
  documents = items;
  titleTokens = items.map((item) => new Set(words(item.name)));
  if (index) {
    self.postMessage({
      type: "progress",
      file: "Loading precomputed product index",
    });
    const manifest = index.manifest;
    if (
      manifest.model !== modelId ||
      manifest.revision !== modelRevision ||
      manifest.dimensions !== 384 ||
      manifest.dtype !== "float32-le" ||
      manifest.count !== items.length ||
      manifest.maxLength !== 128
    ) {
      throw new Error("Index/model mismatch");
    }
    const response = await fetch(index.url);
    if (!response.ok) throw new Error("Index unavailable");
    const bytes = await response.arrayBuffer();
    if (bytes.byteLength !== items.length * dimensions * 4)
      throw new Error("Incomplete index");
    const hash = Array.from(
      new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
    )
      .map((part) => part.toString(16).padStart(2, "0"))
      .join("");
    if (hash !== manifest.files["embeddings.f32"].sha256)
      throw new Error("Index integrity failure");
    // Read little-endian values explicitly on hosts with another byte order.
    const nativeLittleEndian =
      new Uint8Array(new Uint32Array([1]).buffer)[0] === 1;
    if (nativeLittleEndian) embeddings = new Float32Array(bytes);
    else {
      const view = new DataView(bytes);
      embeddings = Float32Array.from({ length: bytes.byteLength / 4 }, (_, i) =>
        view.getFloat32(i * 4, true),
      );
    }
  } else {
    self.postMessage({ type: "progress", file: "Indexing search options" });
    const output = await extractor(
      items.map((item) => `${item.name}. ${item.description}`),
      {
        pooling: "mean",
        normalize: true,
        truncation: true,
        max_length: 128,
      },
    );
    embeddings = Float32Array.from(output.data);
  }
}

async function search(query) {
  if (!extractor || !embeddings.length) throw new Error("Model not ready");
  if (!query.trim()) return documents.slice(0, 20);
  const output = await extractor(query.slice(0, 512), {
    pooling: "mean",
    normalize: true,
    truncation: true,
    max_length: 128,
  });
  const vector = output.tolist()[0];
  // Keep only the best 20 options. Work and memory stay bounded for 10k rows.
  const best = [];
  const queryTokens = words(query);
  for (let index = 0; index < documents.length; index++) {
    let score = 0;
    const offset = index * dimensions;
    for (let j = 0; j < dimensions; j++)
      score += embeddings[offset + j] * vector[j];
    // A small lexical contribution helps separate a named product from its accessories.
    // This is a ranking heuristic, not a calibrated relevance probability.
    const coverage = queryTokens.length
      ? queryTokens.filter((word) => titleTokens[index].has(word)).length /
        queryTokens.length
      : 0;
    score = score * 0.65 + coverage * 0.35;
    const candidate = { index, score };
    const position = best.findIndex((item) => score > item.score);
    if (position >= 0) best.splice(position, 0, candidate);
    else if (best.length < 20) best.push(candidate);
    if (best.length > 20) best.pop();
  }
  return best.map(({ index }) => documents[index]);
}

self.onmessage = ({ data }) => {
  // ONNX sessions are used serially, including indexing and subsequent queries.
  queue = queue.then(async () => {
    try {
      const results =
        data.type === "initialize"
          ? await initialize(data.items, data.index)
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

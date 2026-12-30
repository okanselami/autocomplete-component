import { SearchDocument } from "./catalog";
import { ProductManifest } from "./products";

export interface ModelProgress {
  progress?: number;
  file: string;
}

export function createBrowserSearch(
  onProgress: (progress: ModelProgress) => void,
) {
  const worker = new Worker(
    `${process.env.PUBLIC_URL}/semantic-search.worker.js`,
  );
  let sequence = 0;
  const pending = new Map<
    number,
    {
      resolve: (results: SearchDocument[]) => void;
      reject: (error: Error) => void;
      timer: ReturnType<typeof setTimeout>;
    }
  >();
  function rejectAll() {
    pending.forEach(({ reject, timer }) => {
      clearTimeout(timer);
      reject(
        new Error("AI search stopped. Use text search or enable AI again."),
      );
    });
    pending.clear();
  }
  worker.onmessage = ({ data }) => {
    if (data.type === "progress") {
      onProgress(data);
      return;
    }
    const request = pending.get(data.id);
    if (!request) return;
    clearTimeout(request.timer);
    pending.delete(data.id);
    if (data.type === "error") request.reject(new Error(data.message));
    else request.resolve(data.results ?? []);
  };
  worker.onerror = () => {
    rejectAll();
    worker.terminate();
  };
  worker.onmessageerror = () => {
    rejectAll();
    worker.terminate();
  };
  function request(
    payload: object,
    timeout: number,
  ): Promise<SearchDocument[]> {
    const id = ++sequence;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        pending.delete(id);
        reject(
          new Error("AI search timed out. Use text search or enable AI again."),
        );
      }, timeout);
      pending.set(id, { resolve, reject, timer });
      worker.postMessage({ ...payload, id });
    });
  }
  return {
    initialize: (
      items: SearchDocument[],
      index?: { url: string; manifest: ProductManifest },
    ) => request({ type: "initialize", items, index }, 180000),
    search: (query: string) => request({ type: "search", query }, 30000),
    dispose: () => {
      rejectAll();
      worker.terminate();
    },
  };
}

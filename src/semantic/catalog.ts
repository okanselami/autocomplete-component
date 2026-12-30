import { AutoCompleteOptionItem } from "../components/autocomplete";

export interface SearchDocument extends AutoCompleteOptionItem {
  description: string;
  url: string;
}

export const catalog: SearchDocument[] = [
  {
    id: 1,
    name: "Presidio",
    description:
      "Detect and mask personal information: emails, bank accounts and identity numbers. Kişisel verileri bul ve maskele.",
    url: "https://github.com/data-privacy-stack/presidio",
  },
  {
    id: 2,
    name: "Promptfoo",
    description:
      "Test and compare prompts and AI agents. Evaluate output quality and run adversarial tests. Prompt ve modelleri karşılaştır.",
    url: "https://github.com/promptfoo/promptfoo",
  },
  {
    id: 3,
    name: "Phoenix",
    description:
      "Observe and trace LLM applications. Inspect model calls, latency and evaluation results. Model çağrılarını ve gecikmeyi izle.",
    url: "https://github.com/Arize-ai/phoenix",
  },
  {
    id: 4,
    name: "LLMLingua",
    description:
      "Compress long prompts to reduce input tokens and inference cost. Uzun promptları kısalt, token maliyetini azalt.",
    url: "https://github.com/microsoft/LLMLingua",
  },
  {
    id: 5,
    name: "Semantic Router",
    description:
      "Route requests to appropriate models and compute based on meaning and policy. İsteğe uygun modeli seç.",
    url: "https://github.com/vllm-project/semantic-router",
  },
  {
    id: 6,
    name: "WebLLM",
    description:
      "Run language models locally inside the browser with WebGPU. Tarayıcıda yerel dil modeli çalıştır.",
    url: "https://github.com/mlc-ai/web-llm",
  },
  {
    id: 7,
    name: "Impeccable",
    description:
      "Review and improve interface design, usability and accessibility with coding agents. Arayüz tasarımını ve erişilebilirliği iyileştir.",
    url: "https://github.com/pbakaus/impeccable",
  },
  {
    id: 8,
    name: "smux",
    description:
      "Coordinate agents across terminal panes with tmux and cross-pane communication. Terminalde çalışan ajanları koordine et.",
    url: "https://github.com/ShawnPana/smux",
  },
  {
    id: 9,
    name: "NeMo Guardrails",
    description:
      "Apply programmable safety rules to LLM and agent applications. AI uygulamasına güvenlik kuralları ekle.",
    url: "https://github.com/NVIDIA-NeMo/Guardrails",
  },
  {
    id: 10,
    name: "DSPy",
    description:
      "Program and optimize language model workflows with measurable evaluation. Dil modeli iş akışlarını ölç ve optimize et.",
    url: "https://github.com/stanfordnlp/dspy",
  },
  {
    id: 11,
    name: "Unsloth",
    description:
      "Run and fine-tune models locally with efficient memory use. Yerel modelleri çalıştır ve ince ayar yap.",
    url: "https://github.com/unslothai/unsloth",
  },
  {
    id: 12,
    name: "React Claymorphism",
    description:
      "React components with soft clay-like interface styling. React için yumuşak görünümlü arayüz bileşenleri.",
    url: "https://github.com/okanselami/react-claymorphism",
  },
];

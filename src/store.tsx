import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, type ReactNode } from "react";
import type { AppState, AudienceSegment, GameProject, Lens, LensAnalysis, LLMConfig, ToastMsg } from "@/types";
import { DEFAULT_AUDIENCE } from "@/data/audience";
import { BASE_LENSES } from "@/data/lenses";

const KEY = "lens-workshop.v1";

const uid = () => Math.random().toString(36).slice(2, 9);

export const emptyProject = (): GameProject => ({
  id: uid(),
  title: "",
  logline: "",
  genre: [],
  platforms: ["pc"],
  coreLoop: "",
  mechanics: "",
  story: "",
  aesthetics: "",
  technology: "",
  usp: "",
  references: [],
  stage: "idea",
  teamSize: 1,
  budget: "indie",
  scopeMonths: 12,
  businessModel: "",
  targetAge: "",
  regions: "",
  risks: "",
  tags: [],
  updatedAt: Date.now(),
  createdAt: Date.now(),
});

const initialState = (): AppState => ({
  version: 1,
  project: emptyProject(),
  audience: DEFAULT_AUDIENCE.map((s) => ({ ...s })),
  analyses: [],
  customLenses: [],
  llm: {
    enabled: false,
    provider: "openai-compatible",
    baseUrl: "https://openrouter.ai/api/v1",
    apiKey: "",
    model: "openai/gpt-4o-mini",
    temperature: 0.7,
    language: "fa",
  },
  fonts: {
    body: "Vazirmatn",
    display: "Vazirmatn",
    latin: "Chakra Petch",
    scale: 1,
    paper: true,
    custom: [],
    google: ["Chakra Petch:wght@400;600;700"],
  },
  mdaDocs: [],
  ui: { showExtras: true, activeTab: "dashboard", perspective: "optimist", lastLens: null, mdaDocId: null },
});

type Action =
  | { t: "patchProject"; v: Partial<GameProject> }
  | { t: "setProject"; v: GameProject }
  | { t: "setAudience"; v: AudienceSegment[] }
  | { t: "upsertAnalysis"; v: LensAnalysis }
  | { t: "patchAnalysis"; id: string; v: Partial<LensAnalysis> }
  | { t: "removeAnalysis"; id: string }
  | { t: "clearAnalyses" }
  | { t: "setLLM"; v: Partial<LLMConfig> }
  | { t: "setUI"; v: Partial<AppState["ui"]> }
  | { t: "addLens"; v: Lens }
  | { t: "addMdaDoc"; v: import("@/types").MdaDoc }
  | { t: "removeMdaDoc"; id: string }
  | { t: "setFonts"; v: Partial<import("@/types").FontSettings> }
  | { t: "removeLens"; n: number }
  | { t: "import"; v: AppState }
  | { t: "reset" };

function reducer(state: AppState, a: Action): AppState {
  switch (a.t) {
    case "patchProject":
      return { ...state, project: { ...state.project, ...a.v, updatedAt: Date.now() } };
    case "setProject":
      return { ...state, project: { ...a.v, updatedAt: Date.now() } };
    case "setAudience":
      return { ...state, audience: a.v };
    case "upsertAnalysis": {
      const idx = state.analyses.findIndex(
        (x) => x.lensId === a.v.lensId && x.perspectiveId === a.v.perspectiveId,
      );
      if (idx >= 0) {
        const copy = [...state.analyses];
        copy[idx] = { ...copy[idx], ...a.v, id: copy[idx].id, notes: copy[idx].notes || a.v.notes };
        return { ...state, analyses: copy };
      }
      return { ...state, analyses: [a.v, ...state.analyses] };
    }
    case "patchAnalysis": {
      const copy = state.analyses.map((x) => (x.id === a.id ? { ...x, ...a.v } : x));
      return { ...state, analyses: copy };
    }
    case "removeAnalysis":
      return { ...state, analyses: state.analyses.filter((x) => x.id !== a.id) };
    case "clearAnalyses":
      return { ...state, analyses: [] };
    case "addMdaDoc":
      return { ...state, mdaDocs: [a.v, ...state.mdaDocs.filter((d) => d.id !== a.v.id)].slice(0, 30) };
    case "removeMdaDoc":
      return { ...state, mdaDocs: state.mdaDocs.filter((d) => d.id !== a.id) };
    case "setFonts":
      return { ...state, fonts: { ...state.fonts, ...a.v } };
    case "setLLM":
      return { ...state, llm: { ...state.llm, ...a.v } };
    case "setUI":
      return { ...state, ui: { ...state.ui, ...a.v } };
    case "addLens":
      return { ...state, customLenses: [...state.customLenses, a.v] };
    case "removeLens":
      return { ...state, customLenses: state.customLenses.filter((l) => l.n !== a.n) };
    case "import":
      return { ...initialState(), ...a.v };
    case "reset":
      return initialState();
    default:
      return state;
  }
}

function load(): AppState {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return initialState();
    const parsed = JSON.parse(raw) as AppState;
    const base = initialState();
    return {
      ...base,
      ...parsed,
      project: { ...base.project, ...parsed.project },
      llm: { ...base.llm, ...parsed.llm },
      ui: { ...base.ui, ...parsed.ui },
      audience: parsed.audience?.length ? parsed.audience : base.audience,
      analyses: parsed.analyses ?? [],
      customLenses: parsed.customLenses ?? [],
      mdaDocs: parsed.mdaDocs ?? [],
      fonts: { ...base.fonts, ...parsed.fonts, custom: parsed.fonts?.custom ?? [] },
    };
  } catch {
    return initialState();
  }
}

interface StoreApi {
  state: AppState;
  lenses: Lens[];
  dispatch: React.Dispatch<Action>;
  toast: (text: string, kind?: ToastMsg["kind"]) => void;
  toasts: ToastMsg[];
}

const Ctx = createContext<StoreApi | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, load);
  const [toasts, setToasts] = useReducer(
    (s: ToastMsg[], m: ToastMsg | null) => (m ? [...s, m] : s.slice(1)),
    [] as ToastMsg[],
  );

  useEffect(() => {
    const id = setTimeout(() => {
      try {
        localStorage.setItem(KEY, JSON.stringify(state));
      } catch {
        /* حافظهٔ مرورگر پر است */
      }
    }, 250);
    return () => clearTimeout(id);
  }, [state]);

  const toast = useCallback((text: string, kind: ToastMsg["kind"] = "info") => {
    const id = uid();
    setToasts({ id, text, kind });
    setTimeout(() => setToasts(null), 3800);
  }, []);

  const lenses = useMemo(() => {
    const custom = state.customLenses.map((l) => ({ ...l, custom: true }));
    return [...BASE_LENSES, ...custom];
  }, [state.customLenses]);

  const value = useMemo<StoreApi>(() => ({ state, lenses, dispatch, toast, toasts }), [state, lenses, toast, toasts]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): StoreApi {
  const c = useContext(Ctx);
  if (!c) throw new Error("useStore باید داخل StoreProvider استفاده شود");
  return c;
}

export const newSegment = (): AudienceSegment => ({
  id: uid(),
  name: "قطعهٔ جدید",
  share: 10,
  ageRange: "",
  platforms: ["mobile"],
  motivations: [],
  skill: "casual",
  sessions: "",
  spend: "",
  notes: "",
  custom: true,
});

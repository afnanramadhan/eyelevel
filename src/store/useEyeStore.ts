import { create } from "zustand";
import { NORMAL_VISION, PERSONA_ID, PERSONAS, SIGN_WORDS, type Vision, findPersona } from "../vision/model";

export const VIEW_MODE = {
    SINGLE: "single",
    WIPE: "wipe",
    SIDE: "side",
} as const;

export type ViewMode = (typeof VIEW_MODE)[keyof typeof VIEW_MODE];

const DEFAULT_SPLIT = 0.5;
const START_PERSONA = PERSONAS[1];

interface EyeState {
    personaId: string;
    eyeHeight: number;
    vision: Vision;
    viewMode: ViewMode;
    split: number;
    isNormalPeek: boolean;
    signWord: string;
    pickPersona: (id: string) => void;
    setEyeHeight: (eyeHeight: number) => void;
    setVision: (vision: Vision) => void;
    setViewMode: (viewMode: ViewMode) => void;
    setSplit: (split: number) => void;
    setNormalPeek: (isNormalPeek: boolean) => void;
    nextSign: () => void;
}

export const useEyeStore = create<EyeState>((set, get) => ({
    personaId: START_PERSONA.id,
    eyeHeight: START_PERSONA.eyeHeightCm,
    vision: { ...START_PERSONA.vision },
    viewMode: VIEW_MODE.WIPE,
    split: DEFAULT_SPLIT,
    isNormalPeek: false,
    signWord: SIGN_WORDS[0],

    pickPersona: (id) => {
        const persona = findPersona(id);
        if (!persona) {
            return;
        }
        set({ personaId: persona.id, eyeHeight: persona.eyeHeightCm, vision: { ...persona.vision } });
    },
    // Any manual edit turns the active persona into a custom one.
    setEyeHeight: (eyeHeight) => set({ eyeHeight, personaId: PERSONA_ID.CUSTOM }),
    setVision: (vision) => set({ vision, personaId: PERSONA_ID.CUSTOM }),
    setViewMode: (viewMode) => set({ viewMode }),
    setSplit: (split) => set({ split: Math.min(1, Math.max(0, split)) }),
    setNormalPeek: (isNormalPeek) => set({ isNormalPeek }),
    nextSign: () => {
        const others = SIGN_WORDS.filter((word) => word !== get().signWord);
        set({ signWord: others[Math.floor(Math.random() * others.length)] });
    },
}));

/** Vision actually rendered on the persona view: normal while peeking in single mode. */
export function selectShownVision(state: EyeState): Vision {
    const isPeeking = state.viewMode === VIEW_MODE.SINGLE && state.isNormalPeek;
    return isPeeking ? NORMAL_VISION : state.vision;
}

// Vision model for EyeLevel.
// Geometric optics approximation: blur angle = pupil diameter x defocus (diopters).
// A myope of -D sees sharply only up to the far point (1 / D meters).

export const PUPIL_DIAMETER_M = 0.004;
// Screens cannot render real visual acuity, so blur is exaggerated slightly to stay perceptible.
export const DISPLAY_GAIN = 1.7;
export const REFERENCE_EYE_HEIGHT_CM = 155;
export const MIN_EYE_HEIGHT_CM = 90;
export const MAX_EYE_HEIGHT_CM = 200;
export const EYE_TO_TOP_OF_HEAD_CM = 11;
export const SIGN_DISTANCE_M = 9;
export const CENTIMETERS_PER_METER = 100;

export const COLOR_VISION = {
    NORMAL: "normal",
    PROTAN: "protan",
    DEUTAN: "deutan",
    TRITAN: "tritan",
} as const;

export type ColorVision = (typeof COLOR_VISION)[keyof typeof COLOR_VISION];

// Index consumed by the fragment shader's colorVision uniform.
export const COLOR_VISION_INDEX: Record<ColorVision, number> = {
    normal: 0,
    protan: 1,
    deutan: 2,
    tritan: 3,
};

export interface Vision {
    /** Spherical myopia in diopters, stored as a positive number (2 means -2.00 D). */
    myopia: number;
    /** Cylinder power in diopters, stored as a positive number. */
    cylinder: number;
    /** Cylinder axis in degrees (0-180). */
    axis: number;
    /** Cataract severity (0-1). */
    cataract: number;
    /** Glaucoma field-loss severity (0-1). */
    glaucoma: number;
    colorVision: ColorVision;
}

export interface Persona {
    id: string;
    name: string;
    detail: string;
    eyeHeightCm: number;
    vision: Vision;
}

export const NORMAL_VISION: Vision = {
    myopia: 0,
    cylinder: 0,
    axis: 180,
    cataract: 0,
    glaucoma: 0,
    colorVision: COLOR_VISION.NORMAL,
};

export const PERSONA_ID = {
    YOU: "kamu",
    DIMAS: "dimas",
    SUMI: "sumi",
    BAYU: "bayu",
    CUSTOM: "kustom",
} as const;

export const PERSONAS: readonly Persona[] = [
    {
        id: PERSONA_ID.YOU,
        name: "Kamu",
        detail: "Dewasa, mata normal",
        eyeHeightCm: REFERENCE_EYE_HEIGHT_CM,
        vision: { ...NORMAL_VISION },
    },
    {
        id: PERSONA_ID.DIMAS,
        name: "Dimas",
        detail: "6 tahun, minus 2",
        eyeHeightCm: 104,
        vision: { ...NORMAL_VISION, myopia: 2, cylinder: 0.5, axis: 180 },
    },
    {
        id: PERSONA_ID.SUMI,
        name: "Nenek Sumi",
        detail: "72 tahun, katarak",
        eyeHeightCm: 139,
        vision: { ...NORMAL_VISION, myopia: 0.75, cataract: 0.75 },
    },
    {
        id: PERSONA_ID.BAYU,
        name: "Pak Bayu",
        detail: "Kursi roda, glaukoma",
        eyeHeightCm: 118,
        vision: { ...NORMAL_VISION, glaucoma: 0.6 },
    },
];

export const SIGN_WORDS = ["KENANGA", "KENARI", "KEMANGI", "KENCANA"] as const;

/** Distance up to which a myopic eye stays sharp, in centimeters. Infinity for non-myopes. */
export function farPointCm(myopiaDiopters: number): number {
    if (myopiaDiopters <= 0) {
        return Number.POSITIVE_INFINITY;
    }
    return CENTIMETERS_PER_METER / myopiaDiopters;
}

export function formatFarPoint(myopiaDiopters: number): string {
    const cm = farPointCm(myopiaDiopters);
    if (!Number.isFinite(cm)) {
        return "tak terbatas";
    }
    if (cm >= CENTIMETERS_PER_METER) {
        return `${(cm / CENTIMETERS_PER_METER).toFixed(1).replace(".", ",")} m`;
    }
    return `${Math.round(cm)} cm`;
}

/** Formats a diopter value the way an Indonesian prescription slip does: −2,00. */
export function formatDiopter(value: number): string {
    if (value === 0) {
        return "0,00";
    }
    return `\u2212${value.toFixed(2).replace(".", ",")}`;
}

export function bodyHeightFromEye(eyeHeightCm: number): number {
    return eyeHeightCm + EYE_TO_TOP_OF_HEAD_CM;
}

/** Defocus (diopters) a relaxed myopic eye experiences for an object at the given distance. */
export function defocusAt(myopiaDiopters: number, distanceM: number): number {
    return Math.max(0, myopiaDiopters - 1 / distanceM);
}

export function findPersona(id: string): Persona | undefined {
    return PERSONAS.find((persona) => persona.id === id);
}

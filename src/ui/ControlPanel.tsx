import type { ChangeEvent } from "react";
import { useEyeStore } from "../store/useEyeStore";
import {
    COLOR_VISION,
    type ColorVision,
    MAX_EYE_HEIGHT_CM,
    MIN_EYE_HEIGHT_CM,
    PERSONAS,
    type Vision,
    formatDiopter,
    formatFarPoint,
} from "../vision/model";

type NumericVisionKey = Exclude<keyof Vision, "colorVision">;

interface RangeRowProps {
    label: string;
    value: string;
    min: number;
    max: number;
    step: number;
    current: number;
    onChange: (value: number) => void;
}

function RangeRow({ label, value, min, max, step, current, onChange }: RangeRowProps) {
    return (
        <label className="flex flex-col gap-2 py-3">
            <span className="flex items-baseline justify-between">
                <span>{label}</span>
                <span className="font-mono font-semibold tabular-nums">{value}</span>
            </span>
            <input
                type="range"
                min={min}
                max={max}
                step={step}
                value={current}
                onChange={(event: ChangeEvent<HTMLInputElement>) => onChange(Number(event.target.value))}
                className="accent-primary"
            />
        </label>
    );
}

const COLOR_OPTIONS: { value: ColorVision; label: string }[] = [
    { value: COLOR_VISION.NORMAL, label: "Normal" },
    { value: COLOR_VISION.PROTAN, label: "Protan" },
    { value: COLOR_VISION.DEUTAN, label: "Deutan" },
    { value: COLOR_VISION.TRITAN, label: "Tritan" },
];

// TODO: [UI] - Replace native inputs with the stadiometer and "R/" prescription slip from the ClickUp prototype.
export function ControlPanel() {
    const { personaId, eyeHeight, vision, pickPersona, setEyeHeight, setVision } = useEyeStore();
    const setNumber = (key: NumericVisionKey) => (value: number) => setVision({ ...vision, [key]: value });

    return (
        <aside className="flex flex-col gap-6 self-start rounded-lg bg-slip p-6 shadow-sm">
            <h2 className="font-display text-xl font-semibold">
                <span className="mr-2 text-primary">R/</span>Mata siapa?
            </h2>

            <div className="grid grid-cols-2 gap-2">
                {PERSONAS.map((persona) => (
                    <button
                        key={persona.id}
                        type="button"
                        aria-pressed={personaId === persona.id}
                        onClick={() => pickPersona(persona.id)}
                        className="flex flex-col items-start gap-1 rounded-md border border-ruler/40 p-3 text-left aria-pressed:border-primary aria-pressed:bg-primary/10"
                    >
                        <span className="font-semibold">{persona.name}</span>
                        <span className="text-sm opacity-70">{persona.detail}</span>
                    </button>
                ))}
            </div>

            <div className="flex flex-col divide-y divide-ruler/30">
                <RangeRow
                    label="Tinggi mata"
                    value={`${Math.round(eyeHeight)} cm`}
                    min={MIN_EYE_HEIGHT_CM}
                    max={MAX_EYE_HEIGHT_CM}
                    step={1}
                    current={eyeHeight}
                    onChange={setEyeHeight}
                />
                <RangeRow
                    label={`Minus (tajam sampai ${formatFarPoint(vision.myopia)})`}
                    value={`${formatDiopter(vision.myopia)} D`}
                    min={0}
                    max={6}
                    step={0.25}
                    current={vision.myopia}
                    onChange={setNumber("myopia")}
                />
                <RangeRow
                    label="Silinder"
                    value={`${formatDiopter(vision.cylinder)} D`}
                    min={0}
                    max={4}
                    step={0.25}
                    current={vision.cylinder}
                    onChange={setNumber("cylinder")}
                />
                <RangeRow
                    label="Sumbu silinder"
                    value={`${Math.round(vision.axis)}°`}
                    min={0}
                    max={180}
                    step={5}
                    current={vision.axis}
                    onChange={setNumber("axis")}
                />
                <RangeRow
                    label="Katarak"
                    value={`${Math.round(vision.cataract * 100)}%`}
                    min={0}
                    max={1}
                    step={0.05}
                    current={vision.cataract}
                    onChange={setNumber("cataract")}
                />
                <RangeRow
                    label="Glaukoma"
                    value={`${Math.round(vision.glaucoma * 100)}%`}
                    min={0}
                    max={1}
                    step={0.05}
                    current={vision.glaucoma}
                    onChange={setNumber("glaucoma")}
                />
                <div className="flex gap-1 py-3" role="group" aria-label="Jenis buta warna">
                    {COLOR_OPTIONS.map((option) => (
                        <button
                            key={option.value}
                            type="button"
                            aria-pressed={vision.colorVision === option.value}
                            onClick={() => setVision({ ...vision, colorVision: option.value })}
                            className="flex-1 rounded-md border border-ruler/40 py-2 text-sm aria-pressed:bg-primary aria-pressed:text-white"
                        >
                            {option.label}
                        </button>
                    ))}
                </div>
            </div>

            <p className="text-sm opacity-70">
                Pendekatan visual untuk edukasi, bukan alat diagnosis. Periksakan mata ke optometris.
            </p>
        </aside>
    );
}

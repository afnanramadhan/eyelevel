import { type KeyboardEvent, type PointerEvent, useRef } from "react";
import { Glasses } from "lucide-react";
import { VisionView, type Look } from "./scene/VisionView";
import { VIEW_MODE, type ViewMode, selectShownVision, useEyeStore } from "./store/useEyeStore";
import { ControlPanel } from "./ui/ControlPanel";
import { WipeHandle } from "./ui/WipeHandle";
import { NORMAL_VISION, REFERENCE_EYE_HEIGHT_CM, findPersona } from "./vision/model";

const LOOK_SENSITIVITY = 0.0042;
const PITCH_LIMIT = 0.7;
const KEY_LOOK_STEP = 0.06;
const INITIAL_LOOK: Look = { yaw: 0.05, pitch: -0.03 };
const CUSTOM_PERSONA_NAME = "Kustom";

const VIEW_MODE_OPTIONS: { value: ViewMode; label: string }[] = [
    { value: VIEW_MODE.SINGLE, label: "Sendiri" },
    { value: VIEW_MODE.WIPE, label: "Geser" },
    { value: VIEW_MODE.SIDE, label: "Berdampingan" },
];

const KEY_LOOK_MOVES: Record<string, [number, number]> = {
    ArrowLeft: [KEY_LOOK_STEP, 0],
    ArrowRight: [-KEY_LOOK_STEP, 0],
    ArrowUp: [0, KEY_LOOK_STEP],
    ArrowDown: [0, -KEY_LOOK_STEP],
};

function clampPitch(pitch: number): number {
    return Math.max(-PITCH_LIMIT, Math.min(PITCH_LIMIT, pitch));
}

export function App() {
    const store = useEyeStore();
    const shownVision = useEyeStore(selectShownVision);
    // Mutable on purpose: both views read it every frame without re-rendering React.
    const look = useRef<Look>({ ...INITIAL_LOOK }).current;
    const drag = useRef<{ x: number; y: number } | null>(null);

    const persona = findPersona(store.personaId);
    const personaName = persona?.name ?? CUSTOM_PERSONA_NAME;
    const isSideBySide = store.viewMode === VIEW_MODE.SIDE;

    const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
        drag.current = { x: event.clientX, y: event.clientY };
        event.currentTarget.setPointerCapture(event.pointerId);
    };
    const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
        if (!drag.current) {
            return;
        }
        look.yaw += (event.clientX - drag.current.x) * LOOK_SENSITIVITY;
        look.pitch = clampPitch(look.pitch + (event.clientY - drag.current.y) * LOOK_SENSITIVITY);
        drag.current = { x: event.clientX, y: event.clientY };
    };
    const onPointerUp = () => {
        drag.current = null;
    };
    const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
        const move = KEY_LOOK_MOVES[event.key];
        if (move) {
            event.preventDefault();
            look.yaw += move[0];
            look.pitch = clampPitch(look.pitch + move[1]);
        }
    };

    return (
        <main className="mx-auto grid max-w-[1440px] gap-6 p-4 md:p-6 lg:grid-cols-[minmax(0,1fr)_360px]">
            <div className="flex min-w-0 flex-col gap-4">
                <header className="flex flex-wrap items-end justify-between gap-4">
                    <h1 className="font-display text-3xl font-bold tracking-tight">
                        Eye<span className="text-primary">Level</span>
                    </h1>
                    <div className="flex flex-wrap items-center gap-2">
                        <div className="flex" role="group" aria-label="Mode perbandingan">
                            {VIEW_MODE_OPTIONS.map((option) => (
                                <button
                                    key={option.value}
                                    type="button"
                                    aria-pressed={store.viewMode === option.value}
                                    onClick={() => store.setViewMode(option.value)}
                                    className="border border-ruler/50 px-3 py-1.5 text-sm first:rounded-l-md last:rounded-r-md aria-pressed:bg-primary aria-pressed:text-white"
                                >
                                    {option.label}
                                </button>
                            ))}
                        </div>
                        {store.viewMode === VIEW_MODE.SINGLE && (
                            <button
                                type="button"
                                aria-pressed={store.isNormalPeek}
                                onClick={() => store.setNormalPeek(!store.isNormalPeek)}
                                className="flex items-center gap-2 rounded-md border border-ruler/50 px-3 py-1.5 text-sm aria-pressed:bg-lens aria-pressed:text-lens-ink"
                            >
                                <Glasses className="size-4" /> Mata normal
                            </button>
                        )}
                    </div>
                </header>

                <div
                    className={
                        isSideBySide
                            ? "relative grid aspect-[3/4] cursor-grab touch-none grid-rows-2 gap-1 overflow-hidden rounded-lg bg-veil select-none md:aspect-video md:grid-cols-2 md:grid-rows-1"
                            : "relative grid aspect-[4/5] cursor-grab touch-none overflow-hidden rounded-lg bg-veil select-none md:aspect-video"
                    }
                    onPointerDown={onPointerDown}
                    onPointerMove={onPointerMove}
                    onPointerUp={onPointerUp}
                    onPointerCancel={onPointerUp}
                    onKeyDown={onKeyDown}
                    tabIndex={0}
                    role="application"
                    aria-label="Pemandangan trotoar. Seret atau pakai tombol panah untuk menoleh."
                >
                    {isSideBySide && (
                        <div className="relative min-h-0 min-w-0">
                            <VisionView
                                eyeHeight={REFERENCE_EYE_HEIGHT_CM}
                                vision={NORMAL_VISION}
                                look={look}
                                signWord={store.signWord}
                                label="Pandangan mata normal"
                            />
                        </div>
                    )}
                    <div className="relative min-h-0 min-w-0">
                        <VisionView
                            eyeHeight={store.eyeHeight}
                            vision={shownVision}
                            look={look}
                            signWord={store.signWord}
                            split={store.viewMode === VIEW_MODE.WIPE ? store.split : 0}
                            label={`Pandangan ${personaName}`}
                        />
                        {store.viewMode === VIEW_MODE.WIPE && (
                            <WipeHandle split={store.split} onChange={store.setSplit} personaName={personaName} />
                        )}
                    </div>
                </div>
                {/* TODO: [Challenge] - Port the "read the street sign" challenge from the ClickUp prototype. */}
            </div>

            <ControlPanel />
        </main>
    );
}

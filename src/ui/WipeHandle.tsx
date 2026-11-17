import type { KeyboardEvent, PointerEvent } from "react";
import { ChevronsLeftRight } from "lucide-react";

const KEY_STEP = 0.05;
const KEY_MOVES: Record<string, number> = { ArrowLeft: -KEY_STEP, ArrowRight: KEY_STEP, Home: -1, End: 1 };

interface WipeHandleProps {
    split: number;
    onChange: (split: number) => void;
    personaName: string;
}

// Draggable divider for the wipe compare: left of it is normal vision, right is the persona's eyes.
export function WipeHandle({ split, onChange, personaName }: WipeHandleProps) {
    const updateFromPointer = (event: PointerEvent<HTMLDivElement>) => {
        const frame = event.currentTarget.parentElement?.getBoundingClientRect();
        if (!frame) {
            return;
        }
        onChange((event.clientX - frame.left) / frame.width);
    };

    const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
        // Keep the drag from also rotating the camera.
        event.stopPropagation();
        event.currentTarget.setPointerCapture(event.pointerId);
        updateFromPointer(event);
    };
    const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
        event.stopPropagation();
        if (event.currentTarget.hasPointerCapture(event.pointerId)) {
            updateFromPointer(event);
        }
    };
    const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
        const move = KEY_MOVES[event.key];
        if (move !== undefined) {
            event.preventDefault();
            event.stopPropagation();
            onChange(split + move);
        }
    };

    const percent = Math.round(split * 100);

    return (
        <div
            role="slider"
            tabIndex={0}
            aria-label="Porsi mata normal dibanding mata persona"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
            aria-valuetext={`${percent}% mata normal`}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onKeyDown={onKeyDown}
            className="group absolute top-0 bottom-0 z-10 flex w-12 -translate-x-1/2 cursor-ew-resize touch-none justify-center outline-none"
            style={{ left: `${split * 100}%` }}
        >
            <span className="h-full w-0.5 bg-veil-ink" />
            <span className="absolute top-1/2 flex size-12 -translate-y-1/2 items-center justify-center rounded-full bg-veil-ink text-veil shadow-lg transition-transform group-hover:scale-110 group-focus-visible:ring-4 group-focus-visible:ring-primary/60">
                <ChevronsLeftRight className="size-6" />
            </span>
            <span className="pointer-events-none absolute top-4 right-full mr-2 rounded-sm bg-veil/80 px-2 py-1 text-sm font-semibold whitespace-nowrap text-veil-ink">
                Normal <span className="font-mono font-normal">{percent}%</span>
            </span>
            <span className="pointer-events-none absolute top-4 left-full ml-2 rounded-sm bg-primary px-2 py-1 text-sm font-semibold whitespace-nowrap text-white">
                {personaName}
            </span>
        </div>
    );
}

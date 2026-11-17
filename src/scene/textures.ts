import * as THREE from "three";

// Canvas-drawn textures keep the street fully procedural (no network, no asset files).

interface FinishOptions {
    repeat?: [number, number];
}

function finish(canvas: HTMLCanvasElement, { repeat }: FinishOptions = {}): THREE.CanvasTexture {
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    if (repeat) {
        texture.wrapS = THREE.RepeatWrapping;
        texture.wrapT = THREE.RepeatWrapping;
        texture.repeat.set(repeat[0], repeat[1]);
    }
    texture.needsUpdate = true;
    return texture;
}

export interface SignTextureOptions {
    text: string;
    background: string;
    ink: string;
    width?: number;
    height?: number;
    border?: string;
    weight?: number;
    scale?: number;
}

const SIGN_FONT_STACK = '"Arial Black", Arial, Helvetica, sans-serif';

function context2d(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
    const ctx = canvas.getContext("2d");
    if (!ctx) {
        throw new Error("Canvas 2D context is not available");
    }
    return ctx;
}

export function signTexture({
    text,
    background,
    ink,
    width = 1024,
    height = 240,
    border,
    weight = 800,
    scale = 0.56,
}: SignTextureOptions): THREE.CanvasTexture {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = context2d(canvas);
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, width, height);
    if (border) {
        ctx.strokeStyle = border;
        ctx.lineWidth = height * 0.07;
        const inset = height * 0.09;
        ctx.strokeRect(inset, inset, width - inset * 2, height - inset * 2);
    }
    ctx.fillStyle = ink;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    let size = height * scale;
    ctx.font = `${weight} ${size}px ${SIGN_FONT_STACK}`;
    const maxWidth = width * 0.86;
    while (ctx.measureText(text).width > maxWidth && size > 10) {
        size -= 2;
        ctx.font = `${weight} ${size}px ${SIGN_FONT_STACK}`;
    }
    ctx.fillText(text, width / 2, height / 2 + size * 0.04);
    return finish(canvas);
}

export function noParkingTexture(): THREE.CanvasTexture {
    const size = 256;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = context2d(canvas);
    ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = "#c62828";
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#1e4f9c";
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size * 0.39, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = `900 ${size * 0.5}px Arial, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("P", size / 2, size / 2 + 6);
    ctx.strokeStyle = "#c62828";
    ctx.lineWidth = size * 0.09;
    ctx.beginPath();
    ctx.moveTo(size * 0.22, size * 0.22);
    ctx.lineTo(size * 0.78, size * 0.78);
    ctx.stroke();
    return finish(canvas);
}

export function tileTexture(): THREE.CanvasTexture {
    const size = 256;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = context2d(canvas);
    ctx.fillStyle = "#b9b3a7";
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 900; i += 1) {
        const shade = 150 + Math.floor(Math.random() * 50);
        ctx.fillStyle = `rgba(${shade}, ${shade - 6}, ${shade - 14}, 0.35)`;
        ctx.fillRect(Math.random() * size, Math.random() * size, 2, 2);
    }
    ctx.strokeStyle = "#8f897d";
    ctx.lineWidth = 4;
    ctx.strokeRect(0, 0, size, size);
    ctx.beginPath();
    ctx.moveTo(size / 2, 0);
    ctx.lineTo(size / 2, size);
    ctx.moveTo(0, size / 2);
    ctx.lineTo(size, size / 2);
    ctx.stroke();
    return finish(canvas, { repeat: [4, 90] });
}

export function curbTexture(): THREE.CanvasTexture {
    const canvas = document.createElement("canvas");
    canvas.width = 64;
    canvas.height = 256;
    const ctx = context2d(canvas);
    ctx.fillStyle = "#f1efe8";
    ctx.fillRect(0, 0, 64, 128);
    ctx.fillStyle = "#1d1d1f";
    ctx.fillRect(0, 128, 64, 128);
    return finish(canvas, { repeat: [1, 90] });
}

export function asphaltTexture(): THREE.CanvasTexture {
    const size = 256;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = context2d(canvas);
    ctx.fillStyle = "#45474a";
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 2200; i += 1) {
        const shade = 50 + Math.floor(Math.random() * 40);
        ctx.fillStyle = `rgba(${shade}, ${shade}, ${shade + 3}, 0.5)`;
        ctx.fillRect(Math.random() * size, Math.random() * size, 2, 2);
    }
    return finish(canvas, { repeat: [4, 40] });
}

export function shutterTexture(): THREE.CanvasTexture {
    const canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 256;
    const ctx = context2d(canvas);
    ctx.fillStyle = "#9ea3a6";
    ctx.fillRect(0, 0, 128, 256);
    for (let y = 0; y < 256; y += 10) {
        ctx.fillStyle = "#7d8285";
        ctx.fillRect(0, y, 128, 3);
    }
    return finish(canvas);
}

export function skyTexture(): THREE.CanvasTexture {
    const canvas = document.createElement("canvas");
    canvas.width = 4;
    canvas.height = 256;
    const ctx = context2d(canvas);
    const gradient = ctx.createLinearGradient(0, 0, 0, 256);
    gradient.addColorStop(0, "#7fa8cf");
    gradient.addColorStop(0.42, "#b9cfe0");
    gradient.addColorStop(0.5, "#dfe3e0");
    gradient.addColorStop(1, "#dfe3e0");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 4, 256);
    return finish(canvas);
}

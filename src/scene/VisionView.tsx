import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { Street } from "./Street";
import { visionFragmentShader, visionVertexShader } from "../vision/shader";
import { COLOR_VISION_INDEX, DISPLAY_GAIN, PUPIL_DIAMETER_M, type Vision } from "../vision/model";

const CAMERA_FOV = 60;
const VIEWER_X = 0.25;
const VIEWER_Z = 1.6;
const SMOOTHING_RATE = 4.5;
const NUMERIC_KEYS = ["myopia", "cylinder", "axis", "cataract", "glaucoma"] as const;

/** Shared, mutable look direction. Mutated by input handlers, read every frame by each view. */
export interface Look {
    yaw: number;
    pitch: number;
}

interface VisionPassProps {
    eyeHeight: number;
    vision: Vision;
    look: Look;
    split: number;
}

type NumericVisionKey = (typeof NUMERIC_KEYS)[number];
type LiveState = { eyeHeight: number; yaw: number; pitch: number } & Record<NumericVisionKey, number>;

// Renders the scene into a texture (color + depth), then draws it through the vision shader.
function VisionPass({ eyeHeight, vision, look, split }: VisionPassProps) {
    const { gl, scene, camera, size } = useThree();
    const latest = useRef({ eyeHeight, vision, split });
    latest.current = { eyeHeight, vision, split };
    const live = useRef<LiveState>({ eyeHeight, yaw: look.yaw, pitch: look.pitch, ...vision });

    const target = useMemo(() => {
        const depthTexture = new THREE.DepthTexture(1, 1);
        depthTexture.type = THREE.UnsignedIntType;
        return new THREE.WebGLRenderTarget(1, 1, {
            type: THREE.HalfFloatType,
            depthBuffer: true,
            depthTexture,
        });
    }, []);

    const pass = useMemo(() => {
        const material = new THREE.ShaderMaterial({
            vertexShader: visionVertexShader,
            fragmentShader: visionFragmentShader,
            depthTest: false,
            depthWrite: false,
            uniforms: {
                tColor: { value: target.texture },
                tDepth: { value: target.depthTexture },
                cameraNear: { value: camera.near },
                cameraFar: { value: camera.far },
                resolution: { value: new THREE.Vector2(1, 1) },
                pxPerRad: { value: 600 },
                pupil: { value: PUPIL_DIAMETER_M },
                gain: { value: DISPLAY_GAIN },
                myopia: { value: 0 },
                cylinder: { value: 0 },
                axis: { value: Math.PI },
                cataract: { value: 0 },
                glaucoma: { value: 0 },
                colorVision: { value: 0 },
                time: { value: 0 },
                split: { value: 0 },
            },
        });
        const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
        quad.frustumCulled = false;
        const quadScene = new THREE.Scene();
        quadScene.add(quad);
        const quadCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
        return { material, quad, quadScene, quadCamera };
    }, [target, camera]);

    useEffect(() => {
        return () => {
            target.depthTexture?.dispose();
            target.dispose();
            pass.material.dispose();
            pass.quad.geometry.dispose();
        };
    }, [target, pass]);

    useEffect(() => {
        const ratio = gl.getPixelRatio();
        const width = Math.max(1, Math.floor(size.width * ratio));
        const height = Math.max(1, Math.floor(size.height * ratio));
        target.setSize(width, height);
        pass.material.uniforms.resolution.value.set(width, height);
        pass.material.uniforms.pxPerRad.value = height / THREE.MathUtils.degToRad(CAMERA_FOV);
    }, [gl, size, target, pass]);

    useFrame((state, delta) => {
        const k = 1 - Math.exp(-Math.min(delta, 0.5) * SMOOTHING_RATE);
        const current = live.current;
        const goal = latest.current;
        current.eyeHeight += (goal.eyeHeight - current.eyeHeight) * k;
        NUMERIC_KEYS.forEach((key) => {
            current[key] += (goal.vision[key] - current[key]) * k;
        });
        current.yaw += (look.yaw - current.yaw) * k * 1.6;
        current.pitch += (look.pitch - current.pitch) * k * 1.6;

        // A barely-there breathing sway so the street never feels like a still photo.
        const breath = Math.sin(state.clock.elapsedTime * 1.3) * 0.004;
        camera.position.set(VIEWER_X, current.eyeHeight / 100 + breath, VIEWER_Z);
        camera.rotation.set(current.pitch, current.yaw, 0, "YXZ");
        camera.updateMatrixWorld();

        const uniforms = pass.material.uniforms;
        uniforms.myopia.value = current.myopia;
        uniforms.cylinder.value = current.cylinder;
        uniforms.axis.value = THREE.MathUtils.degToRad(current.axis);
        uniforms.cataract.value = current.cataract;
        uniforms.glaucoma.value = current.glaucoma;
        uniforms.colorVision.value = COLOR_VISION_INDEX[goal.vision.colorVision] ?? 0;
        uniforms.time.value = state.clock.elapsedTime;
        uniforms.split.value = goal.split;

        gl.setRenderTarget(target);
        gl.clear();
        gl.render(scene, camera);
        gl.setRenderTarget(null);
        gl.render(pass.quadScene, pass.quadCamera);
    }, 1);

    return null;
}

export interface VisionViewProps {
    eyeHeight: number;
    vision: Vision;
    look: Look;
    signWord: string;
    label: string;
    /** Screen fraction (0-1) left of which normal vision is shown. */
    split?: number;
}

export function VisionView({ eyeHeight, vision, look, signWord, label, split = 0 }: VisionViewProps) {
    return (
        <Canvas
            flat
            dpr={[1, 1.25]}
            gl={{ antialias: false, powerPreference: "high-performance", preserveDrawingBuffer: true }}
            camera={{ fov: CAMERA_FOV, near: 0.05, far: 220, position: [VIEWER_X, eyeHeight / 100, VIEWER_Z] }}
            aria-label={label}
        >
            <Street signWord={signWord} />
            <VisionPass eyeHeight={eyeHeight} vision={vision} look={look} split={split} />
        </Canvas>
    );
}

/** Look direction that points the camera at the challenge sign from a given eye height. */
export function aimAtSign(eyeHeightCm: number, signPosition: THREE.Vector3): Look {
    const dx = signPosition.x - VIEWER_X;
    const dz = signPosition.z - VIEWER_Z;
    const dy = signPosition.y - eyeHeightCm / 100;
    const yaw = Math.atan2(-dx, -dz);
    const pitch = Math.atan2(dy, Math.hypot(dx, dz));
    return { yaw, pitch };
}

import { type DependencyList, useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import {
    asphaltTexture,
    curbTexture,
    noParkingTexture,
    shutterTexture,
    signTexture,
    skyTexture,
    tileTexture,
} from "./textures";

// A procedural Indonesian sidewalk: ruko row, painted curb, zebra cross, power poles, street sign.
// Viewer stands near x = 0, z = 1.5, looking down -z.

const CURB_X = -1.6;
const ROAD_FAR_X = -9.4;
const SHOP_FRONT_X = 2.6;
const SHOP_WIDTH = 4.2;
export const SIGN_POSITION = new THREE.Vector3(-1.25, 2.6, -7.6);

type Vec3 = [number, number, number];

interface Shop {
    name: string;
    facade: string;
    board: string;
    ink: string;
}

type Side = "left" | "right";

const SHOPS_RIGHT: Shop[] = [
    { name: "WARUNG BU SRI", facade: "#a8d5c2", board: "#c8352c", ink: "#ffffff" },
    { name: "APOTEK SEHAT", facade: "#e8e6df", board: "#1f6b45", ink: "#ffffff" },
    { name: "FOTOKOPI · ATK", facade: "#f2d98b", board: "#1f4e8c", ink: "#ffffff" },
    { name: "BAKSO PAK KUMIS", facade: "#e9a68f", board: "#f3c623", ink: "#1b1b1b" },
    { name: "BENGKEL MOTOR JAYA", facade: "#a9c4d8", board: "#c8352c", ink: "#ffffff" },
    { name: "PULSA & KUOTA", facade: "#c5d98a", board: "#1b1b1b", ink: "#f3c623" },
    { name: "LAUNDRY KILOAN", facade: "#e8e6df", board: "#2b7bb9", ink: "#ffffff" },
    { name: "TOKO EMAS MULIA", facade: "#f0c9a8", board: "#8b1e1e", ink: "#f3d27a" },
    { name: "MIE AYAM MAS NO", facade: "#a8d5c2", board: "#f3c623", ink: "#c8352c" },
    { name: "SALON ANI", facade: "#e7b8c8", board: "#ffffff", ink: "#b0306b" },
    { name: "TOKO BANGUNAN", facade: "#d9d4c4", board: "#1f4e8c", ink: "#ffffff" },
    { name: "NASI PADANG", facade: "#f2d98b", board: "#c8352c", ink: "#f3c623" },
    { name: "KOPI KENANGAN", facade: "#e8e6df", board: "#3b2a20", ink: "#ffffff" },
    { name: "MARTABAK", facade: "#a9c4d8", board: "#f08a24", ink: "#ffffff" },
];

const SHOPS_LEFT: Shop[] = [
    { name: "BANK", facade: "#e8e6df", board: "#7a1d2b", ink: "#ffffff" },
    { name: "ALFA MART", facade: "#e8e6df", board: "#d32f2f", ink: "#ffffff" },
    { name: "SATE MADURA", facade: "#f2d98b", board: "#1b1b1b", ink: "#f3c623" },
    { name: "OPTIK MATA", facade: "#a9c4d8", board: "#1f4e8c", ink: "#ffffff" },
    { name: "WARTEG BAHARI", facade: "#c5d98a", board: "#2f7d4a", ink: "#ffffff" },
    { name: "ES TELER 77", facade: "#e9a68f", board: "#f3c623", ink: "#c8352c" },
    { name: "SERVIS HP", facade: "#e8e6df", board: "#1b1b1b", ink: "#ffffff" },
    { name: "ROTI BAKAR", facade: "#f0c9a8", board: "#c8352c", ink: "#ffffff" },
    { name: "MASJID", facade: "#e8e6df", board: "#2f7d4a", ink: "#ffffff" },
    { name: "TOKO KUE", facade: "#e7b8c8", board: "#ffffff", ink: "#b0306b" },
    { name: "BENGKEL", facade: "#d9d4c4", board: "#1f4e8c", ink: "#ffffff" },
    { name: "KONTER", facade: "#a8d5c2", board: "#c8352c", ink: "#ffffff" },
];

interface Disposable {
    dispose: () => void;
}

// Memoizes a GPU resource and disposes it when its inputs change or the component unmounts.
function useDisposable<T extends Disposable>(factory: () => T, deps: DependencyList): T {
    // eslint-disable-next-line react-hooks/exhaustive-deps
    const value = useMemo(factory, deps);
    useEffect(() => () => value.dispose(), [value]);
    return value;
}

function Shophouse({ shop, z, side, height }: { shop: Shop; z: number; side: Side; height: number }) {
    const board = useDisposable(
        () => signTexture({ text: shop.name, background: shop.board, ink: shop.ink, width: 1024, height: 220 }),
        [shop.name],
    );
    const shutter = useDisposable(() => shutterTexture(), []);
    const isRight = side === "right";
    const frontX = isRight ? SHOP_FRONT_X : ROAD_FAR_X - 3;
    const depth = 7;
    const centerX = isRight ? frontX + depth / 2 : frontX - depth / 2;
    const facing = isRight ? -Math.PI / 2 : Math.PI / 2;
    const outward = isRight ? -1 : 1;
    const isOpen = Math.abs(Math.round(z)) % 3 !== 1;

    return (
        <group>
            <mesh position={[centerX, height / 2, z]}>
                <boxGeometry args={[depth, height, SHOP_WIDTH - 0.08]} />
                <meshStandardMaterial color={shop.facade} roughness={0.95} />
            </mesh>
            {/* Ground floor opening: dark interior or a rolled-down shutter */}
            <mesh position={[frontX + outward * 0.01, 1.25, z]} rotation={[0, facing, 0]}>
                <planeGeometry args={[SHOP_WIDTH - 0.9, 2.5]} />
                {isOpen ? (
                    <meshStandardMaterial color="#2b2622" roughness={1} />
                ) : (
                    <meshStandardMaterial map={shutter} roughness={0.8} />
                )}
            </mesh>
            {/* Awning */}
            <mesh position={[frontX + outward * 0.55, 2.62, z]} rotation={[0, 0, isRight ? -0.32 : 0.32]}>
                <boxGeometry args={[1.15, 0.05, SHOP_WIDTH - 0.3]} />
                <meshStandardMaterial color={shop.board} roughness={0.9} />
            </mesh>
            {/* Signboard */}
            <mesh position={[frontX + outward * 0.03, 3.35, z]} rotation={[0, facing, 0]}>
                <planeGeometry args={[SHOP_WIDTH - 0.5, 0.9]} />
                <meshStandardMaterial map={board} roughness={0.7} />
            </mesh>
            {/* Upper floor windows */}
            {[-0.95, 0.95].map((offset) => (
                <mesh key={offset} position={[frontX + outward * 0.02, 5.1, z + offset]} rotation={[0, facing, 0]}>
                    <planeGeometry args={[1.1, 1.3]} />
                    <meshStandardMaterial color="#3d4a52" roughness={0.3} metalness={0.2} />
                </mesh>
            ))}
        </group>
    );
}

function PowerPole({ z }: { z: number }) {
    return (
        <group position={[CURB_X + 0.28, 0, z]}>
            <mesh position={[0, 4.5, 0]}>
                <cylinderGeometry args={[0.09, 0.14, 9, 10]} />
                <meshStandardMaterial color="#9a9a94" roughness={0.9} />
            </mesh>
            <mesh position={[0, 8.4, 0]}>
                <boxGeometry args={[1.6, 0.1, 0.1]} />
                <meshStandardMaterial color="#6d6d68" />
            </mesh>
            <mesh position={[0, 6.2, 0.12]}>
                <cylinderGeometry args={[0.32, 0.32, 0.7, 12]} />
                <meshStandardMaterial color="#7d8380" roughness={0.6} />
            </mesh>
        </group>
    );
}

function mergeGeometries(geometries: THREE.BufferGeometry[]): THREE.BufferGeometry {
    const positions: number[] = [];
    const normals: number[] = [];
    geometries.forEach((g) => {
        const nonIndexed = g.index ? g.toNonIndexed() : g;
        positions.push(...(nonIndexed.attributes.position.array as Float32Array));
        normals.push(...(nonIndexed.attributes.normal.array as Float32Array));
        g.dispose();
    });
    const merged = new THREE.BufferGeometry();
    merged.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    merged.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
    return merged;
}

function Cables({ poles }: { poles: number[] }) {
    const geometry = useDisposable(() => {
        const geometries: THREE.BufferGeometry[] = [];
        const offsets = [-0.7, -0.25, 0.25, 0.7];
        for (let i = 0; i < poles.length - 1; i += 1) {
            offsets.forEach((dx, index) => {
                const start = new THREE.Vector3(CURB_X + 0.28 + dx, 8.45, poles[i]);
                const end = new THREE.Vector3(CURB_X + 0.28 + dx, 8.45, poles[i + 1]);
                const mid = start.clone().lerp(end, 0.5);
                mid.y -= 0.55 + index * 0.12;
                const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
                geometries.push(new THREE.TubeGeometry(curve, 24, 0.012, 4, false));
            });
            // Messy service drops into the shops, a familiar sight on Indonesian streets.
            const drop = new THREE.QuadraticBezierCurve3(
                new THREE.Vector3(CURB_X + 0.28, 7.6, poles[i]),
                new THREE.Vector3(0.8, 6.4, poles[i] - 2),
                new THREE.Vector3(SHOP_FRONT_X, 6.6, poles[i] - 3),
            );
            geometries.push(new THREE.TubeGeometry(drop, 20, 0.01, 4, false));
        }
        return mergeGeometries(geometries);
    }, [poles.join(",")]);

    return (
        <mesh geometry={geometry}>
            <meshStandardMaterial color="#1c1c1c" roughness={1} />
        </mesh>
    );
}

function Motorcycle({ position, rotation = 0, color }: { position: Vec3; rotation?: number; color: string }) {
    return (
        <group position={position} rotation={[0, rotation, 0]}>
            {[-0.62, 0.62].map((x) => (
                <mesh key={x} position={[x, 0.3, 0]}>
                    <torusGeometry args={[0.24, 0.07, 8, 18]} />
                    <meshStandardMaterial color="#151515" roughness={0.8} />
                </mesh>
            ))}
            <mesh position={[0, 0.55, 0]}>
                <boxGeometry args={[1.05, 0.32, 0.3]} />
                <meshStandardMaterial color={color} roughness={0.4} />
            </mesh>
            <mesh position={[-0.15, 0.78, 0]}>
                <boxGeometry args={[0.7, 0.1, 0.28]} />
                <meshStandardMaterial color="#1a1a1a" roughness={0.9} />
            </mesh>
            <mesh position={[0.55, 0.85, 0]} rotation={[0, 0, 0.35]}>
                <boxGeometry args={[0.08, 0.55, 0.08]} />
                <meshStandardMaterial color="#2a2a2a" />
            </mesh>
            <mesh position={[0.64, 1.1, 0]}>
                <boxGeometry args={[0.06, 0.06, 0.62]} />
                <meshStandardMaterial color="#2a2a2a" />
            </mesh>
        </group>
    );
}

const OJEK_LOOP_M = 90;
const OJEK_SPEED_MPS = 7;

function PassingOjek() {
    const group = useRef<THREE.Group>(null);
    useFrame((state) => {
        if (!group.current) {
            return;
        }
        const z = -75 + ((state.clock.elapsedTime * OJEK_SPEED_MPS) % OJEK_LOOP_M);
        group.current.position.set(-3.4, 0, z);
    });
    return (
        <group ref={group}>
            <Motorcycle position={[0, 0, 0]} rotation={Math.PI / 2} color="#2e7d32" />
            {/* Rider in the familiar green jacket */}
            <mesh position={[0, 1.2, 0.1]}>
                <boxGeometry args={[0.38, 0.6, 0.28]} />
                <meshStandardMaterial color="#2e7d32" roughness={0.9} />
            </mesh>
            <mesh position={[0, 1.66, 0.12]}>
                <sphereGeometry args={[0.16, 12, 10]} />
                <meshStandardMaterial color="#2e7d32" roughness={0.5} />
            </mesh>
        </group>
    );
}

function Gerobak() {
    const side = useDisposable(
        () => signTexture({ text: "BAKSO MALANG", background: "#ffffff", ink: "#c8352c", width: 1024, height: 300 }),
        [],
    );
    return (
        <group position={[1.75, 0, -7.4]}>
            <mesh position={[0, 0.95, 0]}>
                <boxGeometry args={[0.7, 0.7, 1.4]} />
                <meshStandardMaterial color="#2f6fa8" roughness={0.6} />
            </mesh>
            <mesh position={[-0.36, 0.95, 0]} rotation={[0, -Math.PI / 2, 0]}>
                <planeGeometry args={[1.3, 0.38]} />
                <meshStandardMaterial map={side} roughness={0.7} />
            </mesh>
            <mesh position={[0, 1.55, 0]}>
                <boxGeometry args={[0.66, 0.5, 1.3]} />
                <meshStandardMaterial color="#cfe3e8" roughness={0.1} transparent opacity={0.45} />
            </mesh>
            <mesh position={[0, 1.86, 0]}>
                <boxGeometry args={[0.8, 0.05, 1.5]} />
                <meshStandardMaterial color="#c8352c" />
            </mesh>
            {[-0.5, 0.5].map((z) => (
                <mesh key={z} position={[-0.38, 0.3, z]} rotation={[0, Math.PI / 2, 0]}>
                    <torusGeometry args={[0.22, 0.05, 8, 16]} />
                    <meshStandardMaterial color="#151515" />
                </mesh>
            ))}
        </group>
    );
}

const TREE_CROWN: [number, number, number, number][] = [
    [0, 3.6, 0, 1.4],
    [0.7, 3.2, 0.3, 1.0],
    [-0.6, 3.3, -0.4, 1.1],
];

function Tree({ position }: { position: Vec3 }) {
    return (
        <group position={position}>
            <mesh position={[0, 1.6, 0]}>
                <cylinderGeometry args={[0.12, 0.18, 3.2, 8]} />
                <meshStandardMaterial color="#6b5440" roughness={1} />
            </mesh>
            {TREE_CROWN.map(([x, y, z, r]) => (
                <mesh key={`${x}-${y}`} position={[x, y, z]}>
                    <icosahedronGeometry args={[r, 1]} />
                    <meshStandardMaterial color="#4f7d3a" roughness={1} flatShading />
                </mesh>
            ))}
            <mesh position={[0, 0.2, 0]}>
                <cylinderGeometry args={[0.6, 0.6, 0.4, 14]} />
                <meshStandardMaterial color="#e9e5da" roughness={1} />
            </mesh>
        </group>
    );
}

const ANGKOT_WHEELS: [number, number][] = [
    [-0.8, 1.4],
    [0.8, 1.4],
    [-0.8, -1.4],
    [0.8, -1.4],
];

function Angkot({ position, color }: { position: Vec3; color: string }) {
    return (
        <group position={position}>
            <mesh position={[0, 1.15, 0]}>
                <boxGeometry args={[1.75, 1.6, 4.2]} />
                <meshStandardMaterial color={color} roughness={0.45} />
            </mesh>
            <mesh position={[0, 1.55, 2.11]}>
                <planeGeometry args={[1.5, 0.6]} />
                <meshStandardMaterial color="#26343c" roughness={0.2} />
            </mesh>
            {[-0.89, 0.89].map((x) => (
                <mesh key={x} position={[x, 1.55, 0]} rotation={[0, x > 0 ? Math.PI / 2 : -Math.PI / 2, 0]}>
                    <planeGeometry args={[3.4, 0.55]} />
                    <meshStandardMaterial color="#26343c" roughness={0.2} />
                </mesh>
            ))}
            {ANGKOT_WHEELS.map(([x, z]) => (
                <mesh key={`${x}-${z}`} position={[x, 0.32, z]} rotation={[0, 0, Math.PI / 2]}>
                    <cylinderGeometry args={[0.32, 0.32, 0.22, 14]} />
                    <meshStandardMaterial color="#141414" />
                </mesh>
            ))}
        </group>
    );
}

function StreetSign({ word }: { word: string }) {
    const plate = useDisposable(
        () =>
            signTexture({
                text: `JL. ${word}`,
                background: "#1d6b45",
                ink: "#ffffff",
                border: "#ffffff",
                width: 1024,
                height: 280,
                scale: 0.5,
            }),
        [word],
    );
    return (
        <group>
            <mesh position={[SIGN_POSITION.x, 1.4, SIGN_POSITION.z]}>
                <cylinderGeometry args={[0.04, 0.04, 2.8, 8]} />
                <meshStandardMaterial color="#d9d9d4" metalness={0.4} roughness={0.5} />
            </mesh>
            <mesh position={[SIGN_POSITION.x, SIGN_POSITION.y, SIGN_POSITION.z + 0.04]}>
                <planeGeometry args={[1.3, 0.36]} />
                <meshStandardMaterial map={plate} roughness={0.6} />
            </mesh>
        </group>
    );
}

function NoParkingSign() {
    const face = useDisposable(() => noParkingTexture(), []);
    return (
        <group position={[CURB_X + 0.35, 0, -4.2]}>
            <mesh position={[0, 1.15, 0]}>
                <cylinderGeometry args={[0.03, 0.03, 2.3, 8]} />
                <meshStandardMaterial color="#d9d9d4" metalness={0.4} roughness={0.5} />
            </mesh>
            <mesh position={[0, 2.25, 0.03]}>
                <circleGeometry args={[0.3, 32]} />
                <meshStandardMaterial map={face} transparent roughness={0.6} />
            </mesh>
        </group>
    );
}

function SandwichBoard() {
    const face = useDisposable(
        () =>
            signTexture({ text: "ES TEH 5RB", background: "#1b1b1b", ink: "#f3c623", width: 512, height: 640, scale: 0.18 }),
        [],
    );
    return (
        <group position={[1.35, 0, -1.2]} rotation={[0, -0.5, 0]}>
            <mesh position={[0, 0.48, 0]} rotation={[-0.12, 0, 0]}>
                <boxGeometry args={[0.5, 0.95, 0.03]} />
                <meshStandardMaterial color="#6b5440" />
            </mesh>
            <mesh position={[0, 0.5, 0.06]} rotation={[-0.12, 0, 0]}>
                <planeGeometry args={[0.44, 0.84]} />
                <meshStandardMaterial map={face} roughness={0.9} />
            </mesh>
        </group>
    );
}

const POLE_Z = [4, -12, -28, -44, -60, -76];

export function Street({ signWord }: { signWord: string }) {
    const tiles = useDisposable(() => tileTexture(), []);
    const curb = useDisposable(() => curbTexture(), []);
    const asphalt = useDisposable(() => asphaltTexture(), []);
    const sky = useDisposable(() => skyTexture(), []);
    const rightZ = SHOPS_RIGHT.map((_, i) => 2 - i * SHOP_WIDTH);
    const leftZ = SHOPS_LEFT.map((_, i) => 4 - i * SHOP_WIDTH * 1.15);

    return (
        <group>
            <fog attach="fog" args={["#dfe3e0", 18, 95]} />
            <hemisphereLight args={["#e6eef6", "#8c8272", 1.6]} />
            <directionalLight position={[-6, 12, 5]} intensity={2.4} color="#fff3df" />

            <mesh>
                <sphereGeometry args={[160, 24, 16]} />
                <meshBasicMaterial map={sky} side={THREE.BackSide} fog={false} />
            </mesh>

            {/* Sidewalk */}
            <mesh position={[(CURB_X + SHOP_FRONT_X) / 2, 0.18, -35]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[SHOP_FRONT_X - CURB_X, 90]} />
                <meshStandardMaterial map={tiles} roughness={0.95} />
            </mesh>
            {/* Painted black-and-white curb */}
            <mesh position={[CURB_X - 0.01, 0.09, -35]} rotation={[0, -Math.PI / 2, 0]}>
                <planeGeometry args={[90, 0.18]} />
                <meshStandardMaterial map={curb} roughness={0.9} />
            </mesh>
            {/* Road */}
            <mesh position={[(ROAD_FAR_X + CURB_X) / 2, 0, -35]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[CURB_X - ROAD_FAR_X, 90]} />
                <meshStandardMaterial map={asphalt} roughness={1} />
            </mesh>
            {Array.from({ length: 26 }, (_, i) => (
                <mesh key={`lane-${i}`} position={[-5.5, 0.005, 6 - i * 3.4]} rotation={[-Math.PI / 2, 0, 0]}>
                    <planeGeometry args={[0.12, 1.6]} />
                    <meshStandardMaterial color="#e8e6dc" roughness={0.9} />
                </mesh>
            ))}
            {/* Zebra cross */}
            {Array.from({ length: 8 }, (_, i) => (
                <mesh
                    key={`zebra-${i}`}
                    position={[CURB_X - 0.6 - i * 0.95, 0.006, -15.5]}
                    rotation={[-Math.PI / 2, 0, 0]}
                >
                    <planeGeometry args={[0.5, 3]} />
                    <meshStandardMaterial color="#f1efe8" roughness={0.9} />
                </mesh>
            ))}
            {/* Far sidewalk */}
            <mesh position={[ROAD_FAR_X - 1.5, 0.18, -35]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[3, 90]} />
                <meshStandardMaterial color="#b3ada1" roughness={0.95} />
            </mesh>

            {SHOPS_RIGHT.map((shop, i) => (
                <Shophouse key={shop.name} shop={shop} z={rightZ[i]} side="right" height={i % 3 === 1 ? 8.2 : 7.2} />
            ))}
            {SHOPS_LEFT.map((shop, i) => (
                <Shophouse key={shop.name} shop={shop} z={leftZ[i]} side="left" height={i % 2 === 0 ? 7.6 : 9} />
            ))}

            {POLE_Z.map((z) => (
                <PowerPole key={z} z={z} />
            ))}
            <Cables poles={POLE_Z} />

            <StreetSign word={signWord} />
            <NoParkingSign />
            <SandwichBoard />
            <Gerobak />
            <Motorcycle position={[1.95, 0.18, -4.4]} color="#c62828" />
            <Motorcycle position={[1.95, 0.18, -5.3]} color="#1b1b1b" />
            <Motorcycle position={[1.9, 0.18, -12.5]} color="#1f4e8c" />
            <Motorcycle position={[1.9, 0.18, -13.4]} color="#e8e6df" />
            <Tree position={[CURB_X + 0.7, 0.18, -20]} />
            <Tree position={[CURB_X + 0.7, 0.18, -38]} />
            <Tree position={[ROAD_FAR_X - 1.2, 0.18, -8]} />
            <Angkot position={[-3.6, 0, -24]} color="#7fc4d6" />
            <Angkot position={[-7.4, 0, -40]} color="#e7c23b" />
            <PassingOjek />
        </group>
    );
}

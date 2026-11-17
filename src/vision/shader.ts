// Full-screen pass that turns a sharp render into what a given eye perceives.
// Depth-aware: myopic blur grows with real scene distance (far point = 1 / D meters).

export const visionVertexShader = /* glsl */ `
varying vec2 vUv;
void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

export const visionFragmentShader = /* glsl */ `
#include <packing>
precision highp float;

uniform sampler2D tColor;
uniform sampler2D tDepth;
uniform float cameraNear;
uniform float cameraFar;
uniform vec2 resolution;
uniform float pxPerRad;
uniform float pupil;
uniform float gain;
uniform float myopia;
uniform float cylinder;
uniform float axis;
uniform float cataract;
uniform float glaucoma;
uniform int colorVision;
uniform float time;
// Wipe compare: pixels left of this screen fraction show unaltered (normal) vision.
uniform float split;

varying vec2 vUv;

const int TAPS = 28;
const float GOLDEN_ANGLE = 2.39996323;

float viewDistance(vec2 uv) {
    float depth = texture2D(tDepth, uv).x;
    return -perspectiveDepthToViewZ(depth, cameraNear, cameraFar);
}

float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
               mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}

// Machado et al. (2009) full-severity simulation matrices, applied in linear RGB.
vec3 applyColorVision(vec3 c) {
    if (colorVision == 1) {
        return vec3(dot(c, vec3(0.152286, 1.052583, -0.204868)),
                    dot(c, vec3(0.114503, 0.786281, 0.099216)),
                    dot(c, vec3(-0.003882, -0.048116, 1.051998)));
    }
    if (colorVision == 2) {
        return vec3(dot(c, vec3(0.367322, 0.860646, -0.227968)),
                    dot(c, vec3(0.280085, 0.672501, 0.047413)),
                    dot(c, vec3(-0.011820, 0.042940, 0.968881)));
    }
    if (colorVision == 3) {
        return vec3(dot(c, vec3(1.255528, -0.076749, -0.178779)),
                    dot(c, vec3(-0.078411, 0.930809, 0.147602)),
                    dot(c, vec3(0.004733, 0.691367, 0.303900)));
    }
    return c;
}

vec3 linearToSrgb(vec3 c) {
    c = clamp(c, 0.0, 1.0);
    return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}

void main() {
    float aspect = resolution.x / resolution.y;
    vec2 centered = (vUv - 0.5) * vec2(aspect, 1.0);
    float radial = length(centered);

    // Glaucoma: patchy loss of the peripheral field, closing in as severity grows.
    float fieldLoss = 0.0;
    if (glaucoma > 0.001) {
        float angle = atan(centered.y, centered.x);
        float patchiness = noise(vec2(angle * 2.2, 3.0)) + 0.5 * noise(vec2(angle * 5.0, 7.0));
        float edge = mix(0.78, 0.06, glaucoma) + (patchiness - 0.75) * 0.25 * glaucoma;
        fieldLoss = smoothstep(edge - 0.06, edge + 0.2, radial) * smoothstep(0.0, 0.15, glaucoma);
    }

    float distanceM = viewDistance(vUv);
    float defocus = max(0.0, myopia - 1.0 / max(distanceM, 0.05));
    float sphereRadius = 0.5 * pupil * defocus * pxPerRad * gain;
    float cylinderRadius = 0.5 * pupil * cylinder * pxPerRad * gain;
    float cataractRadius = cataract * 0.0045 * pxPerRad;
    float radius = sphereRadius + cataractRadius + fieldLoss * 0.01 * pxPerRad;

    vec2 texel = 1.0 / resolution;
    vec3 color = texture2D(tColor, vUv).rgb;
    float spread = radius + cylinderRadius;

    if (spread > 0.35) {
        float cs = cos(axis);
        float sn = sin(axis);
        mat2 rotation = mat2(cs, sn, -sn, cs);
        vec3 sum = vec3(0.0);
        for (int i = 0; i < TAPS; i++) {
            float t = (float(i) + 0.5) / float(TAPS);
            float r = sqrt(t);
            float a = float(i) * GOLDEN_ANGLE;
            vec2 disk = vec2(cos(a), sin(a)) * r;
            // Astigmatism stretches the blur disk into an ellipse along the cylinder meridian.
            vec2 offset = rotation * vec2(disk.x * (radius + cylinderRadius), disk.y * radius);
            sum += texture2D(tColor, vUv + offset * texel).rgb;
        }
        color = sum / float(TAPS);
    }

    // Cataract: a yellowed, low-contrast veil with glare around bright areas.
    if (cataract > 0.001) {
        float luminance = dot(color, vec3(0.2126, 0.7152, 0.0722));
        color *= mix(vec3(1.0), vec3(1.0, 0.9, 0.66), cataract);
        color = mix(vec3(0.42), color, 1.0 - cataract * 0.38);
        color = mix(color, vec3(0.86, 0.82, 0.70), cataract * 0.28);
        color += vec3(1.0, 0.95, 0.82) * smoothstep(0.45, 1.0, luminance) * cataract * 0.45;
    }

    color = applyColorVision(color);

    if (fieldLoss > 0.0) {
        float grain = noise(gl_FragCoord.xy * 0.35 + time * 4.0) * 0.006;
        color = mix(color, vec3(0.003, 0.0032, 0.004) + grain + color * 0.02, fieldLoss * 0.97);
    }

    if (vUv.x < split) {
        color = texture2D(tColor, vUv).rgb;
    }

    gl_FragColor = vec4(linearToSrgb(color), 1.0);
}
`;

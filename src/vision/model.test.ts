import { describe, expect, it } from "vitest";
import { defocusAt, farPointCm, formatDiopter, formatFarPoint } from "./model";

describe("farPointCm", () => {
    it("should return 50 cm when the eye is -2.00 D", () => {
        // Given
        const myopia = 2;

        // When
        const result = farPointCm(myopia);

        // Then
        expect(result).toBe(50);
    });

    it("should return infinity when the eye has no myopia", () => {
        // Given
        const myopia = 0;

        // When
        const result = farPointCm(myopia);

        // Then
        expect(result).toBe(Number.POSITIVE_INFINITY);
    });
});

describe("defocusAt", () => {
    it("should be zero when the object sits inside the far point", () => {
        // Given
        const myopia = 2;
        const distanceM = 0.4;

        // When
        const result = defocusAt(myopia, distanceM);

        // Then
        expect(result).toBe(0);
    });

    it("should approach the full prescription when the object is far away", () => {
        // Given
        const myopia = 2;
        const distanceM = 9;

        // When
        const result = defocusAt(myopia, distanceM);

        // Then
        expect(result).toBeCloseTo(1.889, 3);
    });
});

describe("formatters", () => {
    it("should format diopters with an Indonesian decimal comma and a minus sign", () => {
        // Given
        const value = 2.5;

        // When
        const result = formatDiopter(value);

        // Then
        expect(result).toBe("\u22122,50");
    });

    it("should format a far point above one meter in meters", () => {
        // Given
        const myopia = 0.75;

        // When
        const result = formatFarPoint(myopia);

        // Then
        expect(result).toBe("1,3 m");
    });
});

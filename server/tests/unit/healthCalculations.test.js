// server/tests/unit/healthCalculations.test.js

// Unit tests for BMI calculation and BMI category classification.
// Covers standard inputs, edge cases, and invalid/missing values.

import { describe, expect, it } from "vitest";
import {
  calculateBMI,
  getBMICategory,
} from "../../utils/healthCalculations.js";

describe("calculateBMI", () => {
  it("calculates BMI accurately from weight in kg and height in feet/inches", () => {
    // 70 kg, 5 ft 9 in (69 in = 1.7526 m) -> 70 / (1.7526^2) ≈ 22.8
    expect(calculateBMI(70, { feet: 5, inches: 9 })).toBe(22.8);
  });

  it("defaults missing inches to 0", () => {
    // 60 kg, 5 ft 0 in (60 in = 1.524 m) -> 60 / (1.524^2) ≈ 25.8
    expect(calculateBMI(60, { feet: 5 })).toBe(25.8);
  });

  it("returns null when weight or height.feet is missing or zero", () => {
    expect(calculateBMI(0, { feet: 5, inches: 6 })).toBeNull();
    expect(calculateBMI(null, { feet: 5, inches: 6 })).toBeNull();
    expect(calculateBMI(70, { feet: 0, inches: 6 })).toBeNull();
    expect(calculateBMI(70, null)).toBeNull();
  });
});

describe("getBMICategory", () => {
  it("returns null for falsy BMI values", () => {
    expect(getBMICategory(null)).toBeNull();
    expect(getBMICategory(0)).toBeNull();
  });

  it("classifies Underweight, Healthy weight, Overweight, and Obesity", () => {
    expect(getBMICategory(18.4)).toBe("Underweight");
    expect(getBMICategory(18.5)).toBe("Healthy weight");
    expect(getBMICategory(24.9)).toBe("Healthy weight");
    expect(getBMICategory(25.0)).toBe("Overweight");
    expect(getBMICategory(29.9)).toBe("Overweight");
    expect(getBMICategory(30.0)).toBe("Obesity");
  });
});

// server/tests/unit/lifestyleScoring.test.js

// Unit tests for lifestyle scoring, grading, feedback, and answer validation.
// Uses SCORING_RULES directly to verify boundary grades and error handling.

import { describe, expect, it } from "vitest";
import {
  LIFESTYLE_TOTAL_MAX,
  calculateLifestyleScore,
  getLifestyleFeedback,
  getLifestyleGrade,
  validateLifestyleAnswers,
} from "../../utils/lifestyleScoring.js";
import { SCORING_RULES } from "../../utils/lifestyleScoringRules.js";

// Build a valid answers map by picking the first (or highest/lowest) option per rule.
function buildAnswers(mode = "max") {
  const answers = {};

  for (const [questionId, rule] of Object.entries(SCORING_RULES)) {
    const entries = Object.entries(rule.options).sort((a, b) =>
      mode === "max" ? b[1] - a[1] : a[1] - b[1],
    );

    if (rule.type === "multi") {
      const count = mode === "max" ? Math.min(rule.maxSelections, entries.length) : 1;
      answers[questionId] = entries.slice(0, count).map(([label]) => label);
    } else {
      answers[questionId] = entries[0][0];
    }
  }

  return answers;
}

describe("getLifestyleGrade", () => {
  it("maps score thresholds to expected letter grades", () => {
    expect(getLifestyleGrade(95)).toBe("A+");
    expect(getLifestyleGrade(80)).toBe("A+");
    expect(getLifestyleGrade(79)).toBe("A");
    expect(getLifestyleGrade(70)).toBe("A");
    expect(getLifestyleGrade(65)).toBe("A-");
    expect(getLifestyleGrade(60)).toBe("A-");
    expect(getLifestyleGrade(55)).toBe("B");
    expect(getLifestyleGrade(50)).toBe("B");
    expect(getLifestyleGrade(49)).toBe("C");
  });
});

describe("getLifestyleFeedback", () => {
  it("returns distinct non-empty feedback strings across score tiers", () => {
    const tiers = [95, 85, 75, 65, 40].map((score) =>
      getLifestyleFeedback(score),
    );
    for (const msg of tiers) {
      expect(typeof msg).toBe("string");
      expect(msg.length).toBeGreaterThan(20);
    }
    expect(new Set(tiers).size).toBe(5);
  });
});

describe("validateLifestyleAnswers", () => {
  it("returns true when all configured questions are answered", () => {
    expect(validateLifestyleAnswers(buildAnswers("max"))).toBe(true);
  });

  it("throws when answers is not a plain object or is missing a question", () => {
    expect(() => validateLifestyleAnswers(null)).toThrow(
      "Lifestyle answers must be an object",
    );
    expect(() => validateLifestyleAnswers([])).toThrow(
      "Lifestyle answers must be an object",
    );

    const incomplete = buildAnswers("max");
    const firstKey = Object.keys(SCORING_RULES)[0];
    delete incomplete[firstKey];
    expect(() => validateLifestyleAnswers(incomplete)).toThrow(
      `Missing answer for question: ${firstKey}`,
    );
  });
});

describe("calculateLifestyleScore", () => {
  it("calculates totalScore, grade, feedback, and categoryScores for valid answers", () => {
    const result = calculateLifestyleScore(buildAnswers("max"));

    expect(result.totalScore).toBeGreaterThan(0);
    expect(result.totalScore).toBeLessThanOrEqual(LIFESTYLE_TOTAL_MAX);
    expect(result.grade).toBe(getLifestyleGrade(result.totalScore));
    expect(result.feedback).toBe(getLifestyleFeedback(result.totalScore));
    expect(result.categoryScores).toBeTypeOf("object");
  });

  it("throws on invalid option values or duplicate multi-select answers", () => {
    const badSingle = buildAnswers("max");
    badSingle.addedSugar = "Non-existent option";
    expect(() => calculateLifestyleScore(badSingle)).toThrow(
      "Invalid answer for addedSugar",
    );

    const dupMulti = buildAnswers("max");
    const firstDietOption = Object.keys(SCORING_RULES.diet.options)[0];
    dupMulti.diet = [firstDietOption, firstDietOption];
    expect(() => calculateLifestyleScore(dupMulti)).toThrow(
      "diet contains duplicate answers",
    );
  });
});

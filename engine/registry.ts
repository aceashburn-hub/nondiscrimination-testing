import { retirementTests } from "./tests/retirement";
import { healthTests } from "./tests/health";
import { fairnessTests } from "./tests/fairness";
import type { TestDefinition } from "./types";

// The test library. To add a test: write its definition in engine/tests/,
// add it here, and add its description to content/tests.json. Every page
// reads this list, so nothing else changes.
export const REGISTRY: TestDefinition[] = [...retirementTests, ...healthTests, ...fairnessTests];

export const testById = (id: string) => REGISTRY.find((t) => t.id === id);

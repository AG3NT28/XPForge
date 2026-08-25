import { describe, it } from "node:test";
import assert from "node:assert";
import {
  defaultState,
  migrate,
  validateState,
  validateImportedJSON,
  CURRENT_SCHEMA_VERSION,
} from "./storage.js";

describe("Storage Schema & Migrations", () => {
  it("generates default state with current schema version", () => {
    const state = defaultState();
    assert.strictEqual(state.schemaVersion, CURRENT_SCHEMA_VERSION);
    assert.ok(Array.isArray(state.tasks));
    assert.ok(typeof state.finances === "object");
    assert.ok(Array.isArray(state.goals));
    assert.ok(typeof state.xp === "object");
  });

  it("validates a valid current-version backup", () => {
    const raw = JSON.stringify(defaultState());
    const result = validateImportedJSON(raw);
    assert.strictEqual(result.valid, true);
    assert.ok(result.data);
    assert.strictEqual(result.data.schemaVersion, CURRENT_SCHEMA_VERSION);
  });

  it("migrates an older v1 schema backup to current version correctly", () => {
    const oldV1State = {
      schemaVersion: 1,
      tasks: [{ id: "task-1", title: "Ancient Quest", status: "completed" }],
      water: { target: 2500, log: [] },
      finances: { currency: "₹", monthlyBudget: 20000, transactions: [] },
      xp: { total: 150, history: [] },
      streaks: { dailyTask: { current: 3, best: 5, lastActiveDate: "2026-08-01" } },
    };

    const result = validateState(oldV1State);
    assert.strictEqual(result.valid, true);
    assert.strictEqual(result.data.schemaVersion, CURRENT_SCHEMA_VERSION);
    assert.strictEqual(result.data.tasks.length, 1);
    assert.strictEqual(result.data.tasks[0].title, "Ancient Quest");
    assert.strictEqual(result.data.xp.total, 150);
    // Verified that missing fields like goals & focus were cleanly filled with defaults
    assert.ok(Array.isArray(result.data.goals));
    assert.ok(typeof result.data.focus === "object");
    assert.ok(typeof result.data.settings === "object");
  });

  it("rejects backup with newer schema version than supported", () => {
    const futureState = {
      schemaVersion: CURRENT_SCHEMA_VERSION + 1,
      tasks: [],
    };
    const result = validateState(futureState);
    assert.strictEqual(result.valid, false);
    assert.ok(result.error.includes("newer app version"));
  });

  it("rejects malformed JSON structure with descriptive error", () => {
    const malformedJSON = "{\"tasks\": [}";
    const result = validateImportedJSON(malformedJSON);
    assert.strictEqual(result.valid, false);
    assert.ok(result.error.includes("Malformed JSON"));
  });

  it("rejects invalid field types (e.g. tasks as object instead of array)", () => {
    const invalidTypes = {
      schemaVersion: 2,
      tasks: { item1: "not an array" },
    };
    const result = validateState(invalidTypes);
    assert.strictEqual(result.valid, false);
    assert.ok(result.error.includes("'tasks' field must be an array"));
  });
});

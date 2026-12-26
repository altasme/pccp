// The form builder's editing operations (admin/src/form/ops.ts): every edit returns a new definition that the server's
// own check (sanitizeForm) still accepts, and the publish checks speak plainly about what is wrong.
import { describe, expect, it } from "vitest";
import { defaultForm, sanitizeForm, takenIds } from "../src/lib/form-schema";
import {
  blankField, blankSection, blankStep, changeType, changes, duplicateItem, insertField, insertSection, insertStep, issues, locate,
  moveField, moveSection, moveStep, nudgeField, removeItem, untranslated, updateField,
} from "../admin/src/form/ops";

const ids = (d: ReturnType<typeof defaultForm>, si: number, sec = 0) => d.steps[si].sections[sec].fields.map((f) => f.id);

describe("form builder operations", () => {
  it("adds a question after the selected one and keeps the form valid", () => {
    const d = defaultForm();
    const f = blankField("radio", takenIds(d));
    const n = insertField(d, f, { stepIndex: 1, sectionId: d.steps[1].sections[0].id, afterFieldId: "fullName" });
    expect(ids(n, 1)[1]).toBe(f.id);
    expect(f.options?.length).toBeGreaterThanOrEqual(2);
    expect(typeof sanitizeForm(n)).toBe("object");
    expect(ids(d, 1)).not.toContain(f.id); // the original is not changed
  });

  it("moves questions between sections and nudges them across section edges", () => {
    const d = defaultForm();
    const [from, to] = d.steps[1].sections;
    const moved = moveField(d, "position", to.id, 0);
    expect(locate(moved, "position")).toMatchObject({ kind: "field", sec: { id: to.id } });
    expect(ids(moved, 1, 1)[0]).toBe("position");
    const first = from.fields[0].id;
    expect(ids(nudgeField(d, first, -1), 1)[0]).toBe(first); // already first in the step: stays
    const last = from.fields.at(-1)!.id;
    expect(ids(nudgeField(d, last, 1), 1, 1)[0]).toBe(last); // last in its section: moves into the next one
  });

  it("duplicates with fresh ids and removes only what may go", () => {
    const d = defaultForm();
    const { def, newId } = duplicateItem(d, "industry");
    expect(newId).toBeTruthy();
    expect(newId).not.toBe("industry");
    expect(locate(def, newId!)?.kind).toBe("field");
    expect(typeof sanitizeForm(def)).toBe("object");
    expect(locate(removeItem(def, newId!), newId!)).toBeNull();
    const secDup = duplicateItem(d, d.steps[2].sections[0].id);
    const copied = secDup.def.steps[2].sections[1].fields.map((f) => f.id);
    expect(copied.every((id) => !ids(d, 2).includes(id))).toBe(true);
  });

  it("moves sections and steps but keeps the review step last", () => {
    const d = defaultForm();
    const second = d.steps[1].sections[1].id;
    expect(moveSection(d, second, -1).steps[1].sections[0].id).toBe(second);
    const last = d.steps.length - 1;
    expect(moveStep(d, d.steps[last - 1].id, 1).steps[last].kind).toBe("review");
    const s = blankStep(takenIds(d));
    const withStep = insertStep(d, s);
    expect(withStep.steps.at(-1)!.kind).toBe("review");
    expect(withStep.steps.at(-2)!.id).toBe(s.id);
  });

  it("changes answer types within a family and keeps choices", () => {
    const d = defaultForm();
    const f = blankField("radio", takenIds(d));
    const n = insertField(d, f, { stepIndex: 2 });
    const asSelect = changeType(n, f.id, "select");
    expect(locate(asSelect, f.id)).toMatchObject({ field: { type: "select", options: f.options } });
    const asLong = changeType(insertField(d, { ...blankField("text", takenIds(d)), id: "q_text" }, { stepIndex: 2 }), "q_text", "textarea");
    expect(locate(asLong, "q_text")).toMatchObject({ field: { type: "textarea" } });
  });

  it("explains publish blockers in plain words", () => {
    const d = defaultForm();
    expect(issues(d)).toEqual([]);
    const f = { ...blankField("checkboxes", takenIds(d)), options: [] };
    const bad = updateField(insertField(d, f, { stepIndex: 2 }), f.id, { label: { en: "", pl: "" } });
    const found = issues(bad);
    expect(found.length).toBeGreaterThan(0);
    expect(found.every((x) => x.id && !/[{}]|undefined/.test(x.text))).toBe(true);
    const sec = blankSection(takenIds(d));
    expect(issues(insertSection(d, sec, 2)).some((x) => x.id === sec.id)).toBe(true); // an empty section
  });

  it("counts untranslated texts and summarizes what changed", () => {
    const d = defaultForm();
    expect(untranslated(d)).toBe(0);
    const f = { ...blankField("text", takenIds(d)), label: { en: "Company size", pl: "" } };
    const n = insertField(d, f, { stepIndex: 2 });
    expect(untranslated(n)).toBe(1);
    const c = changes(d, updateField(removeItem(n, "industry"), "position", { label: { en: "Job title", pl: "Stanowisko" } }));
    expect(c.added.map((x) => x.id)).toEqual([f.id]);
    expect(c.removed.map((x) => x.id)).toEqual(["industry"]);
    expect(c.edited.map((x) => x.id)).toEqual(["position"]);
    expect(changes(d, defaultForm()).any).toBe(false);
  });
});

import { normalizeTask, normalizeTasks } from "./normalize";

// A raw record shaped like the mock's makeTask output.
function raw(overrides: Record<string, unknown> = {}) {
  return {
    id: "t1",
    title: "Task 1",
    type: "image",
    status: "in_progress",
    assignee: { id: "u1", name: "Asha" },
    annotationCount: 3,
    updatedAt: 1719600000000,
    meta: {},
    ...overrides,
  };
}

describe("normalizeTask", () => {
  it("maps inconsistent status casing/spelling to the canonical enum", () => {
    expect(normalizeTask(raw({ status: "InProgress" }))?.status).toBe("in_progress");
    expect(normalizeTask(raw({ status: "QA" }))?.status).toBe("qa");
    expect(normalizeTask(raw({ status: "BLOCKED" }))?.status).toBe("blocked");
    expect(normalizeTask(raw({ status: "weird" }))?.status).toBe("unknown");
  });

  it("coerces a string annotationCount to a number and guards garbage", () => {
    expect(normalizeTask(raw({ annotationCount: "12" }))?.annotationCount).toBe(12);
    expect(normalizeTask(raw({ annotationCount: "nope" }))?.annotationCount).toBe(0);
  });

  it("normalizes both epoch-ms and ISO timestamps to epoch-ms", () => {
    const iso = new Date(1719600000000).toISOString();
    expect(normalizeTask(raw({ updatedAt: iso }))?.updatedAt).toBe(1719600000000);
    expect(normalizeTask(raw({ updatedAt: 1719600000000 }))?.updatedAt).toBe(1719600000000);
    expect(normalizeTask(raw({ updatedAt: "not a date" }))?.updatedAt).toBe(0);
  });

  it("keeps an unknown type in the discriminated 'unknown' variant with rawType", () => {
    const t = normalizeTask(raw({ type: "video" }));
    expect(t?.type).toBe("unknown");
    expect(t && t.type === "unknown" ? t.rawType : null).toBe("video");
  });

  it("treats a null or malformed assignee as unassigned", () => {
    expect(normalizeTask(raw({ assignee: null }))?.assignee).toBeNull();
    expect(normalizeTask(raw({ assignee: { id: "u1" } }))?.assignee).toBeNull();
  });

  it("drops a record with no usable id", () => {
    expect(normalizeTask(raw({ id: undefined }))).toBeNull();
    expect(normalizeTask(raw({ id: "" }))).toBeNull();
  });
});

describe("normalizeTasks", () => {
  it("keeps valid tasks and counts the ones it drops", () => {
    const result = normalizeTasks([raw(), raw({ id: 123 }), raw({ id: "t2" })]);
    expect(result.tasks.map((t) => t.id)).toEqual(["t1", "t2"]);
    expect(result.dropped).toBe(1);
  });

  it("returns an empty result for a non-array payload without throwing", () => {
    expect(normalizeTasks(null)).toEqual({ tasks: [], dropped: 0 });
  });
});

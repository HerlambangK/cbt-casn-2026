import { describe, expect, it } from "vitest";
import {
  parseStructuredExplanation,
  parseVisualPayload,
} from "./question-content";

describe("question-content Zod schemas", () => {
  it("validates chart and table discriminated union payloads", () => {
    const chart = parseVisualPayload(
      JSON.stringify({
        kind: "chart",
        chartType: "bar",
        title: "Capaian",
        xKey: "unit",
        series: [{ key: "nilai", label: "Nilai" }],
        data: [{ unit: "A", nilai: 80 }],
      }),
    );
    expect(chart?.kind).toBe("chart");

    const invalid = parseVisualPayload(JSON.stringify({ kind: "unknown_kind" }));
    expect(invalid).toBeNull();
  });

  it("validates 7-component structured explanation", () => {
    const parsed = parseStructuredExplanation(
      JSON.stringify({
        answer: "B",
        concept: "Silogisme",
        thinkingWay: "Gunakan modus tollens",
        steps: ["Premis 1", "Premis 2"],
        shortcut: "Tarik mundur negasi",
        trap: "Membalik implikasi",
        optionAnalysis: { A: "Salah", C: "Salah" },
      }),
    );
    expect(parsed?.answer).toBe("B");
    expect(parsed?.steps).toHaveLength(2);
  });
});

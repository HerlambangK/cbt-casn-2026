"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { parseVisualPayload } from "@/lib/validations/question-content";

const DEFAULT_COLORS = ["#1e3a8a", "#0f766e", "#d97706", "#7c3aed", "#dc2626"];

export function DynamicQuestionVisual({
  renderPayloadJson,
  media,
}: {
  renderPayloadJson?: string | null;
  media?: Array<{ id: string; altText: string; title?: string }>;
}) {
  const payload = parseVisualPayload(renderPayloadJson);

  return (
    <div className="space-y-3">
      {payload?.kind === "case" ? (
        <div className="rounded-lg border border-blue-200 bg-blue-50/50 p-4 text-sm text-slate-800">
          <p className="text-xs font-semibold uppercase tracking-wide text-blue-900">
            Studi Kasus: {payload.caseTitle}
          </p>
          <p className="mt-1.5 whitespace-pre-line leading-relaxed">
            {payload.caseBody}
          </p>
        </div>
      ) : null}

      {payload?.kind === "formula" ? (
        <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-center">
          <p className="font-mono text-base font-semibold text-blue-950">
            {payload.expression}
          </p>
          {payload.caption ? (
            <p className="mt-1 text-xs text-slate-500">{payload.caption}</p>
          ) : null}
        </div>
      ) : null}

      {payload?.kind === "table" ? (
        <div
          tabIndex={0}
          role="region"
          aria-label={payload.caption}
          className="overflow-x-auto rounded-lg border border-slate-200 bg-white"
        >
          <table className="w-full border-collapse text-left text-sm">
            <caption className="border-b border-slate-200 bg-slate-50 px-3 py-2 text-left text-xs font-semibold text-slate-700">
              {payload.caption}
            </caption>
            <thead className="bg-slate-50 text-xs font-semibold text-slate-700">
              <tr>
                {payload.headers.map((h, idx) => (
                  <th
                    key={idx}
                    scope="col"
                    className="border-b border-slate-200 px-3 py-2"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {payload.rows.map((row, rIdx) => (
                <tr key={rIdx}>
                  {row.map((cell, cIdx) => (
                    <td key={cIdx} className="px-3 py-2 text-slate-800">
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      {payload?.kind === "chart" ? (
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="mb-3 text-center text-sm font-semibold text-slate-900">
            {payload.title}
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              {payload.chartType === "bar" ? (
                <BarChart data={payload.data}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey={payload.xKey} fontSize={12} />
                  <YAxis fontSize={12} />
                  <Tooltip />
                  <Legend />
                  {payload.series.map((s, idx) => (
                    <Bar
                      key={s.key}
                      dataKey={s.key}
                      name={s.label}
                      fill={s.color ?? DEFAULT_COLORS[idx % DEFAULT_COLORS.length]}
                      radius={[4, 4, 0, 0]}
                    />
                  ))}
                </BarChart>
              ) : payload.chartType === "line" ? (
                <LineChart data={payload.data}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey={payload.xKey} fontSize={12} />
                  <YAxis fontSize={12} />
                  <Tooltip />
                  <Legend />
                  {payload.series.map((s, idx) => (
                    <Line
                      key={s.key}
                      type="monotone"
                      dataKey={s.key}
                      name={s.label}
                      stroke={s.color ?? DEFAULT_COLORS[idx % DEFAULT_COLORS.length]}
                      strokeWidth={2.5}
                    />
                  ))}
                </LineChart>
              ) : (
                <PieChart>
                  <Tooltip />
                  <Legend />
                  <Pie
                    data={payload.data}
                    dataKey={payload.series[0]?.key ?? "value"}
                    nameKey={payload.xKey}
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    label
                  >
                    {payload.data.map((_, idx) => (
                      <Cell
                        key={idx}
                        fill={DEFAULT_COLORS[idx % DEFAULT_COLORS.length]}
                      />
                    ))}
                  </Pie>
                </PieChart>
              )}
            </ResponsiveContainer>
          </div>
        </div>
      ) : null}

      {media && media.length > 0 ? (
        <div className="space-y-2">
          {media.map((m) => (
            <figure
              key={m.id}
              className="rounded-md border border-slate-200 bg-slate-50 p-3"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`/api/media/${m.id}`}
                alt={m.altText}
                className="mx-auto max-h-72 max-w-full object-contain"
              />
              {m.title ? (
                <figcaption className="mt-1.5 text-center text-xs text-slate-500">
                  {m.title}
                </figcaption>
              ) : null}
            </figure>
          ))}
        </div>
      ) : null}
    </div>
  );
}

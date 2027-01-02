type Guidance = { hint: string, exampleRevision: string };

// The model sometimes returns blank guidance when there is nothing to improve.
export function fillBlankGuidance (value: unknown, fallback: Guidance): unknown {
  if (!value || typeof value !== "object" || Array.isArray(value)) return value;
  const response = { ...(value as Record<string, unknown>) };
  for (const key of ["hint", "exampleRevision"] as const) {
    if (typeof response[key] === "string" && !(response[key] as string).trim()) response[key] = fallback[key];
  }
  return response;
}

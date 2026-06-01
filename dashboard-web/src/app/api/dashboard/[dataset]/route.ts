import fs from "node:fs/promises";
import path from "node:path";

import { NextResponse } from "next/server";

const allowed = new Set([
  "manifest",
  "overview",
  "asset_timeseries",
  "correlations",
  "event_study",
  "research_summary",
  "validation_report",
]);

export async function GET(
  _request: Request,
  { params }: { params: { dataset: string } }
) {
  const dataset = params.dataset.replace(".json", "");
  if (!allowed.has(dataset)) {
    return NextResponse.json(
      { error: "Unknown dataset", dataset },
      { status: 404 }
    );
  }

  const filePath = path.join(
    process.cwd(),
    "public",
    "data",
    "latest",
    `${dataset}.json`
  );

  try {
    const raw = await fs.readFile(filePath, "utf8");
    return new NextResponse(raw, {
      headers: { "content-type": "application/json; charset=utf-8" },
    });
  } catch (error) {
    return NextResponse.json(
      {
        error: "Dataset not available",
        dataset,
        detail: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 404 }
    );
  }
}

import fs from "node:fs/promises";
import path from "node:path";

import type {
  AssetTimeseries,
  Correlations,
  EventStudy,
  Manifest,
  Overview,
  ResearchSummary,
} from "@/types/dashboard";

const dataRoot = path.join(process.cwd(), "public", "data", "latest");

async function readJson<T>(fileName: string): Promise<T> {
  const filePath = path.join(dataRoot, fileName);
  const raw = await fs.readFile(filePath, "utf8");
  return JSON.parse(raw) as T;
}

export async function loadManifest(): Promise<Manifest> {
  return readJson<Manifest>("manifest.json");
}

export async function loadOverview(): Promise<Overview> {
  return readJson<Overview>("overview.json");
}

export async function loadAssetTimeseries(): Promise<AssetTimeseries> {
  return readJson<AssetTimeseries>("asset_timeseries.json");
}

export async function loadCorrelations(): Promise<Correlations> {
  return readJson<Correlations>("correlations.json");
}

export async function loadEventStudy(): Promise<EventStudy> {
  return readJson<EventStudy>("event_study.json");
}

export async function loadResearchSummary(): Promise<ResearchSummary> {
  return readJson<ResearchSummary>("research_summary.json");
}

export async function hasDashboardData(): Promise<boolean> {
  try {
    await fs.access(path.join(dataRoot, "manifest.json"));
    return true;
  } catch {
    return false;
  }
}

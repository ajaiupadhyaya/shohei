import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const sourceDir = path.resolve(root, "..", "dashboard-data", "latest");
const targetDir = path.resolve(root, "public", "data", "latest");

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function copyJsonArtifacts() {
  if (!fs.existsSync(sourceDir)) {
    console.warn(`[sync:data] Source not found: ${sourceDir}`);
    ensureDir(targetDir);
    return;
  }

  ensureDir(targetDir);
  const files = fs.readdirSync(sourceDir).filter((file) => file.endsWith(".json"));

  for (const file of files) {
    const sourcePath = path.join(sourceDir, file);
    const targetPath = path.join(targetDir, file);
    fs.copyFileSync(sourcePath, targetPath);
  }

  console.log(`[sync:data] Copied ${files.length} artifacts to ${targetDir}`);
}

copyJsonArtifacts();

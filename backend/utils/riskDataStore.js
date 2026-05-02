import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_PATH = path.join(__dirname, "../data/riskData.json");

function ensureDataFile() {
  if (!fs.existsSync(DATA_PATH)) {
    fs.writeFileSync(DATA_PATH, JSON.stringify([], null, 2), "utf-8");
  }
}

function readDataFile() {
  ensureDataFile();
  const rawData = fs.readFileSync(DATA_PATH, "utf-8");
  try {
    return JSON.parse(rawData);
  } catch (error) {
    fs.writeFileSync(DATA_PATH, JSON.stringify([], null, 2), "utf-8");
    return [];
  }
}

function writeDataFile(data) {
  fs.writeFileSync(DATA_PATH, JSON.stringify(data, null, 2), "utf-8");
}

export async function getAllRiskPoints() {
  return readDataFile();
}

export async function addRiskPoint(riskPoint) {
  const currentData = readDataFile();
  currentData.push(riskPoint);
  writeDataFile(currentData);
  return riskPoint;
}

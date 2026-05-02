import { randomUUID } from "crypto";
import { getAllRiskPoints, addRiskPoint } from "../utils/riskDataStore.js";
import { haversineDistanceMeters } from "../utils/distance.js";
import { logError, logInfo } from "../utils/logger.js";

const DEFAULT_WEIGHT = 3;
const PROXIMITY_METERS = 200;
const ALLOWED_TYPES = ["crime", "accident", "dark area"];

function parseNumber(value) {
  return typeof value === "string" ? Number(value) : value;
}

function isValidLatitude(lat) {
  return typeof lat === "number" && !Number.isNaN(lat) && lat >= -90 && lat <= 90;
}

function isValidLongitude(lng) {
  return typeof lng === "number" && !Number.isNaN(lng) && lng >= -180 && lng <= 180;
}

function normalizeType(type) {
  if (typeof type !== "string") return "crime";
  const normalized = type.trim().toLowerCase();
  return ALLOWED_TYPES.includes(normalized) ? normalized : "crime";
}

export async function getRiskData(req, res) {
  try {
    const riskData = await getAllRiskPoints();
    return res.status(200).json({ riskData });
  } catch (error) {
    logError("getRiskData", error);
    return res.status(500).json({ error: "Unable to load risk data" });
  }
}

export async function addRisk(req, res) {
  try {
    const latitude = parseNumber(req.body.latitude);
    const longitude = parseNumber(req.body.longitude);
    const type = normalizeType(req.body.type);

    if (!isValidLatitude(latitude) || !isValidLongitude(longitude)) {
      return res.status(400).json({ error: "latitude and longitude are required and must be valid numbers" });
    }

    const newRisk = {
      id: randomUUID(),
      latitude,
      longitude,
      type,
      weight: DEFAULT_WEIGHT,
      timestamp: new Date().toISOString()
    };

    await addRiskPoint(newRisk);
    logInfo("Risk added", newRisk);

    return res.status(200).json({ message: "Risk zone added", risk: newRisk });
  } catch (error) {
    logError("addRisk", error);
    return res.status(500).json({ error: "Unable to add risk zone" });
  }
}

export async function calculateRisk(req, res) {
  try {
    const routeCoordinates = Array.isArray(req.body.routeCoordinates)
      ? req.body.routeCoordinates
      : Array.isArray(req.body.route)
      ? req.body.route
      : [];

    if (!routeCoordinates.length) {
      return res.status(400).json({ error: "routeCoordinates is required and must be a non-empty array" });
    }

    const parsedRoute = routeCoordinates.map((point, index) => {
      const latitude = parseNumber(point?.latitude);
      const longitude = parseNumber(point?.longitude);
      if (!isValidLatitude(latitude) || !isValidLongitude(longitude)) {
        throw new Error(`Invalid route coordinate at index ${index}`);
      }
      return { latitude, longitude };
    });

    const riskData = await getAllRiskPoints();
    const matchedRiskIds = new Set();
    const matchedRisks = [];

    for (const riskPoint of riskData) {
      const isNearRoute = parsedRoute.some((routePoint) => {
        const distance = haversineDistanceMeters(
          routePoint.latitude,
          routePoint.longitude,
          riskPoint.latitude,
          riskPoint.longitude
        );
        return distance <= PROXIMITY_METERS;
      });

      if (isNearRoute && !matchedRiskIds.has(riskPoint.id)) {
        matchedRiskIds.add(riskPoint.id);
        matchedRisks.push({
          id: riskPoint.id,
          type: riskPoint.type,
          weight: riskPoint.weight,
          latitude: riskPoint.latitude,
          longitude: riskPoint.longitude
        });
      }
    }

    const totalRiskScore = matchedRisks.reduce((sum, item) => sum + item.weight, 0);

    return res.status(200).json({ totalRiskScore, matchedRisks, routeLength: parsedRoute.length });
  } catch (error) {
    logError("calculateRisk", error);
    return res.status(400).json({ error: error.message || "Unable to calculate risk" });
  }
}

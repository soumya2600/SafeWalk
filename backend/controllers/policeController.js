import { logError, logInfo } from "../utils/logger.js";

const PLACES_URL = "https://maps.googleapis.com/maps/api/place/nearbysearch/json";

function isValidLatitude(lat) {
  return typeof lat === "number" && !Number.isNaN(lat) && lat >= -90 && lat <= 90;
}

function isValidLongitude(lng) {
  return typeof lng === "number" && !Number.isNaN(lng) && lng >= -180 && lng <= 180;
}

export async function getNearestPolice(req, res) {
  try {
    const latitude = Number(req.query.latitude);
    const longitude = Number(req.query.longitude);

    if (!isValidLatitude(latitude) || !isValidLongitude(longitude)) {
      return res.status(400).json({ error: "latitude and longitude query parameters are required and must be valid numbers" });
    }

    const apiKey = process.env.GOOGLE_PLACES_API_KEY;
    if (!apiKey) {
      return res.status(500).json({ error: "GOOGLE_PLACES_API_KEY is not configured on the server" });
    }

    const url = `${PLACES_URL}?location=${latitude},${longitude}&radius=2500&type=police&key=${apiKey}`;
    const response = await fetch(url);

    if (!response.ok) {
      const errorText = await response.text();
      logError("getNearestPolice: Google API returned non-ok response", errorText);
      return res.status(500).json({ error: "Google Places API request failed", details: errorText });
    }

    const json = await response.json();
    
    // Check for Google API errors in the response
    if (json.status !== "OK") {
      logError("getNearestPolice: Google API error", { status: json.status, message: json.error_message });
      return res.status(400).json({ error: `Google Places API error: ${json.status}`, details: json.error_message });
    }

    const stations = (json.results || []).map((station) => ({
      name: station.name,
      address: station.vicinity || station.formatted_address || "Unknown address",
      location: station.geometry?.location || null,
      rating: station.rating ?? null
    }));

    logInfo("Nearest police fetched", { latitude, longitude, resultCount: stations.length });
    return res.status(200).json({ stations });
  } catch (error) {
    logError("getNearestPolice", error);
    return res.status(500).json({ error: "Unable to fetch nearby police stations" });
  }
}

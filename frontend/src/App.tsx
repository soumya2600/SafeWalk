import { useEffect, useState, type FormEvent, useRef } from "react";
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap, Tooltip } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// Fix Leaflet's default icon path issues with Webpack/Vite
import iconUrl from "leaflet/dist/images/marker-icon.png";
import iconRetinaUrl from "leaflet/dist/images/marker-icon-2x.png";
import shadowUrl from "leaflet/dist/images/marker-shadow.png";

delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl,
  iconUrl,
  shadowUrl,
});

const BACKEND_URLS = [
  import.meta.env.VITE_BACKEND_URL,
  "https://safewalk-hackathon.onrender.com",
  "http://localhost:5000",
  "http://localhost:5001",
  "http://localhost:5002",
  "http://localhost:5003",
  "http://localhost:5004",
].filter(Boolean) as string[];

const DEFAULT_BACKEND_URL = BACKEND_URLS[0];

type RoutePoint = { latitude: number; longitude: number };

type RiskPoint = {
  id: string;
  latitude: number;
  longitude: number;
  weight: number;
  type: string;
  timestamp: string;
};

interface RouteOption {
  id: string;
  label: string;
  from: string;
  to: string;
  distance: string;
  duration: string;
  riskLabel: string;
  riskColor: string;
  riskScore: number;
  isSafest: boolean;
  via: string;
  coordinates: RoutePoint[];
}

interface PoliceStation {
  name: string;
  distance: string;
  eta: string;
  phone: string;
  latitude?: number;
  longitude?: number;
}

interface StoredData {
  startPoint: string;
  endPoint: string;
  startCoords: { lat: number; lon: number } | null;
  endCoords: { lat: number; lon: number } | null;
  timestamp: number;
}

const FALLBACK_POLICE_STATIONS: PoliceStation[] = [
  { name: "Bhubaneswar Town Police Station", distance: "0.9 km", eta: "4 min", phone: "0674-2394321", latitude: 20.2667, longitude: 85.8345 },
  { name: "Infocity Police Outpost", distance: "1.5 km", eta: "6 min", phone: "0674-2300100", latitude: 20.2545, longitude: 85.8512 },
  { name: "KIIT Area Police", distance: "1.8 km", eta: "7 min", phone: "0674-2742000", latitude: 20.2543, longitude: 85.8167 },
];

const STORAGE_KEY = "safewalk_route_data";
const EXPIRY_TIME = 60 * 60 * 1000;

function saveRouteData(startPoint: string, endPoint: string, startCoords: {lat: number, lon: number} | null, endCoords: {lat: number, lon: number} | null) {
  const data: StoredData = { startPoint, endPoint, startCoords, endCoords, timestamp: Date.now() };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function getRouteData(): StoredData | null {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (!stored) return null;
  try {
    const data: StoredData = JSON.parse(stored);
    if (Date.now() - data.timestamp > EXPIRY_TIME) {
      localStorage.removeItem(STORAGE_KEY);
      return null;
    }
    return data;
  } catch {
    localStorage.removeItem(STORAGE_KEY);
    return null;
  }
}

function calculateDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function formatDistance(km: number): string {
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${km.toFixed(1)} km`;
}

function estimateETA(km: number, isFastest: boolean): string {
  const speed = isFastest ? 50 : 30; // km/h
  const minutes = Math.round((km / speed) * 60);
  if (minutes < 1) return "<1 min";
  return `${minutes} min`;
}

async function getCurrentLocation(): Promise<{ latitude: number; longitude: number } | null> {
  return new Promise((resolve) => {
    if (!navigator.geolocation) {
      alert("GPS not available on this device");
      resolve(null);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => resolve({ latitude: position.coords.latitude, longitude: position.coords.longitude }),
      (error) => {
        console.error("Geolocation error:", error);
        alert("Could not get location: " + error.message);
        resolve(null);
      }
    );
  });
}

function MapUpdater({ coordinates }: { coordinates: [number, number][] }) {
  const map = useMap();
  useEffect(() => {
    if (coordinates.length > 0) {
      const bounds = L.latLngBounds(coordinates);
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 16 });
    }
  }, [coordinates, map]);
  return null;
}

// Ola/Uber style autocomplete component
function AutocompleteInput({ 
  label, 
  value, 
  onChange, 
  onSelect, 
  placeholder 
}: { 
  label: string; 
  value: string; 
  onChange: (val: string) => void; 
  onSelect: (name: string, lat: number, lon: number) => void; 
  placeholder?: string;
}) {
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [isFocused, setIsFocused] = useState(false);

  useEffect(() => {
    if (!value || value.length < 3 || !isFocused) {
      setSuggestions([]);
      return;
    }
    const delay = setTimeout(async () => {
      try {
        const query = value.toLowerCase().includes('india') ? value : `${value}, India`;
        const res = await fetch(`https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&limit=5&countrycodes=in`);
        const data = await res.json();
        setSuggestions(data || []);
      } catch (e) {
        console.error("Autocomplete fetch error", e);
      }
    }, 500);
    return () => clearTimeout(delay);
  }, [value, isFocused]);

  return (
    <div className="space-y-2 relative">
      <span className="text-sm font-semibold text-slate-600">{label}</span>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setTimeout(() => setIsFocused(false), 200)}
        placeholder={placeholder}
        className="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 focus:border-slate-400 focus:outline-none"
      />
      {suggestions.length > 0 && isFocused && (
        <ul className="absolute top-full left-0 z-50 w-full bg-white border border-slate-200 rounded-2xl shadow-lg mt-1 max-h-60 overflow-y-auto">
          {suggestions.map((s, i) => (
            <li 
              key={i} 
              onClick={() => onSelect(s.display_name, parseFloat(s.lat), parseFloat(s.lon))}
              className="px-4 py-3 hover:bg-slate-50 cursor-pointer text-sm text-slate-700 border-b border-slate-100 last:border-0"
            >
              {s.display_name}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function App() {
  const [riskPoints, setRiskPoints] = useState<RiskPoint[]>([]);
  const [backendUrl, setBackendUrl] = useState<string>(DEFAULT_BACKEND_URL);
  const [backendStatus, setBackendStatus] = useState("Checking backend...");
  const [error, setError] = useState<string | null>(null);
  
  const [startPoint, setStartPoint] = useState("");
  const [endPoint, setEndPoint] = useState("");
  const [startCoords, setStartCoords] = useState<{lat: number, lon: number} | null>(null);
  const [endCoords, setEndCoords] = useState<{lat: number, lon: number} | null>(null);

  const [showReport, setShowReport] = useState(false);
  const [reportLat, setReportLat] = useState("");
  const [reportLng, setReportLng] = useState("");
  const [reportType, setReportType] = useState("");
  const [reportWeight, setReportWeight] = useState("");
  
  const [alternativeRoutes, setAlternativeRoutes] = useState<RouteOption[]>([]);
  const [activeRouteId, setActiveRouteId] = useState<string | null>(null);
  const [policeStations, setPoliceStations] = useState<PoliceStation[]>(FALLBACK_POLICE_STATIONS);
  const [isLoadingRoute, setIsLoadingRoute] = useState(false);

  useEffect(() => {
    const stored = getRouteData();
    if (stored) {
      setStartPoint(stored.startPoint);
      setEndPoint(stored.endPoint);
      setStartCoords(stored.startCoords);
      setEndCoords(stored.endCoords);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    async function checkBackend() {
      for (const url of BACKEND_URLS) {
        try {
          const response = await fetch(`${url}/risk-data`, { signal: controller.signal });
          if (!response.ok) throw new Error(`Backend returned ${response.status}`);
          const data = await response.json();
          if (Array.isArray(data?.riskData)) {
            setRiskPoints(data.riskData);
            setBackendUrl(url);
            setBackendStatus(`Backend connected (${url})`);
            return;
          }
          throw new Error("Unexpected backend response");
        } catch (err) {
          console.warn(`Failed to connect to ${url}`, err);
        }
      }
      setBackendStatus("Backend unavailable");
    }
    checkBackend();
    return () => controller.abort();
  }, []);

  async function fetchPoliceStations(lat: number, lon: number): Promise<PoliceStation[]> {
    const radius = 5000;
    const query = `[out:json];node["amenity"="police"](around:${radius},${lat},${lon});out;`;
    try {
      const res = await fetch("https://overpass-api.de/api/interpreter", { method: "POST", body: query });
      const data = await res.json();
      const stations: PoliceStation[] = data.elements.slice(0, 5).map((el: any) => {
        const dist = calculateDistance(lat, lon, el.lat, el.lon);
        return {
          name: el.tags?.name || "Police Station",
          latitude: el.lat,
          longitude: el.lon,
          phone: el.tags?.phone || "N/A",
          distance: formatDistance(dist),
          eta: estimateETA(dist, true),
        };
      });
      return stations.sort((a, b) => parseFloat(a.distance) - parseFloat(b.distance));
    } catch (e) {
      console.error("Overpass API error", e);
      return [];
    }
  }

  useEffect(() => {
    if (!startCoords || !endCoords) return;

    saveRouteData(startPoint, endPoint, startCoords, endCoords);

    const updateRoute = async () => {
      setIsLoadingRoute(true);
      try {
        const routeRes = await fetch(`https://router.project-osrm.org/route/v1/driving/${startCoords.lon},${startCoords.lat};${endCoords.lon},${endCoords.lat}?overview=full&geometries=geojson&alternatives=3`);
        const routeData = await routeRes.json();

        if (routeData.code === "Ok") {
          const scoredRoutes: RouteOption[] = await Promise.all(routeData.routes.map(async (route: any, index: number) => {
            const coordinates: RoutePoint[] = route.geometry.coordinates.map((c: any) => ({ latitude: c[1], longitude: c[0] }));
            const distanceKm = route.distance / 1000;
            const durationMin = route.duration / 60;
            
            let riskScore = 0;
            try {
              const riskRes = await fetch(`${backendUrl}/calculate-risk`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ routeCoordinates: coordinates })
              });
              if (riskRes.ok) {
                const payload = await riskRes.json();
                riskScore = payload.totalRiskScore;
              }
            } catch (e) { console.error("Risk calc error", e); }

            let riskColor = "#22C55E";
            let riskLabel = "Low Risk";
            if (riskScore > 5) {
               riskColor = "#EF4444";
               riskLabel = "High Risk";
            } else if (riskScore > 2) {
               riskColor = "#F97316";
               riskLabel = "Medium Risk";
            }

            return {
               id: `route-${index}`,
               label: `Alternative ${index + 1}`,
               from: startPoint,
               to: endPoint,
               distance: formatDistance(distanceKm),
               duration: `${Math.round(durationMin)} min`,
               riskLabel,
               riskColor,
               riskScore,
               isSafest: false,
               via: route.legs[0]?.summary || `Route ${index + 1}`,
               coordinates
            };
          }));

          scoredRoutes.sort((a, b) => a.riskScore - b.riskScore);
          
          if (scoredRoutes.length > 0) {
            scoredRoutes[0].isSafest = true;
            scoredRoutes[0].label = "Safest Route";
            setActiveRouteId(scoredRoutes[0].id);
          }

          setAlternativeRoutes(scoredRoutes);
          setIsLoadingRoute(false);

          fetchPoliceStations(endCoords.lat, endCoords.lon).then(stations => {
            if (stations.length > 0) setPoliceStations(stations);
            else setPoliceStations(FALLBACK_POLICE_STATIONS);
          });
        }
      } catch (e) {
        console.error("OSRM Routing error", e);
      }
      setIsLoadingRoute(false);
    };

    updateRoute();
  }, [startCoords, endCoords, backendUrl]);

  async function handleReportRisk(event: FormEvent) {
    event.preventDefault();
    setError(null);
    try {
      const response = await fetch(`${backendUrl}/add-risk`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          latitude: parseFloat(reportLat),
          longitude: parseFloat(reportLng),
          type: reportType,
          weight: parseFloat(reportWeight),
        }),
      });

      if (!response.ok) throw new Error(`Failed to report risk: ${response.status}`);
      const riskResponse = await fetch(`${backendUrl}/risk-data`);
      if (riskResponse.ok) {
        const data = await riskResponse.json();
        if (Array.isArray(data?.riskData)) setRiskPoints(data.riskData);
      }
      setShowReport(false);
      setReportLat("");
      setReportLng("");
      setReportType("");
      setReportWeight("");
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }

  async function handleUseMyLocation() {
    const coords = await getCurrentLocation();
    if (coords) {
      setReportLat(coords.latitude.toString());
      setReportLng(coords.longitude.toString());
    }
  }

  async function handleSetCurrentLocationAsStart() {
    const coords = await getCurrentLocation();
    if (coords) {
      setStartCoords({ lat: coords.latitude, lon: coords.longitude });
      setStartPoint("My Current Location");
    }
  }

  const activeRoute = alternativeRoutes.find(r => r.id === activeRouteId) || alternativeRoutes[0];
  const allCoordinates = alternativeRoutes.flatMap(r => r.coordinates);
  const boundsPolyline: [number, number][] = allCoordinates.length > 0 
    ? allCoordinates.map(c => [c.latitude, c.longitude])
    : [];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div>
            <p className="text-xl font-semibold">SafeWalk</p>
            <p className="text-sm text-slate-500">Campus safety route planner</p>
          </div>
          <nav className="flex flex-wrap gap-3 text-sm text-slate-600">
            <a href="#map" className="hover:text-slate-900">Map</a>
            <a href="#route" className="hover:text-slate-900">Route</a>
            <a href="#backend" className="hover:text-slate-900">Status</a>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-10 space-y-10">
        <section className="rounded-[32px] bg-slate-900 px-8 py-12 shadow-2xl text-white">
          <div className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr] items-center">
            <div>
              <p className="mb-4 text-sm uppercase tracking-[0.24em] text-slate-400">Safe route</p>
              <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">Live Multi-Route Safety Visualizer</h1>
              <p className="mt-4 max-w-2xl text-base leading-7 text-slate-300">
                Search and select locations dynamically. SafeWalk computes multiple alternative paths and color-codes them by risk score.
              </p>
            </div>
            {activeRoute && (
              <div className="space-y-4 rounded-3xl bg-slate-800/80 p-6 ring-1 ring-white/10">
                <div className="rounded-3xl bg-slate-950/80 p-4">
                  <p className="text-sm text-slate-400">Selected Route</p>
                  <p className="mt-2 text-xl font-semibold" style={{ color: activeRoute.riskColor }}>{activeRoute.label}</p>
                  <p className="text-sm text-slate-400">via {activeRoute.via}</p>
                </div>
                <div className="grid grid-cols-2 gap-3 text-center text-sm text-slate-300">
                  <div className="rounded-3xl bg-slate-800 p-4">
                    <p className="text-slate-400">Distance</p>
                    <p className="mt-2 text-lg font-semibold">{activeRoute.distance}</p>
                  </div>
                  <div className="rounded-3xl bg-slate-800 p-4">
                    <p className="text-slate-400">Duration</p>
                    <p className="mt-2 text-lg font-semibold">{activeRoute.duration}</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        <section id="status" className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="space-y-6">
            <div className="rounded-3xl bg-white p-6 shadow-sm border border-slate-200" id="route">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm text-slate-500 uppercase tracking-[0.18em]">Directions</p>
                  <h2 className="mt-2 text-2xl font-semibold text-slate-900">Where to?</h2>
                </div>
              </div>

              <div className="mt-6 space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="relative">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-semibold text-slate-600">Starting point</span>
                      <button 
                        onClick={handleSetCurrentLocationAsStart}
                        className="text-xs font-semibold text-blue-600 hover:text-blue-800 bg-blue-50 px-2 py-1 rounded-full"
                      >
                        📍 Use My Location
                      </button>
                    </div>
                    <AutocompleteInput 
                      label=""
                      value={startPoint} 
                      onChange={(val) => { setStartPoint(val); setStartCoords(null); }} 
                      onSelect={(name, lat, lon) => { setStartPoint(name); setStartCoords({lat, lon}); }}
                      placeholder="Search starting location..."
                    />
                  </div>
                  <div className="relative mt-7 sm:mt-0">
                    <AutocompleteInput 
                      label="End point"
                      value={endPoint} 
                      onChange={(val) => { setEndPoint(val); setEndCoords(null); }} 
                      onSelect={(name, lat, lon) => { setEndPoint(name); setEndCoords({lat, lon}); }}
                      placeholder="Search destination..."
                    />
                  </div>
                </div>
              </div>

              <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
                <button
                  type="button"
                  onClick={() => setShowReport(!showReport)}
                  className="inline-flex items-center justify-center rounded-3xl bg-slate-900 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800"
                >
                  {showReport ? "Cancel Report" : "Report Risk"}
                </button>
                <p className="text-sm text-slate-500">
                  {isLoadingRoute ? "Calculating routes..." : (!startCoords || !endCoords) ? "Select locations from the dropdown to calculate routes." : "Showing best alternative routes."}
                </p>
              </div>

              {showReport && (
                <form onSubmit={handleReportRisk} className="mt-6 space-y-4 rounded-3xl bg-slate-50 p-6 border border-slate-200">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-semibold text-slate-900">Report New Risk Point</h3>
                    <button
                      type="button"
                      onClick={handleUseMyLocation}
                      className="rounded-full bg-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-300"
                    >
                      Use My Current Location
                    </button>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="space-y-2">
                      <span className="text-sm font-semibold text-slate-600">Latitude</span>
                      <input
                        type="number"
                        step="any"
                        value={reportLat}
                        onChange={(e) => setReportLat(e.target.value)}
                        required
                        className="w-full rounded-3xl border border-slate-200 bg-white px-4 py-3 text-slate-900 focus:border-slate-400 focus:outline-none"
                      />
                    </label>
                    <label className="space-y-2">
                      <span className="text-sm font-semibold text-slate-600">Longitude</span>
                      <input
                        type="number"
                        step="any"
                        value={reportLng}
                        onChange={(e) => setReportLng(e.target.value)}
                        required
                        className="w-full rounded-3xl border border-slate-200 bg-white px-4 py-3 text-slate-900 focus:border-slate-400 focus:outline-none"
                      />
                    </label>
                    <label className="space-y-2">
                      <span className="text-sm font-semibold text-slate-600">Type (crime, accident, dark area)</span>
                      <input
                        type="text"
                        value={reportType}
                        onChange={(e) => setReportType(e.target.value)}
                        required
                        className="w-full rounded-3xl border border-slate-200 bg-white px-4 py-3 text-slate-900 focus:border-slate-400 focus:outline-none"
                      />
                    </label>
                    <label className="space-y-2">
                      <span className="text-sm font-semibold text-slate-600">Weight (1-10)</span>
                      <input
                        type="number"
                        step="any"
                        value={reportWeight}
                        onChange={(e) => setReportWeight(e.target.value)}
                        required
                        className="w-full rounded-3xl border border-slate-200 bg-white px-4 py-3 text-slate-900 focus:border-slate-400 focus:outline-none"
                      />
                    </label>
                  </div>
                  {error && <p className="text-sm text-red-500">{error}</p>}
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center rounded-3xl bg-slate-900 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800"
                  >
                    Submit Report
                  </button>
                </form>
              )}
            </div>
            
            <div className="rounded-3xl bg-white p-6 shadow-sm border border-slate-200">
              <p className="text-sm text-slate-500 uppercase tracking-[0.18em]">Alternative Routes</p>
              <div className="mt-4 space-y-3">
                {alternativeRoutes.length === 0 && <p className="text-sm text-slate-500">No routes loaded yet.</p>}
                {alternativeRoutes.map((route) => (
                  <button
                    key={route.id}
                    onClick={() => setActiveRouteId(route.id)}
                    className={`w-full text-left rounded-3xl border p-4 transition ${
                      activeRouteId === route.id ? "border-slate-900 ring-1 ring-slate-900 bg-slate-50" : "border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-semibold text-slate-900">{route.label}</p>
                          {route.isSafest && (
                            <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-semibold text-green-700">Safest</span>
                          )}
                        </div>
                        <p className="mt-1 text-sm text-slate-500">Score: {route.riskScore} • {route.distance} • {route.duration}</p>
                      </div>
                      <span className="rounded-full px-3 py-1 text-sm font-semibold" style={{ background: `${route.riskColor}20`, color: route.riskColor }}>
                        {route.riskLabel}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <div className="rounded-3xl bg-white p-6 shadow-sm border border-slate-200">
              <p className="text-sm text-slate-500 uppercase tracking-[0.18em]">Nearest police</p>
              <div className="mt-4 space-y-3">
                {policeStations.map((station, i) => (
                  <div key={i} className="rounded-3xl border border-slate-200 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold text-slate-900">{station.name}</p>
                        <p className="mt-1 text-sm text-slate-500">{station.distance} • ETA {station.eta}</p>
                      </div>
                      <a href={`tel:${station.phone}`} className="rounded-full bg-slate-100 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-200 whitespace-nowrap">
                        Call
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section id="map" className="rounded-3xl bg-white shadow-sm border border-slate-200 overflow-hidden">
          <div className="relative h-[600px] bg-slate-100">
            {boundsPolyline.length > 0 ? (
              <MapContainer 
                center={boundsPolyline[0]} 
                zoom={13} 
                className="h-full w-full z-0"
              >
                <TileLayer
                  attribution='&copy; Google Maps'
                  url="https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}"
                />
                
                {/* Draw alternative routes first, so active route is drawn on top */}
                {alternativeRoutes.map(route => {
                  const isActive = activeRouteId === route.id;
                  const opacity = isActive ? 1 : 0.4;
                  const weight = isActive ? 7 : 5;
                  const positions: [number, number][] = route.coordinates.map(c => [c.latitude, c.longitude]);
                  return (
                    <Polyline 
                      key={route.id} 
                      positions={positions} 
                      color={route.riskColor} 
                      weight={weight} 
                      opacity={opacity}
                    >
                      <Tooltip sticky>{route.label} (Score: {route.riskScore})</Tooltip>
                    </Polyline>
                  );
                })}
                
                {/* Start Marker */}
                {startCoords && (
                  <Marker position={[startCoords.lat, startCoords.lon]}>
                    <Popup>Start: {startPoint}</Popup>
                  </Marker>
                )}
                
                {/* End Marker */}
                {endCoords && (
                  <Marker position={[endCoords.lat, endCoords.lon]}>
                    <Popup>Destination: {endPoint}</Popup>
                  </Marker>
                )}

                {/* Risk Points Markers */}
                {riskPoints.map(rp => (
                  <Marker key={rp.id} position={[rp.latitude, rp.longitude]}>
                    <Popup>
                      <b>{rp.type.toUpperCase()}</b><br/>
                      Weight: {rp.weight}
                    </Popup>
                  </Marker>
                ))}

                {/* Police Stations Markers */}
                {policeStations.map((ps, i) => ps.latitude && ps.longitude && (
                  <Marker key={`ps-${i}`} position={[ps.latitude, ps.longitude]}>
                    <Popup>
                      <b>🚓 {ps.name}</b><br/>
                      {ps.phone}
                    </Popup>
                  </Marker>
                ))}

                <MapUpdater coordinates={boundsPolyline} />
              </MapContainer>
            ) : (
              <div className="absolute inset-0 flex items-center justify-center text-slate-500">
                {isLoadingRoute ? "Loading route map..." : "Enter locations from the dropdown to view map"}
              </div>
            )}
          </div>
          <div className="border-t border-slate-200 bg-slate-50 px-6 py-4 text-sm text-slate-600">
            Interactive live map showing multiple alternative routes color-coded by dynamic risk score.
          </div>
        </section>
      </main>
    </div>
  );
}

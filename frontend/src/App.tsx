import { useEffect, useState, type FormEvent } from "react";

const BACKEND_URLS = [
  import.meta.env.VITE_BACKEND_URL,
  "http://localhost:5000",
  "http://localhost:5001",
  "http://localhost:5002",
  "http://localhost:5003",
  "http://localhost:5004",
].filter(Boolean) as string[];

const DEFAULT_BACKEND_URL = BACKEND_URLS[0];

type RouteType = "fastest" | "safest";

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
  label: string;
  from: string;
  to: string;
  distance: string;
  duration: string;
  riskLabel: string;
  riskColor: string;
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
  timestamp: number;
}

// Default routes (fallback) - KIIT University to ITER (roughly 12 km)
const DEFAULT_ROUTES: Record<RouteType, RouteOption> = {
  fastest: {
    label: "Fastest",
    from: "KIIT University",
    to: "ITER, Bhubaneswar",
    distance: "12 km",
    duration: "15 min",
    riskLabel: "Moderate Risk",
    riskColor: "#F97316",
    via: "Jayadev Vihar → Infocity",
    coordinates: [
      { latitude: 20.3533, longitude: 85.8211 }, // KIIT University
      { latitude: 20.3450, longitude: 85.8350 },
      { latitude: 20.3300, longitude: 85.8500 },
      { latitude: 20.3000, longitude: 85.8650 },
      { latitude: 20.2650, longitude: 85.8800 },
      { latitude: 20.1533, longitude: 85.9211 }, // ITER
    ],
  },
  safest: {
    label: "Safest",
    from: "KIIT University",
    to: "ITER, Bhubaneswar",
    distance: "13.5 km",
    duration: "27 min",
    riskLabel: "Low Risk",
    riskColor: "#22C55E",
    via: "Campus Road → Patia → Chandaka",
    coordinates: [
      { latitude: 20.3533, longitude: 85.8211 }, // KIIT University
      { latitude: 20.3600, longitude: 85.8100 },
      { latitude: 20.3550, longitude: 85.7900 },
      { latitude: 20.3200, longitude: 85.7800 },
      { latitude: 20.2800, longitude: 85.8000 },
      { latitude: 20.2000, longitude: 85.8500 },
      { latitude: 20.1533, longitude: 85.9211 }, // ITER
    ],
  },
};

const FALLBACK_POLICE_STATIONS: PoliceStation[] = [
  { name: "Bhubaneswar Town Police Station", distance: "0.9 km", eta: "4 min", phone: "0674-2394321", latitude: 20.2667, longitude: 85.8345 },
  { name: "Infocity Police Outpost", distance: "1.5 km", eta: "6 min", phone: "0674-2300100", latitude: 20.2545, longitude: 85.8512 },
  { name: "KIIT Area Police", distance: "1.8 km", eta: "7 min", phone: "0674-2742000", latitude: 20.2543, longitude: 85.8167 },
];

// LocalStorage utility functions with 1-hour expiry
const STORAGE_KEY = "safewalk_route_data";
const EXPIRY_TIME = 60 * 60 * 1000; // 1 hour in milliseconds

function saveRouteData(startPoint: string, endPoint: string) {
  const data: StoredData = {
    startPoint,
    endPoint,
    timestamp: Date.now(),
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function getRouteData() {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (!stored) return null;

  try {
    const data: StoredData = JSON.parse(stored);
    const isExpired = Date.now() - data.timestamp > EXPIRY_TIME;
    if (isExpired) {
      localStorage.removeItem(STORAGE_KEY);
      return null;
    }
    return data;
  } catch {
    localStorage.removeItem(STORAGE_KEY);
    return null;
  }
}

// Calculate distance between two coordinates (Haversine formula)
function calculateDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371; // Earth's radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// Format distance in km
function formatDistance(km: number): string {
  if (km < 1) {
    return `${Math.round(km * 1000)} m`;
  }
  return `${km.toFixed(1)} km`;
}

// Estimate ETA (rough estimate: ~30 km/h for safest, ~50 km/h for fastest)
function estimateETA(km: number, isFastest: boolean): string {
  const speed = isFastest ? 50 : 30; // km/h
  const minutes = Math.round((km / speed) * 60);
  if (minutes < 1) return "<1 min";
  return `${minutes} min`;
}

// Get current GPS location
async function getCurrentLocation(): Promise<{ latitude: number; longitude: number } | null> {
  return new Promise((resolve) => {
    if (!navigator.geolocation) {
      alert("GPS not available on this device");
      resolve(null);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
      },
      (error) => {
        console.error("Geolocation error:", error);
        alert("Could not get location: " + error.message);
        resolve(null);
      }
    );
  });
}

function formatRiskScore(score: number | null) {
  if (score === null) return "Not checked";
  if (score <= 2) return "Low";
  if (score <= 5) return "Medium";
  return "High";
}

function App() {
  const [activeRoute, setActiveRoute] = useState<RouteType>("safest");
  const [riskPoints, setRiskPoints] = useState<RiskPoint[]>([]);
  const [backendUrl, setBackendUrl] = useState<string>(DEFAULT_BACKEND_URL);
  const [backendStatus, setBackendStatus] = useState("Checking backend...");
  const [riskResult, setRiskResult] = useState<{
    totalRiskScore: number;
    matchedRisks: Array<{ id: string; type: string; weight: number }>;
    routeLength: number;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isChecking, setIsChecking] = useState(false);
  const [startPoint, setStartPoint] = useState("");
  const [endPoint, setEndPoint] = useState("");
  const [showReport, setShowReport] = useState(false);
  const [reportLat, setReportLat] = useState("");
  const [reportLng, setReportLng] = useState("");
  const [reportType, setReportType] = useState("");
  const [reportWeight, setReportWeight] = useState("");
  const [gpsLoading, setGpsLoading] = useState(false);
  const [currentRoute, setCurrentRoute] = useState<RouteOption>(DEFAULT_ROUTES[activeRoute]);
  const [policeStations, setPoliceStations] = useState<PoliceStation[]>(FALLBACK_POLICE_STATIONS);
  const [isLoadingRoute, setIsLoadingRoute] = useState(false);

  // Initialize from localStorage on mount
  useEffect(() => {
    const stored = getRouteData();
    if (stored) {
      setStartPoint(stored.startPoint);
      setEndPoint(stored.endPoint);
    } else {
      setStartPoint(DEFAULT_ROUTES[activeRoute].from);
      setEndPoint(DEFAULT_ROUTES[activeRoute].to);
    }
  }, []);

  // Check backend connection
  useEffect(() => {
    const controller = new AbortController();

    async function checkBackend() {
      for (const url of BACKEND_URLS) {
        try {
          const response = await fetch(`${url}/risk-data`, {
            signal: controller.signal,
          });

          if (!response.ok) {
            throw new Error(`Backend returned ${response.status}`);
          }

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

  // Update route data and police stations when activeRoute or endpoints change
  useEffect(() => {
    if (!startPoint || !endPoint) return;

    setIsLoadingRoute(true);
    
    // Save to localStorage
    saveRouteData(startPoint, endPoint);

    // Simulate route calculation (in production, call Google Maps API)
    const distance = calculateDistance(
      DEFAULT_ROUTES[activeRoute].coordinates[0].latitude,
      DEFAULT_ROUTES[activeRoute].coordinates[0].longitude,
      DEFAULT_ROUTES[activeRoute].coordinates[DEFAULT_ROUTES[activeRoute].coordinates.length - 1].latitude,
      DEFAULT_ROUTES[activeRoute].coordinates[DEFAULT_ROUTES[activeRoute].coordinates.length - 1].longitude
    );

    const eta = estimateETA(distance, activeRoute === "fastest");
    
    const updatedRoute: RouteOption = {
      ...DEFAULT_ROUTES[activeRoute],
      from: startPoint,
      to: endPoint,
      distance: formatDistance(distance),
      duration: eta,
    };

    setCurrentRoute(updatedRoute);

    // Calculate distances to police stations from route endpoint
    const routeEndLat = DEFAULT_ROUTES[activeRoute].coordinates[DEFAULT_ROUTES[activeRoute].coordinates.length - 1].latitude;
    const routeEndLng = DEFAULT_ROUTES[activeRoute].coordinates[DEFAULT_ROUTES[activeRoute].coordinates.length - 1].longitude;

    const updatedStations = FALLBACK_POLICE_STATIONS.map((station) => {
      if (!station.latitude || !station.longitude) return station;
      
      const dist = calculateDistance(routeEndLat, routeEndLng, station.latitude, station.longitude);
      const eta_minutes = estimateETA(dist, activeRoute === "fastest");
      
      return {
        ...station,
        distance: formatDistance(dist),
        eta: eta_minutes,
      };
    });

    setPoliceStations(updatedStations);
    setIsLoadingRoute(false);
  }, [activeRoute, startPoint, endPoint]);

  // Fetch risk points periodically and run risk checks
  useEffect(() => {
    if (riskPoints.length > 0) {
      handleCheckRisk();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeRoute, riskPoints.length]);

  async function handleCheckRisk() {
    setError(null);
    setIsChecking(true);

    try {
      const response = await fetch(`${backendUrl}/calculate-risk`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ routeCoordinates: currentRoute.coordinates }),
      });
      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload?.error || "Calculation failed");
      }

      setRiskResult({
        totalRiskScore: payload.totalRiskScore,
        matchedRisks: Array.isArray(payload.matchedRisks) ? payload.matchedRisks : [],
        routeLength: payload.routeLength ?? currentRoute.coordinates.length,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setRiskResult(null);
    } finally {
      setIsChecking(false);
    }
  }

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

      if (!response.ok) {
        throw new Error(`Failed to report risk: ${response.status}`);
      }

      const riskResponse = await fetch(`${backendUrl}/risk-data`);
      if (riskResponse.ok) {
        const data = await riskResponse.json();
        if (Array.isArray(data?.riskData)) {
          setRiskPoints(data.riskData);
        }
      }

      setShowReport(false);
      setReportLat("");
      setReportLng("");
      setReportType("");
      setReportWeight("");
      setReportType("");
      setReportWeight("");
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }

  const route = DEFAULT_ROUTES[activeRoute];

  const getMapEmbedUrl = () => {
    const origin = encodeURIComponent(startPoint || route.from);
    const destination = encodeURIComponent(endPoint || route.to);
    const travelmode = activeRoute === "fastest" ? "driving" : "walking";
    const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || "YOUR_GOOGLE_MAPS_EMBED_API_KEY";
    return `https://www.google.com/maps/embed/v1/directions?key=${apiKey}&origin=${origin}&destination=${destination}&mode=${travelmode}`;
  };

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
              <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">Google Maps style route view for SafeWalk</h1>
              <p className="mt-4 max-w-2xl text-base leading-7 text-slate-300">
                A clean campus map UI that shows route safety, backend connectivity, and risk points. This project does not need login/signup for core path-safety features.
              </p>
            </div>
            <div className="space-y-4 rounded-3xl bg-slate-800/80 p-6 ring-1 ring-white/10">
              <div className="rounded-3xl bg-slate-950/80 p-4">
                <p className="text-sm text-slate-400">Current route</p>
                <p className="mt-2 text-xl font-semibold">{activeRoute === "fastest" ? "Fastest" : "Safest"}</p>
                <p className="text-sm text-slate-400">{currentRoute.via}</p>
              </div>
              <div className="grid grid-cols-2 gap-3 text-center text-sm text-slate-300">
                <div className="rounded-3xl bg-slate-800 p-4">
                  <p className="text-slate-400">Distance</p>
                  <p className="mt-2 text-lg font-semibold">{isLoadingRoute ? "..." : currentRoute.distance}</p>
                </div>
                <div className="rounded-3xl bg-slate-800 p-4">
                  <p className="text-slate-400">Duration</p>
                  <p className="mt-2 text-lg font-semibold">{isLoadingRoute ? "..." : currentRoute.duration}</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="status" className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="space-y-6">
            <div className="rounded-3xl bg-white p-6 shadow-sm border border-slate-200">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm text-slate-500 uppercase tracking-[0.18em]">Backend connection</p>
                  <p className="mt-2 text-lg font-semibold text-slate-900">{backendStatus}</p>
                </div>
                <div className="rounded-2xl bg-slate-100 px-3 py-2 text-sm text-slate-700">{riskPoints.length} risk points</div>
              </div>
              <p className="mt-4 text-sm leading-6 text-slate-600">
                The frontend fetches risk data from <span className="font-medium">{backendUrl}/risk-data</span> and submits route scoring requests to the backend.
              </p>
            </div>

            <div className="rounded-3xl bg-white p-6 shadow-sm border border-slate-200" id="route">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm text-slate-500 uppercase tracking-[0.18em]">Route selector</p>
                  <h2 className="mt-2 text-2xl font-semibold text-slate-900">Choose your route</h2>
                </div>
                <div className="flex gap-2 rounded-full bg-slate-100 p-1">
                  {(["fastest", "safest"] as RouteType[]).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setActiveRoute(mode)}
                      className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                        activeRoute === mode
                          ? "bg-slate-900 text-white"
                          : "text-slate-600 hover:bg-slate-200"
                      }`}
                    >
                      {mode === "fastest" ? "Fastest" : "Safest"}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-6 space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="space-y-2">
                    <span className="text-sm font-semibold text-slate-600">Starting point</span>
                    <input
                      type="text"
                      value={startPoint}
                      onChange={(event) => setStartPoint(event.target.value)}
                      className="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 focus:border-slate-400 focus:outline-none"
                    />
                  </label>
                  <label className="space-y-2">
                    <span className="text-sm font-semibold text-slate-600">End point</span>
                    <input
                      type="text"
                      value={endPoint}
                      onChange={(event) => setEndPoint(event.target.value)}
                      className="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 focus:border-slate-400 focus:outline-none"
                    />
                  </label>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="rounded-3xl bg-slate-50 p-4">
                    <p className="text-sm text-slate-500">Calculated risk</p>
                    <p className="mt-3 text-3xl font-semibold text-slate-900">{formatRiskScore(riskResult?.totalRiskScore ?? null)}</p>
                    <p className="mt-2 text-sm text-slate-600">Score: {riskResult?.totalRiskScore ?? "�"}</p>
                  </div>
                  <div className="rounded-3xl bg-slate-50 p-4">
                    <p className="text-sm text-slate-500">Matched risk points</p>
                    <p className="mt-3 text-3xl font-semibold text-slate-900">{riskResult?.matchedRisks.length ?? 0}</p>
                    <p className="mt-2 text-sm text-slate-600">Route points: {riskResult?.routeLength ?? currentRoute.coordinates.length}</p>
                  </div>
                </div>
              </div>

              <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
                <button
                  type="button"
                  onClick={handleCheckRisk}
                  disabled={isChecking}
                  className="inline-flex items-center justify-center rounded-3xl bg-slate-900 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isChecking ? "Checking..." : "Refresh risk"}
                </button>
                <button
                  type="button"
                  onClick={() => setShowReport(!showReport)}
                  className="inline-flex items-center justify-center rounded-3xl bg-slate-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-500"
                >
                  {showReport ? "Cancel Report" : "Report Risk"}
                </button>
                <p className="text-sm text-slate-500">
                  {error ? `Error: ${error}` : "Risk checks use backend route scoring."}
                </p>
              </div>

              {showReport && (
                <form onSubmit={handleReportRisk} className="mt-6 space-y-4 rounded-3xl bg-slate-50 p-6">
                  <h3 className="text-lg font-semibold text-slate-900">Report New Risk Point</h3>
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
                      <span className="text-sm font-semibold text-slate-600">Type</span>
                      <input
                        type="text"
                        value={reportType}
                        onChange={(e) => setReportType(e.target.value)}
                        required
                        className="w-full rounded-3xl border border-slate-200 bg-white px-4 py-3 text-slate-900 focus:border-slate-400 focus:outline-none"
                      />
                    </label>
                    <label className="space-y-2">
                      <span className="text-sm font-semibold text-slate-600">Weight</span>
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
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center rounded-3xl bg-slate-900 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800"
                  >
                    Submit Report
                  </button>
                </form>
              )}
            </div>
          </div>

          <div className="space-y-6">
            <div className="rounded-3xl bg-white p-6 shadow-sm border border-slate-200">
              <p className="text-sm text-slate-500 uppercase tracking-[0.18em]">Route details</p>
              <div className="mt-5 space-y-4">
                <div className="rounded-3xl bg-slate-50 p-4">
                  <p className="text-sm text-slate-500">Via</p>
                  <p className="mt-2 text-base font-semibold text-slate-900">{currentRoute.via}</p>
                </div>
                <div className="rounded-3xl bg-slate-50 p-4">
                  <p className="text-sm text-slate-500">Safety label</p>
                  <span className="mt-2 inline-flex rounded-full px-3 py-1 text-sm font-semibold" style={{ background: `${currentRoute.riskColor}20`, color: currentRoute.riskColor }}>
                    {currentRoute.riskLabel}
                  </span>
                </div>
              </div>
            </div>

            <div className="rounded-3xl bg-white p-6 shadow-sm border border-slate-200">
              <p className="text-sm text-slate-500 uppercase tracking-[0.18em]">Nearest police</p>
              <div className="mt-4 space-y-3">
                {policeStations.map((station) => (
                  <div key={station.name} className="rounded-3xl border border-slate-200 p-4">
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
          <div className="relative h-[420px]">
            <iframe
              title="SafeWalk route map"
              src={getMapEmbedUrl()}
              className="absolute inset-0 h-full w-full border-0"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
            <div className="absolute inset-0 rounded-[32px] border border-white/10 bg-black/10" />
            <div className="absolute left-6 top-6 rounded-3xl bg-white/90 p-4 text-sm shadow-lg">
              <p className="uppercase tracking-[0.24em] text-slate-500">Live map</p>
              <p className="mt-1 font-semibold text-slate-900">{startPoint} → {endPoint}</p>
              <p className="text-slate-600">{currentRoute.distance} • {currentRoute.duration}</p>
            </div>
          </div>
          <div className="border-t border-slate-200 bg-slate-50 px-6 py-4 text-sm text-slate-600">
            Interactive map view showing the selected route. If the embedded map does not load, try opening the app in a browser with internet access.
          </div>
        </section>

        <section className="rounded-3xl bg-white border border-slate-200 p-6 shadow-sm">
          <h2 className="text-xl font-semibold text-slate-900">Do you need login/signup?</h2>
          <p className="mt-4 text-sm leading-7 text-slate-600">
            No. This project is a route safety tool, and the core features do not require authentication. Keep the app simple unless you want to add saved favorites, personal emergency contacts, or user-specific SOS history.
          </p>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div className="rounded-3xl bg-slate-50 p-5">
              <p className="text-sm font-semibold text-slate-900">What you already have</p>
              <ul className="mt-3 space-y-2 text-sm text-slate-600">
                <li>Route risk calculation</li>
                <li>Live risk points from backend</li>
                <li>Nearest police fallback display</li>
                <li>Simple map-style interface</li>
              </ul>
            </div>
            <div className="rounded-3xl bg-slate-50 p-5">
              <p className="text-sm font-semibold text-slate-900">When auth is useful</p>
              <ul className="mt-3 space-y-2 text-sm text-slate-600">
                <li>Save preferred routes</li>
                <li>Store personal SOS contacts</li>
                <li>Secure user profile and history</li>
              </ul>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

export default App;

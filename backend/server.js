import dotenv from "dotenv";
import express from "express";
import cors from "cors";
import riskRoutes from "./routes/riskRoutes.js";
import policeRoutes from "./routes/policeRoutes.js";
import { logInfo, logError } from "./utils/logger.js";

dotenv.config();

const app = express();
const INITIAL_PORT = Number(process.env.PORT) || 5000;
let currentPort = INITIAL_PORT;

app.use(cors({
  origin: ["http://localhost:3000", "http://127.0.0.1:3000", "http://localhost:5173", "http://127.0.0.1:5173"],
  methods: ["GET", "POST", "OPTIONS"],
  allowedHeaders: ["Content-Type"]
}));
app.use(express.json());

app.use(riskRoutes);
app.use(policeRoutes);

app.get("/", (req, res) => {
  res.json({
    message: "SafeWalk backend is running. Use /risk-data, /add-risk, /calculate-risk, /nearest-police",
    status: "ok"
  });
});

app.use((err, req, res, next) => {
  logError("Unhandled error", err);
  res.status(500).json({ error: "Internal server error" });
});

function startServer(port) {
  const server = app.listen(port, () => {
    logInfo("Server started", { port });
    if (port !== INITIAL_PORT) {
      logInfo("Using fallback port", { fallbackPort: port });
    }
  });

  server.on("error", (error) => {
    if (error.code === "EADDRINUSE") {
      const nextPort = port + 1;
      logError(`Port ${port} is already in use. Trying port ${nextPort}.`, error);
      currentPort = nextPort;
      startServer(nextPort);
      return;
    }

    logError("Server failed to start", error);
    process.exit(1);
  });
}

startServer(currentPort);

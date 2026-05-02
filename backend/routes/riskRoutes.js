import express from "express";
import { getRiskData, addRisk, calculateRisk } from "../controllers/riskController.js";

const router = express.Router();

router.get("/risk-data", getRiskData);
router.post("/add-risk", addRisk);
router.post("/calculate-risk", calculateRisk);

export default router;

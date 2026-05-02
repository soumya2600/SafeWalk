import express from "express";
import { getNearestPolice } from "../controllers/policeController.js";

const router = express.Router();

router.get("/nearest-police", getNearestPolice);

export default router;

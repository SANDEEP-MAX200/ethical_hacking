import express from "express";
import { bulkScanController } from "../controller/BulkScanController.js";

const router = express.Router();

router.post("/bulk-scan", bulkScanController);

export default router;
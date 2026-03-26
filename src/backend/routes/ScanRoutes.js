import express from "express";
import { scanUrlController} from "../controller/ScanController.js";


const router = express.Router();

router.post("/",scanUrlController);

export default router;
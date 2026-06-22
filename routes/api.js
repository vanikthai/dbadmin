import express from "express";
import { verifyProgram } from "../core/middleware/verifyProgram.js";

const router = express.Router();

router.get(
  "/data",
  verifyProgram,
  async (req, res) => {

    res.json({
      success: true,
      program: req.program.program_code,
      message: "Access granted"
    });

  }
);

export default router;
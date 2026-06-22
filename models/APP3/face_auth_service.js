/**
 * ============================================================
 * 📄 File: models/APP3/face_auth_service.js
 * ============================================================
 *
 * Function Index
 *
 * 1. cosineSimilarity()
 * 2. verifyFace()
 *
 * Face Recognition Mode
 * - รับ current_embedding
 * - ค้นหาทุกใบหน้า
 * - หา similarity สูงสุด
 * - คืน user ที่ตรงที่สุด
 *
 * ============================================================
 */

import UserFaceEmbeddings from "./user_face_embeddings.js";
import FaceLoginLogs from "./face_login_logs.js";
import Users from "./users.js";

class FaceAuthService {
  // ==========================================================
  // 1. Cosine Similarity
  // ==========================================================

  cosineSimilarity(vecA, vecB) {
    if (!Array.isArray(vecA) || !Array.isArray(vecB)) {
      throw new Error("Invalid embedding");
    }

    if (vecA.length !== vecB.length) {
      throw new Error("Embedding dimensions mismatch");
    }

    let dot = 0;
    let normA = 0;
    let normB = 0;

    for (let i = 0; i < vecA.length; i++) {
      dot += vecA[i] * vecB[i];
      normA += vecA[i] * vecA[i];
      normB += vecB[i] * vecB[i];
    }

    return dot / (Math.sqrt(normA) * Math.sqrt(normB));
  }
  // ==========================================================
  // 2. Face Recognition
  // ==========================================================
  async verifyFace(
    database,
    { current_embedding, ip_address = null, user_agent = null, threshold = 0.55 },
    program = null,
  ) {
    console.log("=================================");
    console.log("🚀 FACE RECOGNITION START");
    console.log("=================================");

    const programCode = program?.program_code;

    if (!programCode) {
      throw new Error("Program code is required");
    }

    if (!Array.isArray(current_embedding)) {
      throw new Error("current_embedding must be an array");
    }

    if (current_embedding.length === 0) {
      throw new Error("current_embedding is empty");
    }

    const rows = await UserFaceEmbeddings.getAll(database, program);

    console.log("PROGRAM =", programCode);
    console.log("TOTAL EMBEDDINGS =", rows.length);

    if (!rows.length) {
      return {
        success: false,
        message: "No registered faces",
        user: null,
      };
    }

    let bestMatch = null;
    let bestDistance = Number.POSITIVE_INFINITY;

    for (const row of rows) {
      try {
        // 🔒 ป้องกันข้อมูลข้ามโปรแกรม
        if (row.program_code !== programCode) {
          console.warn(`[FACE] SKIP user=${row.user_id} program=${row.program_code} expected=${programCode}`);

          continue;
        }

        let storedEmbedding = row.embedding;

        if (typeof storedEmbedding === "string") {
          storedEmbedding = JSON.parse(storedEmbedding);
        }

        if (!Array.isArray(storedEmbedding)) {
          console.warn(`Invalid embedding for user ${row.user_id}`);
          continue;
        }

        if (storedEmbedding.length !== current_embedding.length) {
          console.warn(`Dimension mismatch user=${row.user_id}`);
          continue;
        }

        const distance = this.euclideanDistance(current_embedding, storedEmbedding);

        console.log(`[FACE] user=${row.user_id} program=${row.program_code} distance=${distance.toFixed(6)}`);

        if (distance < bestDistance) {
          bestDistance = distance;
          bestMatch = row;
        }
      } catch (err) {
        console.error(`Compare error user=${row.user_id}`, err.message);
      }
    }

    console.log("=================================");
    console.log("PROGRAM =", programCode);
    console.log("BEST USER =", bestMatch?.user_id);
    console.log("BEST DISTANCE =", bestDistance);
    console.log("THRESHOLD =", threshold);
    console.log("=================================");

    const success = bestMatch !== null && bestDistance <= threshold;

    console.log("SUCCESS =", success);

    if (!success) {
      return {
        success: false,
        distance: bestDistance,
        threshold,
        user_id: null,
        user: null,
      };
    }

    const user = await Users.findById(database, bestMatch.user_id);

    if (!user) {
      return {
        success: false,
        message: "User not found",
        distance: bestDistance,
        threshold,
        user_id: null,
        user: null,
      };
    }

    delete user.password;

    await FaceLoginLogs.addLog(database, {
      user_id: user.id,
      similarity_score: bestDistance,
      login_status: "success",
      ip_address,
      user_agent,
      program_code: programCode,
    });

    return {
      success: true,
      distance: bestDistance,
      threshold,
      user_id: user.id,
      user,
    };
  }

  // ==========================================================
  // 3. Euclidean Distance
  // ==========================================================

  euclideanDistance(vecA, vecB) {
    if (!Array.isArray(vecA) || !Array.isArray(vecB)) {
      throw new Error("Invalid embedding");
    }

    if (vecA.length !== vecB.length) {
      throw new Error("Embedding dimensions mismatch");
    }

    let sum = 0;

    for (let i = 0; i < vecA.length; i++) {
      const diff = vecA[i] - vecB[i];
      sum += diff * diff;
    }

    return Math.sqrt(sum);
  }
}

export default new FaceAuthService();

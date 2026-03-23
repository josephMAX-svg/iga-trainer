import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import express from "express";
import path from "path";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Serve uploaded images statically
  app.use("/uploads", express.static(path.join(process.cwd(), "uploads")));

  // GET /api/images - returns shuffled list of images with grades
  app.get("/api/images", (_req, res) => {
    const images = storage.getImages();
    // Shuffle
    const shuffled = [...images].sort(() => Math.random() - 0.5);
    res.json(shuffled);
  });

  // POST /api/session - create new session
  app.post("/api/session", (_req, res) => {
    const session = storage.createSession();
    res.json(session);
  });

  // GET /api/session/:id - get session stats
  app.get("/api/session/:id", (req, res) => {
    const id = parseInt(req.params.id);
    const session = storage.getSession(id);
    if (!session) return res.status(404).json({ error: "Session not found" });
    res.json(session);
  });

  // POST /api/session/:id/answer - submit an answer
  app.post("/api/session/:id/answer", (req, res) => {
    const sessionId = parseInt(req.params.id);
    const { imagePath, correctGrade, userGrade } = req.body;

    if (typeof correctGrade !== "number" || typeof userGrade !== "number") {
      return res.status(400).json({ error: "Invalid grades" });
    }

    const isCorrect = correctGrade === userGrade;

    // Record individual answer
    const answer = storage.recordAnswer({
      sessionId,
      imagePath,
      correctGrade,
      userGrade,
      isCorrect,
      answeredAt: Date.now(),
    });

    // Update session stats
    const session = storage.getSession(sessionId);
    if (!session) return res.status(404).json({ error: "Session not found" });

    const gradeKey = `grade${correctGrade}` as "grade0" | "grade1" | "grade2" | "grade3" | "grade4";
    const updates: Record<string, number> = {
      totalAnswered: session.totalAnswered + 1,
      totalCorrect: session.totalCorrect + (isCorrect ? 1 : 0),
      [`${gradeKey}Total`]: (session[`${gradeKey}Total` as keyof typeof session] as number) + 1,
      [`${gradeKey}Correct`]: (session[`${gradeKey}Correct` as keyof typeof session] as number) + (isCorrect ? 1 : 0),
    };

    const updatedSession = storage.updateSession(sessionId, updates);

    res.json({ answer, session: updatedSession, isCorrect });
  });

  // GET /api/session/:id/answers - get all answers for a session
  app.get("/api/session/:id/answers", (req, res) => {
    const sessionId = parseInt(req.params.id);
    const answers = storage.getSessionAnswers(sessionId);
    res.json(answers);
  });

  return httpServer;
}

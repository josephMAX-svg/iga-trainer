import { drizzle } from "drizzle-orm/better-sqlite3";
import Database from "better-sqlite3";
import * as schema from "@shared/schema";
import { eq } from "drizzle-orm";
import type { InsertSession, Session, InsertAnswer, Answer } from "@shared/schema";
import path from "path";
import fs from "fs";

const sqlite = new Database("sqlite.db");
export const db = drizzle(sqlite, { schema });

// Create tables
sqlite.exec(`
  CREATE TABLE IF NOT EXISTS sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    total_answered INTEGER NOT NULL DEFAULT 0,
    total_correct INTEGER NOT NULL DEFAULT 0,
    grade0_correct INTEGER NOT NULL DEFAULT 0,
    grade0_total INTEGER NOT NULL DEFAULT 0,
    grade1_correct INTEGER NOT NULL DEFAULT 0,
    grade1_total INTEGER NOT NULL DEFAULT 0,
    grade2_correct INTEGER NOT NULL DEFAULT 0,
    grade2_total INTEGER NOT NULL DEFAULT 0,
    grade3_correct INTEGER NOT NULL DEFAULT 0,
    grade3_total INTEGER NOT NULL DEFAULT 0,
    grade4_correct INTEGER NOT NULL DEFAULT 0,
    grade4_total INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS answers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id INTEGER NOT NULL,
    image_path TEXT NOT NULL,
    correct_grade INTEGER NOT NULL,
    user_grade INTEGER NOT NULL,
    is_correct INTEGER NOT NULL,
    answered_at INTEGER NOT NULL
  );
`);

export interface IStorage {
  createSession(): Session;
  getSession(id: number): Session | undefined;
  updateSession(id: number, data: Partial<Session>): Session;
  recordAnswer(data: InsertAnswer): Answer;
  getSessionAnswers(sessionId: number): Answer[];
  getImages(): { path: string; grade: number; filename: string }[];
}

export const storage: IStorage = {
  createSession() {
    const now = Date.now();
    const result = db.insert(schema.sessions).values({
      totalAnswered: 0,
      totalCorrect: 0,
      grade0Correct: 0, grade0Total: 0,
      grade1Correct: 0, grade1Total: 0,
      grade2Correct: 0, grade2Total: 0,
      grade3Correct: 0, grade3Total: 0,
      grade4Correct: 0, grade4Total: 0,
      createdAt: now,
    }).returning().get();
    return result;
  },

  getSession(id) {
    return db.select().from(schema.sessions).where(eq(schema.sessions.id, id)).get();
  },

  updateSession(id, data) {
    return db.update(schema.sessions).set(data).where(eq(schema.sessions.id, id)).returning().get()!;
  },

  recordAnswer(data) {
    return db.insert(schema.answers).values(data).returning().get();
  },

  getSessionAnswers(sessionId) {
    return db.select().from(schema.answers).where(eq(schema.answers.sessionId, sessionId)).all();
  },

  getImages() {
    // Look for images in the uploads/acne directory, organized by grade
    const imagesDir = path.join(process.cwd(), "uploads", "acne");
    const images: { path: string; grade: number; filename: string }[] = [];

    if (!fs.existsSync(imagesDir)) {
      fs.mkdirSync(imagesDir, { recursive: true });
      // Create grade subdirectories
      for (let g = 0; g <= 4; g++) {
        fs.mkdirSync(path.join(imagesDir, `grade_${g}`), { recursive: true });
      }
      return images;
    }

    for (let grade = 0; grade <= 4; grade++) {
      const gradeDir = path.join(imagesDir, `grade_${grade}`);
      if (!fs.existsSync(gradeDir)) {
        fs.mkdirSync(gradeDir, { recursive: true });
        continue;
      }
      const files = fs.readdirSync(gradeDir).filter(f =>
        /\.(jpg|jpeg|png|webp)$/i.test(f)
      );
      for (const file of files) {
        images.push({
          path: `/uploads/acne/grade_${grade}/${file}`,
          grade,
          filename: file,
        });
      }
    }

    return images;
  },
};

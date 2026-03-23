import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session stats table - tracks performance per grading session
export const sessions = sqliteTable("sessions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  totalAnswered: integer("total_answered").notNull().default(0),
  totalCorrect: integer("total_correct").notNull().default(0),
  grade0Correct: integer("grade0_correct").notNull().default(0),
  grade0Total: integer("grade0_total").notNull().default(0),
  grade1Correct: integer("grade1_correct").notNull().default(0),
  grade1Total: integer("grade1_total").notNull().default(0),
  grade2Correct: integer("grade2_correct").notNull().default(0),
  grade2Total: integer("grade2_total").notNull().default(0),
  grade3Correct: integer("grade3_correct").notNull().default(0),
  grade3Total: integer("grade3_total").notNull().default(0),
  grade4Correct: integer("grade4_correct").notNull().default(0),
  grade4Total: integer("grade4_total").notNull().default(0),
  createdAt: integer("created_at").notNull(),
});

export const insertSessionSchema = createInsertSchema(sessions).omit({ id: true });
export type InsertSession = z.infer<typeof insertSessionSchema>;
export type Session = typeof sessions.$inferSelect;

// Answer record
export const answers = sqliteTable("answers", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  sessionId: integer("session_id").notNull(),
  imagePath: text("image_path").notNull(),
  correctGrade: integer("correct_grade").notNull(),
  userGrade: integer("user_grade").notNull(),
  isCorrect: integer("is_correct", { mode: "boolean" }).notNull(),
  answeredAt: integer("answered_at").notNull(),
});

export const insertAnswerSchema = createInsertSchema(answers).omit({ id: true });
export type InsertAnswer = z.infer<typeof insertAnswerSchema>;
export type Answer = typeof answers.$inferSelect;

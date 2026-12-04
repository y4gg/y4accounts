import { DrizzleQueryError } from "drizzle-orm";
import postgres from "postgres";

export function isUniqueViolation(error: unknown, constraint: string) {
  const cause = error instanceof DrizzleQueryError ? error.cause : error;
  return cause instanceof postgres.PostgresError && cause.code === "23505" && cause.constraint_name === constraint;
}

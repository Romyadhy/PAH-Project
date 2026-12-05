import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { InvalidTransitionError, NotFoundError, ValidationError } from "./errors";

export function ok<T>(data: T, status = 200): NextResponse {
  return NextResponse.json({ data }, { status });
}

export function fail(
  status: number,
  code: string,
  message: string,
  details?: unknown,
): NextResponse {
  return NextResponse.json(
    { error: { code, message, ...(details === undefined ? {} : { details }) } },
    { status },
  );
}

export function fromError(error: unknown): NextResponse {
  if (error instanceof ZodError) {
    return fail(
      400,
      "VALIDATION_ERROR",
      "Validation failed.",
      error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      })),
    );
  }

  if (error instanceof NotFoundError) {
    return fail(404, "NOT_FOUND", error.message);
  }

  if (error instanceof InvalidTransitionError) {
    return fail(422, "INVALID_STATUS_TRANSITION", error.message);
  }

  if (error instanceof ValidationError) {
    return fail(400, error.code, error.message);
  }

  console.error("Unhandled API error", error);
  return fail(500, "INTERNAL_ERROR", "Something went wrong.");
}

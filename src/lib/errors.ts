export class NotFoundError extends Error {
  constructor(message = "Resource not found.") {
    super(message);
    this.name = "NotFoundError";
  }
}

export class ValidationError extends Error {
  constructor(
    public code: string,
    message: string,
  ) {
    super(message);
    this.name = "ValidationError";
  }
}

export class InvalidTransitionError extends Error {
  constructor(
    public from: string,
    public to: string,
  ) {
    super(`Cannot change status from "${from}" to "${to}".`);
    this.name = "InvalidTransitionError";
  }
}

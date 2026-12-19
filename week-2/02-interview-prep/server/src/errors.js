export class AppError extends Error {
  constructor(status, message) {
    super(message);
    this.name = "AppError";
    this.status = status;
  }
}

export function isObjectId(value) {
  return typeof value === "string" && /^[a-f0-9]{24}$/i.test(value);
}

export function assertObjectId(value, label = "id") {
  if (!isObjectId(value)) throw new AppError(400, `A valid ${label} is required`);
}

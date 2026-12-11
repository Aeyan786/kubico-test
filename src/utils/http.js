export class AppError extends Error {
  constructor(statusCode, message, details) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
  }
}

export const sendSuccess = (res, data, statusCode = 200) =>
  res.status(statusCode).json({ success: true, data });

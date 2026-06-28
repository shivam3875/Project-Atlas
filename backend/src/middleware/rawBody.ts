import { Request, Response, NextFunction } from "express";

export const captureRawBody = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  let raw = "";
  req.on("data", (chunk) => (raw += chunk));
  req.on("end", () => {
    (req as any).rawBody = raw;
    next();
  });
};
import jwt from "jsonwebtoken";
import { Request, Response, NextFunction } from "express";

export interface AuthRequest extends Request {
 userId?: string;
}

export function auth(req: AuthRequest, res: Response, next: NextFunction) {
 const header = req.headers.authorization;

 if (!header) return res.status(401).json({ error: "Missing token" });

 try {
  const token = header.split(" ")[1];
  const decoded: any = jwt.verify(token, process.env.JWT_SECRET!);

  req.userId = decoded.userId;

  next();
 } catch {
  res.status(401).json({ error: "Invalid token" });
 }
}
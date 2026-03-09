import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { prisma } from "../prisma";

const router = Router();

router.post("/register", async (req, res) => {
 const { email, password, name } = req.body;

 if (!email || !password || !name)
  return res.status(400).json({ error: "missing fields" });

 const exists = await prisma.user.findUnique({ where: { email } });

 if (exists) return res.status(409).json({ error: "duplicate email" });

 const hashed = await bcrypt.hash(password, 10);

 const user = await prisma.user.create({
  data: { email, password: hashed, name }
 });

 const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET!);

 res.status(201).json({
  token,
  user: { id: user.id, email: user.email, name: user.name }
 });
});

router.post("/login", async (req, res) => {
 const { email, password } = req.body;

 const user = await prisma.user.findUnique({ where: { email } });

 if (!user) return res.status(401).json({ error: "invalid credentials" });

 const valid = await bcrypt.compare(password, user.password);

 if (!valid) return res.status(401).json({ error: "invalid credentials" });

 const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET!);

 res.json({
  token,
  user: { id: user.id, email: user.email, name: user.name }
 });
});

export default router;
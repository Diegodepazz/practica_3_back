import { Router } from "express";
import dotenv from "dotenv";
import { ObjectId } from "mongodb";
import { getDB } from "../mongo";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

dotenv.config();

const router = Router();
const SECRET = process.env.SECRET;

type User = {
  _id?: ObjectId;
  username: string;
  email: string;
  passwordHash: string;
  createdAt: Date;
};

const coleccionAuth = () => getDB().collection<User>("users");

router.post("/register", async (req, res) => {
  try {
    const { username, email, password } = req.body as {
      username?: string;
      email?: string;
      password?: string;
    };

    const users = coleccionAuth();

    if (!username || !email || !password) {
      return res.status(400).json({ message: "Faltan campos" });
    }

    if (!email.includes("@") || !email.includes(".")) {
      return res.status(400).json({ message: "Formato del email inválido" });
    }

    const existingEmail = await users.findOne({ email });
    if (existingEmail) {
      return res.status(409).json({ message: "Ya existe un usuario con dicho email" });
    }

    const existingUsername = await users.findOne({ username });
    if (existingUsername) {
      return res.status(409).json({ message: "Ya existe un usuario con dicho username" });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    await users.insertOne({
      username,
      email,
      passwordHash,
      createdAt: new Date()
    });

    return res.status(201).json({ message: "User created" });
  } catch (err) {
    console.error("Error en REGISTER:", err);
  }
});

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body as {
      email?: string;
      password?: string;
    };

    const users = coleccionAuth();

    if (!email || !password) {
      return res.status(400).json({ message: "Faltan campos" });
    }

    const user = await users.findOne({ email });
    if (!user) {
      return res.status(404).json({ message: "Usuario not found" });
    }

    const passwordsIguales = await bcrypt.compare(password, user.passwordHash);

    if (!passwordsIguales) {
      return res.status(401).json({ message: "Credenciales inválidas" });
    }

    const token = jwt.sign(
      { id: user._id?.toString(), email },
      SECRET as string,
      { expiresIn: "1h" }
    );

    return res.status(200).json({ token });
  } catch (err) {
    console.error("Error en LOGIN:", err);
  }
});

export default router;
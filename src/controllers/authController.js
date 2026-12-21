import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";

export async function register(req, res) {
  const {
    email,
    password,
    fullName,
    phone,
  } = req.body;

  const existing = await User.findOne({
    email: email.toLowerCase(),
  });

  if (existing) {
    return res.status(409).json({
      error: "Email already registered",
    });
  }

  const passwordHash = await bcrypt.hash(
    password,
    12
  );

  const user = await User.create({
    email,
    passwordHash,
    fullName,
    phone,
  });

  const token = jwt.sign(
    {
      id: user._id,
      email: user.email,
      role: user.role,
    },
    process.env.JWT_SECRET,
    {
      expiresIn: "7d",
    }
  );

  res.status(201).json({
    token,
    user: {
      id: user._id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
    },
  });
}

export async function login(req, res) {
  const {
    email,
    password,
  } = req.body;

  const user = await User.findOne({
    email: email.toLowerCase(),
  });

  if (!user) {
    return res.status(401).json({
      error: "Invalid credentials",
    });
  }

  const valid = await bcrypt.compare(
    password,
    user.passwordHash
  );

  if (!valid) {
    return res.status(401).json({
      error: "Invalid credentials",
    });
  }

  const token = jwt.sign(
    {
      id: user._id,
      email: user.email,
      role: user.role,
    },
    process.env.JWT_SECRET,
    {
      expiresIn: "7d",
    }
  );

  res.json({
    token,
    user: {
      id: user._id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
    },
  });
}

export async function me(req, res) {
  const user = await User.findById(req.user.id).select("-passwordHash");

  if (!user) {
    return res.status(404).json({ error: "User not found" });
  }

  res.json(user);
}
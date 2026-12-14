import mongoose from "mongoose";
import dotenv from "dotenv";

dotenv.config();

let isConnected = false;

export async function connectDB() {
  if (isConnected) {
    return;
  }

  await mongoose.connect(process.env.MONGODB_URI, {
    serverSelectionTimeoutMS: 10000,
  });

  isConnected = true;

  console.log("Connected to MongoDB Atlas");
}

export function getMongoConnection() {
  return mongoose.connection;
}
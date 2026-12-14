import express from "express";
import cors from "cors";
import dotenv from "dotenv";

import routes from "./src/routes/index.js";
import { connectDB } from "./src/config/db.js";

dotenv.config();

const app = express();

app.use(
  cors({
    origin: process.env.FRONTEND_URL,
    credentials: true,
  })
);

app.use(
  express.json({
    limit: "10mb",
  })
);

app.use(
  "/uploads",
  express.static("uploads")
);

app.use("/api", routes);

app.get("/health", (req, res) => {
  res.json({
    ok: true,
  });
});

const port =
  process.env.PORT || 5000;

connectDB()
  .then(() => {
    app.listen(port, () => {
      console.log(
        `API running on port ${port}`
      );
    });
  })
  .catch((error) => {
    console.error(
      "MongoDB Atlas connection failed:",
      error
    );
    process.exit(1);
  });
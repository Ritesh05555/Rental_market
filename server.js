// import express from "express";
// import cors from "cors";
// import dotenv from "dotenv";

// import routes from "./src/routes/index.js";
// import { connectDB } from "./src/config/db.js";

// dotenv.config();

// const app = express();

// app.use(
//   cors({
//     origin: process.env.FRONTEND_URL,
//     credentials: true,
//   })
// );

// app.use(
//   express.json({
//     limit: "10mb",
//   })
// );

// app.use(
//   "/uploads",
//   express.static("uploads")
// );

// app.use("/api", routes);

// app.get("/health", (req, res) => {
//   res.json({
//     ok: true,
//   });
// });

// const port =
//   process.env.PORT || 5000;

// connectDB()
//   .then(() => {
//     app.listen(port, () => {
//       console.log(
//         `API running on port ${port}`
//       );
//     });
//   })
//   .catch((error) => {
//     console.error(
//       "MongoDB Atlas connection failed:",
//       error
//     );
//     process.exit(1);
//   });

import "express-async-errors";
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
  express.urlencoded({
    extended: true,
  })
);

app.use("/api", routes);

app.get("/health", (req, res) => {
  res.json({
    ok: true,
  });
});

app.use((req, res) => {
  res.status(404).json({
    error: `Route not found: ${req.method} ${req.originalUrl}`,
  });
});

app.use((err, req, res, next) => {
  console.error(err);

  if (err.code === 11000) {
    return res.status(409).json({
      error: "This already exists or was already submitted",
    });
  }

  if (err.name === "MulterError") {
    return res.status(400).json({
      error: err.message,
    });
  }

  res.status(err.status || 500).json({
    error: err.message || "Server error",
  });
});

const port = process.env.PORT || 5000;

connectDB()
  .then(() => {
    app.listen(port, () => {
      console.log(`API running on port ${port}`);
    });
  })
  .catch((error) => {
    console.error("MongoDB Atlas connection failed:", error);
    process.exit(1);
  });
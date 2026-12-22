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
//   express.urlencoded({
//     extended: true,
//   })
// );

// app.get("/", (req, res) => {
//   res.send("Welcome! Backend server is running successfully");
// });

// app.use("/api", routes);

// // Health check
// app.get("/health", (req, res) => {
//   res.status(200).json({
//     success: true,
//     message: "Backend server is running successfully!",
//     server: "Express.js",
//     port: process.env.PORT || 5000,
//     database: "MongoDB",
//     timestamp: new Date().toISOString(),
//   });
// });

// // 404 handler
// app.use((req, res) => {
//   res.status(404).json({
//     error: `Route not found: ${req.method} ${req.originalUrl}`,
//   });
// });

// // Error handler
// app.use((err, req, res, next) => {
//   console.error("Server Error:", err);

//   if (err.code === 11000) {
//     return res.status(409).json({
//       error: "This already exists or was already submitted",
//     });
//   }

//   if (err.name === "MulterError") {
//     return res.status(400).json({
//       error: err.message,
//     });
//   }

//   res.status(err.status || 500).json({
//     error: err.message || "Server error",
//   });
// });

// const port = process.env.PORT || 5000;

// // Start server
// connectDB()
//   .then(() => {
//     app.listen(port, () => {
//       console.log("\n========================================");
//       console.log("       BACKEND SERVER STARTED");
//       console.log("========================================");
//       console.log(` SERVER STATUS : RUNNING`);
//       console.log(` SERVER        : Express.js`);
//       console.log(` PORT          : ${port}`);
//       console.log(` API URL       : http://localhost:${port}`);
//       console.log(` HEALTH CHECK  : http://localhost:${port}/health`);
//       console.log(` DATABASE      : MongoDB Connected`);
//       console.log(` ENVIRONMENT   : ${process.env.NODE_ENV || "development"}`);
//       console.log("========================================\n");
//     });
//   })
//   .catch((error) => {
//     console.error("\n========================================");
//     console.error("       BACKEND STARTUP FAILED");
//     console.error("========================================");
//     console.error("MongoDB Atlas connection failed:", error);
//     console.error("========================================\n");

//     process.exit(1);
//   });



import express from "express";
import cors from "cors";
import dotenv from "dotenv";

import routes from "./src/routes/index.js";
import { connectDB } from "./src/config/db.js";

dotenv.config();

const app = express();

// ==========================================
// MIDDLEWARE CONFIGURATION
// ==========================================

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

// ==========================================
// HOME ROUTE - SERVER STATUS
// ==========================================

app.get("/", (req, res) => {
  res.status(200).send(`
    <!DOCTYPE html>
    <html lang="en">

    <head>
      <meta charset="UTF-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0" />

      <title>Rental Market | Backend Server</title>

      <style>
        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
        }

        body {
          font-family: Arial, sans-serif;
          background: #f4f7f6;
          min-height: 100vh;
          display: flex;
          justify-content: center;
          align-items: center;
          padding: 20px;
        }

        .container {
          background: #ffffff;
          padding: 45px;
          border-radius: 14px;
          text-align: center;
          max-width: 500px;
          width: 100%;
          box-shadow: 0 5px 25px rgba(0, 0, 0, 0.08);
        }

        h1 {
          color: #222;
          margin-bottom: 20px;
          font-size: 28px;
        }

        .status {
          color: #198754;
          font-weight: bold;
          font-size: 17px;
          margin-bottom: 20px;
        }

        .dot {
          color: #198754;
          font-size: 20px;
        }

        p {
          color: #666;
          font-size: 14px;
          margin: 12px 0;
        }

        .footer {
          margin-top: 25px;
          padding-top: 20px;
          border-top: 1px solid #eee;
          font-size: 12px;
          color: #999;
        }
      </style>

    </head>

    <body>

      <div class="container">

        <h1>Rental Market Backend</h1>

        <div class="status">
          <span class="dot">●</span>
          Server is Running Successfully
        </div>

        <p>Express.js Backend Server</p>

        <p>API Services Are Available</p>

        <p>Environment: ${process.env.NODE_ENV || "production"}</p>

        <div class="footer">
          Rental Market | Backend System
          <br />
          Powered by Express.js and MongoDB
        </div>

      </div>

    </body>

    </html>
  `);
});

// ==========================================
// HEALTH CHECK ROUTE
// ==========================================

app.get("/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Backend server is running successfully!",
    server: "Express.js",
    port: process.env.PORT || 5000,
    database: "MongoDB",
    timestamp: new Date().toISOString(),
  });
});

// ==========================================
// API ROUTES
// ==========================================

app.use("/api", routes);

// ==========================================
// 404 ROUTE HANDLER
// ==========================================

app.use((req, res) => {
  res.status(404).json({
    error: `Route not found: ${req.method} ${req.originalUrl}`,
  });
});

// ==========================================
// GLOBAL ERROR HANDLER
// ==========================================

app.use((err, req, res, next) => {
  console.error("Server Error:", err);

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

// ==========================================
// SERVER CONFIGURATION
// ==========================================

const port = process.env.PORT || "https://rental-market-backend.onrender.com";

// ==========================================
// START SERVER
// ==========================================

connectDB()
  .then(() => {
    app.listen(port, () => {
      console.log("\n========================================");
      console.log("       BACKEND SERVER STARTED");
      console.log("========================================");

      console.log(" SERVER STATUS : RUNNING");
      console.log(" SERVER        : Express.js");
      console.log(` PORT          : ${port}`);
      console.log(` API URL       : http://localhost:${port}`);
      console.log(` HEALTH CHECK  : http://localhost:${port}/health`);
      console.log(" DATABASE      : MongoDB Connected");
      console.log(
        ` ENVIRONMENT   : ${process.env.NODE_ENV || "https://rental-market-backend.onrender.com"}`
      );

      console.log("========================================\n");
    });
  })
  .catch((error) => {
    console.error("\n========================================");
    console.error("       BACKEND STARTUP FAILED");
    console.error("========================================");

    console.error("MongoDB Atlas connection failed:", error);

    console.error("========================================\n");

    process.exit(1);
  });
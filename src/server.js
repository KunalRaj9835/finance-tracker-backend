import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import swaggerUi from "swagger-ui-express";

import { securityMiddleware } from "./middleware/security.js";
import routes from "./routes/index.js";
import { swaggerSpec } from "./swagger.js";

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());
app.use(securityMiddleware);

// ── Swagger UI ── available at http://localhost:3000/api-docs
app.use(
  "/api-docs",
  swaggerUi.serve,
  swaggerUi.setup(swaggerSpec, {
    customSiteTitle: "Finance Tracker API",
    customCss: `
      .swagger-ui .topbar { background: #0d0d18; }
      .swagger-ui .topbar-wrapper img { display: none; }
      .swagger-ui .topbar-wrapper::after {
        content: "Finance Tracker API";
        color: #7c5cfc;
        font-size: 18px;
        font-weight: 800;
      }
    `,
  })
);

app.use("/api", routes);

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Swagger docs → http://localhost:${PORT}/api-docs`);
});
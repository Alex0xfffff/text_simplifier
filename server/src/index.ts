import "dotenv/config";
import express from "express";
import cors from "cors";
import explainRouter from "./routes/explain.js";

const app = express();
const PORT = process.env.PORT || 3002;

app.use(cors());
app.use(express.json({ limit: "1mb" }));

app.use("/api/explain", explainRouter);

app.get("/health", (_req, res) => {
  res.json({ ok: true });
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});

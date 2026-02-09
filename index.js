import express from "express";
import jwt from "jsonwebtoken";
import fetch from "node-fetch";
import crypto from "crypto";
import "dotenv/config";

const app = express();
app.use(express.json());

app.post("/noon/stock", async (req, res) => {
  try {
    // 1️⃣ JWT generate
    const token = jwt.sign(
      {
        sub: process.env.NOON_KEY_ID,
        iat: Math.floor(Date.now() / 1000),
        jti: crypto.randomUUID()
      },
      process.env.NOON_PRIVATE_KEY,
      { algorithm: "RS256" }
    );

    // 2️⃣ Noon login
    const loginResp = await fetch(
      "https://noon-api-gateway.noon.partners/identity/public/v1/api/login",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token,
          default_project_code: process.env.NOON_PROJECT
        })
      }
    );

    const cookies = loginResp.headers.get("set-cookie");
    if (!cookies) {
      return res.status(401).json({ error: "Noon login failed" });
    }

    // 3️⃣ Stock update
    const stockResp = await fetch(
      "https://noon-api-gateway.noon.partners/stock/v1/stock-update",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Cookie": cookies
        },
        body: JSON.stringify(req.body)
      }
    );

    const data = await stockResp.json();
    res.json(data);

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Noon middleware running on port ${PORT}`);
});

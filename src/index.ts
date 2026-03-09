import express from "express";
import health from "./routes/health";
import auth from "./routes/auth";
import launches from "./routes/launches";
import whitelist from "./routes/whitelist";
import referrals from "./routes/referrals";
import purchase from "./routes/purchase";
import vesting from "./routes/vesting";

const app = express();
app.use(express.json());

// Mount routes
app.use("/api/health", health);
app.use("/api/auth", auth);
app.use("/api/launches", launches);
app.use("/api/launches", whitelist);
app.use("/api/launches", referrals);
app.use("/api/launches", purchase);
app.use("/api/launches", vesting);

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

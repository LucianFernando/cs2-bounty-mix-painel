import express from "express";
import http from "http";
import cors from "cors";
import { Server } from "socket.io";

const app = express();
const server = http.createServer(app);

app.use(cors());
app.use(express.json({ limit: "5mb" }));

let currentHudState = {
  type: "ranking-update",
  ranking: [],
  players: [],
  tournamentName: "CS2 Bounty",
  updatedAt: Date.now(),
};

app.get("/", (req, res) => {
  res.json({
    ok: true,
    service: "CS2 Bounty HUD Server",
    updatedAt: currentHudState.updatedAt,
  });
});

app.get("/hud", (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.json(currentHudState);
});

app.post("/hud", (req, res) => {
  currentHudState = {
    type: req.body?.type || "ranking-update",
    ranking: Array.isArray(req.body?.ranking) ? req.body.ranking : [],
    players: Array.isArray(req.body?.players) ? req.body.players : [],
    tournamentName: req.body?.tournamentName || "",
    updatedAt: Date.now(),
  };

  io.emit("ranking-update", currentHudState);

  res.json({
    ok: true,
    updatedAt: currentHudState.updatedAt,
  });
});

const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
  },
});

io.on("connection", (socket) => {
  socket.emit("ranking-update", currentHudState);

  socket.on("ranking-update", (payload) => {
    currentHudState = {
      type: payload?.type || "ranking-update",
      ranking: Array.isArray(payload?.ranking) ? payload.ranking : [],
      players: Array.isArray(payload?.players) ? payload.players : [],
      tournamentName: payload?.tournamentName || "",
      updatedAt: Date.now(),
    };

    io.emit("ranking-update", currentHudState);
  });
});

const PORT = process.env.PORT || 3001;

server.listen(PORT, () => {
  console.log(`CS2 Bounty HUD Server running on port ${PORT}`);
});

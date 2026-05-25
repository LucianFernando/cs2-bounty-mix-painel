/** In-memory HUD sync for OBS Browser Source (separate from browser localStorage). */
export function hudApiPlugin() {
  let hudState = {
    type: "ranking-update",
    ranking: [],
    players: [],
    tournamentName: "",
    updatedAt: 0,
  };

  const attachHudApi = (server) => {
    server.middlewares.use((req, res, next) => {
      const path = req.url?.split("?")[0];
      if (path !== "/api/hud") return next();

      if (req.method === "GET") {
        res.setHeader("Content-Type", "application/json");
        res.setHeader("Cache-Control", "no-store");
        res.end(JSON.stringify(hudState));
        return;
      }

      if (req.method === "POST") {
        let body = "";
        req.on("data", (chunk) => {
          body += chunk;
        });
        req.on("end", () => {
          try {
            hudState = JSON.parse(body);
            res.setHeader("Content-Type", "application/json");
            res.end(JSON.stringify({ ok: true }));
          } catch {
            res.statusCode = 400;
            res.end(JSON.stringify({ ok: false }));
          }
        });
        return;
      }

      next();
    });
  };

  return {
    name: "cs2-hud-api",
    configureServer: attachHudApi,
    configurePreviewServer: attachHudApi,
  };
}

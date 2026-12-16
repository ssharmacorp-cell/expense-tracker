import { DatabaseSync } from "node:sqlite";
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
const page = readFileSync(new URL("index.html", import.meta.url));
export function ledger(file) {
  const db = new DatabaseSync(file);
  db.exec(
    "CREATE TABLE IF NOT EXISTS entries(id INTEGER PRIMARY KEY AUTOINCREMENT, day TEXT, label TEXT, category TEXT, cents INTEGER)",
  );
  const server = createServer(async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("X-Frame-Options", "DENY");
    const reply = (code, data = {}) => {
      res.writeHead(code, { "Content-Type": "application/json" });
      res.end(JSON.stringify(data));
    };
    const host = "127.0.0.1:" + req.socket.localPort;
    if (
      req.headers.host !== host ||
      (req.headers.origin && req.headers.origin !== "http://" + host)
    )
      return reply(403);
    const method = req.method;
    if (req.url === "/" && method === "GET") {
      res.writeHead(200, { "Content-Type": "text/html;charset=utf-8" });
      return res.end(page);
    }
    const match = req.url.match(/^\/entries(?:\/(\d+))?$/);
    if (!match) return reply(404);
    const id = match[1];
    try {
      if (!id && method === "GET")
        return reply(
          200,
          db.prepare("SELECT * FROM entries ORDER BY day DESC,id DESC").all(),
        );
      if (id && method === "DELETE")
        return reply(
          db.prepare("DELETE FROM entries WHERE id=?").run(id).changes
            ? 200
            : 404,
        );
      if (method !== (id ? "PUT" : "POST")) return reply(405);
      if (req.headers["content-type"] !== "application/json") return reply(415);
      let body = "";
      req.setEncoding("utf8");
      for await (const part of req) {
        body += part;
        if (body.length > 2048) return reply(413);
      }
      let input;
      try {
        input = JSON.parse(body);
      } catch {
        return reply(400);
      }
      const { label, day, category, cents } = input ?? {};
      if (
        typeof label !== "string" ||
        !label.trim() ||
        label.length > 70 ||
        typeof day !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(day) ||
        !Number.isFinite(Date.parse(day)) ||
        new Date(day).toISOString().slice(0, 10) !== day ||
        !Number.isSafeInteger(cents) ||
        !cents ||
        Math.abs(cents) > 99999999999 ||
        !(
          cents > 0
            ? ["Salary", "Freelance", "Other"]
            : ["Home", "Food", "Travel", "Shopping", "Health", "Other"]
        ).includes(category)
      )
        return reply(400);
      const fields = [day, label.trim(), category, cents];
      if (id)
        return reply(
          db
            .prepare(
              "UPDATE entries SET day=?,label=?,category=?,cents=? WHERE id=?",
            )
            .run(...fields, id).changes
            ? 200
            : 404,
        );
      reply(201, {
        id: db
          .prepare(
            "INSERT INTO entries(day,label,category,cents) VALUES(?,?,?,?)",
          )
          .run(...fields).lastInsertRowid,
      });
    } catch {
      reply(500);
    }
  });
  server.on("close", () => db.close());
  return server;
}
if (import.meta.main)
  ledger("ledger.sqlite").listen(3260, "127.0.0.1", () =>
    console.log("Open http://127.0.0.1:3260"),
  );

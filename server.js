const http = require("http");

const PORT = process.env.PORT || 3000;
const notes = [];
let nextId = 1;

function sendJson(res, statusCode, body) {
  res.writeHead(statusCode, { "Content-Type": "application/json" });
  res.end(JSON.stringify(body));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";

    req.on("data", (chunk) => {
      body += chunk;
    });

    req.on("end", () => {
      if (!body) {
        resolve({});
        return;
      }

      try {
        resolve(JSON.parse(body));
      } catch {
        reject(new Error("Invalid JSON body"));
      }
    });

    req.on("error", reject);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const pathParts = url.pathname.split("/").filter(Boolean);

  if (url.pathname === "/notes" && req.method === "GET") {
    sendJson(res, 200, notes);
    return;
  }

  if (url.pathname === "/notes" && req.method === "POST") {
    try {
      const body = await readJsonBody(req);
      const { title, content } = body;

      if (typeof title !== "string" || typeof content !== "string") {
        sendJson(res, 400, {
          error: "Both title and content must be strings."
        });
        return;
      }

      const note = {
        id: String(nextId++),
        title,
        content
      };

      notes.push(note);
      sendJson(res, 201, note);
    } catch (error) {
      sendJson(res, 400, { error: error.message });
    }

    return;
  }

  if (pathParts[0] === "notes" && pathParts.length === 2) {
    const note = notes.find((item) => item.id === pathParts[1]);

    if (!note) {
      sendJson(res, 404, { error: "Note not found." });
      return;
    }

    if (req.method === "GET") {
      sendJson(res, 200, note);
      return;
    }

    if (req.method === "PUT") {
      try {
        const body = await readJsonBody(req);
        const { title, content } = body;

        if (typeof title !== "string" || typeof content !== "string") {
          sendJson(res, 400, {
            error: "Both title and content must be strings."
          });
          return;
        }

        note.title = title;
        note.content = content;
        sendJson(res, 200, note);
      } catch (error) {
        sendJson(res, 400, { error: error.message });
      }

      return;
    }

    if (req.method === "DELETE") {
      const index = notes.findIndex((item) => item.id === pathParts[1]);
      notes.splice(index, 1);
      sendJson(res, 200, { message: "Note deleted." });
      return;
    }
  }

  sendJson(res, 404, { error: "Route not found." });
});

server.listen(PORT, () => {
  console.log(`Notes API running on http://localhost:${PORT}`);
});

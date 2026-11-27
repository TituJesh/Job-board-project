// A small job board: a JSON API and one page. Run with `npm start`.
import { createServer } from "node:http";
import { readFile, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { findJob, loadJobs, searchJobs } from "./lib/jobs.js";

const PORT = Number(process.env.PORT ?? 3000);

function sendJson(res, status, body) {
  res.writeHead(status, { "content-type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(body));
}

export function createApp({ savedPath = new URL("./saved.json", import.meta.url) } = {}) {
  let pending = Promise.resolve();
  async function readSaved() {
    try { return JSON.parse(await readFile(savedPath, "utf8")); }
    catch (err) { if (err.code === "ENOENT") return []; throw err; }
  }
  function updateSaved(change) {
    const operation = pending.then(async () => {
      const ids = await readSaved();
      await writeFile(savedPath, JSON.stringify(change(ids), null, 2) + "\n");
    });
    pending = operation.catch(() => {});
    return operation;
  }
  return createServer(async (req, res) => {
    try {
      const url = new URL(req.url ?? "/", "http://localhost");
      if (req.method === "GET" && url.pathname === "/api/saved") {
        await pending;
        const ids = await readSaved();
        const jobs = await loadJobs();
        return sendJson(res, 200, ids.map((id) => findJob(jobs, id)).filter(Boolean));
      }
      if (req.method === "POST" && url.pathname === "/api/saved") {
        let raw = "";
        for await (const chunk of req) {
          raw += chunk;
          if (raw.length > 10000) return sendJson(res, 413, { error: "Request too large" });
        }
        let body;
        try { body = JSON.parse(raw); }
        catch { return sendJson(res, 400, { error: "Invalid JSON" }); }
        if (!body || typeof body.jobId !== "string" || !body.jobId) return sendJson(res, 400, { error: "A jobId is required" });
        if (!findJob(await loadJobs(), body.jobId)) return sendJson(res, 404, { error: "Unknown job ID" });
        await updateSaved((ids) => ids.includes(body.jobId) ? ids : [...ids, body.jobId]);
        return sendJson(res, 200, { message: "Job saved" });
      }
      if (req.method === "DELETE" && url.pathname.startsWith("/api/saved/")) {
        let id;
        try { id = decodeURIComponent(url.pathname.slice("/api/saved/".length)); }
        catch { return sendJson(res, 400, { error: "Invalid job ID" }); }
        if (!findJob(await loadJobs(), id)) return sendJson(res, 404, { error: "Unknown job ID" });
        await updateSaved((ids) => ids.filter((savedId) => savedId !== id));
        return sendJson(res, 200, { message: "Job removed" });
      }
      if (req.method === "GET" && url.pathname === "/api/jobs") {
        const jobs = await loadJobs();
        return sendJson(res, 200, searchJobs(jobs, url.searchParams.get("q")));
      }
      if (req.method === "GET" && (url.pathname === "/" || url.pathname === "/app.js")) {
        const file = url.pathname === "/" ? "index.html" : "app.js";
        const type = file.endsWith(".html") ? "text/html" : "text/javascript";
        const body = await readFile(new URL(`./public/${file}`, import.meta.url));
        res.writeHead(200, { "content-type": `${type}; charset=utf-8` });
        return res.end(body);
      }
      sendJson(res, 404, { error: "Not found" });
    } catch (err) {
      console.error(err);
      sendJson(res, 500, { error: "Something went wrong" });
    }
  });
}

// Started directly (npm start), not imported by a test.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  createApp().listen(PORT, () => console.log(`Job board on http://localhost:${PORT}`));
}

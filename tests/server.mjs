// Tiny static file server for tests (no dependencies). Usage: node tests/server.mjs [port]
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const port = Number(process.argv[2] || process.env.PORT || 4173);
const types = {
	".html": "text/html; charset=utf-8",
	".js": "text/javascript; charset=utf-8",
	".css": "text/css; charset=utf-8",
	".json": "application/json",
	".png": "image/png",
	".jpg": "image/jpeg",
	".jpeg": "image/jpeg",
	".gif": "image/gif",
	".svg": "image/svg+xml",
	".webp": "image/webp",
	".woff": "font/woff",
	".woff2": "font/woff2",
	".mp4": "video/mp4",
};

createServer(async (req, res) => {
	try {
		let path = decodeURIComponent(new URL(req.url, "http://x").pathname);
		if (path.endsWith("/")) path += "index.html";
		const file = normalize(join(root, path));
		if (!file.startsWith(root)) throw new Error("outside root");
		if (!(await stat(file)).isFile()) throw new Error("not a file");
		res.writeHead(200, { "content-type": types[extname(file).toLowerCase()] || "application/octet-stream" });
		res.end(await readFile(file));
	} catch {
		res.writeHead(404).end("Not found");
	}
}).listen(port, () => console.log(`Serving ${root} on http://localhost:${port}`));

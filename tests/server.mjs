/**
 * The server of the browser tests: it serves the repository (the scripts in
 * `src/`, the pages in `tests/pages/` and the libraries in `node_modules/`), so
 * the tests need no network, and answers `POST /echo` with what a form sent.
 */
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const PORT = Number(process.env.PORT ?? 8770);

const TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json',
};

/** The page that shows the fields that a form sent, in order. */
function echo(body) {
    const fields = [...new URLSearchParams(body)];
    const json = JSON.stringify(fields).replace(/</g, '\\u003c');

    return `<!DOCTYPE html><html><body><pre id="echo">${json}</pre></body></html>`;
}

createServer(async (request, response) => {
    const url = new URL(request.url, `http://${request.headers.host}`);

    if (url.pathname === '/echo' && request.method === 'POST') {
        let body = '';
        for await (const chunk of request) {
            body += chunk;
        }
        response.writeHead(200, { 'Content-Type': TYPES['.html'] });
        response.end(echo(body));

        return;
    }

    const path = normalize(join(ROOT, decodeURIComponent(url.pathname)));
    if (!path.startsWith(ROOT)) {
        response.writeHead(403).end();

        return;
    }

    try {
        const content = await readFile(path);
        response.writeHead(200, { 'Content-Type': TYPES[extname(path)] ?? 'application/octet-stream' });
        response.end(content);
    } catch {
        response.writeHead(404).end();
    }
}).listen(PORT, '127.0.0.1');

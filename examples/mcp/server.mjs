// Local-only development server. Do not expose this directly to the internet.
import { createServer } from 'node:http';
import { toNodeHandler, localhostHostValidation, localhostOriginValidation } from '@modelcontextprotocol/node';
import { handler } from './mcp.mjs';

const nodeHandler = toNodeHandler(handler);
const validateHost = localhostHostValidation();
const validateOrigin = localhostOriginValidation();
const server = createServer((req, res) => {
  if (!validateHost(req, res) || !validateOrigin(req, res)) return;
  if (req.url !== '/mcp') { res.writeHead(404); res.end(); return; }
  void nodeHandler(req, res);
});
server.listen(Number(process.env.PORT ?? 3030), '127.0.0.1', () => {
  console.error('Luach MCP listening locally at /mcp');
});

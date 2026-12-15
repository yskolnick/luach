import { McpServer, createMcpHandler } from '@modelcontextprotocol/server';
import * as z from 'zod/v4';
import { findPlaces, getDay, getNow, WARNING } from './core.mjs';

const common = {
  placeId: z.string().min(1).max(100).describe('Exact ID from luach_find_places; never guess ambiguous places.'),
  locale: z.enum(['he','ashkenazi','sephardi','en','chabad','israeli','yi']).optional(),
  opinions: z.record(z.string().max(100), z.string().max(100)).optional().describe('Luach opinion IDs by slot; omit for documented defaults.'),
  candleMinutes: z.number().min(0).max(180).optional(),
  chanukahLighting: z.enum(['sunset','tzeis']).optional(),
  highLatitude: z.enum(['none','nearestDay','halfNight']).optional(),
  israel: z.boolean().optional().describe('Explicit Israel/diaspora observance override, if requested.'),
  learning: z.boolean().optional(),
};
const annotations = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };
function result(fn, input) {
  try {
    const value = fn(input);
    return { structuredContent: value, content: [{ type: 'text', text: JSON.stringify(value) }] };
  } catch (err) {
    return { isError: true, content: [{ type: 'text', text: err instanceof RangeError ? String(err.message).slice(0, 400) : 'Luach calculation failed.' }] };
  }
}

export function makeServer() {
  const server = new McpServer({ name: 'luach', version: '0.1.0' }, { instructions: WARNING + ' Use the explicit place and date. Preserve time zone, opinions, sources and null/unknown states. In compact documents, look up missing opinion/source by zman id in document.sources. Never treat a null state as false or infer a ruling.' });
  server.registerTool('luach_find_places', {
    description: 'Find candidate places in the Luach city dataset; return IDs, regions and time zones. Disambiguate before calculating.',
    inputSchema: z.strictObject({ query: z.string().trim().min(1).max(100) }), annotations,
  }, async ({ query }) => result(findPlaces, query));
  server.registerTool('luach_day', {
    description: 'Calculate Hebrew date, holidays, parsha, zmanim, candle lighting, fasts and optional learning for a civil date at a selected place. Returns compact Luach JSON with source table. ' + WARNING,
    inputSchema: z.strictObject({ ...common, date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).describe('Civil date YYYY-MM-DD at the place') }), annotations,
  }, async args => result(getDay, args));
  server.registerTool('luach_now', {
    description: 'Calculate the Hebrew date and calendar state at a particular instant, including melacha status, fasts, night observances, next zman and validity boundary. Use for tonight and after-sunset queries. ' + WARNING,
    inputSchema: z.strictObject({ ...common, at: z.string().max(40).optional().describe('ISO instant with offset; omit to use server time') }), annotations,
  }, async args => result(getNow, args));
  return server;
}

export const handler = createMcpHandler(makeServer, { maxRequestBodySize: 32_768 });

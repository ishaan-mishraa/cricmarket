import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { generateText, isBusy, isWorthRetrying } from '../lib/gemini';

/** Pretends to be Gemini. Each model name behaves differently. */
const calls: string[] = [];
let server: Server;
let baseUrl = '';

beforeAll(async () => {
  server = createServer((request, response) => {
    const model = request.url?.match(/models\/([^:]+):/)?.[1] ?? '';
    calls.push(model);
    const reply = (status: number, body: object) => {
      response.writeHead(status, { 'content-type': 'application/json' });
      response.end(JSON.stringify(body));
    };
    if (model === 'busy') return reply(503, { error: { code: 503, message: 'high demand', status: 'UNAVAILABLE' } });
    if (model === 'gone') return reply(404, { error: { code: 404, message: 'not found', status: 'NOT_FOUND' } });
    if (model === 'bad') return reply(400, { error: { code: 400, message: 'bad request', status: 'INVALID_ARGUMENT' } });
    if (model === 'hangs') return; // never answers
    reply(200, { candidates: [{ content: { role: 'model', parts: [{ text: `answer from ${model}` }] } }] });
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

afterAll(() => {
  server.closeAllConnections();
  server.close();
});

const ask = (models: string[]) => generateText({ apiKey: 'test', prompt: 'hi', models, baseUrl, timeoutMs: 400 });

describe('generateText', () => {
  it('moves on from a busy, missing or stuck model to one that answers', async () => {
    calls.length = 0;
    await expect(ask(['busy', 'gone', 'hangs', 'works'])).resolves.toBe('answer from works');
    expect(calls).toEqual(['busy', 'gone', 'hangs', 'works']);
  });

  it('stops at a bad request instead of trying every model', async () => {
    calls.length = 0;
    await expect(ask(['bad', 'works'])).rejects.toMatchObject({ status: 400 });
    expect(calls).toEqual(['bad']);
  });

  it('reports busy when every model is overloaded', async () => {
    const error = await ask(['busy', 'busy']).catch((cause: unknown) => cause);
    expect(isBusy(error)).toBe(true);
  });
});

it('isWorthRetrying', () => {
  expect([404, 429, 500, 503].map((status) => isWorthRetrying({ status }))).toEqual([true, true, true, true]);
  expect([400, 401, 403].map((status) => isWorthRetrying({ status }))).toEqual([false, false, false]);
  expect(isWorthRetrying(new Error('timed out'))).toBe(true);
});

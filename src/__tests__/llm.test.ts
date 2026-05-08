import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { callLLM } from '../services/llm';
import type { LLMResponse } from '../services/llm';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function mockFetch(body: unknown, status = 200) {
  const response = {
    ok: status >= 200 && status < 300,
    status,
    json: vi.fn().mockResolvedValue(body),
  };
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response));
}

function anthropicResponse(text: string) {
  return { content: [{ text }] };
}

const VALID_RESPONSE: LLMResponse = {
  message: 'Added nodes',
  actions: [
    {
      type: 'add_node',
      tempId: 'n0',
      nodeType: 'task',
      label: 'My Task',
      x: 200,
      y: 200,
    },
    {
      type: 'add_connection',
      sourceRef: 'node-1',
      targetRef: 'n0',
    },
  ],
};

// ─── Tests ────────────────────────────────────────────────────────────────────

beforeEach(() => {
  vi.restoreAllMocks();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('callLLM — successful responses', () => {
  it('returns parsed JSON from a clean JSON string', async () => {
    mockFetch(anthropicResponse(JSON.stringify(VALID_RESPONSE)));
    const result = await callLLM('Add a task', '{}', 300, 200, 'test-key');
    expect(result.message).toBe('Added nodes');
    expect(result.actions).toHaveLength(2);
  });

  it('strips markdown fences from the response text', async () => {
    const wrapped = '```json\n' + JSON.stringify(VALID_RESPONSE) + '\n```';
    mockFetch(anthropicResponse(wrapped));
    const result = await callLLM('Add a task', '{}', 300, 200, 'test-key');
    expect(result.message).toBe('Added nodes');
  });

  it('handles informational responses with empty actions array', async () => {
    const infoResponse: LLMResponse = {
      message: 'A claim workflow typically has these steps…',
      actions: [],
    };
    mockFetch(anthropicResponse(JSON.stringify(infoResponse)));
    const result = await callLLM('What steps?', '{}', 300, 200, 'test-key');
    expect(result.actions).toHaveLength(0);
    expect(result.message).toBeTruthy();
  });

  it('sends the correct model and api-key headers', async () => {
    mockFetch(anthropicResponse(JSON.stringify(VALID_RESPONSE)));
    await callLLM('Add a task', '{}', 300, 200, 'my-secret-key');
    const fetchCall = vi.mocked(fetch).mock.calls[0];
    const init = fetchCall[1] as RequestInit;
    const headers = init.headers as Record<string, string>;
    expect(headers['x-api-key']).toBe('my-secret-key');
    expect(headers['anthropic-version']).toBeDefined();
  });

  it('sends the workflow JSON in the request body', async () => {
    mockFetch(anthropicResponse(JSON.stringify(VALID_RESPONSE)));
    const workflowJson = JSON.stringify({ nodes: [], connections: [] });
    await callLLM('Add a task', workflowJson, 300, 200, 'key');
    const fetchCall = vi.mocked(fetch).mock.calls[0];
    // Parse the body and check the system prompt string (unescaped) contains the workflow JSON
    const body = JSON.parse(fetchCall[1]!.body as string);
    expect(body.system).toContain(workflowJson);
  });
});

describe('callLLM — error handling', () => {
  it('throws when the API returns a non-ok status', async () => {
    mockFetch({ error: { message: 'authentication_error' } }, 401);
    await expect(callLLM('Test', '{}', 0, 0, 'bad-key')).rejects.toThrow('authentication_error');
  });

  it('throws a friendly message when response is not JSON', async () => {
    mockFetch(anthropicResponse('This is plain text, no JSON here.'));
    await expect(callLLM('Test', '{}', 0, 0, 'key')).rejects.toThrow(
      /unexpected response/i,
    );
  });

  it('throws a friendly message when JSON is malformed', async () => {
    // Must have matching braces so the regex matches, but the content is invalid JSON
    mockFetch(anthropicResponse('{broken: json}'));
    await expect(callLLM('Test', '{}', 0, 0, 'key')).rejects.toThrow(
      /could not parse/i,
    );
  });

  it('throws when fetch itself rejects (network error)', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('Network Error')));
    await expect(callLLM('Test', '{}', 0, 0, 'key')).rejects.toThrow('Network Error');
  });
});

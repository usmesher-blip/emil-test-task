import { NodeType } from '../types';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface LLMAddNodeAction {
  type: 'add_node';
  tempId?: string;
  nodeType: NodeType;
  label: string;
  taskName?: string;
  variables?: Array<{ key: string; value: string }>;
  x?: number;
  y?: number;
}

export interface LLMAddConnectionAction {
  type: 'add_connection';
  sourceRef: string; // existing node id OR tempId of a new node
  targetRef: string;
}

export type LLMAction = LLMAddNodeAction | LLMAddConnectionAction;

export interface LLMResponse {
  message: string;
  actions: LLMAction[];
}

// ─── Constants ────────────────────────────────────────────────────────────────

// Use a local Vite proxy path to avoid CORS — the dev server forwards to api.anthropic.com
const API_URL = '/api/anthropic/v1/messages';
const MODEL = 'claude-haiku-4-5-20251001';

// ─── Main call ────────────────────────────────────────────────────────────────

export async function callLLM(
  userMessage: string,
  workflowJson: string,
  nextX: number,
  avgY: number,
  apiKey: string,
): Promise<LLMResponse> {
  const response = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 2048,
      system: buildSystemPrompt(workflowJson, nextX, avgY),
      messages: [{ role: 'user', content: userMessage }],
    }),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({})) as { error?: { message?: string } };
    throw new Error(err.error?.message ?? `API error ${response.status}`);
  }

  const data = await response.json() as { content: Array<{ text: string }> };
  const text = data.content[0]?.text ?? '';

  return parseResponse(text);
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function parseResponse(text: string): LLMResponse {
  // Strip markdown code fences if present
  const stripped = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  const jsonMatch = stripped.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error('The AI returned an unexpected response. Please try again.');
  try {
    return JSON.parse(jsonMatch[0]) as LLMResponse;
  } catch {
    throw new Error('Could not parse the AI response as JSON. Please try again.');
  }
}

function buildSystemPrompt(workflowJson: string, nextX: number, avgY: number): string {
  return `\
You are an AI assistant embedded in an insurance process workflow editor. \
Help users build and modify BPMN-like insurance workflows using natural language.

## Current Workflow (JSON)
${workflowJson}

## Available Node Types
Basic:
  "start"               — Start event (circle 60×60)
  "task"                — Generic task (rect 160×60)
  "end"                 — End event (circle 60×60)

Insurance-specific (rect 170×70):
  "create-account"      — Create a customer account
  "create-policy"       — Create an insurance policy
  "create-document"     — Generate a document
  "send-email"          — Send an email notification
  "process-claim"       — Process an insurance claim
  "verify-coverage"     — Verify policy coverage
  "send-notification"   — Send a notification
  "calculate-premium"   — Calculate insurance premium

## Response Format
Respond with ONLY a valid JSON object — no markdown fences, no explanation outside it:

{
  "message": "Human-readable summary shown in chat UI",
  "actions": [
    {
      "type": "add_node",
      "tempId": "n0",
      "nodeType": "verify-coverage",
      "label": "Verify Coverage",
      "taskName": "Verify Policy Coverage for Claim",
      "variables": [{"key": "claimType", "value": "waterDamage"}],
      "x": ${nextX},
      "y": ${avgY}
    },
    {
      "type": "add_connection",
      "sourceRef": "<existing-node-id OR tempId>",
      "targetRef": "n0"
    }
  ]
}

## Canvas Placement
- Start new sequences at approximately x=${nextX}, y=${avgY}
- Space nodes 220 px apart horizontally; 120 px vertically for stacked sequences
- Reference existing node IDs exactly as they appear in the workflow JSON above

## Rules
1. Modification requests → generate nodes + connections as actions
2. Informational questions → answer in "message", set "actions" to []
3. Prefer the most specific insurance node type over generic "task"
4. Always chain new nodes with add_connection actions
5. Use relevant variables: claimType, policyId, isUrgent, damageType, denialReason, etc.
6. tempId values must be unique (n0, n1, n2, …)
7. sourceRef / targetRef can be an existing node id OR a tempId from this response`;
}

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { callLLM, LLMAction, LLMAddNodeAction, LLMAddConnectionAction } from '../services/llm';
import { useWorkflowStore } from '../store/workflowStore';
import { NodeType } from '../types';

// ─── Types ────────────────────────────────────────────────────────────────────

interface ChatMessage {
  role: 'user' | 'assistant' | 'error';
  content: string;
  actionsApplied?: number;
}

const API_KEY_STORAGE = 'wf_anthropic_key';
const VALID_NODE_TYPES = new Set<string>([
  'start', 'task', 'end',
  'create-account', 'create-policy', 'create-document', 'send-email',
  'process-claim', 'verify-coverage', 'send-notification', 'calculate-premium',
]);

// ─── Action applicator ────────────────────────────────────────────────────────

function applyActions(actions: LLMAction[]): number {
  const store = useWorkflowStore.getState();
  const { nodes } = store;
  const tempIdMap = new Map<string, string>(); // tempId → real nodeId
  let applied = 0;

  // Compute smart default placement
  const maxX = nodes.length ? Math.max(...nodes.map((n) => n.x + n.width)) + 60 : 200;
  const avgY = nodes.length
    ? Math.round(nodes.reduce((s, n) => s + n.y + n.height / 2, 0) / nodes.length)
    : 200;

  for (const action of actions) {
    try {
      if (action.type === 'add_node') {
        const a = action as LLMAddNodeAction;
        const nodeType: NodeType = VALID_NODE_TYPES.has(a.nodeType) ? a.nodeType as NodeType : 'task';
        const x = typeof a.x === 'number' && a.x > 0 ? a.x : maxX;
        const y = typeof a.y === 'number' && a.y > 0 ? a.y : avgY;

        const realId = store.addNode(nodeType, x, y);

        if (a.label) store.updateNodeLabel(realId, a.label);
        if (a.taskName) store.updateNodeTaskName(realId, a.taskName);
        if (a.variables?.length) store.updateNodeVariables(realId, a.variables);
        if (a.tempId) tempIdMap.set(a.tempId, realId);
        applied++;
      } else if (action.type === 'add_connection') {
        const a = action as LLMAddConnectionAction;
        const sourceId = tempIdMap.get(a.sourceRef) ?? a.sourceRef;
        const targetId = tempIdMap.get(a.targetRef) ?? a.targetRef;

        // Validate both nodes exist
        const allNodes = useWorkflowStore.getState().nodes;
        const srcExists = allNodes.some((n) => n.id === sourceId);
        const tgtExists = allNodes.some((n) => n.id === targetId);

        if (srcExists && tgtExists) {
          store.addConnection(sourceId, targetId);
          applied++;
        }
      }
    } catch {
      // Skip malformed action silently; overall error shown if 0 actions applied
    }
  }
  return applied;
}

// ─── Component ────────────────────────────────────────────────────────────────

const ChatPanel: React.FC = () => {
  const envKey = (import.meta.env.VITE_ANTHROPIC_API_KEY as string | undefined) ?? '';
  const [apiKey, setApiKey] = useState<string>(
    () => localStorage.getItem(API_KEY_STORAGE) ?? envKey,
  );
  const [keyDraft, setKeyDraft] = useState('');
  const [showKeyForm, setShowKeyForm] = useState(!apiKey);

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      content:
        'Hi! I can modify your insurance workflow using natural language.\n\nTry:\n• "Add steps for a water damage claim"\n• "Insert Verify Coverage after the Start node"\n• "What tasks are needed for a car accident claim?"',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const exportWorkflow = useWorkflowStore((s) => s.exportWorkflow);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const saveKey = () => {
    const k = keyDraft.trim();
    if (!k) return;
    setApiKey(k);
    localStorage.setItem(API_KEY_STORAGE, k);
    setShowKeyForm(false);
    setKeyDraft('');
  };

  const send = useCallback(async () => {
    const text = input.trim();
    if (!text || loading) return;

    if (!apiKey) {
      setShowKeyForm(true);
      return;
    }

    setInput('');
    setMessages((prev) => [...prev, { role: 'user', content: text }]);
    setLoading(true);

    try {
      const workflow = exportWorkflow();
      const { nodes } = workflow;
      const nextX = nodes.length ? Math.max(...nodes.map((n) => n.x + n.width)) + 60 : 200;
      const avgY = nodes.length
        ? Math.round(nodes.reduce((s, n) => s + n.y + n.height / 2, 0) / nodes.length)
        : 200;

      const result = await callLLM(text, JSON.stringify(workflow, null, 2), nextX, avgY, apiKey);
      const applied = result.actions.length > 0 ? applyActions(result.actions) : 0;

      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: result.message, actionsApplied: applied },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { role: 'error', content: err instanceof Error ? err.message : 'Unknown error' },
      ]);
    } finally {
      setLoading(false);
    }
  }, [input, loading, apiKey, exportWorkflow]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  return (
    <div
      data-testid="chat-panel"
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: 300,
        background: '#0d1117',
        borderTop: '1px solid #1f2937',
        flexShrink: 0,
      }}
    >
      {/* Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          padding: '7px 14px',
          borderBottom: '1px solid #1f2937',
          background: '#030712',
          flexShrink: 0,
        }}
      >
        <span style={{ fontSize: 14 }}>✦</span>
        <span style={{ color: '#38bdf8', fontWeight: 700, fontSize: 13 }}>AI Assistant</span>
        <span style={{ color: '#374151', fontSize: 11, marginLeft: 4 }}>
          powered by Claude · natural language workflow editing
        </span>
        <div style={{ marginLeft: 'auto', display: 'flex', gap: 6, alignItems: 'center' }}>
          {apiKey && (
            <span style={{ color: '#22c55e', fontSize: 11 }}>● API key set</span>
          )}
          <button
            onClick={() => setShowKeyForm((v) => !v)}
            style={smallBtn}
            title="Configure API key"
          >
            {apiKey ? '🔑 Change key' : '🔑 Set API key'}
          </button>
        </div>
      </div>

      {/* API key form */}
      {showKeyForm && (
        <div
          style={{
            padding: '10px 14px',
            borderBottom: '1px solid #1f2937',
            background: '#111827',
            display: 'flex',
            gap: 8,
            alignItems: 'center',
            flexShrink: 0,
          }}
        >
          <span style={{ color: '#9ca3af', fontSize: 12, whiteSpace: 'nowrap' }}>
            Anthropic API key:
          </span>
          <input
            type="password"
            value={keyDraft}
            onChange={(e) => setKeyDraft(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && saveKey()}
            placeholder="sk-ant-..."
            autoFocus
            style={{
              flex: 1,
              background: '#1f2937',
              border: '1px solid #374151',
              borderRadius: 5,
              color: '#f3f4f6',
              padding: '4px 8px',
              fontSize: 12,
              outline: 'none',
            }}
          />
          <button onClick={saveKey} style={{ ...smallBtn, borderColor: '#3b82f6', color: '#93c5fd' }}>
            Save
          </button>
          <button onClick={() => setShowKeyForm(false)} style={smallBtn}>
            Cancel
          </button>
        </div>
      )}

      {/* Messages */}
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '10px 14px',
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
        }}
      >
        {messages.map((msg, i) => (
          <MessageBubble key={i} msg={msg} />
        ))}
        {loading && <TypingIndicator />}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div
        style={{
          display: 'flex',
          gap: 8,
          padding: '8px 14px',
          borderTop: '1px solid #1f2937',
          flexShrink: 0,
        }}
      >
        <textarea
          ref={textareaRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder='Ask me to modify the workflow… (Enter to send, Shift+Enter for newline)'
          rows={2}
          disabled={loading}
          style={{
            flex: 1,
            background: '#1f2937',
            border: '1px solid #374151',
            borderRadius: 6,
            color: '#f3f4f6',
            padding: '6px 10px',
            fontSize: 12,
            resize: 'none',
            outline: 'none',
            fontFamily: 'inherit',
            lineHeight: 1.4,
            opacity: loading ? 0.6 : 1,
          }}
        />
        <button
          onClick={send}
          disabled={loading || !input.trim()}
          style={{
            background: loading || !input.trim() ? '#1f2937' : '#2563eb',
            border: '1px solid',
            borderColor: loading || !input.trim() ? '#374151' : '#3b82f6',
            borderRadius: 6,
            color: loading || !input.trim() ? '#4b5563' : '#fff',
            padding: '0 16px',
            fontSize: 13,
            cursor: loading || !input.trim() ? 'not-allowed' : 'pointer',
            transition: 'background 0.15s, color 0.15s',
            flexShrink: 0,
          }}
        >
          {loading ? '…' : '▶ Send'}
        </button>
      </div>
    </div>
  );
};

// ─── Sub-components ───────────────────────────────────────────────────────────

const MessageBubble: React.FC<{ msg: ChatMessage }> = ({ msg }) => {
  const isUser = msg.role === 'user';
  const isError = msg.role === 'error';

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: isUser ? 'flex-end' : 'flex-start',
        gap: 4,
      }}
    >
      <div
        style={{
          maxWidth: '82%',
          padding: '7px 11px',
          borderRadius: isUser ? '12px 12px 3px 12px' : '12px 12px 12px 3px',
          background: isError ? '#450a0a' : isUser ? '#1d4ed8' : '#1f2937',
          border: `1px solid ${isError ? '#7f1d1d' : isUser ? '#2563eb' : '#374151'}`,
          color: isError ? '#fca5a5' : '#f3f4f6',
          fontSize: 12,
          lineHeight: 1.5,
          whiteSpace: 'pre-wrap',
          wordBreak: 'break-word',
        }}
      >
        {msg.content}
      </div>
      {!isUser && typeof msg.actionsApplied === 'number' && msg.actionsApplied > 0 && (
        <span style={{ fontSize: 10, color: '#22c55e', paddingLeft: 4 }}>
          ✓ {msg.actionsApplied} change{msg.actionsApplied !== 1 ? 's' : ''} applied to canvas
        </span>
      )}
    </div>
  );
};

const TypingIndicator: React.FC = () => (
  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 4 }}>
    <div
      style={{
        padding: '7px 14px',
        borderRadius: '12px 12px 12px 3px',
        background: '#1f2937',
        border: '1px solid #374151',
        color: '#6b7280',
        fontSize: 12,
        letterSpacing: 3,
      }}
    >
      ···
    </div>
  </div>
);

const smallBtn: React.CSSProperties = {
  background: '#1f2937',
  border: '1px solid #374151',
  borderRadius: 5,
  color: '#9ca3af',
  fontSize: 11,
  cursor: 'pointer',
  padding: '3px 9px',
  whiteSpace: 'nowrap',
};

export default ChatPanel;

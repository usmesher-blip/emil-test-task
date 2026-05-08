# BPMN Workflow Editor

AI-powered BPMN-like Workflow Editor — EMIL Group coding challenge submission.

## Quick Start

```bash
npm install
npm run dev        # dev server → http://localhost:5173
npm run build      # production build → dist/
npm run preview    # preview production build
```

## Part 2 Setup — AI Chat (Anthropic API key required)

```bash
cp .env.example .env.local
# Edit .env.local and paste your Anthropic API key:
# VITE_ANTHROPIC_API_KEY=sk-ant-...
```

> **No key in `.env.local`?** No problem — click **✦ AI Chat** in the toolbar and paste your key directly into the in-app prompt. The key is saved to `localStorage` so you only need to do this once.

---

## Part 1 — Mini BPMN Workflow Editor (`<workflow-editor>`)

A fully functional, embeddable **Web Component** built with React 18 + TypeScript + Zustand.

### Features

| Feature | Details |
|---|---|
| **Basic nodes** | Start (green circle), Task (blue rect), End (red double-ring circle) |
| **Insurance custom nodes** | Create Account, Create Policy, Create Document, Send Email, Process Claim, Verify Coverage, Send Notification, Calculate Premium |
| **Custom node properties** | Task name + key/value Variables (editable in the right panel) |
| **Drag nodes** | Click and drag any node to reposition it |
| **Connect nodes** | Hover a node → click the cyan output port → click the target node |
| **Delete connections** | Hover an arrow → it turns red → click to remove |
| **Delete nodes** | Select a node → press `Delete`/`Backspace`, or click **Delete Node** in the panel |
| **Auto-cleanup** | Removing a node also removes all its connections |
| **Pan canvas** | Click-drag on the empty background |
| **Zoom canvas** | Scroll wheel (zooms toward cursor) |
| **Export JSON** | Downloads `workflow.json` |
| **Import JSON** | Load a previously exported workflow file |

---

## Part 2 — AI Chatbot Integration

A Claude-powered chat panel embedded at the bottom of the editor.

### Features

| Feature | Details |
|---|---|
| **Natural language commands** | Describe what you want — Claude builds it |
| **Automatic node creation** | Adds correctly-typed nodes with labels + variables |
| **Automatic connections** | Chains new nodes into a logical sequence |
| **Insurance domain knowledge** | Understands claims, policies, premiums, denials |
| **Real-time feedback** | Shows "N changes applied to canvas" after each command |
| **Error handling** | Clear error messages for API failures or malformed responses |
| **API key management** | Set via `.env.local` or enter in-app (persisted to `localStorage`) |

### Example commands

```
"Add steps for processing a water damage claim"
"Insert a Verify Coverage task right after the Start node"
"What tasks are needed for a denied claim due to policy expiration?"
"Add a full car accident claim flow with all required steps"
"Create an account creation workflow with email confirmation"
```

### How it works

1. **User types** a natural language command in the chat panel
2. **Claude receives** the request + the full current workflow JSON + insurance context
3. **Claude responds** with a structured JSON object containing `actions` (add_node, add_connection)
4. **The editor applies** actions directly to the Zustand store — nodes and arrows appear instantly
5. **Feedback** shows how many changes were applied

### LLM response format

```jsonc
{
  "message": "Added 3 tasks for water damage claim processing",
  "actions": [
    {
      "type": "add_node",
      "tempId": "n0",
      "nodeType": "verify-coverage",
      "label": "Verify Coverage",
      "taskName": "Verify Water Damage Policy Coverage",
      "variables": [{"key": "claimType", "value": "waterDamage"}],
      "x": 500, "y": 200
    },
    {
      "type": "add_connection",
      "sourceRef": "node-1",   // existing node id
      "targetRef": "n0"        // tempId of newly added node
    }
  ]
}
```

---

## Architecture

```
src/
├── types/index.ts              # WorkflowNode, WorkflowConnection, NodeType
├── store/workflowStore.ts      # Zustand store — all state + actions
├── services/
│   └── llm.ts                  # Claude API client + system prompt builder
├── utils/
│   ├── nodeConfig.ts           # Per-type colors, sizes, labels, icons
│   └── geometry.ts             # Port positions + Bezier path helpers
├── components/
│   ├── Canvas.tsx              # SVG canvas: pan/zoom/drag/connect
│   ├── NodeShape.tsx           # SVG node renderer (circle + rect)
│   ├── ConnectionLine.tsx      # Bezier arrow with click-to-delete
│   ├── Toolbar.tsx             # Left sidebar — add-node buttons
│   ├── PropertiesPanel.tsx     # Right sidebar — label, task name, variables
│   └── ChatPanel.tsx           # Bottom chat panel — AI assistant
├── WorkflowEditor.tsx          # Root layout + toolbar + chat toggle
├── web-component.tsx           # CustomElement wrapping React in Shadow DOM
└── main.ts                     # Registers <workflow-editor>
```

## Tech stack

- **React 18** + **TypeScript**
- **Vite 5** — bundler / dev server
- **Zustand 4** — lightweight state management
- **Claude API** (`claude-3-5-haiku-20241022`) — natural language workflow modification
- **Pure SVG** canvas — no BPMN library used
- **Web Components** Custom Elements API with Shadow DOM

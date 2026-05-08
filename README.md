# BPMN Workflow Editor

AI-powered BPMN-like Workflow Editor — EMIL Group coding challenge submission.

## Quick Start

```bash
npm install
npm run dev        # dev server at http://localhost:5173
npm run build      # production build → dist/
npm run preview    # preview the production build
```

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
| **Clear** | Remove all nodes and connections |

### Web Component usage

```html
<script type="module" src="/dist/assets/index-*.js"></script>
<workflow-editor style="display:block; width:100%; height:100vh;"></workflow-editor>
```

The component uses Shadow DOM — all styles are self-contained.

### Architecture

```
src/
├── types/index.ts           # WorkflowNode, WorkflowConnection, NodeType, etc.
├── store/workflowStore.ts   # Zustand store — all state + actions
├── utils/
│   ├── nodeConfig.ts        # Per-type colors, sizes, labels, icons
│   └── geometry.ts          # Port positions + Bezier path helpers
├── components/
│   ├── Canvas.tsx           # SVG canvas: pan/zoom/drag/connect interactions
│   ├── NodeShape.tsx        # SVG node renderer (circle + rect variants)
│   ├── ConnectionLine.tsx   # Bezier arrow with hit-area for click-to-delete
│   ├── Toolbar.tsx          # Left sidebar — add-node buttons
│   └── PropertiesPanel.tsx  # Right sidebar — label, task name, variables
├── WorkflowEditor.tsx       # Root layout + import/export/clear toolbar
├── web-component.tsx        # CustomElement wrapping React in Shadow DOM
└── main.ts                  # Registers <workflow-editor>
```

### JSON schema

```jsonc
{
  "nodes": [
    {
      "id": "node-1",
      "type": "start",           // BasicNodeType | CustomNodeType
      "x": 120, "y": 80,
      "width": 60, "height": 60,
      "label": "Start",
      "taskName": "...",         // custom nodes only
      "variables": [             // custom nodes only
        { "key": "claimType", "value": "waterDamage" }
      ]
    }
  ],
  "connections": [
    { "id": "conn-1", "sourceId": "node-1", "targetId": "node-2" }
  ]
}
```

## Tech stack

- **React 18** + **TypeScript**
- **Vite 5** — bundler/dev server
- **Zustand 4** — lightweight state management
- **Pure SVG** canvas — no BPMN library used
- **Web Components** Custom Elements API with Shadow DOM

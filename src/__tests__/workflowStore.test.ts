import { describe, it, expect, beforeEach } from 'vitest';
import { useWorkflowStore } from '../store/workflowStore';

// Helper to get a fresh store snapshot after each mutation
const store = () => useWorkflowStore.getState();

beforeEach(() => {
  // Reset to empty state before each test
  store().clearWorkflow();
});

// ─── addNode ──────────────────────────────────────────────────────────────────

describe('addNode', () => {
  it('adds a node and returns its ID', () => {
    const id = store().addNode('task', 100, 200);
    expect(id).toMatch(/^node-\d+$/);
    expect(store().nodes).toHaveLength(1);
    expect(store().nodes[0].id).toBe(id);
  });

  it('stores correct coordinates', () => {
    const id = store().addNode('task', 150, 250);
    const node = store().nodes.find((n) => n.id === id)!;
    expect(node.x).toBe(150);
    expect(node.y).toBe(250);
  });

  it('uses node config dimensions for task', () => {
    const id = store().addNode('task', 0, 0);
    const node = store().nodes.find((n) => n.id === id)!;
    expect(node.width).toBe(160);
    expect(node.height).toBe(60);
  });

  it('uses circle dimensions for start node', () => {
    const id = store().addNode('start', 0, 0);
    const node = store().nodes.find((n) => n.id === id)!;
    expect(node.width).toBe(60);
    expect(node.height).toBe(60);
  });

  it('sets taskName and variables for custom node types', () => {
    const id = store().addNode('process-claim', 0, 0);
    const node = store().nodes.find((n) => n.id === id)!;
    expect(node.taskName).toBeDefined();
    expect(Array.isArray(node.variables)).toBe(true);
  });

  it('does NOT set taskName/variables for basic node types', () => {
    const id = store().addNode('task', 0, 0);
    const node = store().nodes.find((n) => n.id === id)!;
    expect(node.taskName).toBeUndefined();
    expect(node.variables).toBeUndefined();
  });

  it('accumulates multiple nodes', () => {
    store().addNode('start', 0, 0);
    store().addNode('task', 200, 0);
    store().addNode('end', 400, 0);
    expect(store().nodes).toHaveLength(3);
  });
});

// ─── moveNode ─────────────────────────────────────────────────────────────────

describe('moveNode', () => {
  it('updates node coordinates', () => {
    const id = store().addNode('task', 100, 100);
    store().moveNode(id, 300, 400);
    const node = store().nodes.find((n) => n.id === id)!;
    expect(node.x).toBe(300);
    expect(node.y).toBe(400);
  });

  it('does not affect other nodes', () => {
    const id1 = store().addNode('task', 0, 0);
    const id2 = store().addNode('task', 100, 100);
    store().moveNode(id1, 999, 999);
    const node2 = store().nodes.find((n) => n.id === id2)!;
    expect(node2.x).toBe(100);
    expect(node2.y).toBe(100);
  });
});

// ─── removeNode ───────────────────────────────────────────────────────────────

describe('removeNode', () => {
  it('removes the node from the list', () => {
    const id = store().addNode('task', 0, 0);
    store().removeNode(id);
    expect(store().nodes.find((n) => n.id === id)).toBeUndefined();
  });

  it('removes all connections where node is source', () => {
    const id1 = store().addNode('start', 0, 0);
    const id2 = store().addNode('task', 200, 0);
    store().addConnection(id1, id2);
    expect(store().connections).toHaveLength(1);
    store().removeNode(id1);
    expect(store().connections).toHaveLength(0);
  });

  it('removes all connections where node is target', () => {
    const id1 = store().addNode('start', 0, 0);
    const id2 = store().addNode('task', 200, 0);
    store().addConnection(id1, id2);
    store().removeNode(id2);
    expect(store().connections).toHaveLength(0);
  });

  it('clears selectedNodeId when selected node is removed', () => {
    const id = store().addNode('task', 0, 0);
    store().selectNode(id);
    expect(store().selectedNodeId).toBe(id);
    store().removeNode(id);
    expect(store().selectedNodeId).toBeNull();
  });

  it('preserves selectedNodeId when a different node is removed', () => {
    const id1 = store().addNode('task', 0, 0);
    const id2 = store().addNode('task', 200, 0);
    store().selectNode(id1);
    store().removeNode(id2);
    expect(store().selectedNodeId).toBe(id1);
  });
});

// ─── selectNode ───────────────────────────────────────────────────────────────

describe('selectNode', () => {
  it('sets selectedNodeId', () => {
    const id = store().addNode('task', 0, 0);
    store().selectNode(id);
    expect(store().selectedNodeId).toBe(id);
  });

  it('clears selectedNodeId when passed null', () => {
    const id = store().addNode('task', 0, 0);
    store().selectNode(id);
    store().selectNode(null);
    expect(store().selectedNodeId).toBeNull();
  });
});

// ─── update actions ───────────────────────────────────────────────────────────

describe('updateNodeLabel', () => {
  it('updates the label of a node', () => {
    const id = store().addNode('task', 0, 0);
    store().updateNodeLabel(id, 'My Task');
    expect(store().nodes.find((n) => n.id === id)!.label).toBe('My Task');
  });
});

describe('updateNodeTaskName', () => {
  it('updates taskName', () => {
    const id = store().addNode('process-claim', 0, 0);
    store().updateNodeTaskName(id, 'Handle Water Claim');
    expect(store().nodes.find((n) => n.id === id)!.taskName).toBe('Handle Water Claim');
  });
});

describe('updateNodeVariables', () => {
  it('replaces the variables array', () => {
    const id = store().addNode('process-claim', 0, 0);
    store().updateNodeVariables(id, [{ key: 'claimType', value: 'water' }]);
    const vars = store().nodes.find((n) => n.id === id)!.variables!;
    expect(vars).toHaveLength(1);
    expect(vars[0]).toEqual({ key: 'claimType', value: 'water' });
  });
});

// ─── addConnection ────────────────────────────────────────────────────────────

describe('addConnection', () => {
  it('creates a connection between two nodes', () => {
    const id1 = store().addNode('start', 0, 0);
    const id2 = store().addNode('task', 200, 0);
    store().addConnection(id1, id2);
    expect(store().connections).toHaveLength(1);
    expect(store().connections[0].sourceId).toBe(id1);
    expect(store().connections[0].targetId).toBe(id2);
  });

  it('does not allow self-connections', () => {
    const id = store().addNode('task', 0, 0);
    store().addConnection(id, id);
    expect(store().connections).toHaveLength(0);
  });

  it('does not allow duplicate connections', () => {
    const id1 = store().addNode('start', 0, 0);
    const id2 = store().addNode('task', 200, 0);
    store().addConnection(id1, id2);
    store().addConnection(id1, id2);
    expect(store().connections).toHaveLength(1);
  });

  it('allows reverse connection (id2 → id1) when id1→id2 exists', () => {
    const id1 = store().addNode('task', 0, 0);
    const id2 = store().addNode('task', 200, 0);
    store().addConnection(id1, id2);
    store().addConnection(id2, id1);
    expect(store().connections).toHaveLength(2);
  });
});

// ─── removeConnection ─────────────────────────────────────────────────────────

describe('removeConnection', () => {
  it('removes a connection by ID', () => {
    const id1 = store().addNode('start', 0, 0);
    const id2 = store().addNode('task', 200, 0);
    store().addConnection(id1, id2);
    const connId = store().connections[0].id;
    store().removeConnection(connId);
    expect(store().connections).toHaveLength(0);
  });
});

// ─── exportWorkflow / importWorkflow ─────────────────────────────────────────

describe('exportWorkflow', () => {
  it('returns nodes and connections snapshot', () => {
    const id1 = store().addNode('start', 0, 0);
    const id2 = store().addNode('task', 200, 0);
    store().addConnection(id1, id2);
    const data = store().exportWorkflow();
    expect(data.nodes).toHaveLength(2);
    expect(data.connections).toHaveLength(1);
  });

  it('returns empty arrays on an empty workflow', () => {
    const data = store().exportWorkflow();
    expect(data.nodes).toHaveLength(0);
    expect(data.connections).toHaveLength(0);
  });
});

describe('importWorkflow', () => {
  it('replaces current state with imported data', () => {
    store().addNode('start', 0, 0);
    store().importWorkflow({
      nodes: [
        {
          id: 'node-imported-1',
          type: 'task',
          x: 10,
          y: 20,
          width: 160,
          height: 60,
          label: 'Imported Task',
        },
      ],
      connections: [],
    });
    expect(store().nodes).toHaveLength(1);
    expect(store().nodes[0].id).toBe('node-imported-1');
    expect(store().nodes[0].label).toBe('Imported Task');
  });

  it('clears selectedNodeId on import', () => {
    const id = store().addNode('task', 0, 0);
    store().selectNode(id);
    store().importWorkflow({ nodes: [], connections: [] });
    expect(store().selectedNodeId).toBeNull();
  });
});

// ─── clearWorkflow ────────────────────────────────────────────────────────────

describe('clearWorkflow', () => {
  it('resets nodes, connections, and selection', () => {
    const id = store().addNode('task', 0, 0);
    store().selectNode(id);
    store().clearWorkflow();
    expect(store().nodes).toHaveLength(0);
    expect(store().connections).toHaveLength(0);
    expect(store().selectedNodeId).toBeNull();
  });
});

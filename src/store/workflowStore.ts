import { create } from 'zustand';
import { WorkflowNode, WorkflowConnection, NodeType, WorkflowData, NodeVariable } from '../types';
import { getNodeConfig } from '../utils/nodeConfig';

let _nodeCounter = 0;
let _connCounter = 0;
const newNodeId = () => `node-${++_nodeCounter}`;
const newConnId = () => `conn-${++_connCounter}`;

interface WorkflowStore {
  nodes: WorkflowNode[];
  connections: WorkflowConnection[];
  selectedNodeId: string | null;

  addNode: (type: NodeType, x: number, y: number) => string;
  moveNode: (id: string, x: number, y: number) => void;
  removeNode: (id: string) => void;
  selectNode: (id: string | null) => void;
  updateNodeLabel: (id: string, label: string) => void;
  updateNodeTaskName: (id: string, taskName: string) => void;
  updateNodeVariables: (id: string, variables: NodeVariable[]) => void;

  addConnection: (sourceId: string, targetId: string) => void;
  removeConnection: (id: string) => void;

  exportWorkflow: () => WorkflowData;
  importWorkflow: (data: WorkflowData) => void;
  clearWorkflow: () => void;
}

export const useWorkflowStore = create<WorkflowStore>((set, get) => ({
  nodes: [],
  connections: [],
  selectedNodeId: null,

  addNode: (type, x, y) => {
    const config = getNodeConfig(type);
    const id = newNodeId();
    const node: WorkflowNode = {
      id,
      type,
      x,
      y,
      width: config.width,
      height: config.height,
      label: config.label,
      taskName: config.category === 'custom' ? config.label : undefined,
      variables: config.category === 'custom' ? [] : undefined,
    };
    set((state) => ({ nodes: [...state.nodes, node] }));
    return id;
  },

  moveNode: (id, x, y) => {
    set((state) => ({
      nodes: state.nodes.map((n) => (n.id === id ? { ...n, x, y } : n)),
    }));
  },

  removeNode: (id) => {
    set((state) => ({
      nodes: state.nodes.filter((n) => n.id !== id),
      connections: state.connections.filter((c) => c.sourceId !== id && c.targetId !== id),
      selectedNodeId: state.selectedNodeId === id ? null : state.selectedNodeId,
    }));
  },

  selectNode: (id) => set({ selectedNodeId: id }),

  updateNodeLabel: (id, label) => {
    set((state) => ({
      nodes: state.nodes.map((n) => (n.id === id ? { ...n, label } : n)),
    }));
  },

  updateNodeTaskName: (id, taskName) => {
    set((state) => ({
      nodes: state.nodes.map((n) => (n.id === id ? { ...n, taskName } : n)),
    }));
  },

  updateNodeVariables: (id, variables) => {
    set((state) => ({
      nodes: state.nodes.map((n) => (n.id === id ? { ...n, variables } : n)),
    }));
  },

  addConnection: (sourceId, targetId) => {
    const { connections } = get();
    if (sourceId === targetId) return;
    if (connections.some((c) => c.sourceId === sourceId && c.targetId === targetId)) return;
    set((state) => ({
      connections: [...state.connections, { id: newConnId(), sourceId, targetId }],
    }));
  },

  removeConnection: (id) => {
    set((state) => ({
      connections: state.connections.filter((c) => c.id !== id),
    }));
  },

  exportWorkflow: () => {
    const { nodes, connections } = get();
    return { nodes, connections };
  },

  importWorkflow: (data) => {
    set({ nodes: data.nodes, connections: data.connections, selectedNodeId: null });
  },

  clearWorkflow: () => {
    set({ nodes: [], connections: [], selectedNodeId: null });
  },
}));

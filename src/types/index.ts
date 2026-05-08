export type BasicNodeType = 'start' | 'task' | 'end';

export type CustomNodeType =
  | 'create-account'
  | 'create-policy'
  | 'create-document'
  | 'send-email'
  | 'process-claim'
  | 'verify-coverage'
  | 'send-notification'
  | 'calculate-premium';

export type NodeType = BasicNodeType | CustomNodeType;

export interface NodeVariable {
  key: string;
  value: string;
}

export interface WorkflowNode {
  id: string;
  type: NodeType;
  x: number;
  y: number;
  width: number;
  height: number;
  label: string;
  taskName?: string;
  variables?: NodeVariable[];
}

export interface WorkflowConnection {
  id: string;
  sourceId: string;
  targetId: string;
}

export interface WorkflowData {
  nodes: WorkflowNode[];
  connections: WorkflowConnection[];
}

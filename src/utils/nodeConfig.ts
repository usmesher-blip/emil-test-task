import { NodeType } from '../types';

export interface NodeConfig {
  label: string;
  width: number;
  height: number;
  color: string;
  textColor: string;
  isCircle?: boolean;
  icon?: string;
  category: 'basic' | 'custom';
}

export const NODE_CONFIGS: Record<NodeType, NodeConfig> = {
  start: {
    label: 'Start',
    width: 60,
    height: 60,
    color: '#22c55e',
    textColor: '#ffffff',
    isCircle: true,
    category: 'basic',
  },
  task: {
    label: 'Task',
    width: 160,
    height: 60,
    color: '#3b82f6',
    textColor: '#ffffff',
    category: 'basic',
  },
  end: {
    label: 'End',
    width: 60,
    height: 60,
    color: '#ef4444',
    textColor: '#ffffff',
    isCircle: true,
    category: 'basic',
  },
  'create-account': {
    label: 'Create Account',
    width: 170,
    height: 70,
    color: '#7c3aed',
    textColor: '#ffffff',
    icon: '👤',
    category: 'custom',
  },
  'create-policy': {
    label: 'Create Policy',
    width: 170,
    height: 70,
    color: '#0891b2',
    textColor: '#ffffff',
    icon: '📋',
    category: 'custom',
  },
  'create-document': {
    label: 'Create Document',
    width: 170,
    height: 70,
    color: '#059669',
    textColor: '#ffffff',
    icon: '📄',
    category: 'custom',
  },
  'send-email': {
    label: 'Send Email',
    width: 170,
    height: 70,
    color: '#d97706',
    textColor: '#ffffff',
    icon: '✉️',
    category: 'custom',
  },
  'process-claim': {
    label: 'Process Claim',
    width: 170,
    height: 70,
    color: '#dc2626',
    textColor: '#ffffff',
    icon: '⚙️',
    category: 'custom',
  },
  'verify-coverage': {
    label: 'Verify Coverage',
    width: 170,
    height: 70,
    color: '#4f46e5',
    textColor: '#ffffff',
    icon: '✅',
    category: 'custom',
  },
  'send-notification': {
    label: 'Send Notification',
    width: 170,
    height: 70,
    color: '#0284c7',
    textColor: '#ffffff',
    icon: '🔔',
    category: 'custom',
  },
  'calculate-premium': {
    label: 'Calculate Premium',
    width: 170,
    height: 70,
    color: '#16a34a',
    textColor: '#ffffff',
    icon: '💰',
    category: 'custom',
  },
};

export const getNodeConfig = (type: NodeType): NodeConfig => NODE_CONFIGS[type];

export const BASIC_NODES: NodeType[] = ['start', 'task', 'end'];
export const CUSTOM_NODES: NodeType[] = [
  'create-account',
  'create-policy',
  'create-document',
  'send-email',
  'process-claim',
  'verify-coverage',
  'send-notification',
  'calculate-premium',
];

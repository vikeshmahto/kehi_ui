/**
 * Flow Validation and Simulation API Client
 */

import { apiClient } from './api';

export interface FlowNode {
  id: string;
  type: string;
  data?: Record<string, any>;
  position?: { x: number; y: number };
}

export interface FlowEdge {
  id?: string;
  source: string;
  target: string;
  sourceHandle?: string;
  targetHandle?: string;
}

export interface FlowValidationResult {
  valid: boolean;
  errors: string[];
  node_count: number;
  edge_count: number;
}

export interface FlowSimulationResult {
  success: boolean;
  results: Array<{
    node_id: string;
    action: string;
    status?: string;
    result?: any;
    error?: string;
  }>;
  context?: Record<string, any>;
}

export interface NodeType {
  type: string;
  label: string;
  description: string;
  inputs: Array<{
    name: string;
    type: string;
    required: boolean;
  }>;
  outputs: string[];
}

export interface NodeMetadata {
  triggers: NodeType[];
  conditions: NodeType[];
  actions: NodeType[];
}

/**
 * Validate a flow structure
 */
export const validateFlow = async (flowData: {
  nodes: FlowNode[];
  edges: FlowEdge[];
}): Promise<FlowValidationResult> => {
  const response = await apiClient.post('/flows/validate', { flow_data: flowData });
  return response.data.validation;
};

/**
 * Simulate flow execution
 */
export const simulateFlow = async (
  flowId: string,
  context: Record<string, any>
): Promise<FlowSimulationResult> => {
  const response = await apiClient.post(`/flows/${flowId}/simulate`, { context });
  return response.data.simulation;
};

/**
 * Get available node types
 */
export const getNodeTypes = async (): Promise<NodeMetadata> => {
  const response = await apiClient.get('/flows/node-types');
  return response.data.node_types;
};

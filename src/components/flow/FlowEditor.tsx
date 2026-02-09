'use client';

import React, { useState, useCallback, useEffect } from 'react';
import ReactFlow, {
  Controls,
  Background,
  applyNodeChanges,
  applyEdgeChanges,
  addEdge,
  Connection,
  Edge,
  Node,
  NodeChange,
  EdgeChange,
  Handle,
  Position
} from 'reactflow';
import 'reactflow/dist/style.css';
import { Save, Loader2, Play } from 'lucide-react';

// Custom Nodes
const StartNode = () => {
  return (
    <div className="px-3 py-2 shadow-md rounded-full bg-green-500 dark:bg-green-600 text-white w-15 flex justify-center items-center text-xs font-semibold">
      START
      <Handle type="source" position={Position.Bottom} className="w-3 h-3 !bg-white" />
    </div>
  );
};

const SayNode = ({ data }: any) => {
  return (
    <div className="px-3 sm:px-4 py-2 shadow-md rounded-lg bg-white dark:bg-slate-800 border-l-4 border-blue-500 dark:border-blue-400 w-56 sm:w-64">
      <div className="flex flex-col gap-1.5 sm:gap-2">
        <label className="text-[10px] sm:text-xs font-bold text-slate-500 dark:text-slate-300 uppercase">AI Speaks</label>
        <textarea
          className="text-xs sm:text-sm p-1.5 sm:p-2 border border-slate-300 dark:border-slate-600 rounded resize-y h-16 sm:h-20 w-full focus:ring-2 ring-blue-500 outline-none bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500"
          value={data.text}
          onChange={(evt) => data.onChange(evt.target.value)}
          placeholder="e.g. Hello, how can I help?"
        />
      </div>
      <Handle type="target" position={Position.Top} className="w-3 h-3 !bg-slate-500" />
      <Handle type="source" position={Position.Bottom} className="w-3 h-3 !bg-slate-500" />
    </div>
  );
};

const QuestionNode = ({ data }: any) => {
  return (
    <div className="px-3 sm:px-4 py-2 shadow-md rounded-lg bg-white dark:bg-slate-800 border-l-4 border-orange-500 dark:border-orange-400 w-56 sm:w-64">
      <div className="flex flex-col gap-1.5 sm:gap-2">
        <label className="text-[10px] sm:text-xs font-bold text-slate-500 dark:text-slate-300 uppercase">Collect Input</label>
        <input
          className="text-xs sm:text-sm p-1.5 sm:p-2 border border-slate-300 dark:border-slate-600 rounded w-full focus:ring-2 ring-orange-500 outline-none bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500"
          value={data.variable}
          onChange={(evt) => data.onVarChange ? data.onVarChange(evt.target.value) : null}
          placeholder="Variable (e.g. user_name)"
        />
        <textarea
          className="text-xs sm:text-sm p-1.5 sm:p-2 border border-slate-300 dark:border-slate-600 rounded resize-y h-12 sm:h-16 w-full focus:ring-2 ring-orange-500 outline-none bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500"
          value={data.text}
          onChange={(evt) => data.onChange(evt.target.value)}
          placeholder="Question to ask..."
        />
      </div>
      <Handle type="target" position={Position.Top} className="w-3 h-3 !bg-slate-500" />
      <Handle type="source" position={Position.Bottom} className="w-3 h-3 !bg-slate-500" />
    </div>
  );
};

const ActionNode = ({ data }: any) => {
  return (
    <div className="px-3 sm:px-4 py-2 shadow-md rounded-lg bg-white dark:bg-slate-800 border-l-4 border-purple-500 dark:border-purple-400 w-56 sm:w-64">
      <div className="flex flex-col gap-1.5 sm:gap-2">
        <label className="text-[10px] sm:text-xs font-bold text-slate-500 dark:text-slate-300 uppercase">System Action</label>
        <select
          className="text-xs sm:text-sm p-1.5 sm:p-2 border border-slate-300 dark:border-slate-600 rounded w-full focus:ring-2 ring-purple-500 outline-none bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
          value={data.action || ''}
          onChange={(evt) => data.onActionChange ? data.onActionChange(evt.target.value) : null}
        >
          <option value="" className="dark:bg-slate-900">Select Action...</option>
          <option value="check_availability" className="dark:bg-slate-900">Check Availability</option>
          <option value="book_appointment" className="dark:bg-slate-900">Book Appointment</option>
        </select>
      </div>
      <Handle type="target" position={Position.Top} className="w-3 h-3 !bg-slate-500" />
      <Handle type="source" position={Position.Bottom} className="w-3 h-3 !bg-slate-500" />
    </div>
  );
};

const nodeTypes = {
  start: StartNode,
  say: SayNode,
  question: QuestionNode,
  action: ActionNode,
};

interface FlowEditorProps {
  initialNodes?: Node[];
  initialEdges?: Edge[];
  onSave: (nodes: Node[], edges: Edge[]) => Promise<void>;
}

export default function FlowEditor({ initialNodes = [], initialEdges = [], onSave }: FlowEditorProps) {
  const [nodes, setNodes] = useState<Node[]>(initialNodes);
  const [edges, setEdges] = useState<Edge[]>(initialEdges);
  const [saving, setSaving] = useState(false);
  const [selectedEdge, setSelectedEdge] = useState<Edge | null>(null);
  const [edgeModalOpen, setEdgeModalOpen] = useState(false);

  useEffect(() => {
    setNodes(initialNodes);
    setEdges(initialEdges);
  }, [initialNodes, initialEdges]);

  const onNodesChange = useCallback(
    (changes: NodeChange[]) => setNodes((nds) => applyNodeChanges(changes, nds)),
    []
  );
  const onEdgesChange = useCallback(
    (changes: EdgeChange[]) => setEdges((eds) => applyEdgeChanges(changes, eds)),
    []
  );
  const onConnect = useCallback(
    (params: Connection) => setEdges((eds) => addEdge(params, eds)),
    []
  );

  const handleSave = async () => {
    setSaving(true);
    await onSave(nodes, edges);
    setSaving(false);
  };

  const addNode = (type: string) => {
    const id = `node_${Date.now()}`;
    const newNode: Node = {
      id,
      type,
      position: { x: 250, y: 100 },
      data: {
        text: type === 'say' ? 'Hello!' : type === 'question' ? 'What is your name?' : undefined,
        variable: type === 'question' ? 'var_name' : undefined,
        action: type === 'action' ? '' : undefined,
        onChange: (text: string) => updateNodeData(id, { text }),
        onVarChange: (variable: string) => updateNodeData(id, { variable }),
        onActionChange: (action: string) => updateNodeData(id, { action }),
      },
    };
    setNodes((nds) => nds.concat(newNode));
  };

  const updateNodeData = (id: string, newData: any) => {
    setNodes((nds) => nds.map((n) => {
      if (n.id === id) {
        n.data = { ...n.data, ...newData };
      }
      return n;
    }));
  };

  const handleEdgeClick = (event: React.MouseEvent, edge: Edge) => {
    setSelectedEdge(edge);
    setEdgeModalOpen(true);
  };

  const saveEdgeCondition = (condition: string, isDefault: boolean) => {
    if (selectedEdge) {
      setEdges((eds) => eds.map((e) =>
        e.id === selectedEdge.id
          ? { ...e, data: { ...e.data, condition, isDefault } }
          : e
      ));
    }
    setEdgeModalOpen(false);
    setSelectedEdge(null);
  };

  return (
    <div className="h-[700px] w-full border border-slate-200 rounded-xl overflow-hidden flex flex-col">
      <div className="p-1.5 sm:p-2 border-b bg-slate-50 flex gap-1.5 sm:gap-2 items-center overflow-x-auto">
        <span className="text-[10px] sm:text-xs font-bold text-slate-400 mr-1 sm:mr-2 shrink-0">NODES:</span>
        <button onClick={() => addNode('say')} className="px-2 sm:px-3 py-1 bg-white border rounded shadow-sm text-[10px] sm:text-xs font-bold hover:bg-blue-50 active:bg-blue-100 text-blue-600 shrink-0 whitespace-nowrap">
          + <span className="hidden xs:inline">Speak</span><span className="xs:hidden">S</span>
        </button>
        <button onClick={() => addNode('question')} className="px-2 sm:px-3 py-1 bg-white border rounded shadow-sm text-[10px] sm:text-xs font-bold hover:bg-orange-50 active:bg-orange-100 text-orange-600 shrink-0 whitespace-nowrap">
          + <span className="hidden xs:inline">Question</span><span className="xs:hidden">Q</span>
        </button>
        <button onClick={() => addNode('start')} className="px-2 sm:px-3 py-1 bg-white border rounded shadow-sm text-[10px] sm:text-xs font-bold hover:bg-green-50 active:bg-green-100 text-green-600 shrink-0 whitespace-nowrap">
          + <span className="hidden xs:inline">Start</span><span className="xs:hidden">St</span>
        </button>
        <button onClick={() => addNode('action')} className="px-2 sm:px-3 py-1 bg-white border rounded shadow-sm text-[10px] sm:text-xs font-bold hover:bg-purple-50 active:bg-purple-100 text-purple-600 shrink-0 whitespace-nowrap">
          + <span className="hidden xs:inline">Action</span><span className="xs:hidden">A</span>
        </button>
        <div className="flex-1 min-w-[20px]"></div>
        <button onClick={handleSave} className="flex items-center gap-1 sm:gap-2 px-2.5 sm:px-4 py-1 bg-blue-600 text-white rounded shadow-sm text-[10px] sm:text-xs font-bold hover:bg-blue-700 active:bg-blue-800 shrink-0 whitespace-nowrap">
          {saving ? <Loader2 className="w-3 h-3 animate-spin" /> : <Save className="w-3 h-3" />}
          <span className="hidden xs:inline">Save Version</span><span className="xs:hidden">Save</span>
        </button>
      </div>
      <div className="flex-1 w-full bg-slate-100">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          onEdgeClick={handleEdgeClick}
          nodeTypes={nodeTypes}
          fitView
          preventScrolling={false}
        >
          <Background />
          <Controls />
        </ReactFlow>
      </div>

      {/* Edge Configuration Modal */}
      {edgeModalOpen && selectedEdge && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-slate-800 rounded-xl p-6 w-96 shadow-2xl">
            <h3 className="text-lg font-bold mb-4 dark:text-white">Configure Edge Condition</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-bold mb-2 dark:text-slate-300">Condition (Regex)</label>
                <input
                  type="text"
                  className="w-full px-3 py-2 border rounded-lg dark:bg-slate-900 dark:text-white dark:border-slate-700"
                  placeholder="e.g., yes|sure|correct"
                  defaultValue={selectedEdge.data?.condition || ''}
                  onBlur={(e) => {
                    const condition = e.target.value;
                    const isDefault = selectedEdge.data?.isDefault || false;
                    saveEdgeCondition(condition, isDefault);
                  }}
                />
                <p className="text-xs text-slate-500 mt-1">Leave empty for default path</p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => saveEdgeCondition('', true)}
                  className="flex-1 py-2 bg-slate-200 dark:bg-slate-700 rounded-lg text-sm font-bold dark:text-white"
                >
                  Set as Default
                </button>
                <button
                  onClick={() => setEdgeModalOpen(false)}
                  className="flex-1 py-2 bg-blue-600 text-white rounded-lg text-sm font-bold"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

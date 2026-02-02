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
    <div className="px-4 py-2 shadow-md rounded-full bg-green-500 text-white w-32 flex justify-center items-center font-bold">
      START
      <Handle type="source" position={Position.Bottom} className="w-3 h-3 !bg-white" />
    </div>
  );
};

const SayNode = ({ data }: any) => {
  return (
    <div className="px-4 py-2 shadow-md rounded-lg bg-white border-l-4 border-blue-500 w-64">
      <div className="flex flex-col gap-2">
        <label className="text-xs font-bold text-slate-500 uppercase">AI Speaks</label>
        <textarea
          className="text-sm p-2 border rounded resize-y h-20 w-full focus:ring-2 ring-blue-500 outline-none"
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
    <div className="px-4 py-2 shadow-md rounded-lg bg-white border-l-4 border-orange-500 w-64">
      <div className="flex flex-col gap-2">
        <label className="text-xs font-bold text-slate-500 uppercase">Collect Input</label>
        <input
          className="text-sm p-2 border rounded w-full focus:ring-2 ring-orange-500 outline-none"
          value={data.variable}
          onChange={(evt) => data.onVarChange ? data.onVarChange(evt.target.value) : null}
          placeholder="Variable (e.g. user_name)"
        />
        <textarea
          className="text-sm p-2 border rounded resize-y h-16 w-full"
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

const nodeTypes = {
  start: StartNode,
  say: SayNode,
  question: QuestionNode,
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
        onChange: (text: string) => updateNodeData(id, { text }),
        onVarChange: (variable: string) => updateNodeData(id, { variable }),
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

  return (
    <div className="h-[700px] w-full border border-slate-200 rounded-xl overflow-hidden flex flex-col">
      <div className="p-2 border-b bg-slate-50 flex gap-2 items-center">
        <span className="text-xs font-bold text-slate-400 mr-2">NODES:</span>
        <button onClick={() => addNode('say')} className="px-3 py-1 bg-white border rounded shadow-sm text-xs font-bold hover:bg-blue-50 text-blue-600">
          + Speak
        </button>
        <button onClick={() => addNode('question')} className="px-3 py-1 bg-white border rounded shadow-sm text-xs font-bold hover:bg-orange-50 text-orange-600">
          + Question
        </button>
        <button onClick={() => addNode('start')} className="px-3 py-1 bg-white border rounded shadow-sm text-xs font-bold hover:bg-green-50 text-green-600">
          + Start
        </button>
        <div className="flex-1"></div>
        <button onClick={handleSave} className="flex items-center gap-2 px-4 py-1 bg-blue-600 text-white rounded shadow-sm text-xs font-bold hover:bg-blue-700">
          {saving ? <Loader2 className="w-3 h-3 animate-spin" /> : <Save className="w-3 h-3" />}
          Save Version
        </button>
      </div>
      <div className="flex-1 w-full bg-slate-100">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          nodeTypes={nodeTypes}
          fitView
        >
          <Background />
          <Controls />
        </ReactFlow>
      </div>
    </div>
  );
}

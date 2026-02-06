'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { apiClient } from '@/lib/api';
import FlowEditor from '@/components/flow/FlowEditor';

function FlowEditorContent() {
  const searchParams = useSearchParams();
  const id = searchParams.get('id');
  const [flow, setFlow] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id) fetchFlow();
  }, [id]);

  const fetchFlow = async () => {
    try {
      const res = await apiClient.get(`/flows/${id}`);
      setFlow(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (nodes: any[], edges: any[]) => {
    try {
      await apiClient.post(`/flows/${id}/version`, { nodes, edges });
      alert('Version saved!');
      fetchFlow(); // Refresh
    } catch (err) {
      alert('Failed to save');
    }
  };

  if (loading) return <div>Loading...</div>;
  if (!flow) return <div>Flow not found</div>;

  return (
    <div className="p-8 max-w-[1600px] mx-auto space-y-4">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-black">{flow.name}</h1>
          <p className="text-slate-500">Version: {flow.version_number}</p>
        </div>
      </div>

      <FlowEditor
        initialNodes={flow.nodes || []}
        initialEdges={flow.edges || []}
        onSave={handleSave}
      />
    </div>
  );
}

export default function FlowEditPage() {
  return (
    <Suspense fallback={<div>Loading editor...</div>}>
      <FlowEditorContent />
    </Suspense>
  );
}

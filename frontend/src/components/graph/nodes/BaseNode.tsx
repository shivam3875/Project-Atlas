import { Handle, Position } from "@xyflow/react";
import React from "react";


interface BaseNodeProps {
  data: { label: string; type: string };
  icon: React.ElementType;
  onClick?: () => void;
}

const BaseNode = ({ data, icon: Icon, onClick }: BaseNodeProps) => (
  <div
    onClick={onClick}
    className="group relative min-w-[160px] cursor-pointer select-none rounded-xl border border-zinc-200 bg-white p-3.5 shadow-sm transition-all hover:border-zinc-400 hover:shadow-md"
  >
    <Handle 
      type="target" 
      position={Position.Left} 
      className="!-ml-1 !h-2.5 !w-2.5 !border-2 !border-zinc-400 !bg-white group-hover:!border-zinc-950 transition-colors" 
    />
    
    <div className="mb-1.5 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-zinc-500 transition-colors group-hover:text-zinc-900">
      <Icon className="h-3.5 w-3.5" strokeWidth={2.5} />
      {data.type}
    </div>
    
    <div className="text-sm font-bold tracking-tight text-zinc-950">
      {data.label}
    </div>
    
    <Handle 
      type="source" 
      position={Position.Right} 
      className="!-mr-1 !h-2.5 !w-2.5 !border-2 !border-zinc-400 !bg-white group-hover:!border-zinc-950 transition-colors" 
    />
  </div>
);

export default BaseNode;
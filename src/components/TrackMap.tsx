import React, { useRef, useState, useEffect } from 'react';

const TrackMap: React.FC<{ track?: string }> = ({ track }) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [transform, setTransform] = useState({ x: 0, y: 0, k: 1 });
  const [dragging, setDragging] = useState(false);
  const dragStart = useRef<{ x: number; y: number } | null>(null);
  const [tooltip, setTooltip] = useState<{ x: number; y: number; text: string } | null>(null);

  useEffect(() => {
    setTransform({ x: 0, y: 0, k: 1 });
  }, [track]);

  const onWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const delta = -e.deltaY / 500;
    setTransform((t) => {
      const k = Math.min(3, Math.max(0.5, t.k + delta));
      return { ...t, k };
    });
  };

  const onMouseDown = (e: React.MouseEvent) => {
    setDragging(true);
    dragStart.current = { x: e.clientX - transform.x, y: e.clientY - transform.y };
  };
  const onMouseMove = (e: React.MouseEvent) => {
    if (!dragging || !dragStart.current) return;
    setTransform((t) => ({ ...t, x: e.clientX - dragStart.current!.x, y: e.clientY - dragStart.current!.y }));
  };
  const onMouseUp = () => {
    setDragging(false);
    dragStart.current = null;
  };

  const hotspots = [
    { id: 'La Source', x: 80, y: 30 },
    { id: 'Eau Rouge', x: 220, y: 70 },
    { id: 'Blanchimont', x: 300, y: 160 },
    { id: 'Bus Stop', x: 360, y: 220 },
  ];

  return (
    <div className="relative border rounded overflow-hidden" style={{ height: 200 }}>
      <svg
        ref={svgRef}
        onWheel={onWheel}
        onMouseDown={onMouseDown}
        onMouseMove={onMouseMove}
        onMouseUp={onMouseUp}
        onMouseLeave={onMouseUp}
        className="w-full h-full bg-gradient-to-br from-black/5 to-transparent cursor-grab"
        viewBox="0 0 480 260"
        style={{ touchAction: 'none' }}
      >
        <g transform={`translate(${transform.x},${transform.y}) scale(${transform.k})`}>
          <rect x={0} y={0} width={480} height={260} fill="transparent" />
          {/* simplified track path */}
          <path d="M40,120 C60,40 140,20 200,40 C260,60 300,120 340,140 C380,160 420,140 440,120 C420,160 360,200 300,220 C240,240 160,220 100,200 C60,180 20,160 40,120 Z" fill="#1f2937" stroke="#111827" strokeWidth={3} opacity={0.9} />
          {/* racing line */}
          <path d="M60,120 C90,60 150,40 210,60 C270,80 320,120 360,140 C400,160 430,145" fill="none" stroke="#f59e0b" strokeWidth={2} strokeDasharray="6 6" />

          {/* hotspots */}
          {hotspots.map((h) => (
            <g key={h.id} transform={`translate(${h.x},${h.y})`}>
              <circle r={8} fill="#ef4444" opacity={0.9} onMouseEnter={(e) => setTooltip({ x: e.clientX, y: e.clientY, text: h.id })} onMouseLeave={() => setTooltip(null)} />
            </g>
          ))}
        </g>
      </svg>

      {tooltip && (
        <div style={{ position: 'absolute', left: tooltip.x - 10, top: tooltip.y - 80 }} className="bg-card border rounded px-2 py-1 text-sm shadow">
          {tooltip.text}
        </div>
      )}

      <div className="absolute left-2 bottom-2 text-xs text-muted-foreground bg-black/5 px-2 py-1 rounded">{track || 'Mapa da pista'}</div>
    </div>
  );
};

export default TrackMap;

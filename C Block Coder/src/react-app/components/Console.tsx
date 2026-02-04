import { Terminal, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

interface ConsoleProps {
  output: string[];
  onClose: () => void;
  height: number;
  onHeightChange: (height: number) => void;
}

export default function Console({ output, onClose, height, onHeightChange }: ConsoleProps) {
  const bottomRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [output]);

  useEffect(() => {
    if (!isDragging) return;

    const handleMouseMove = (e: MouseEvent) => {
      const newHeight = window.innerHeight - e.clientY;
      onHeightChange(Math.max(150, Math.min(600, newHeight)));
    };

    const handleMouseUp = () => {
      setIsDragging(false);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, onHeightChange]);

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-gray-900 border-t-2 border-purple-600 shadow-2xl z-50" style={{ height: `${height}px` }}>
      {/* Resize handle */}
      <div
        onMouseDown={() => setIsDragging(true)}
        className="absolute top-0 left-0 right-0 h-1 bg-purple-600 hover:bg-purple-500 cursor-ns-resize transition-colors"
      />
      
      <div className="flex items-center justify-between bg-gray-800 px-4 py-2 border-b border-gray-700">
        <div className="flex items-center gap-2 text-white font-semibold">
          <Terminal size={18} />
          <span>Console Output</span>
        </div>
        <button
          onClick={onClose}
          className="text-gray-400 hover:text-white transition-colors"
        >
          <X size={20} />
        </button>
      </div>
      <div className="h-full overflow-y-auto p-4 font-mono text-sm pb-16">
        {output.length === 0 ? (
          <div className="text-gray-500 italic">No output yet. Click "Run" to execute your program.</div>
        ) : (
          output.map((line, i) => (
            <div key={i} className="text-green-400 mb-1">
              {line}
            </div>
          ))
        )}
        <div ref={bottomRef} />
      </div>
    </div>
  );
}

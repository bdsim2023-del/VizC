import { useDrop } from 'react-dnd';

interface DropZoneProps {
  onDrop: (blockType: string, defaultData: any) => void;
  position: 'before' | 'after' | 'between';
  onDropExisting?: (blockId: string) => void;
}

export default function DropZone({ onDrop, onDropExisting }: DropZoneProps) {
  const [{ isOver }, drop] = useDrop(() => ({
    accept: ['BLOCK', 'EXISTING_BLOCK'],
    drop: (item: any, monitor) => {
      // Only handle if this is the innermost drop zone
      if (monitor.didDrop()) return;
      
      if (item.blockId && onDropExisting) {
        // Reordering an existing block
        onDropExisting(item.blockId);
      } else if (item.blockType) {
        // Adding a new block from palette
        onDrop(item.blockType, item.defaultData);
      }
      
      // Return a value to indicate this drop was handled
      return { handled: true };
    },
    collect: (monitor) => ({
      isOver: monitor.isOver({ shallow: true })
    })
  }), [onDrop, onDropExisting]);

  return (
    <div
      ref={drop as any}
      className={`h-2 transition-all ${
        isOver 
          ? 'h-12 bg-purple-500/30 border-2 border-purple-500 border-dashed rounded-lg my-1' 
          : 'bg-transparent hover:bg-gray-800/50 my-0.5'
      }`}
    >
      {isOver && (
        <div className="h-full flex items-center justify-center text-purple-300 text-xs font-semibold">
          Drop here
        </div>
      )}
    </div>
  );
}

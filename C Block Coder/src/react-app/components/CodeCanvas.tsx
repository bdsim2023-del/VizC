import { useDrop } from 'react-dnd';
import { Block, Expression } from '@/react-app/types/blocks';
import CodeBlock from './CodeBlock';
import DropZone from './DropZone';
import { Trash2 } from 'lucide-react';

interface CodeCanvasProps {
  headers: Block[];
  functionDefs: Block[];
  mainBlocks: Block[];
  onInsertHeader: (index: number, blockType: string, defaultData: any) => void;
  onInsertFunction: (index: number, blockType: string, defaultData: any) => void;
  onInsertMain: (index: number, blockType: string, defaultData: any) => void;
  onInsertBefore: (blockId: string, blockType: string, defaultData: any) => void;
  onInsertAfter: (blockId: string, blockType: string, defaultData: any) => void;
  onInsertChild: (parentId: string, blockType: string, defaultData: any) => void;
  onInsertChildAt: (parentId: string, index: number, blockType: string, defaultData: any) => void;
  onUpdateBlock: (blockId: string, data: Record<string, any>, expressions?: Record<string, Expression>, parameters?: Block[], argumentExprs?: Expression[]) => void;
  onDeleteBlock: (blockId: string) => void;
  onMoveBlock?: (blockId: string, targetIndex: number, targetParentId?: string) => void;
  highlightedBlockId?: string | null;
}

export default function CodeCanvas({ 
  headers,
  functionDefs,
  mainBlocks,
  onInsertHeader,
  onInsertFunction,
  onInsertMain,
  onInsertBefore,
  onInsertAfter,
  onInsertChild,
  onInsertChildAt,
  onUpdateBlock, 
  onDeleteBlock,
  onMoveBlock,
  highlightedBlockId
}: CodeCanvasProps) {
  const [{ isOverHeader }, dropHeader] = useDrop(() => ({
    accept: 'BLOCK',
    drop: (item: any, monitor) => {
      if (monitor.didDrop()) return;
      if (item.blockType === 'header' || item.blockType === 'define') {
        onInsertHeader(headers.length, item.blockType, item.defaultData);
      }
    },
    canDrop: (item: any) => item.blockType === 'header' || item.blockType === 'define',
    collect: (monitor) => ({
      isOverHeader: monitor.isOver({ shallow: true }) && monitor.canDrop()
    })
  }), [headers]);

  const [{ isOverFunction }, dropFunction] = useDrop(() => ({
    accept: 'BLOCK',
    drop: (item: any, monitor) => {
      if (monitor.didDrop()) return;
      if (item.blockType === 'function_definition') {
        onInsertFunction(functionDefs.length, item.blockType, item.defaultData);
      }
    },
    canDrop: (item: any) => item.blockType === 'function_definition',
    collect: (monitor) => ({
      isOverFunction: monitor.isOver({ shallow: true }) && monitor.canDrop()
    })
  }), [functionDefs]);

  const [{ isOverMain }, dropMain] = useDrop(() => ({
    accept: 'BLOCK',
    drop: (item: any, monitor) => {
      if (monitor.didDrop()) return;
      const blockType = item.blockType;
      if (blockType !== 'header' && blockType !== 'define' && blockType !== 'function_definition' && blockType !== 'parameter') {
        onInsertMain(0, blockType, item.defaultData);
      }
    },
    canDrop: (item: any) => {
      const blockType = item.blockType;
      return blockType !== 'header' && blockType !== 'define' && blockType !== 'function_definition' && blockType !== 'parameter';
    },
    collect: (monitor) => ({
      isOverMain: monitor.isOver({ shallow: true }) && monitor.canDrop()
    })
  }), [mainBlocks]);

  const [{ isOverTrash }, dropTrash] = useDrop(() => ({
    accept: ['EXISTING_BLOCK', 'EXPRESSION_EXISTING'],
    drop: (item: any) => {
      if (item.blockId) {
        onDeleteBlock(item.blockId);
      } else if (item.onDelete) {
        item.onDelete();
      }
    },
    collect: (monitor) => ({
      isOverTrash: monitor.isOver()
    })
  }), [onDeleteBlock]);

  const renderHeaderBlock = (block: Block) => {
    if (block.type === 'header') {
      return (
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-purple-400">#include</span>
          <span className="text-white">&lt;</span>
          <select
            value={block.data.headerName}
            onChange={(e) => onUpdateBlock(block.id, { ...block.data, headerName: e.target.value })}
            className="bg-gray-800 text-white px-2 py-1 rounded text-sm border border-gray-600 focus:border-purple-500 focus:outline-none appearance-none"
          >
            <option>stdio.h</option>
            <option>stdlib.h</option>
            <option>string.h</option>
            <option>math.h</option>
            <option>time.h</option>
            <option>ctype.h</option>
          </select>
          <span className="text-white">&gt;</span>
        </div>
      );
    } else if (block.type === 'define') {
      return (
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-purple-400">#define</span>
          <input
            type="text"
            value={block.data.name}
            onChange={(e) => onUpdateBlock(block.id, { ...block.data, name: e.target.value })}
            placeholder="NAME"
            className="bg-gray-800 text-white px-2 py-1 rounded text-sm border border-gray-600 focus:border-purple-500 focus:outline-none w-24"
          />
          <input
            type="text"
            value={block.data.value}
            onChange={(e) => onUpdateBlock(block.id, { ...block.data, value: e.target.value })}
            placeholder="value"
            className="bg-gray-800 text-white px-2 py-1 rounded text-sm border border-gray-600 focus:border-purple-500 focus:outline-none w-32"
          />
        </div>
      );
    }
    return null;
  };

  return (
    <div className="flex-1 bg-gray-950 p-6 overflow-y-auto relative">
      {/* Trash Box */}
      <div
        ref={dropTrash as any}
        className={`fixed bottom-8 right-8 w-20 h-20 rounded-full flex items-center justify-center transition-all ${
          isOverTrash 
            ? 'bg-red-600 scale-125 shadow-2xl shadow-red-500/50' 
            : 'bg-gray-800 hover:bg-gray-700 border-2 border-gray-600'
        }`}
      >
        <Trash2 size={32} className={isOverTrash ? 'text-white' : 'text-gray-400'} />
      </div>

      <div className="max-w-4xl">
        {/* Headers Section */}
        <div
          ref={dropHeader as any}
          className={`bg-gray-900 rounded-lg p-4 mb-4 border-2 ${
            isOverHeader ? 'border-purple-400 bg-purple-900/20' : 'border-gray-700'
          } transition-colors`}
        >
          <div className="text-gray-400 text-xs font-semibold mb-2 uppercase tracking-wide">Headers & Defines</div>
          {headers.length === 0 ? (
            <div className="text-gray-600 text-sm italic py-2">Drop header or define blocks here</div>
          ) : (
            <div className="space-y-2">
              {headers.map((header) => (
                <div key={header.id} className="bg-gray-800 rounded p-2 border border-gray-700 flex items-center justify-between">
                  <div className="flex-1">
                    {renderHeaderBlock(header)}
                  </div>

                </div>
              ))}
            </div>
          )}
        </div>

        {/* Functions Section */}
        <div
          ref={dropFunction as any}
          className={`bg-gray-900 rounded-lg p-4 mb-4 border-2 ${
            isOverFunction ? 'border-blue-400 bg-blue-900/20' : 'border-gray-700'
          } transition-colors`}
        >
          <div className="text-gray-400 text-xs font-semibold mb-2 uppercase tracking-wide">Function Definitions</div>
          {functionDefs.length === 0 ? (
            <div className="text-gray-600 text-sm italic py-2">Drop function definition blocks here</div>
          ) : (
            <div className="space-y-2">
              <DropZone
                position="before"
                onDrop={(blockType, defaultData) => onInsertFunction(0, blockType, defaultData)}
              />
              {functionDefs.map((func, index) => (
                <div key={func.id}>
                  <CodeBlock
                    block={func}
                    onUpdate={onUpdateBlock}
                    onDelete={onDeleteBlock}
                    onInsertBefore={onInsertBefore}
                    onInsertAfter={onInsertAfter}
                    onInsertChild={onInsertChild}
                    onInsertChildAt={onInsertChildAt}
                    onMoveBlock={onMoveBlock}
                    depth={0}
                    highlightedBlockId={highlightedBlockId}
                  />
                  <DropZone
                    position="between"
                    onDrop={(blockType, defaultData) => onInsertFunction(index + 1, blockType, defaultData)}
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Main Function */}
        <div className="bg-gray-900 rounded-lg p-4 mb-4 border border-gray-700">
          <div className="text-blue-400 font-mono text-sm mb-4">
            int main() {'{'}
          </div>
        </div>
        
        {mainBlocks.length === 0 ? (
          <div 
            ref={dropMain as any}
            className={`h-64 flex items-center justify-center transition-colors rounded-lg border-2 border-dashed ${
              isOverMain ? 'bg-purple-900/20 border-purple-400' : 'border-gray-700'
            }`}
          >
            <div className="text-center text-gray-500">
              <div className="text-6xl mb-4">🎯</div>
              <div className="text-xl font-semibold mb-2">Drop blocks here to start coding</div>
              <div className="text-sm">Drag blocks from the palette on the left</div>
            </div>
          </div>
        ) : (
          <div>
            <DropZone
              position="before"
              onDrop={(blockType, defaultData) => onInsertMain(0, blockType, defaultData)}
              onDropExisting={(blockId) => onMoveBlock?.(blockId, 0)}
            />
            
            {mainBlocks.map((block, index) => (
              <div key={block.id}>
                <CodeBlock
                  block={block}
                  onUpdate={onUpdateBlock}
                  onDelete={onDeleteBlock}
                  onInsertBefore={onInsertBefore}
                  onInsertAfter={onInsertAfter}
                  onInsertChild={onInsertChild}
                  onInsertChildAt={onInsertChildAt}
                  onMoveBlock={onMoveBlock}
                  depth={0}
                  highlightedBlockId={highlightedBlockId}
                />
                <DropZone
                  position="between"
                  onDrop={(blockType, defaultData) => onInsertMain(index + 1, blockType, defaultData)}
                  onDropExisting={(blockId) => onMoveBlock?.(blockId, index + 1)}
                />
              </div>
            ))}
          </div>
        )}
        
        <div className="bg-gray-900 rounded-lg p-4 mt-4 border border-gray-700">
          <div className="text-blue-400 font-mono text-sm">
            {'}'}
          </div>
        </div>
      </div>
    </div>
  );
}

import { useDrag, useDrop } from 'react-dnd';
import { Block, Expression } from '@/react-app/types/blocks';
import { Plus } from 'lucide-react';
import { useState, useEffect } from 'react';
import ExpressionBuilder from './ExpressionBuilder';
import DropZone from './DropZone';
import { v4 as uuidv4 } from 'uuid';

interface CodeBlockProps {
  block: Block;
  onUpdate: (blockId: string, data: Record<string, any>, expressions?: Record<string, Expression>, parameters?: Block[], argumentExprs?: Expression[]) => void;
  onDelete: (blockId: string) => void;
  onInsertBefore: (blockId: string, blockType: string, defaultData: any) => void;
  onInsertAfter: (blockId: string, blockType: string, defaultData: any) => void;
  onInsertChild: (parentId: string, blockType: string, defaultData: any) => void;
  onInsertChildAt: (parentId: string, index: number, blockType: string, defaultData: any) => void;
  onMoveBlock?: (blockId: string, targetIndex: number, targetParentId?: string) => void;
  depth: number;
  showDropZones?: boolean;
  highlightedBlockId?: string | null;
  changedVariables?: Set<string>;
}

export default function CodeBlock({ 
  block, 
  onUpdate, 
  onDelete, 
  onInsertBefore,
  onInsertAfter,
  onInsertChild,
  onInsertChildAt,
  onMoveBlock,
  depth,
  highlightedBlockId,
  changedVariables = new Set()
}: CodeBlockProps) {
  const [isExpanded] = useState(true);
  const [isGlowing, setIsGlowing] = useState(false);
  
  const [{ isDragging }, drag] = useDrag(() => ({
    type: 'EXISTING_BLOCK',
    item: { blockId: block.id, blockType: block.type },
    collect: (monitor) => ({
      isDragging: monitor.isDragging()
    })
  }));

  // Check if this block involves a changed variable
  useEffect(() => {
    const blockVarName = block.data.varName;
    if (blockVarName && changedVariables.has(blockVarName)) {
      setIsGlowing(true);
      const timer = setTimeout(() => setIsGlowing(false), 2000);
      return () => clearTimeout(timer);
    }
  }, [changedVariables, block.data.varName]);

  const hasChildren = ['if_statement', 'while_loop', 'do_while_loop', 'for_loop', 'function_definition', 'struct_definition', 'union_definition', 'enum_definition'].includes(block.type);
  const indentClass = `ml-${Math.min(depth * 4, 16)}`;
  
  // Type-based colors - solid backgrounds for container blocks
  const getBlockBackground = (type: string) => {
    const colorMap: Record<string, string> = {
      'variable_declaration': 'bg-blue-600/90',
      'variable_assignment': 'bg-blue-600/90',
      'expression': 'bg-gray-600/90',
      'if_statement': 'bg-purple-600/90',
      'while_loop': 'bg-indigo-600/90',
      'do_while_loop': 'bg-indigo-600/90',
      'for_loop': 'bg-orange-600/90',
      'printf': 'bg-green-600/90',
      'scanf': 'bg-green-600/90',
      'return': 'bg-orange-600/90',
      'function_call': 'bg-violet-600/90',
      'function_definition': 'bg-red-600/90',
      'struct_definition': 'bg-pink-600/90',
      'union_definition': 'bg-rose-600/90',
      'struct_member': 'bg-pink-600/90',
      'enum_definition': 'bg-amber-600/90',
      'enum_member': 'bg-amber-600/90',
      'parameter': 'bg-gray-600/90',
    };
    return colorMap[type] || 'bg-gray-600/90';
  };

  const getBorderColor = (type: string) => {
    const colorMap: Record<string, string> = {
      'variable_declaration': 'border-blue-400',
      'variable_assignment': 'border-blue-400',
      'expression': 'border-gray-400',
      'if_statement': 'border-purple-400',
      'while_loop': 'border-indigo-400',
      'do_while_loop': 'border-indigo-400',
      'for_loop': 'border-orange-400',
      'printf': 'border-green-400',
      'scanf': 'border-green-400',
      'return': 'border-orange-400',
      'function_call': 'border-violet-400',
      'function_definition': 'border-red-400',
      'struct_definition': 'border-pink-400',
      'union_definition': 'border-rose-400',
      'struct_member': 'border-pink-400',
      'enum_definition': 'border-amber-400',
      'enum_member': 'border-amber-400',
      'parameter': 'border-gray-400',
    };
    return colorMap[type] || 'border-gray-400';
  };

  const renderInputField = (key: string, value: string, placeholder: string) => {
    const width = Math.max(value.length || placeholder.length, 3) * 8 + 16;
    return (
      <input
        type="text"
        value={value}
        onChange={(e) => onUpdate(block.id, { ...block.data, [key]: e.target.value })}
        placeholder={placeholder}
        style={{ width: `${width}px` }}
        className="bg-gray-900/60 text-white px-1.5 py-0.5 rounded text-sm border border-gray-500 focus:border-white focus:outline-none"
        onClick={(e) => e.stopPropagation()}
      />
    );
  };

  const handleExpressionChange = (key: string, expr: Expression | null) => {
    const newExpressions = { ...(block.expressions || {}) };
    if (expr === null) {
      delete newExpressions[key];
    } else {
      newExpressions[key] = expr;
    }
    onUpdate(block.id, block.data, newExpressions);
  };

  const handleAddParameter = () => {
    const newParam: Block = {
      id: uuidv4(),
      type: 'parameter',
      data: { type: 'int', name: 'param' }
    };
    const newParams = [...(block.parameters || []), newParam];
    onUpdate(block.id, block.data, block.expressions, newParams);
  };

  const handleUpdateParameter = (paramId: string, data: Record<string, any>) => {
    const newParams = (block.parameters || []).map(p => 
      p.id === paramId ? { ...p, data } : p
    );
    onUpdate(block.id, block.data, block.expressions, newParams);
  };

  const handleAddArgument = () => {
    const newArg: Expression = {
      id: uuidv4(),
      type: 'literal',
      data: { value: '0' }
    };
    const newArgs = [...(block.arguments || []), newArg];
    onUpdate(block.id, block.data, block.expressions, block.parameters, newArgs);
  };

  const handleDeleteArgument = (index: number) => {
    const newArgs = [...(block.arguments || [])];
    newArgs.splice(index, 1);
    onUpdate(block.id, block.data, block.expressions, block.parameters, newArgs);
  };

  const handleUpdateArgument = (index: number, expr: Expression | null) => {
    if (expr === null) {
      handleDeleteArgument(index);
    } else {
      const newArgs = [...(block.arguments || [])];
      newArgs[index] = expr;
      onUpdate(block.id, block.data, block.expressions, block.parameters, newArgs);
    }
  };

  const [{ isOverParam }, dropParam] = useDrop(() => ({
    accept: 'BLOCK',
    drop: (item: any, monitor) => {
      if (monitor.didDrop()) return;
      if (item.blockType === 'parameter') {
        handleAddParameter();
      }
      return { handled: true };
    },
    canDrop: (item: any) => item.blockType === 'parameter',
    collect: (monitor) => ({
      isOverParam: monitor.isOver({ shallow: true }) && monitor.canDrop()
    })
  }), [block.parameters]);

  const renderBlockContent = () => {
    switch (block.type) {
      case 'variable_declaration':
        return (
          <div className="flex items-center gap-2 flex-wrap">
            <select
              value={block.data.varType}
              onChange={(e) => onUpdate(block.id, { ...block.data, varType: e.target.value })}
              className="bg-gray-900/60 text-white px-1.5 py-0.5 rounded text-sm border border-gray-500 focus:border-white focus:outline-none appearance-none"
              onClick={(e) => e.stopPropagation()}
            >
              <option>int</option>
              <option>float</option>
              <option>double</option>
              <option>char</option>
              <option>long</option>
            </select>
            {renderInputField('varName', block.data.varName, 'variable')}
            <span className="text-white">=</span>
            <ExpressionBuilder
              expression={block.expressions?.value || null}
              onChange={(expr) => handleExpressionChange('value', expr)}
              placeholder="value"
            />
            <span className="text-white">;</span>
          </div>
        );
      
      case 'variable_assignment':
        return (
          <div className="flex items-center gap-2 flex-wrap">
            {renderInputField('varName', block.data.varName, 'variable')}
            <span className="text-white">=</span>
            <ExpressionBuilder
              expression={block.expressions?.value || null}
              onChange={(expr) => handleExpressionChange('value', expr)}
              placeholder="value"
            />
            <span className="text-white">;</span>
          </div>
        );
      
      case 'expression':
        return (
          <div className="flex items-center gap-2 flex-wrap">
            <ExpressionBuilder
              expression={block.expressions?.expression || null}
              onChange={(expr) => handleExpressionChange('expression', expr)}
              placeholder="expression"
            />
            <span className="text-white">;</span>
          </div>
        );
      
      case 'if_statement':
        return (
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-white font-semibold">if</span>
            <span className="text-white">(</span>
            <ExpressionBuilder
              expression={block.expressions?.condition || null}
              onChange={(expr) => handleExpressionChange('condition', expr)}
              placeholder="condition"
            />
            <span className="text-white">)</span>
          </div>
        );
      
      case 'while_loop':
        return (
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-white font-semibold">while</span>
            <span className="text-white">(</span>
            <ExpressionBuilder
              expression={block.expressions?.condition || null}
              onChange={(expr) => handleExpressionChange('condition', expr)}
              placeholder="condition"
            />
            <span className="text-white">)</span>
          </div>
        );
      
      case 'do_while_loop':
        return (
          <div className="flex items-center gap-2">
            <span className="text-white font-semibold">do</span>
          </div>
        );
      
      case 'for_loop':
        return (
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-white font-semibold">for</span>
            <span className="text-white">(</span>
            <ExpressionBuilder
              expression={block.expressions?.init || null}
              onChange={(expr) => handleExpressionChange('init', expr)}
              placeholder="init"
            />
            <span className="text-white">;</span>
            <ExpressionBuilder
              expression={block.expressions?.condition || null}
              onChange={(expr) => handleExpressionChange('condition', expr)}
              placeholder="condition"
            />
            <span className="text-white">;</span>
            <ExpressionBuilder
              expression={block.expressions?.increment || null}
              onChange={(expr) => handleExpressionChange('increment', expr)}
              placeholder="increment"
            />
            <span className="text-white">)</span>
          </div>
        );
      
      case 'printf':
        return (
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-white font-semibold">printf</span>
            <span className="text-white">(</span>
            <ExpressionBuilder
              expression={block.expressions?.format || null}
              onChange={(expr) => handleExpressionChange('format', expr)}
              placeholder="format"
            />
            <span className="text-white">,</span>
            <ExpressionBuilder
              expression={block.expressions?.args || null}
              onChange={(expr) => handleExpressionChange('args', expr)}
              placeholder="variables"
            />
            <span className="text-white">);</span>
          </div>
        );
      
      case 'scanf':
        return (
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-white font-semibold">scanf</span>
            <span className="text-white">(</span>
            <ExpressionBuilder
              expression={block.expressions?.format || null}
              onChange={(expr) => handleExpressionChange('format', expr)}
              placeholder="format"
            />
            <span className="text-white">,</span>
            <ExpressionBuilder
              expression={block.expressions?.args || null}
              onChange={(expr) => handleExpressionChange('args', expr)}
              placeholder="&variable"
            />
            <span className="text-white">);</span>
          </div>
        );
      
      case 'return':
        return (
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-white font-semibold">return</span>
            <ExpressionBuilder
              expression={block.expressions?.value || null}
              onChange={(expr) => handleExpressionChange('value', expr)}
              placeholder="value"
            />
            <span className="text-white">;</span>
          </div>
        );
      
      case 'function_call':
        return (
          <div className="flex items-center gap-2 flex-wrap">
            {renderInputField('name', block.data.name, 'function')}
            <span className="text-white">(</span>
            <div className="flex items-center gap-1 flex-wrap">
              {block.arguments && block.arguments.length > 0 ? (
                block.arguments.map((arg, index) => (
                  <div key={arg.id} className="flex items-center gap-1">
                    {index > 0 && <span className="text-white">,</span>}
                    <ExpressionBuilder
                      expression={arg}
                      onChange={(expr) => handleUpdateArgument(index, expr)}
                      placeholder="arg"
                    />
                  </div>
                ))
              ) : (
                <span className="text-gray-300 text-xs italic">no args</span>
              )}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleAddArgument();
                }}
                className="text-white hover:text-gray-200 ml-1"
              >
                <Plus size={14} />
              </button>
            </div>
            <span className="text-white">);</span>
          </div>
        );
      
      case 'function_definition':
        return (
          <div className="flex items-center gap-2 flex-wrap">
            <select
              value={block.data.returnType || 'int'}
              onChange={(e) => onUpdate(block.id, { ...block.data, returnType: e.target.value })}
              className="bg-gray-900/60 text-white px-1.5 py-0.5 rounded text-sm border border-gray-500 focus:border-white focus:outline-none appearance-none"
              onClick={(e) => e.stopPropagation()}
            >
              <option>int</option>
              <option>float</option>
              <option>double</option>
              <option>char</option>
              <option>void</option>
            </select>
            {renderInputField('name', block.data.name, 'function name')}
            <span className="text-white">(</span>
            <div
              ref={dropParam as any}
              className={`flex items-center gap-1 px-1.5 py-0.5 rounded border border-dashed ${
                isOverParam ? 'border-white bg-black/30' : 'border-gray-400'
              }`}
            >
              {block.parameters && block.parameters.length > 0 ? (
                block.parameters.map((param, index) => (
                  <div key={param.id} className="flex items-center gap-1">
                    {index > 0 && <span className="text-white">,</span>}
                    <select
                      value={param.data.type || 'int'}
                      onChange={(e) => handleUpdateParameter(param.id, { ...param.data, type: e.target.value })}
                      className="bg-gray-900/60 text-white px-1 py-0.5 rounded text-xs border border-gray-500 appearance-none"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <option>int</option>
                      <option>float</option>
                      <option>double</option>
                      <option>char</option>
                    </select>
                    <input
                      type="text"
                      value={param.data.name || ''}
                      onChange={(e) => handleUpdateParameter(param.id, { ...param.data, name: e.target.value })}
                      placeholder="name"
                      style={{ width: `${Math.max((param.data.name || 'name').length, 4) * 7 + 8}px` }}
                      className="bg-gray-900/60 text-white px-1 py-0.5 rounded text-xs border border-gray-500"
                      onClick={(e) => e.stopPropagation()}
                    />
                  </div>
                ))
              ) : (
                <span className="text-gray-300 text-xs italic">drop parameters here</span>
              )}
            </div>
            <span className="text-white">)</span>
          </div>
        );
      
      case 'parameter':
        return (
          <div className="flex items-center gap-2">
            <select
              value={block.data.type || 'int'}
              onChange={(e) => onUpdate(block.id, { ...block.data, type: e.target.value })}
              className="bg-gray-900/60 text-white px-1.5 py-0.5 rounded text-sm border border-gray-500 appearance-none"
              onClick={(e) => e.stopPropagation()}
            >
              <option>int</option>
              <option>float</option>
              <option>double</option>
              <option>char</option>
            </select>
            {renderInputField('name', block.data.name, 'parameter name')}
          </div>
        );
      
      case 'enum_definition':
        return (
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-white font-semibold">enum</span>
            {renderInputField('name', block.data.name, 'enum name')}
          </div>
        );
      
      case 'enum_member':
        return (
          <div className="flex items-center gap-2 flex-wrap">
            {renderInputField('name', block.data.name, 'VALUE')}
            {block.data.value !== undefined && (
              <>
                <span className="text-white">=</span>
                {renderInputField('value', block.data.value, '0')}
              </>
            )}
            <span className="text-white">,</span>
          </div>
        );
      
      case 'struct_definition':
        return (
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-white font-semibold">struct</span>
            {renderInputField('name', block.data.name, 'struct name')}
          </div>
        );
      
      case 'union_definition':
        return (
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-white font-semibold">union</span>
            {renderInputField('name', block.data.name, 'union name')}
          </div>
        );
      
      case 'struct_member':
        return (
          <div className="flex items-center gap-2 flex-wrap">
            <select
              value={block.data.type || 'int'}
              onChange={(e) => onUpdate(block.id, { ...block.data, type: e.target.value })}
              className="bg-gray-900/60 text-white px-1.5 py-0.5 rounded text-sm border border-gray-500 appearance-none"
              onClick={(e) => e.stopPropagation()}
            >
              <option>int</option>
              <option>float</option>
              <option>double</option>
              <option>char</option>
            </select>
            {renderInputField('name', block.data.name, 'field')}
            <span className="text-white">;</span>
          </div>
        );
      
      default:
        return <div className="text-white">Unknown block</div>;
    }
  };

  const isHighlighted = highlightedBlockId === block.id;
  const blockBackground = getBlockBackground(block.type);
  const borderColor = getBorderColor(block.type);

  // For container blocks, wrap everything in the colored background
  if (hasChildren) {
    return (
      <div className={`${depth > 0 ? indentClass : ''}`}>
        <div
          ref={drag as any}
          className={`${blockBackground} border-2 ${borderColor} rounded-lg p-2 mb-1 ${
            isDragging ? 'opacity-50' : 'opacity-100'
          } ${
            isHighlighted 
              ? 'ring-2 ring-yellow-400 shadow-yellow-400/50 shadow-lg animate-pulse' 
              : ''
          } ${
            isGlowing
              ? 'shadow-lg shadow-cyan-400/50 animate-pulse'
              : ''
          } transition-all`}
        >
          {/* Header */}
          <div className="mb-1">
            {renderBlockContent()}
          </div>
          
          {/* Children area */}
          {isExpanded && (
            <div className="pl-3">
              {block.children && block.children.length > 0 ? (
                <>
                  <DropZone
                    position="before"
                    onDrop={(blockType, defaultData) => onInsertChildAt(block.id, 0, blockType, defaultData)}
                    onDropExisting={(blockId) => onMoveBlock?.(blockId, 0, block.id)}
                  />
                  {block.children.map((child, index) => (
                    <div key={child.id}>
                      <CodeBlock
                        block={child}
                        onUpdate={onUpdate}
                        onDelete={onDelete}
                        onInsertBefore={onInsertBefore}
                        onInsertAfter={onInsertAfter}
                        onInsertChild={onInsertChild}
                        onInsertChildAt={onInsertChildAt}
                        onMoveBlock={onMoveBlock}
                        depth={depth + 1}
                        highlightedBlockId={highlightedBlockId}
                        changedVariables={changedVariables}
                      />
                      <DropZone
                        position="between"
                        onDrop={(blockType, defaultData) => onInsertChildAt(block.id, index + 1, blockType, defaultData)}
                        onDropExisting={(blockId) => onMoveBlock?.(blockId, index + 1, block.id)}
                      />
                    </div>
                  ))}
                </>
              ) : (
                <div className="bg-black/20 border border-dashed border-white/40 rounded px-2 py-2 mb-0.5">
                  <DropZone
                    position="before"
                    onDrop={(blockType, defaultData) => onInsertChild(block.id, blockType, defaultData)}
                    onDropExisting={(blockId) => onMoveBlock?.(blockId, 0, block.id)}
                  />
                </div>
              )}
              
              {/* Closing brace */}
              {block.type === 'do_while_loop' ? (
                <div className="flex items-center gap-2 text-white font-semibold">
                  <span>while</span>
                  <span>(</span>
                  <ExpressionBuilder
                    expression={block.expressions?.condition || null}
                    onChange={(expr) => handleExpressionChange('condition', expr)}
                    placeholder="condition"
                  />
                  <span>)</span>
                </div>
              ) : null}
            </div>
          )}
        </div>
      </div>
    );
  }

  // For non-container blocks, use simpler styling
  return (
    <div className={`${depth > 0 ? indentClass : ''}`}>
      <div
        ref={drag as any}
        className={`${blockBackground} border-2 ${borderColor} rounded px-3 py-1 mb-1 ${
          isDragging ? 'opacity-50' : 'opacity-100'
        } ${
          isHighlighted 
            ? 'ring-2 ring-yellow-400 shadow-yellow-400/50 shadow-lg animate-pulse' 
            : ''
        } ${
          isGlowing
            ? 'shadow-lg shadow-cyan-400/50 animate-pulse'
            : ''
        } transition-all`}
      >
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <div className="flex-1 min-w-0">
            {renderBlockContent()}
          </div>
        </div>
      </div>
    </div>
  );
}

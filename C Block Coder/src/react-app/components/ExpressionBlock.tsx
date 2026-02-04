import { useDrag, useDrop } from 'react-dnd';
import { Expression } from '@/react-app/types/blocks';
import { v4 as uuidv4 } from 'uuid';

interface ExpressionBlockProps {
  expression: Expression;
  onChange: (expr: Expression | null) => void;
}

export default function ExpressionBlock({ expression, onChange }: ExpressionBlockProps) {
  const [{ isDragging }, drag] = useDrag(() => ({
    type: 'EXPRESSION_EXISTING',
    item: { 
      expressionId: expression.id,
      onDelete: () => onChange(null)
    },
    collect: (monitor) => ({
      isDragging: monitor.isDragging()
    })
  }), [expression.id, onChange]);

  const handleUpdateData = (key: string, value: any) => {
    onChange({ ...expression, data: { ...expression.data, [key]: value } });
  };

  const handleUpdateOperand = (operand: Expression | null, side: 'left' | 'right' | 'operand') => {
    const updated = { ...expression };
    if (operand === null) {
      delete updated[side];
    } else {
      updated[side] = operand;
    }
    onChange(updated);
  };

  const [{ isOverLeft }, dropLeft] = useDrop(() => ({
    accept: ['EXPRESSION', 'VARIABLE_REF', 'EXPRESSION_EXISTING', 'STRING_LITERAL'],
    drop: (item: any, monitor) => {
      if (monitor.didDrop()) return;
      const newExpr: Expression = {
        id: uuidv4(),
        type: item.exprType || item.type,
        data: { ...item.defaultData }
      };
      handleUpdateOperand(newExpr, 'left');
      return { handled: true };
    },
    collect: (monitor) => ({
      isOverLeft: monitor.isOver({ shallow: true })
    })
  }), [expression]);

  const [{ isOverRight }, dropRight] = useDrop(() => ({
    accept: ['EXPRESSION', 'VARIABLE_REF', 'EXPRESSION_EXISTING', 'STRING_LITERAL'],
    drop: (item: any, monitor) => {
      if (monitor.didDrop()) return;
      const newExpr: Expression = {
        id: uuidv4(),
        type: item.exprType || item.type,
        data: { ...item.defaultData }
      };
      handleUpdateOperand(newExpr, 'right');
      return { handled: true };
    },
    collect: (monitor) => ({
      isOverRight: monitor.isOver({ shallow: true })
    })
  }), [expression]);

  const [{ isOverOperand }, dropOperand] = useDrop(() => ({
    accept: ['EXPRESSION', 'VARIABLE_REF', 'EXPRESSION_EXISTING', 'STRING_LITERAL'],
    drop: (item: any, monitor) => {
      if (monitor.didDrop()) return;
      const newExpr: Expression = {
        id: uuidv4(),
        type: item.exprType || item.type,
        data: { ...item.defaultData }
      };
      handleUpdateOperand(newExpr, 'operand');
      return { handled: true };
    },
    collect: (monitor) => ({
      isOverOperand: monitor.isOver({ shallow: true })
    })
  }), [expression]);

  const renderExpression = () => {
    switch (expression.type) {
      case 'literal':
        return (
          <div className="flex items-center gap-1 bg-gradient-to-r from-blue-600 to-blue-700 px-1.5 py-0.5 rounded text-white text-sm">
            <input
              type="text"
              value={expression.data.value || ''}
              onChange={(e) => handleUpdateData('value', e.target.value)}
              placeholder="value"
              style={{ width: `${Math.max((expression.data.value || 'value').length, 3) * 8 + 8}px` }}
              className="bg-blue-800 px-1 rounded text-center"
              onClick={(e) => e.stopPropagation()}
            />
          </div>
        );
      
      case 'string_literal':
        return (
          <div className="flex items-center gap-0.5 bg-gradient-to-r from-yellow-600 to-orange-600 px-1.5 py-0.5 rounded text-white text-sm">
            <span>"</span>
            <input
              type="text"
              value={expression.data.value || ''}
              onChange={(e) => handleUpdateData('value', e.target.value)}
              placeholder="text"
              style={{ width: `${Math.max((expression.data.value || 'text').length, 4) * 8 + 8}px` }}
              className="bg-yellow-700 px-1 rounded"
              onClick={(e) => e.stopPropagation()}
            />
            <span>"</span>
          </div>
        );
      
      case 'variable_ref':
        return (
          <div className="bg-gradient-to-r from-green-600 to-green-700 px-2 py-0.5 rounded text-white text-sm font-medium">
            {expression.data.name}
          </div>
        );
      
      case 'binary_op':
        return (
          <div className="flex items-center gap-1 bg-gray-800 px-1.5 py-0.5 rounded border border-gray-600">
            {expression.left ? (
              <ExpressionBlock expression={expression.left} onChange={(e) => handleUpdateOperand(e, 'left')} />
            ) : (
              <div
                ref={dropLeft as any}
                className={`px-1.5 py-0.5 border border-dashed ${
                  isOverLeft ? 'border-purple-400' : 'border-gray-600'
                } rounded text-gray-400 text-xs`}
              >
                L
              </div>
            )}
            <select
              value={expression.data.operator || '+'}
              onChange={(e) => handleUpdateData('operator', e.target.value)}
              className="bg-gray-900 text-white px-1 py-0.5 rounded text-sm border border-gray-600 appearance-none"
              onClick={(e) => e.stopPropagation()}
            >
              <option value="=">=</option>
              <option value="+">+</option>
              <option value="-">-</option>
              <option value="*">*</option>
              <option value="/">/</option>
              <option value="%">%</option>
              <option value="==">{`==`}</option>
              <option value="!=">!=</option>
              <option value="<">{`<`}</option>
              <option value=">">{`>`}</option>
              <option value="<=">{`<=`}</option>
              <option value=">=">{`>=`}</option>
              <option value="&&">&&</option>
              <option value="||">||</option>
            </select>
            {expression.right ? (
              <ExpressionBlock expression={expression.right} onChange={(e) => handleUpdateOperand(e, 'right')} />
            ) : (
              <div
                ref={dropRight as any}
                className={`px-1.5 py-0.5 border border-dashed ${
                  isOverRight ? 'border-purple-400' : 'border-gray-600'
                } rounded text-gray-400 text-xs`}
              >
                R
              </div>
            )}
          </div>
        );
      
      case 'unary_op':
        return (
          <div className="flex items-center gap-1 bg-gray-800 px-1.5 py-0.5 rounded border border-gray-600">
            <select
              value={expression.data.operator || '!'}
              onChange={(e) => handleUpdateData('operator', e.target.value)}
              className="bg-gray-900 text-white px-1 py-0.5 rounded text-sm border border-gray-600 appearance-none"
              onClick={(e) => e.stopPropagation()}
            >
              <option value="!">!</option>
              <option value="-">-</option>
              <option value="++">++</option>
              <option value="--">--</option>
            </select>
            {expression.operand ? (
              <ExpressionBlock expression={expression.operand} onChange={(e) => handleUpdateOperand(e, 'operand')} />
            ) : (
              <div
                ref={dropOperand as any}
                className={`px-1.5 py-0.5 border border-dashed ${
                  isOverOperand ? 'border-purple-400' : 'border-gray-600'
                } rounded text-gray-400 text-xs`}
              >
                expr
              </div>
            )}
          </div>
        );
      
      case 'function_call_expr':
        return (
          <div className="flex items-center gap-1 bg-purple-800 px-1.5 py-0.5 rounded text-white text-sm">
            <span className="font-medium">{expression.data.name}</span>
            <span>()</span>
          </div>
        );
      
      default:
        return <div className="text-gray-400 text-xs">Unknown</div>;
    }
  };

  return (
    <div
      ref={drag as any}
      className={`inline-flex items-center ${isDragging ? 'opacity-50' : ''}`}
    >
      {renderExpression()}
    </div>
  );
}

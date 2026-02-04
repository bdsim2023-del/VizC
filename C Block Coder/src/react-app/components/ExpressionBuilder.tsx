import { useDrop } from 'react-dnd';
import { Expression } from '@/react-app/types/blocks';
import ExpressionBlock from './ExpressionBlock';
import { v4 as uuidv4 } from 'uuid';

interface ExpressionBuilderProps {
  expression: Expression | null;
  onChange: (expr: Expression | null) => void;
  placeholder?: string;
}

export default function ExpressionBuilder({ expression, onChange, placeholder = 'Drop expression here' }: ExpressionBuilderProps) {
  const [{ isOver }, drop] = useDrop(() => ({
    accept: ['EXPRESSION', 'VARIABLE_REF', 'EXPRESSION_EXISTING', 'STRING_LITERAL'],
    drop: (item: any, monitor) => {
      // Prevent this drop from bubbling up
      if (monitor.didDrop()) return;
      
      const newExpr: Expression = {
        id: uuidv4(),
        type: item.exprType || item.type,
        data: { ...item.defaultData }
      };
      
      onChange(newExpr);
      
      // Stop event propagation
      return { handled: true };
    },
    collect: (monitor) => ({
      isOver: monitor.isOver({ shallow: true })
    })
  }), [onChange]);

  if (!expression) {
    return (
      <div
        ref={drop as any}
        className={`inline-flex items-center px-3 py-1.5 border-2 border-dashed ${
          isOver ? 'border-purple-400 bg-purple-900/30' : 'border-gray-600 bg-gray-800/50'
        } rounded text-gray-400 text-sm min-w-[120px] transition-all`}
      >
        {placeholder}
      </div>
    );
  }

  return (
    <div className="inline-flex">
      <ExpressionBlock expression={expression} onChange={onChange} />
    </div>
  );
}

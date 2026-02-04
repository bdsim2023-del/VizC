import { useDrag } from 'react-dnd';
import { PaletteExpression } from '@/react-app/types/blocks';

const expressionBlocks: PaletteExpression[] = [
  {
    type: 'literal',
    label: 'Number',
    category: 'Basic',
    defaultData: { value: '0' }
  },
  {
    type: 'string_literal',
    label: 'String',
    category: 'Basic',
    defaultData: { value: 'Hello' }
  },
  {
    type: 'binary_op',
    label: 'Binary Op (+, -, *, /)',
    category: 'Operators',
    defaultData: { operator: '+' }
  },
  {
    type: 'binary_op',
    label: 'Assignment (=)',
    category: 'Operators',
    defaultData: { operator: '=' }
  },
  {
    type: 'binary_op',
    label: 'Comparison (==, <, >)',
    category: 'Operators',
    defaultData: { operator: '==' }
  },
  {
    type: 'unary_op',
    label: 'Unary Operation',
    category: 'Operators',
    defaultData: { operator: '!' }
  }
];

interface ExpressionPaletteItemProps {
  expr: PaletteExpression;
}

function ExpressionPaletteItem({ expr }: ExpressionPaletteItemProps) {
  const [{ isDragging }, drag] = useDrag(() => ({
    type: expr.type === 'string_literal' ? 'STRING_LITERAL' : 'EXPRESSION',
    item: { exprType: expr.type, defaultData: expr.defaultData, type: expr.type },
    collect: (monitor) => ({
      isDragging: monitor.isDragging()
    })
  }));

  return (
    <div
      ref={drag as any}
      className={`bg-gradient-to-br from-cyan-600 to-blue-700 text-white px-3 py-2 rounded cursor-move shadow hover:shadow-lg transition-all hover:scale-105 ${
        isDragging ? 'opacity-50' : 'opacity-100'
      }`}
    >
      <div className="font-medium text-xs">{expr.label}</div>
    </div>
  );
}

interface DynamicVariableItemProps {
  name: string;
}

function DynamicVariableItem({ name }: DynamicVariableItemProps) {
  const [{ isDragging }, drag] = useDrag(() => ({
    type: 'VARIABLE_REF',
    item: { type: 'variable_ref', defaultData: { name } },
    collect: (monitor) => ({
      isDragging: monitor.isDragging()
    })
  }));

  return (
    <div
      ref={drag as any}
      className={`bg-gradient-to-br from-green-600 to-emerald-700 text-white px-3 py-2 rounded cursor-move shadow hover:shadow-lg transition-all hover:scale-105 ${
        isDragging ? 'opacity-50' : 'opacity-100'
      }`}
    >
      <div className="font-medium text-xs">{name}</div>
    </div>
  );
}

interface ExpressionPaletteProps {
  variables: string[];
}

export default function ExpressionPalette({ variables }: ExpressionPaletteProps) {
  return (
    <div className="mb-6">
      <h3 className="text-gray-400 text-sm font-semibold mb-3 uppercase tracking-wide">
        Expressions
      </h3>
      <div className="space-y-2 mb-4">
        {expressionBlocks.map(expr => (
          <ExpressionPaletteItem key={expr.type} expr={expr} />
        ))}
      </div>
      
      {variables.length > 0 && (
        <>
          <h3 className="text-gray-400 text-sm font-semibold mb-3 uppercase tracking-wide mt-4">
            Variables
          </h3>
          <div className="space-y-2">
            {variables.map(varName => (
              <DynamicVariableItem key={varName} name={varName} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

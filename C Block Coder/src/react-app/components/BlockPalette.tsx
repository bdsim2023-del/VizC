import { useDrag } from 'react-dnd';
import { PaletteBlock } from '@/react-app/types/blocks';
import ExpressionPalette from './ExpressionPalette';

const paletteBlocks: PaletteBlock[] = [
  {
    type: 'header',
    label: 'Header Include',
    category: 'Preprocessor',
    defaultData: { headerName: 'stdio.h' }
  },
  {
    type: 'define',
    label: 'Define',
    category: 'Preprocessor',
    defaultData: { name: 'MAX', value: '100' }
  },
  {
    type: 'variable_declaration',
    label: 'Variable Declaration',
    category: 'Variables',
    defaultData: { varType: 'int', varName: 'x', value: '0' }
  },
  {
    type: 'expression',
    label: 'Expression',
    category: 'Variables',
    defaultData: { expression: 'x + 1' }
  },
  {
    type: 'if_statement',
    label: 'If Statement',
    category: 'Control Flow',
    defaultData: { condition: 'x > 0' }
  },
  {
    type: 'while_loop',
    label: 'While Loop',
    category: 'Control Flow',
    defaultData: { condition: 'i < 10' }
  },
  {
    type: 'do_while_loop',
    label: 'Do-While Loop',
    category: 'Control Flow',
    defaultData: { condition: 'i < 10' }
  },
  {
    type: 'for_loop',
    label: 'For Loop',
    category: 'Control Flow',
    defaultData: { init: 'int i = 0', condition: 'i < 10', increment: 'i++' }
  },
  {
    type: 'printf',
    label: 'Printf',
    category: 'I/O',
    defaultData: { format: '"Hello\\n"', args: '' }
  },
  {
    type: 'scanf',
    label: 'Scanf',
    category: 'I/O',
    defaultData: { format: '"%d"', args: '&x' }
  },
  {
    type: 'return',
    label: 'Return',
    category: 'Control Flow',
    defaultData: { value: '0' }
  },
  {
    type: 'function_call',
    label: 'Function Call',
    category: 'Functions',
    defaultData: { name: 'myFunction', args: '' }
  },
  {
    type: 'function_definition',
    label: 'Function Definition',
    category: 'Functions',
    defaultData: { returnType: 'int', name: 'myFunction' }
  },
  {
    type: 'parameter',
    label: 'Parameter',
    category: 'Functions',
    defaultData: { type: 'int', name: 'param' }
  },
  {
    type: 'struct_definition',
    label: 'Struct Definition',
    category: 'Data Structures',
    defaultData: { name: 'MyStruct' }
  },
  {
    type: 'union_definition',
    label: 'Union Definition',
    category: 'Data Structures',
    defaultData: { name: 'MyUnion' }
  },
  {
    type: 'struct_member',
    label: 'Struct/Union Member',
    category: 'Data Structures',
    defaultData: { type: 'int', name: 'field' }
  },
  {
    type: 'enum_definition',
    label: 'Enum Definition',
    category: 'Data Structures',
    defaultData: { name: 'MyEnum' }
  },
  {
    type: 'enum_member',
    label: 'Enum Member',
    category: 'Data Structures',
    defaultData: { name: 'VALUE' }
  }
];

function PaletteBlockItem({ block }: { block: PaletteBlock }) {
  const [{ isDragging }, drag] = useDrag(() => ({
    type: 'BLOCK',
    item: { blockType: block.type, defaultData: block.defaultData },
    collect: (monitor) => ({
      isDragging: monitor.isDragging()
    })
  }));

  return (
    <div
      ref={drag as any}
      className={`bg-gradient-to-br from-purple-500 to-indigo-600 text-white px-4 py-3 rounded-lg cursor-move shadow-lg hover:shadow-xl transition-all hover:scale-105 ${
        isDragging ? 'opacity-50' : 'opacity-100'
      }`}
    >
      <div className="font-medium text-sm">{block.label}</div>
    </div>
  );
}

interface BlockPaletteProps {
  variables: string[];
}

export default function BlockPalette({ variables }: BlockPaletteProps) {
  const categories = [...new Set(paletteBlocks.map(b => b.category))];

  return (
    <div className="w-64 bg-gray-900 border-r border-gray-700 p-4 overflow-y-auto">
      <h2 className="text-white text-xl font-bold mb-6">Block Palette</h2>
      
      <ExpressionPalette variables={variables} />
      
      {categories.map(category => (
        <div key={category} className="mb-6">
          <h3 className="text-gray-400 text-sm font-semibold mb-3 uppercase tracking-wide">
            {category}
          </h3>
          <div className="space-y-2">
            {paletteBlocks
              .filter(b => b.category === category)
              .map(block => (
                <PaletteBlockItem key={block.type} block={block} />
              ))}
          </div>
        </div>
      ))}
    </div>
  );
}

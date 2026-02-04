import { Block, Expression } from '@/react-app/types/blocks';

export function generateExpressionCode(expr: Expression | undefined | null): string {
  if (!expr) return '';

  switch (expr.type) {
    case 'literal':
      return expr.data.value || '0';
    
    case 'string_literal':
      return `"${expr.data.value || ''}"`;
    
    case 'variable_ref':
      return expr.data.name || 'x';
    
    case 'binary_op':
      const left = generateExpressionCode(expr.left);
      const right = generateExpressionCode(expr.right);
      return `${left} ${expr.data.operator} ${right}`;
    
    case 'unary_op':
      const operand = generateExpressionCode(expr.operand);
      return `${expr.data.operator}${operand}`;
    
    case 'function_call_expr':
      const funcArgs = expr.args && expr.args.length > 0
        ? expr.args.map(arg => generateExpressionCode(arg)).join(', ')
        : '';
      return funcArgs ? `${expr.data.name}(${funcArgs})` : `${expr.data.name}()`;
    
    default:
      return '';
  }
}

export function generateCCode(blocks: Block[], indent: number = 1): string {
  const indentation = '  '.repeat(indent);
  let code = '';

  for (const block of blocks) {
    switch (block.type) {
      case 'variable_declaration':
        const initValue = block.expressions?.value 
          ? generateExpressionCode(block.expressions.value)
          : block.data.value || '0';
        code += `${indentation}${block.data.varType} ${block.data.varName} = ${initValue};\n`;
        break;
      
      case 'variable_assignment':
        const assignValue = block.expressions?.value
          ? generateExpressionCode(block.expressions.value)
          : block.data.value || '0';
        code += `${indentation}${block.data.varName} = ${assignValue};\n`;
        break;
      
      case 'expression':
        const exprCode = block.expressions?.expression
          ? generateExpressionCode(block.expressions.expression)
          : block.data.expression || '';
        code += `${indentation}${exprCode};\n`;
        break;
      
      case 'if_statement':
        const ifCondition = block.expressions?.condition
          ? generateExpressionCode(block.expressions.condition)
          : block.data.condition || 'true';
        code += `${indentation}if (${ifCondition}) {\n`;
        if (block.children && block.children.length > 0) {
          code += generateCCode(block.children, indent + 1);
        }
        code += `${indentation}}\n`;
        break;
      
      case 'while_loop':
        const whileCondition = block.expressions?.condition
          ? generateExpressionCode(block.expressions.condition)
          : block.data.condition || 'true';
        code += `${indentation}while (${whileCondition}) {\n`;
        if (block.children && block.children.length > 0) {
          code += generateCCode(block.children, indent + 1);
        }
        code += `${indentation}}\n`;
        break;
      
      case 'do_while_loop':
        const doWhileCondition = block.expressions?.condition
          ? generateExpressionCode(block.expressions.condition)
          : block.data.condition || 'true';
        code += `${indentation}do {\n`;
        if (block.children && block.children.length > 0) {
          code += generateCCode(block.children, indent + 1);
        }
        code += `${indentation}} while (${doWhileCondition});\n`;
        break;
      
      case 'for_loop':
        const forInit = block.expressions?.init
          ? generateExpressionCode(block.expressions.init)
          : block.data.init || '';
        const forCondition = block.expressions?.condition
          ? generateExpressionCode(block.expressions.condition)
          : block.data.condition || 'true';
        const forIncrement = block.expressions?.increment
          ? generateExpressionCode(block.expressions.increment)
          : block.data.increment || '';
        code += `${indentation}for (${forInit}; ${forCondition}; ${forIncrement}) {\n`;
        if (block.children && block.children.length > 0) {
          code += generateCCode(block.children, indent + 1);
        }
        code += `${indentation}}\n`;
        break;
      
      case 'printf':
        const printfFormat = block.expressions?.format
          ? generateExpressionCode(block.expressions.format)
          : block.data.format || '""';
        const printfArgs = block.expressions?.args
          ? generateExpressionCode(block.expressions.args)
          : block.data.args || '';
        if (printfArgs) {
          code += `${indentation}printf(${printfFormat}, ${printfArgs});\n`;
        } else {
          code += `${indentation}printf(${printfFormat});\n`;
        }
        break;
      
      case 'scanf':
        const scanfFormat = block.expressions?.format
          ? generateExpressionCode(block.expressions.format)
          : block.data.format || '""';
        const scanfArgs = block.expressions?.args
          ? generateExpressionCode(block.expressions.args)
          : block.data.args || '';
        code += `${indentation}scanf(${scanfFormat}, ${scanfArgs});\n`;
        break;
      
      case 'return':
        const returnValue = block.expressions?.value
          ? generateExpressionCode(block.expressions.value)
          : block.data.value || '0';
        code += `${indentation}return ${returnValue};\n`;
        break;
      
      case 'function_call':
        const callArgs = block.arguments && block.arguments.length > 0
          ? block.arguments.map(arg => generateExpressionCode(arg)).join(', ')
          : block.data.args || '';
        if (callArgs) {
          code += `${indentation}${block.data.name}(${callArgs});\n`;
        } else {
          code += `${indentation}${block.data.name}();\n`;
        }
        break;
      
      case 'function_definition':
        const params = block.parameters && block.parameters.length > 0
          ? block.parameters.map(p => `${p.data.type} ${p.data.name}`).join(', ')
          : '';
        code += `${block.data.returnType} ${block.data.name}(${params}) {\n`;
        if (block.children && block.children.length > 0) {
          code += generateCCode(block.children, indent + 1);
        }
        code += `${indentation}}\n\n`;
        break;
      
      case 'parameter':
        // Parameters are handled by function_definition
        break;
    }
  }

  return code;
}

export function generateFullProgram(blocks: Block[]): string {
  let code = '#include <stdio.h>\n\n';
  
  // Separate function definitions from main code
  const functionDefs: Block[] = [];
  const mainCode: Block[] = [];
  
  for (const block of blocks) {
    if (block.type === 'function_definition') {
      functionDefs.push(block);
    } else {
      mainCode.push(block);
    }
  }
  
  // Generate function definitions first
  if (functionDefs.length > 0) {
    code += generateCCode(functionDefs, 0);
  }
  
  // Generate main function
  code += 'int main() {\n';
  code += generateCCode(mainCode, 1);
  code += '  return 0;\n';
  code += '}\n';
  
  return code;
}

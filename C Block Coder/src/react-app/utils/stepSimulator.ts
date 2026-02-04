import { Block, Expression } from '@/react-app/types/blocks';

export interface SimulationStep {
  blockId: string;
  type: 'execute' | 'output' | 'variable_change' | 'function_call';
  description: string;
  output?: string;
  variables?: Record<string, any>;
  callStack?: string[];
}

interface FunctionDefinition {
  parameters: Block[];
  body: Block[];
  returnType: string;
}

interface SimulatorState {
  variables: Record<string, any>;
  functions: Record<string, FunctionDefinition>;
  steps: SimulationStep[];
  shouldReturn: boolean;
  returnValue: any;
  callStack: string[];
}

function evaluateExpression(expr: Expression | undefined | null, state: SimulatorState): any {
  if (!expr) return 0;

  switch (expr.type) {
    case 'literal':
      return parseFloat(expr.data.value) || 0;
    
    case 'string_literal':
      return expr.data.value || '';
    
    case 'variable_ref':
      const varName = expr.data.name;
      return state.variables[varName] !== undefined ? state.variables[varName] : 0;
    
    case 'binary_op':
      const left = evaluateExpression(expr.left, state);
      const right = evaluateExpression(expr.right, state);
      const operator = expr.data.operator;
      
      switch (operator) {
        case '+': return left + right;
        case '-': return left - right;
        case '*': return left * right;
        case '/': return right !== 0 ? left / right : 0;
        case '%': return right !== 0 ? left % right : 0;
        case '==': return left === right ? 1 : 0;
        case '!=': return left !== right ? 1 : 0;
        case '<': return left < right ? 1 : 0;
        case '>': return left > right ? 1 : 0;
        case '<=': return left <= right ? 1 : 0;
        case '>=': return left >= right ? 1 : 0;
        case '&&': return (left && right) ? 1 : 0;
        case '||': return (left || right) ? 1 : 0;
        case '=':
          if (expr.left?.type === 'variable_ref') {
            const varName = expr.left.data.name;
            state.variables[varName] = right;
            return right;
          }
          return right;
        default:
          return 0;
      }
    
    case 'unary_op':
      const operand = evaluateExpression(expr.operand, state);
      const unaryOp = expr.data.operator;
      
      switch (unaryOp) {
        case '!': return operand ? 0 : 1;
        case '-': return -operand;
        case '++': return operand + 1;
        case '--': return operand - 1;
        default: return operand;
      }
    
    default:
      return 0;
  }
}

function executeBlock(block: Block, state: SimulatorState): void {
  if (state.shouldReturn) return;

  state.steps.push({
    blockId: block.id,
    type: 'execute',
    description: `Executing ${block.type}`,
    variables: { ...state.variables },
    callStack: [...state.callStack]
  });

  switch (block.type) {
    case 'variable_declaration':
      const initValue = block.expressions?.value 
        ? evaluateExpression(block.expressions.value, state)
        : parseFloat(block.data.value) || 0;
      state.variables[block.data.varName] = initValue;
      state.steps.push({
        blockId: block.id,
        type: 'variable_change',
        description: `Variable ${block.data.varName} = ${initValue}`,
        variables: { ...state.variables },
        callStack: [...state.callStack]
      });
      break;
    
    case 'variable_assignment':
      const assignValue = block.expressions?.value
        ? evaluateExpression(block.expressions.value, state)
        : parseFloat(block.data.value) || 0;
      state.variables[block.data.varName] = assignValue;
      state.steps.push({
        blockId: block.id,
        type: 'variable_change',
        description: `${block.data.varName} = ${assignValue}`,
        variables: { ...state.variables },
        callStack: [...state.callStack]
      });
      break;
    
    case 'expression':
      evaluateExpression(block.expressions?.expression, state);
      break;
    
    case 'if_statement':
      const condition = block.expressions?.condition
        ? evaluateExpression(block.expressions.condition, state)
        : 1;
      state.steps.push({
        blockId: block.id,
        type: 'execute',
        description: `If condition: ${condition ? 'true' : 'false'}`,
        variables: { ...state.variables },
        callStack: [...state.callStack]
      });
      if (condition) {
        executeBlocks(block.children || [], state);
      }
      break;
    
    case 'while_loop':
      const MAX_ITERATIONS = 100;
      let whileIterations = 0;
      
      while (whileIterations < MAX_ITERATIONS && !state.shouldReturn) {
        const whileCondition = block.expressions?.condition
          ? evaluateExpression(block.expressions.condition, state)
          : 1;
        
        state.steps.push({
          blockId: block.id,
          type: 'execute',
          description: `While condition: ${whileCondition ? 'true' : 'false'}`,
          variables: { ...state.variables },
          callStack: [...state.callStack]
        });
        
        if (!whileCondition) break;
        
        executeBlocks(block.children || [], state);
        whileIterations++;
      }
      
      if (whileIterations >= MAX_ITERATIONS) {
        state.steps.push({
          blockId: block.id,
          type: 'output',
          description: 'Loop limit reached',
          output: '[Loop stopped after 100 iterations]',
          callStack: [...state.callStack]
        });
      }
      break;
    
    case 'for_loop':
      const MAX_FOR_ITERATIONS = 100;
      
      if (block.expressions?.init) {
        evaluateExpression(block.expressions.init, state);
      }
      
      let forIterations = 0;
      
      while (forIterations < MAX_FOR_ITERATIONS && !state.shouldReturn) {
        const forCondition = block.expressions?.condition
          ? evaluateExpression(block.expressions.condition, state)
          : 1;
        
        state.steps.push({
          blockId: block.id,
          type: 'execute',
          description: `For condition: ${forCondition ? 'true' : 'false'}`,
          variables: { ...state.variables },
          callStack: [...state.callStack]
        });
        
        if (!forCondition) break;
        
        executeBlocks(block.children || [], state);
        
        if (block.expressions?.increment) {
          evaluateExpression(block.expressions.increment, state);
        }
        
        forIterations++;
      }
      
      if (forIterations >= MAX_FOR_ITERATIONS) {
        state.steps.push({
          blockId: block.id,
          type: 'output',
          description: 'Loop limit reached',
          output: '[Loop stopped after 100 iterations]',
          callStack: [...state.callStack]
        });
      }
      break;
    
    case 'printf':
      let format = '';
      if (block.expressions?.format) {
        format = evaluateExpression(block.expressions.format, state);
      } else if (block.data.format) {
        format = block.data.format.replace(/^"|"$/g, '');
      }
      
      let args: any[] = [];
      if (block.expressions?.args) {
        const argsValue = evaluateExpression(block.expressions.args, state);
        args = [argsValue];
      }
      
      let output = format;
      output = output.replace(/\\n/g, '\n');
      output = output.replace(/\\t/g, '\t');
      output = output.replace(/\\\\/g, '\\');
      
      let argIndex = 0;
      output = output.replace(/%[difs]/g, (match) => {
        if (argIndex < args.length) {
          const value = args[argIndex++];
          if (match === '%d' || match === '%i') {
            return Math.floor(value).toString();
          } else if (match === '%f') {
            return value.toString();
          } else if (match === '%s') {
            return value.toString();
          }
        }
        return match;
      });
      
      state.steps.push({
        blockId: block.id,
        type: 'output',
        description: `Print: ${output}`,
        output: output,
        variables: { ...state.variables },
        callStack: [...state.callStack]
      });
      break;
    
    case 'return':
      const returnValue = block.expressions?.value
        ? evaluateExpression(block.expressions.value, state)
        : parseFloat(block.data.value) || 0;
      state.returnValue = returnValue;
      state.shouldReturn = true;
      state.steps.push({
        blockId: block.id,
        type: 'execute',
        description: `Return ${returnValue}`,
        variables: { ...state.variables },
        callStack: [...state.callStack]
      });
      break;
    
    case 'function_definition':
      state.functions[block.data.name] = {
        parameters: block.parameters || [],
        body: block.children || [],
        returnType: block.data.returnType || 'int'
      };
      break;
    
    case 'function_call':
      const funcName = block.data.name;
      const func = state.functions[funcName];
      
      if (!func) {
        state.steps.push({
          blockId: block.id,
          type: 'output',
          description: `Error: Function ${funcName} not defined`,
          output: `[Error: Function '${funcName}' not defined]`,
          callStack: [...state.callStack]
        });
        break;
      }
      
      const callArgs = block.arguments && block.arguments.length > 0
        ? block.arguments.map(arg => evaluateExpression(arg, state))
        : [];
      
      // Push function onto call stack
      state.callStack.push(funcName);
      
      state.steps.push({
        blockId: block.id,
        type: 'function_call',
        description: `Call ${funcName}(${callArgs.join(', ')})`,
        variables: { ...state.variables },
        callStack: [...state.callStack]
      });
      
      const savedVars = { ...state.variables };
      
      func.parameters.forEach((param, index) => {
        const value = index < callArgs.length ? callArgs[index] : 0;
        state.variables[param.data.name] = value;
      });
      
      const savedShouldReturn = state.shouldReturn;
      const savedReturnValue = state.returnValue;
      state.shouldReturn = false;
      
      executeBlocks(func.body, state);
      
      // Pop function from call stack
      state.callStack.pop();
      
      state.variables = savedVars;
      state.shouldReturn = savedShouldReturn;
      state.returnValue = savedReturnValue;
      break;
  }
}

function executeBlocks(blocks: Block[], state: SimulatorState): void {
  for (const block of blocks) {
    executeBlock(block, state);
    if (state.shouldReturn) break;
  }
}

export function generateExecutionSteps(blocks: Block[]): SimulationStep[] {
  const state: SimulatorState = {
    variables: {},
    functions: {},
    steps: [],
    shouldReturn: false,
    returnValue: 0,
    callStack: ['main']
  };

  try {
    for (const block of blocks) {
      if (block.type === 'function_definition') {
        state.functions[block.data.name] = {
          parameters: block.parameters || [],
          body: block.children || [],
          returnType: block.data.returnType || 'int'
        };
      }
    }
    
    const mainBlocks = blocks.filter(b => b.type !== 'function_definition');
    executeBlocks(mainBlocks, state);
    
    return state.steps;
  } catch (error) {
    return [{
      blockId: '',
      type: 'output',
      description: 'Runtime error',
      output: `Runtime error: ${error instanceof Error ? error.message : 'Unknown error'}`,
      callStack: ['main']
    }];
  }
}

export type BlockType = 
  | 'variable_declaration'
  | 'variable_assignment'
  | 'expression'
  | 'if_statement'
  | 'while_loop'
  | 'do_while_loop'
  | 'for_loop'
  | 'printf'
  | 'scanf'
  | 'return'
  | 'function_call'
  | 'function_definition'
  | 'parameter'
  | 'header'
  | 'define'
  | 'struct_definition'
  | 'union_definition'
  | 'struct_member'
  | 'enum_definition'
  | 'enum_member';

export type ExpressionType =
  | 'literal'
  | 'variable_ref'
  | 'binary_op'
  | 'unary_op'
  | 'function_call_expr'
  | 'string_literal'
  | 'pointer_deref'
  | 'address_of'
  | 'member_access'
  | 'arrow_access';

export interface Expression {
  id: string;
  type: ExpressionType;
  data: Record<string, any>;
  left?: Expression;
  right?: Expression;
  operand?: Expression;
  args?: Expression[];
}

export interface Block {
  id: string;
  type: BlockType;
  data: Record<string, any>;
  expressions?: Record<string, Expression>;
  children?: Block[];
  parentId?: string;
  parameters?: Block[];
  arguments?: Expression[];
}

export interface PaletteBlock {
  type: BlockType;
  label: string;
  category: string;
  defaultData: Record<string, any>;
}

export interface PaletteExpression {
  type: ExpressionType;
  label: string;
  category: string;
  defaultData: Record<string, any>;
}

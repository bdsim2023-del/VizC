import { useState, useMemo, useEffect, useRef } from 'react';
import { DndProvider } from 'react-dnd';
import { HTML5Backend } from 'react-dnd-html5-backend';
import { v4 as uuidv4 } from 'uuid';
import BlockPalette from '@/react-app/components/BlockPalette';
import CodeCanvas from '@/react-app/components/CodeCanvas';
import Console from '@/react-app/components/Console';
import { Block, Expression } from '@/react-app/types/blocks';
import { generateFullProgram } from '@/react-app/utils/codeGenerator';
import { simulateProgram } from '@/react-app/utils/simulator';
import { generateExecutionSteps, SimulationStep } from '@/react-app/utils/stepSimulator';
import { Code, Download, Play, Pause, SkipForward, BookOpen } from 'lucide-react';

export default function HomePage() {
  const [headers, setHeaders] = useState<Block[]>([
    {
      id: uuidv4(),
      type: 'header',
      data: { headerName: 'stdio.h' }
    }
  ]);
  const [functionDefs, setFunctionDefs] = useState<Block[]>([]);
  const [mainBlocks, setMainBlocks] = useState<Block[]>([]);
  const [showCode, setShowCode] = useState(false);
  const [showConsole, setShowConsole] = useState(false);
  const [consoleOutput, setConsoleOutput] = useState<string[]>([]);
  const [isSimulating, setIsSimulating] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [simulationSteps, setSimulationSteps] = useState<SimulationStep[]>([]);
  const [highlightedBlockId, setHighlightedBlockId] = useState<string | null>(null);
  const [isPaused, setIsPaused] = useState(false);
  const [simulationOutput, setSimulationOutput] = useState<string[]>([]);
  const [currentVariables, setCurrentVariables] = useState<Record<string, any>>({});
  const [currentCallStack, setCurrentCallStack] = useState<string[]>([]);
  const [showExamples, setShowExamples] = useState(false);
  const [consoleHeight, setConsoleHeight] = useState(250);
  const [simulationPanelHeight, setSimulationPanelHeight] = useState(300);



  const extractVariables = (blocks: Block[]): string[] => {
    const vars = new Set<string>();
    
    const processBlock = (block: Block) => {
      if (block.type === 'variable_declaration' && block.data.varName) {
        vars.add(block.data.varName);
      }
      if (block.children) {
        block.children.forEach(processBlock);
      }
    };
    
    blocks.forEach(processBlock);
    return Array.from(vars);
  };

  const declaredVariables = useMemo(() => extractVariables(mainBlocks), [mainBlocks]);

  const updateBlockInTree = (blocks: Block[], id: string, data: Record<string, any>, expressions?: Record<string, Expression>, parameters?: Block[], argumentExprs?: Expression[]): Block[] => {
    return blocks.map(block => {
      if (block.id === id) {
        return { 
          ...block, 
          data, 
          expressions: expressions || block.expressions,
          parameters: parameters !== undefined ? parameters : block.parameters,
          arguments: argumentExprs !== undefined ? argumentExprs : block.arguments
        };
      }
      if (block.children) {
        return { ...block, children: updateBlockInTree(block.children, id, data, expressions, parameters, argumentExprs) };
      }
      return block;
    });
  };

  const deleteBlockFromTree = (blocks: Block[], id: string): Block[] => {
    return blocks
      .filter(block => block.id !== id)
      .map(block => {
        if (block.children) {
          return { ...block, children: deleteBlockFromTree(block.children, id) };
        }
        return block;
      });
  };

  const findBlockAndParent = (blocks: Block[], id: string, parent: Block | null = null): { block: Block | null, parent: Block | null, siblings: Block[] } => {
    for (let i = 0; i < blocks.length; i++) {
      const block = blocks[i];
      if (block.id === id) {
        return { block, parent, siblings: blocks };
      }
      if (block.children) {
        const result = findBlockAndParent(block.children, id, block);
        if (result.block) return result;
      }
    }
    return { block: null, parent: null, siblings: [] };
  };

  const insertBlockIntoTree = (blocks: Block[], parentId: string, index: number, newBlock: Block): Block[] => {
    return blocks.map(block => {
      if (block.id === parentId) {
        const children = [...(block.children || [])];
        children.splice(index, 0, newBlock);
        return { ...block, children };
      }
      if (block.children) {
        return { ...block, children: insertBlockIntoTree(block.children, parentId, index, newBlock) };
      }
      return block;
    });
  };

  const createBlock = (blockType: string, defaultData: any): Block => {
    return {
      id: uuidv4(),
      type: blockType as any,
      data: { ...defaultData },
      expressions: {},
      children: []
    };
  };

  const handleInsertHeader = (index: number, blockType: string, defaultData: any) => {
    const newBlock = createBlock(blockType, defaultData);
    const newHeaders = [...headers];
    newHeaders.splice(index, 0, newBlock);
    setHeaders(newHeaders);
  };

  const handleInsertFunction = (index: number, blockType: string, defaultData: any) => {
    const newBlock = createBlock(blockType, defaultData);
    const newFuncs = [...functionDefs];
    newFuncs.splice(index, 0, newBlock);
    setFunctionDefs(newFuncs);
  };

  const handleInsertMain = (index: number, blockType: string, defaultData: any) => {
    const newBlock = createBlock(blockType, defaultData);
    const newBlocks = [...mainBlocks];
    newBlocks.splice(index, 0, newBlock);
    setMainBlocks(newBlocks);
  };

  const handleInsertBefore = (blockId: string, blockType: string, defaultData: any) => {
    // Check which section the block is in
    
    // Check headers
    const headerIndex = headers.findIndex(b => b.id === blockId);
    if (headerIndex !== -1) {
      handleInsertHeader(headerIndex, blockType, defaultData);
      return;
    }
    
    // Check function defs
    const funcIndex = functionDefs.findIndex(b => b.id === blockId);
    if (funcIndex !== -1) {
      handleInsertFunction(funcIndex, blockType, defaultData);
      return;
    }
    
    // Check main blocks
    const { siblings, parent } = findBlockAndParent(mainBlocks, blockId);
    const index = siblings.findIndex(b => b.id === blockId);
    
    if (index === -1) return;
    
    const newBlock = createBlock(blockType, defaultData);
    
    if (parent) {
      setMainBlocks(insertBlockIntoTree(mainBlocks, parent.id, index, newBlock));
    } else {
      const newBlocks = [...mainBlocks];
      newBlocks.splice(index, 0, newBlock);
      setMainBlocks(newBlocks);
    }
  };

  const handleInsertAfter = (blockId: string, blockType: string, defaultData: any) => {
    // Check headers
    const headerIndex = headers.findIndex(b => b.id === blockId);
    if (headerIndex !== -1) {
      handleInsertHeader(headerIndex + 1, blockType, defaultData);
      return;
    }
    
    // Check function defs
    const funcIndex = functionDefs.findIndex(b => b.id === blockId);
    if (funcIndex !== -1) {
      handleInsertFunction(funcIndex + 1, blockType, defaultData);
      return;
    }
    
    // Check main blocks
    const { siblings, parent } = findBlockAndParent(mainBlocks, blockId);
    const index = siblings.findIndex(b => b.id === blockId);
    
    if (index === -1) return;
    
    const newBlock = createBlock(blockType, defaultData);
    
    if (parent) {
      setMainBlocks(insertBlockIntoTree(mainBlocks, parent.id, index + 1, newBlock));
    } else {
      const newBlocks = [...mainBlocks];
      newBlocks.splice(index + 1, 0, newBlock);
      setMainBlocks(newBlocks);
    }
  };

  const handleInsertChild = (parentId: string, blockType: string, defaultData: any) => {
    const newBlock = createBlock(blockType, defaultData);
    
    // Check function defs
    const funcParent = functionDefs.find(f => f.id === parentId);
    if (funcParent) {
      setFunctionDefs(insertBlockIntoTree(functionDefs, parentId, 0, newBlock));
      return;
    }
    
    // Otherwise main blocks
    setMainBlocks(insertBlockIntoTree(mainBlocks, parentId, 0, newBlock));
  };

  const handleInsertChildAt = (parentId: string, index: number, blockType: string, defaultData: any) => {
    const newBlock = createBlock(blockType, defaultData);
    
    // Check function defs
    const funcParent = functionDefs.find(f => f.id === parentId);
    if (funcParent) {
      setFunctionDefs(insertBlockIntoTree(functionDefs, parentId, index, newBlock));
      return;
    }
    
    // Otherwise main blocks
    setMainBlocks(insertBlockIntoTree(mainBlocks, parentId, index, newBlock));
  };

  const handleUpdateBlock = (blockId: string, data: Record<string, any>, expressions?: Record<string, Expression>, parameters?: Block[], argumentExprs?: Expression[]) => {
    // Check headers
    const headerBlock = headers.find(h => h.id === blockId);
    if (headerBlock) {
      setHeaders(updateBlockInTree(headers, blockId, data, expressions, parameters, argumentExprs));
      return;
    }
    
    // Check function defs
    const funcBlock = functionDefs.find(f => f.id === blockId);
    if (funcBlock) {
      setFunctionDefs(updateBlockInTree(functionDefs, blockId, data, expressions, parameters, argumentExprs));
      return;
    }
    
    // Otherwise main blocks
    setMainBlocks(updateBlockInTree(mainBlocks, blockId, data, expressions, parameters, argumentExprs));
  };

  const handleDeleteBlock = (blockId: string) => {
    // Check headers
    if (headers.some(h => h.id === blockId)) {
      setHeaders(deleteBlockFromTree(headers, blockId));
      return;
    }
    
    // Check function defs
    const funcResult = findBlockAndParent(functionDefs, blockId);
    if (funcResult.block) {
      setFunctionDefs(deleteBlockFromTree(functionDefs, blockId));
      return;
    }
    
    // Otherwise main blocks
    setMainBlocks(deleteBlockFromTree(mainBlocks, blockId));
  };

  const moveBlock = (blockId: string, targetIndex: number, targetParentId?: string) => {
    // Find the block in all sections to determine which state to update
    let sourceSection: 'main' | 'function' | null = null;
    
    // Check main blocks
    const mainResult = findBlockAndParent(mainBlocks, blockId);
    if (mainResult.block) {
      sourceSection = 'main';
    }
    
    // Check function blocks if not found
    if (!sourceSection) {
      const funcResult = findBlockAndParent(functionDefs, blockId);
      if (funcResult.block) {
        sourceSection = 'function';
      }
    }
    
    if (!sourceSection) return;
    
    // Perform both find, delete and insert in a single state update
    if (sourceSection === 'main') {
      setMainBlocks(currentBlocks => {
        // Find the block with all its nested data in current state
        const result = findBlockAndParent(currentBlocks, blockId);
        if (!result.block) return currentBlocks;
        
        const sourceBlock = result.block;
        
        // Remove the block (with all its children, expressions, etc.) from the tree
        const blocksAfterDelete = deleteBlockFromTree(currentBlocks, blockId);
        
        // Insert the complete block at the target position
        if (targetParentId) {
          return insertBlockIntoTree(blocksAfterDelete, targetParentId, targetIndex, sourceBlock);
        } else {
          const newBlocks = [...blocksAfterDelete];
          newBlocks.splice(targetIndex, 0, sourceBlock);
          return newBlocks;
        }
      });
    } else {
      setFunctionDefs(currentBlocks => {
        // Find the block with all its nested data in current state
        const result = findBlockAndParent(currentBlocks, blockId);
        if (!result.block) return currentBlocks;
        
        const sourceBlock = result.block;
        
        // Remove the block from the tree
        const blocksAfterDelete = deleteBlockFromTree(currentBlocks, blockId);
        
        // Insert the complete block at the target position
        if (targetParentId) {
          return insertBlockIntoTree(blocksAfterDelete, targetParentId, targetIndex, sourceBlock);
        } else {
          const newBlocks = [...blocksAfterDelete];
          newBlocks.splice(targetIndex, 0, sourceBlock);
          return newBlocks;
        }
      });
    }
  };

  const generatedCode = generateFullProgram([...headers, ...functionDefs, ...mainBlocks]);

  const handleDownload = () => {
    const blob = new Blob([generatedCode], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'program.c';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleRun = () => {
    setConsoleOutput([]);
    setShowConsole(true);
    
    const output = simulateProgram([...functionDefs, ...mainBlocks]);
    setConsoleOutput(output);
  };

  const handleSimulate = () => {
    const steps = generateExecutionSteps([...functionDefs, ...mainBlocks]);
    setSimulationSteps(steps);
    setCurrentStep(0);
    setIsSimulating(true);
    setIsPaused(false);
    setSimulationOutput([]);
    setCurrentVariables({});
    setCurrentCallStack([]);
    setHighlightedBlockId(null);
    setShowConsole(true);
  };

  const handleStopSimulation = () => {
    setIsSimulating(false);
    setHighlightedBlockId(null);
    setIsPaused(false);
  };

  const handleTogglePause = () => {
    setIsPaused(!isPaused);
  };

  const handleStepForward = () => {
    if (currentStep >= simulationSteps.length) return;
    
    const step = simulationSteps[currentStep];
    setHighlightedBlockId(step.blockId);
    
    if (step.output) {
      setSimulationOutput(prev => [...prev, step.output!]);
    }
    
    if (step.variables) {
      setCurrentVariables(step.variables);
    }
    
    if (step.callStack) {
      setCurrentCallStack(step.callStack);
    }
    
    setCurrentStep(currentStep + 1);
  };

  // Auto-advance simulation
  useEffect(() => {
    if (!isSimulating || isPaused || currentStep >= simulationSteps.length) {
      if (currentStep >= simulationSteps.length && isSimulating) {
        setTimeout(() => {
          setIsSimulating(false);
          setHighlightedBlockId(null);
          setShowConsole(false);
        }, 1000);
      }
      return;
    }

    const timer = setTimeout(() => {
      const step = simulationSteps[currentStep];
      setHighlightedBlockId(step.blockId);
      
      if (step.output) {
        setSimulationOutput(prev => [...prev, step.output!]);
      }
      
      if (step.variables) {
        setCurrentVariables(step.variables);
      }
      
      if (step.callStack) {
        setCurrentCallStack(step.callStack);
      }
      
      setCurrentStep(currentStep + 1);
    }, 1000);

    return () => clearTimeout(timer);
  }, [isSimulating, isPaused, currentStep, simulationSteps]);

  const loadExample = (exampleData: { headers: Block[], functions: Block[], main: Block[] }) => {
    setHeaders(exampleData.headers);
    setFunctionDefs(exampleData.functions);
    setMainBlocks(exampleData.main);
    setShowExamples(false);
  };

  return (
    <DndProvider backend={HTML5Backend}>
      <div className="h-screen flex flex-col bg-gray-950">
        {/* Header */}
        <header className="bg-gradient-to-r from-purple-900 to-indigo-900 border-b border-purple-700 px-6 py-4 shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-white bg-clip-text bg-gradient-to-r from-purple-200 to-pink-200">
                C Block Coder
              </h1>
              <p className="text-purple-200 text-sm mt-1">
                Visual drag-and-drop C programming environment
              </p>
            </div>
            <div className="flex items-center gap-3">
              {!isSimulating ? (
                <>
                  <button
                    onClick={() => setShowExamples(!showExamples)}
                    className="flex items-center gap-2 bg-cyan-600 hover:bg-cyan-700 text-white px-4 py-2 rounded-lg transition-all shadow-lg hover:shadow-xl"
                  >
                    <BookOpen size={18} />
                    Examples
                  </button>
                  <button
                    onClick={handleSimulate}
                    className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg transition-all shadow-lg hover:shadow-xl"
                  >
                    <Play size={18} />
                    Simulate
                  </button>
                  <button
                    onClick={handleRun}
                    className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg transition-all shadow-lg hover:shadow-xl"
                  >
                    <Play size={18} />
                    Run Instant
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={handleTogglePause}
                    className="flex items-center gap-2 bg-yellow-600 hover:bg-yellow-700 text-white px-4 py-2 rounded-lg transition-all shadow-lg hover:shadow-xl"
                  >
                    <Pause size={18} />
                    {isPaused ? 'Resume' : 'Pause'}
                  </button>
                  <button
                    onClick={handleStepForward}
                    disabled={!isPaused || currentStep >= simulationSteps.length}
                    className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-all shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <SkipForward size={18} />
                    Step
                  </button>
                  <button
                    onClick={handleStopSimulation}
                    className="flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg transition-all shadow-lg hover:shadow-xl"
                  >
                    Stop
                  </button>
                </>
              )}
              <button
                onClick={() => setShowCode(!showCode)}
                className="flex items-center gap-2 bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg transition-all shadow-lg hover:shadow-xl"
              >
                <Code size={18} />
                {showCode ? 'Hide Code' : 'View Code'}
              </button>
              <button
                onClick={handleDownload}
                className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg transition-all shadow-lg hover:shadow-xl"
              >
                <Download size={18} />
                Download
              </button>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <div className="flex-1 flex overflow-hidden">
          {!isSimulating && <BlockPalette variables={declaredVariables} />}
          
          <div className="flex-1 flex flex-col overflow-hidden">
            <CodeCanvas
              headers={headers}
              functionDefs={functionDefs}
              mainBlocks={mainBlocks}
              onInsertHeader={handleInsertHeader}
              onInsertFunction={handleInsertFunction}
              onInsertMain={handleInsertMain}
              onInsertBefore={handleInsertBefore}
              onInsertAfter={handleInsertAfter}
              onInsertChild={handleInsertChild}
              onInsertChildAt={handleInsertChildAt}
              onUpdateBlock={handleUpdateBlock}
              onDeleteBlock={handleDeleteBlock}
              onMoveBlock={moveBlock}
              highlightedBlockId={highlightedBlockId}
            />
          </div>
          
          {/* Simulation Sidebar */}
          {isSimulating && (
            <SimulationSidebar
              currentStep={currentStep}
              totalSteps={simulationSteps.length}
              callStack={currentCallStack}
              variables={currentVariables}
              output={simulationOutput}
              panelHeight={simulationPanelHeight}
              onPanelHeightChange={setSimulationPanelHeight}
            />
          )}

          {/* Code Preview Sidebar */}
          {showCode && (
            <div className="w-96 bg-gray-900 border-l border-gray-700 overflow-y-auto">
              <div className="p-4">
                <h3 className="text-white text-lg font-semibold mb-4 flex items-center gap-2">
                  <Code size={20} />
                  Generated C Code
                </h3>
                <pre className="bg-gray-950 text-green-400 p-4 rounded-lg text-sm font-mono overflow-x-auto border border-gray-700">
                  {generatedCode}
                </pre>
              </div>
            </div>
          )}

          {/* Examples Sidebar */}
          {showExamples && (
            <div className="w-96 bg-gray-900 border-l border-gray-700 overflow-y-auto">
              <div className="p-4">
                <h3 className="text-white text-lg font-semibold mb-4 flex items-center gap-2">
                  <BookOpen size={20} />
                  Example Programs
                </h3>
                <div className="space-y-3">
                  <ExampleCard
                    title="Count to 10"
                    description="Simple loop that counts from 1 to 10"
                    onClick={() => loadExample(getCountTo10Example())}
                  />
                  <ExampleCard
                    title="Find Prime Numbers"
                    description="Find all prime numbers from 2 to 20"
                    onClick={() => loadExample(getPrimeExample())}
                  />
                  <ExampleCard
                    title="Fibonacci Sequence"
                    description="Generate first 10 Fibonacci numbers"
                    onClick={() => loadExample(getFibonacciExample())}
                  />
                  <ExampleCard
                    title="Factorial (Recursion)"
                    description="Calculate factorial using recursive function"
                    onClick={() => loadExample(getFactorialExample())}
                  />
                  <ExampleCard
                    title="Array Sum"
                    description="Calculate sum of array elements"
                    onClick={() => loadExample(getArraySumExample())}
                  />
                  <ExampleCard
                    title="String Reverse"
                    description="Reverse a string character by character"
                    onClick={() => loadExample(getStringReverseExample())}
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Console (only for non-simulation runs) */}
        {showConsole && !isSimulating && (
          <Console 
            output={consoleOutput} 
            onClose={() => setShowConsole(false)}
            height={consoleHeight}
            onHeightChange={setConsoleHeight}
          />
        )}
      </div>
    </DndProvider>
  );
}

function SimulationSidebar({
  currentStep,
  totalSteps,
  callStack,
  variables,
  output,
  panelHeight,
  onPanelHeightChange
}: {
  currentStep: number;
  totalSteps: number;
  callStack: string[];
  variables: Record<string, any>;
  output: string[];
  panelHeight: number;
  onPanelHeightChange: (height: number) => void;
}) {
  const [isDragging, setIsDragging] = useState(false);
  const outputRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    outputRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [output]);

  useEffect(() => {
    if (!isDragging) return;

    const handleMouseMove = (e: MouseEvent) => {
      const container = document.querySelector('.simulation-sidebar');
      if (!container) return;
      const rect = container.getBoundingClientRect();
      const newHeight = e.clientY - rect.top;
      onPanelHeightChange(Math.max(150, Math.min(rect.height - 150, newHeight)));
    };

    const handleMouseUp = () => {
      setIsDragging(false);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, onPanelHeightChange]);

  return (
    <div className="simulation-sidebar w-96 bg-gray-900 border-l border-gray-700 flex flex-col overflow-hidden">
      {/* Top Panel - Variables & Call Stack */}
      <div className="border-b border-gray-700 overflow-y-auto" style={{ height: `${panelHeight}px` }}>
        <div className="p-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-white font-semibold">Execution State</h3>
            <span className="text-gray-400 text-sm">
              Step {currentStep} / {totalSteps}
            </span>
          </div>
          
          {/* Call Stack */}
          <div className="mb-4">
            <div className="text-cyan-400 text-sm font-semibold mb-2">Call Stack</div>
            <div className="flex flex-col gap-2">
              {callStack.length > 0 ? (
                callStack.map((funcName, index) => (
                  <div key={index} className="bg-cyan-900/30 px-3 py-2 rounded border border-cyan-600">
                    <span className="text-cyan-300 font-mono text-sm">
                      {funcName}()
                    </span>
                  </div>
                ))
              ) : (
                <span className="text-gray-500 text-sm italic">No active calls</span>
              )}
            </div>
          </div>
          
          {/* Variables */}
          <div>
            <div className="text-purple-400 text-sm font-semibold mb-2">Variables</div>
            <div className="space-y-2">
              {Object.keys(variables).length > 0 ? (
                Object.entries(variables).map(([name, value]) => (
                  <div key={name} className="bg-purple-900/30 px-3 py-2 rounded border border-purple-600">
                    <span className="text-purple-300 font-mono text-sm">
                      {name} = {value}
                    </span>
                  </div>
                ))
              ) : (
                <span className="text-gray-500 text-sm italic">No variables yet</span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Resize Handle */}
      <div
        onMouseDown={() => setIsDragging(true)}
        className="h-1 bg-gray-700 hover:bg-purple-600 cursor-ns-resize transition-colors flex-shrink-0"
      />

      {/* Bottom Panel - Console Output */}
      <div className="flex-1 flex flex-col overflow-hidden bg-gray-950">
        <div className="bg-gray-800 px-4 py-2 border-b border-gray-700 flex-shrink-0">
          <div className="text-white font-semibold text-sm">Console Output</div>
        </div>
        <div className="flex-1 overflow-y-auto p-4 font-mono text-sm">
          {output.length === 0 ? (
            <div className="text-gray-500 italic text-sm">No output yet</div>
          ) : (
            output.map((line, i) => (
              <div key={i} className="text-green-400 mb-1">
                {line}
              </div>
            ))
          )}
          <div ref={outputRef} />
        </div>
      </div>
    </div>
  );
}

function ExampleCard({ title, description, onClick }: { title: string; description: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="w-full bg-gray-800 hover:bg-gray-750 border border-gray-700 hover:border-purple-500 rounded-lg p-4 text-left transition-all"
    >
      <h4 className="text-white font-semibold mb-1">{title}</h4>
      <p className="text-gray-400 text-sm">{description}</p>
    </button>
  );
}

function getCountTo10Example() {
  const headers: Block[] = [
    { id: uuidv4(), type: 'header', data: { headerName: 'stdio.h' } }
  ];
  
  const main: Block[] = [
    {
      id: uuidv4(),
      type: 'variable_declaration',
      data: { varType: 'int', varName: 'i' },
      expressions: {
        value: { id: uuidv4(), type: 'literal', data: { value: '1' } }
      }
    },
    {
      id: uuidv4(),
      type: 'while_loop',
      data: {},
      expressions: {
        condition: {
          id: uuidv4(),
          type: 'binary_op',
          data: { operator: '<=' },
          left: { id: uuidv4(), type: 'variable_ref', data: { name: 'i' } },
          right: { id: uuidv4(), type: 'literal', data: { value: '10' } }
        }
      },
      children: [
        {
          id: uuidv4(),
          type: 'printf',
          data: {},
          expressions: {
            format: { id: uuidv4(), type: 'string_literal', data: { value: '"Count: %d\\n"' } },
            args: { id: uuidv4(), type: 'variable_ref', data: { name: 'i' } }
          }
        },
        {
          id: uuidv4(),
          type: 'expression',
          data: {},
          expressions: {
            expression: {
              id: uuidv4(),
              type: 'binary_op',
              data: { operator: '=' },
              left: { id: uuidv4(), type: 'variable_ref', data: { name: 'i' } },
              right: {
                id: uuidv4(),
                type: 'binary_op',
                data: { operator: '+' },
                left: { id: uuidv4(), type: 'variable_ref', data: { name: 'i' } },
                right: { id: uuidv4(), type: 'literal', data: { value: '1' } }
              }
            }
          }
        }
      ]
    }
  ];
  
  return { headers, functions: [], main };
}

function getFactorialExample() {
  const headers: Block[] = [
    { id: uuidv4(), type: 'header', data: { headerName: 'stdio.h' } }
  ];
  
  const functions: Block[] = [
    {
      id: uuidv4(),
      type: 'function_definition',
      data: { returnType: 'int', name: 'factorial' },
      parameters: [
        { id: uuidv4(), type: 'parameter', data: { type: 'int', name: 'n' } }
      ],
      children: [
        {
          id: uuidv4(),
          type: 'if_statement',
          data: {},
          expressions: {
            condition: {
              id: uuidv4(),
              type: 'binary_op',
              data: { operator: '<=' },
              left: { id: uuidv4(), type: 'variable_ref', data: { name: 'n' } },
              right: { id: uuidv4(), type: 'literal', data: { value: '1' } }
            }
          },
          children: [
            {
              id: uuidv4(),
              type: 'return',
              data: {},
              expressions: {
                value: { id: uuidv4(), type: 'literal', data: { value: '1' } }
              }
            }
          ]
        },
        {
          id: uuidv4(),
          type: 'return',
          data: {},
          expressions: {
            value: {
              id: uuidv4(),
              type: 'binary_op',
              data: { operator: '*' },
              left: { id: uuidv4(), type: 'variable_ref', data: { name: 'n' } },
              right: { id: uuidv4(), type: 'variable_ref', data: { name: 'factorial(n-1)' } }
            }
          }
        }
      ]
    }
  ];
  
  const main: Block[] = [
    {
      id: uuidv4(),
      type: 'variable_declaration',
      data: { varType: 'int', varName: 'num' },
      expressions: {
        value: { id: uuidv4(), type: 'literal', data: { value: '5' } }
      }
    },
    {
      id: uuidv4(),
      type: 'variable_declaration',
      data: { varType: 'int', varName: 'result' },
      expressions: {
        value: { id: uuidv4(), type: 'variable_ref', data: { name: 'factorial(num)' } }
      }
    },
    {
      id: uuidv4(),
      type: 'printf',
      data: {},
      expressions: {
        format: { id: uuidv4(), type: 'string_literal', data: { value: '"Factorial of %d is %d\\n"' } },
        args: {
          id: uuidv4(),
          type: 'binary_op',
          data: { operator: ',' },
          left: { id: uuidv4(), type: 'variable_ref', data: { name: 'num' } },
          right: { id: uuidv4(), type: 'variable_ref', data: { name: 'result' } }
        }
      }
    }
  ];
  
  return { headers, functions, main };
}

function getArraySumExample() {
  const headers: Block[] = [
    { id: uuidv4(), type: 'header', data: { headerName: 'stdio.h' } }
  ];
  
  const main: Block[] = [
    {
      id: uuidv4(),
      type: 'variable_declaration',
      data: { varType: 'int', varName: 'numbers[5]' },
      expressions: {
        value: { id: uuidv4(), type: 'literal', data: { value: '{10, 20, 30, 40, 50}' } }
      }
    },
    {
      id: uuidv4(),
      type: 'variable_declaration',
      data: { varType: 'int', varName: 'sum' },
      expressions: {
        value: { id: uuidv4(), type: 'literal', data: { value: '0' } }
      }
    },
    {
      id: uuidv4(),
      type: 'variable_declaration',
      data: { varType: 'int', varName: 'i' },
      expressions: {
        value: { id: uuidv4(), type: 'literal', data: { value: '0' } }
      }
    },
    {
      id: uuidv4(),
      type: 'for_loop',
      data: {},
      expressions: {
        init: {
          id: uuidv4(),
          type: 'binary_op',
          data: { operator: '=' },
          left: { id: uuidv4(), type: 'variable_ref', data: { name: 'i' } },
          right: { id: uuidv4(), type: 'literal', data: { value: '0' } }
        },
        condition: {
          id: uuidv4(),
          type: 'binary_op',
          data: { operator: '<' },
          left: { id: uuidv4(), type: 'variable_ref', data: { name: 'i' } },
          right: { id: uuidv4(), type: 'literal', data: { value: '5' } }
        },
        increment: {
          id: uuidv4(),
          type: 'binary_op',
          data: { operator: '=' },
          left: { id: uuidv4(), type: 'variable_ref', data: { name: 'i' } },
          right: {
            id: uuidv4(),
            type: 'binary_op',
            data: { operator: '+' },
            left: { id: uuidv4(), type: 'variable_ref', data: { name: 'i' } },
            right: { id: uuidv4(), type: 'literal', data: { value: '1' } }
          }
        }
      },
      children: [
        {
          id: uuidv4(),
          type: 'expression',
          data: {},
          expressions: {
            expression: {
              id: uuidv4(),
              type: 'binary_op',
              data: { operator: '=' },
              left: { id: uuidv4(), type: 'variable_ref', data: { name: 'sum' } },
              right: {
                id: uuidv4(),
                type: 'binary_op',
                data: { operator: '+' },
                left: { id: uuidv4(), type: 'variable_ref', data: { name: 'sum' } },
                right: { id: uuidv4(), type: 'variable_ref', data: { name: 'numbers[i]' } }
              }
            }
          }
        }
      ]
    },
    {
      id: uuidv4(),
      type: 'printf',
      data: {},
      expressions: {
        format: { id: uuidv4(), type: 'string_literal', data: { value: '"Sum of array: %d\\n"' } },
        args: { id: uuidv4(), type: 'variable_ref', data: { name: 'sum' } }
      }
    }
  ];
  
  return { headers, functions: [], main };
}

function getStringReverseExample() {
  const headers: Block[] = [
    { id: uuidv4(), type: 'header', data: { headerName: 'stdio.h' } },
    { id: uuidv4(), type: 'header', data: { headerName: 'string.h' } }
  ];
  
  const main: Block[] = [
    {
      id: uuidv4(),
      type: 'variable_declaration',
      data: { varType: 'char', varName: 'str[20]' },
      expressions: {
        value: { id: uuidv4(), type: 'literal', data: { value: '"Hello"' } }
      }
    },
    {
      id: uuidv4(),
      type: 'variable_declaration',
      data: { varType: 'int', varName: 'len' },
      expressions: {
        value: { id: uuidv4(), type: 'variable_ref', data: { name: 'strlen(str)' } }
      }
    },
    {
      id: uuidv4(),
      type: 'variable_declaration',
      data: { varType: 'int', varName: 'i' },
      expressions: {
        value: { id: uuidv4(), type: 'literal', data: { value: '0' } }
      }
    },
    {
      id: uuidv4(),
      type: 'printf',
      data: {},
      expressions: {
        format: { id: uuidv4(), type: 'string_literal', data: { value: '"Original: %s\\n"' } },
        args: { id: uuidv4(), type: 'variable_ref', data: { name: 'str' } }
      }
    },
    {
      id: uuidv4(),
      type: 'printf',
      data: {},
      expressions: {
        format: { id: uuidv4(), type: 'string_literal', data: { value: '"Reversed: "' } }
      }
    },
    {
      id: uuidv4(),
      type: 'for_loop',
      data: {},
      expressions: {
        init: {
          id: uuidv4(),
          type: 'binary_op',
          data: { operator: '=' },
          left: { id: uuidv4(), type: 'variable_ref', data: { name: 'i' } },
          right: {
            id: uuidv4(),
            type: 'binary_op',
            data: { operator: '-' },
            left: { id: uuidv4(), type: 'variable_ref', data: { name: 'len' } },
            right: { id: uuidv4(), type: 'literal', data: { value: '1' } }
          }
        },
        condition: {
          id: uuidv4(),
          type: 'binary_op',
          data: { operator: '>=' },
          left: { id: uuidv4(), type: 'variable_ref', data: { name: 'i' } },
          right: { id: uuidv4(), type: 'literal', data: { value: '0' } }
        },
        increment: {
          id: uuidv4(),
          type: 'binary_op',
          data: { operator: '=' },
          left: { id: uuidv4(), type: 'variable_ref', data: { name: 'i' } },
          right: {
            id: uuidv4(),
            type: 'binary_op',
            data: { operator: '-' },
            left: { id: uuidv4(), type: 'variable_ref', data: { name: 'i' } },
            right: { id: uuidv4(), type: 'literal', data: { value: '1' } }
          }
        }
      },
      children: [
        {
          id: uuidv4(),
          type: 'printf',
          data: {},
          expressions: {
            format: { id: uuidv4(), type: 'string_literal', data: { value: '"%c"' } },
            args: { id: uuidv4(), type: 'variable_ref', data: { name: 'str[i]' } }
          }
        }
      ]
    },
    {
      id: uuidv4(),
      type: 'printf',
      data: {},
      expressions: {
        format: { id: uuidv4(), type: 'string_literal', data: { value: '"\\n"' } }
      }
    }
  ];
  
  return { headers, functions: [], main };
}

function getPrimeExample() {
  const headers: Block[] = [
    { id: uuidv4(), type: 'header', data: { headerName: 'stdio.h' } }
  ];
  
  const main: Block[] = [
    {
      id: uuidv4(),
      type: 'variable_declaration',
      data: { varType: 'int', varName: 'num' },
      expressions: {
        value: { id: uuidv4(), type: 'literal', data: { value: '2' } }
      }
    },
    {
      id: uuidv4(),
      type: 'while_loop' as const,
      data: {},
      expressions: {
        condition: {
          id: uuidv4(),
          type: 'binary_op' as const,
          data: { operator: '<=' },
          left: { id: uuidv4(), type: 'variable_ref' as const, data: { name: 'num' } },
          right: { id: uuidv4(), type: 'literal' as const, data: { value: '20' } }
        }
      },
      children: [
        {
          id: uuidv4(),
          type: 'variable_declaration' as const,
          data: { varType: 'int', varName: 'isPrime' },
          expressions: {
            value: { id: uuidv4(), type: 'literal' as const, data: { value: '1' } }
          }
        },
        {
          id: uuidv4(),
          type: 'variable_declaration' as const,
          data: { varType: 'int', varName: 'i' },
          expressions: {
            value: { id: uuidv4(), type: 'literal' as const, data: { value: '2' } }
          }
        },
        {
          id: uuidv4(),
          type: 'while_loop' as const,
          data: {},
          expressions: {
            condition: {
              id: uuidv4(),
              type: 'binary_op' as const,
              data: { operator: '<' },
              left: { id: uuidv4(), type: 'variable_ref' as const, data: { name: 'i' } },
              right: { id: uuidv4(), type: 'variable_ref' as const, data: { name: 'num' } }
            }
          },
          children: [
            {
              id: uuidv4(),
              type: 'if_statement' as const,
              data: {},
              expressions: {
                condition: {
                  id: uuidv4(),
                  type: 'binary_op' as const,
                  data: { operator: '==' },
                  left: {
                    id: uuidv4(),
                    type: 'binary_op' as const,
                    data: { operator: '%' },
                    left: { id: uuidv4(), type: 'variable_ref' as const, data: { name: 'num' } },
                    right: { id: uuidv4(), type: 'variable_ref' as const, data: { name: 'i' } }
                  },
                  right: { id: uuidv4(), type: 'literal' as const, data: { value: '0' } }
                }
              },
              children: [
                {
                  id: uuidv4(),
                  type: 'expression' as const,
                  data: {},
                  expressions: {
                    expression: {
                      id: uuidv4(),
                      type: 'binary_op' as const,
                      data: { operator: '=' },
                      left: { id: uuidv4(), type: 'variable_ref' as const, data: { name: 'isPrime' } },
                      right: { id: uuidv4(), type: 'literal' as const, data: { value: '0' } }
                    }
                  }
                }
              ]
            },
            {
              id: uuidv4(),
              type: 'expression' as const,
              data: {},
              expressions: {
                expression: {
                  id: uuidv4(),
                  type: 'binary_op' as const,
                  data: { operator: '=' },
                  left: { id: uuidv4(), type: 'variable_ref' as const, data: { name: 'i' } },
                  right: {
                    id: uuidv4(),
                    type: 'binary_op' as const,
                    data: { operator: '+' },
                    left: { id: uuidv4(), type: 'variable_ref' as const, data: { name: 'i' } },
                    right: { id: uuidv4(), type: 'literal' as const, data: { value: '1' } }
                  }
                }
              }
            }
          ]
        },
        {
          id: uuidv4(),
          type: 'if_statement' as const,
          data: {},
          expressions: {
            condition: { id: uuidv4(), type: 'variable_ref' as const, data: { name: 'isPrime' } }
          },
          children: [
            {
              id: uuidv4(),
              type: 'printf' as const,
              data: {},
              expressions: {
                format: { id: uuidv4(), type: 'string_literal' as const, data: { value: '"%d is prime\\n"' } },
                args: { id: uuidv4(), type: 'variable_ref' as const, data: { name: 'num' } }
              }
            }
          ]
        },
        {
          id: uuidv4(),
          type: 'expression' as const,
          data: {},
          expressions: {
            expression: {
              id: uuidv4(),
              type: 'binary_op' as const,
              data: { operator: '=' },
              left: { id: uuidv4(), type: 'variable_ref' as const, data: { name: 'num' } },
              right: {
                id: uuidv4(),
                type: 'binary_op' as const,
                data: { operator: '+' },
                left: { id: uuidv4(), type: 'variable_ref' as const, data: { name: 'num' } },
                right: { id: uuidv4(), type: 'literal' as const, data: { value: '1' } }
              }
            }
          }
        }
      ]
    }
  ];
  
  return { headers, functions: [], main };
}

function getFibonacciExample() {
  const headers: Block[] = [
    { id: uuidv4(), type: 'header', data: { headerName: 'stdio.h' } }
  ];
  
  const main: Block[] = [
    {
      id: uuidv4(),
      type: 'variable_declaration' as const,
      data: { varType: 'int', varName: 'a' },
      expressions: {
        value: { id: uuidv4(), type: 'literal' as const, data: { value: '0' } }
      }
    },
    {
      id: uuidv4(),
      type: 'variable_declaration' as const,
      data: { varType: 'int', varName: 'b' },
      expressions: {
        value: { id: uuidv4(), type: 'literal' as const, data: { value: '1' } }
      }
    },
    {
      id: uuidv4(),
      type: 'variable_declaration' as const,
      data: { varType: 'int', varName: 'i' },
      expressions: {
        value: { id: uuidv4(), type: 'literal' as const, data: { value: '0' } }
      }
    },
    {
      id: uuidv4(),
      type: 'for_loop' as const,
      data: {},
      expressions: {
        init: {
          id: uuidv4(),
          type: 'binary_op' as const,
          data: { operator: '=' },
          left: { id: uuidv4(), type: 'variable_ref' as const, data: { name: 'i' } },
          right: { id: uuidv4(), type: 'literal' as const, data: { value: '0' } }
        },
        condition: {
          id: uuidv4(),
          type: 'binary_op' as const,
          data: { operator: '<' },
          left: { id: uuidv4(), type: 'variable_ref' as const, data: { name: 'i' } },
          right: { id: uuidv4(), type: 'literal' as const, data: { value: '10' } }
        },
        increment: {
          id: uuidv4(),
          type: 'binary_op' as const,
          data: { operator: '=' },
          left: { id: uuidv4(), type: 'variable_ref' as const, data: { name: 'i' } },
          right: {
            id: uuidv4(),
            type: 'binary_op' as const,
            data: { operator: '+' },
            left: { id: uuidv4(), type: 'variable_ref' as const, data: { name: 'i' } },
            right: { id: uuidv4(), type: 'literal' as const, data: { value: '1' } }
          }
        }
      },
      children: [
        {
          id: uuidv4(),
          type: 'printf' as const,
          data: {},
          expressions: {
            format: { id: uuidv4(), type: 'string_literal' as const, data: { value: '"%d "' } },
            args: { id: uuidv4(), type: 'variable_ref' as const, data: { name: 'a' } }
          }
        },
        {
          id: uuidv4(),
          type: 'variable_declaration' as const,
          data: { varType: 'int', varName: 'next' },
          expressions: {
            value: {
              id: uuidv4(),
              type: 'binary_op' as const,
              data: { operator: '+' },
              left: { id: uuidv4(), type: 'variable_ref' as const, data: { name: 'a' } },
              right: { id: uuidv4(), type: 'variable_ref' as const, data: { name: 'b' } }
            }
          }
        },
        {
          id: uuidv4(),
          type: 'expression' as const,
          data: {},
          expressions: {
            expression: {
              id: uuidv4(),
              type: 'binary_op' as const,
              data: { operator: '=' },
              left: { id: uuidv4(), type: 'variable_ref' as const, data: { name: 'a' } },
              right: { id: uuidv4(), type: 'variable_ref' as const, data: { name: 'b' } }
            }
          }
        },
        {
          id: uuidv4(),
          type: 'expression' as const,
          data: {},
          expressions: {
            expression: {
              id: uuidv4(),
              type: 'binary_op' as const,
              data: { operator: '=' },
              left: { id: uuidv4(), type: 'variable_ref' as const, data: { name: 'b' } },
              right: { id: uuidv4(), type: 'variable_ref' as const, data: { name: 'next' } }
            }
          }
        }
      ]
    }
  ];
  
  return { headers, functions: [], main };
}

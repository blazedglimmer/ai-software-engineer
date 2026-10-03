import { GoogleGenAI } from '@google/genai';

import { StateStore } from '../persistence/state-store.js';
import { MemoryStore } from '../memory/memory-store.js';

import { toolDeclarations } from '../tools/registry.js';
import { toolRegistry } from '../tools/index.js';
import { ToolExecutor } from '../tools/tool-executor.js';

import { Planner } from '../planner/planner.js';
import { withRetry } from '../utils/retry.js';

export class Agent {
  private readonly ai: GoogleGenAI;

  private readonly model: string;

  private readonly maxIterations: number;

  private readonly stateStore: StateStore;

  private readonly memoryStore: MemoryStore;

  private readonly toolExecutor: ToolExecutor;

  private readonly planner: Planner;

  constructor({
    apiKey,
    model,
    maxIterations = 5,
    stateStore,
    memoryStore,
  }: {
    apiKey: string;
    model: string;
    maxIterations?: number;
    stateStore: StateStore;
    memoryStore: MemoryStore;
  }) {
    this.ai = new GoogleGenAI({
      apiKey,
    });

    this.planner = new Planner({
      apiKey,
      model,
    });

    this.model = model;

    this.maxIterations = maxIterations;

    this.stateStore = stateStore;

    this.memoryStore = memoryStore;

    this.toolExecutor = new ToolExecutor(toolRegistry);
  }

  async run(runId: string, userMessage: string): Promise<string> {
    let state = this.stateStore.load(runId);

    if (!state) {
      const memories = this.memoryStore.getAll();

      const memoryContext =
        memories.length > 0
          ? `
Relevant memories:

${memories.map(memory => `- ${memory.content}`).join('\n')}
`
          : '';

      const initialMessage = `
${memoryContext}

Current task:
${userMessage}
`;

      const plan = await this.planner.createPlan(userMessage);

      state = {
        userMessage,

        contents: [
          {
            role: 'user',
            parts: [{ text: initialMessage }],
          },
        ],

        iteration: 0,

        toolExecutions: [],

        status: 'running',

        plan,
      };

      this.stateStore.save(runId, state);
    }

    while (state.iteration < this.maxIterations) {
      state.iteration++;

      console.log(`\n--- Agent iteration ${state.iteration} ---`);

      const response = await withRetry(() =>
        this.ai.models.generateContent({
          model: this.model,
          contents: state.contents,
          config: {
            tools: [
              {
                functionDeclarations: toolDeclarations,
              },
            ],
          },
        })
      );

      const { functionCalls } = response;

      if (!functionCalls || functionCalls.length === 0) {
        state.status = 'completed';

        state.finalAnswer = response.text || '';

        this.stateStore.save(runId, state);

        return state.finalAnswer;
      }

      const modelContent = response.candidates?.[0]?.content;

      if (!modelContent) {
        state.status = 'failed';

        state.error = 'Gemini returned function calls without model content.';

        this.stateStore.save(runId, state);

        throw new Error(state.error);
      }

      state.contents.push(modelContent);

      const functionResponseParts = [];

      for (const functionCall of functionCalls) {
        const functionName = functionCall.name;

        if (!functionName) {
          console.log('Function call without a name.');

          continue;
        }

        console.log(`Calling tool: ${functionName}`);

        console.log('Arguments:', functionCall.args);

        const result = await this.toolExecutor.execute(
          functionName,
          functionCall.args ?? {}
        );

        console.log('Result:', result);

        state.toolExecutions.push({
          toolName: functionName,
          args: functionCall.args ?? {},
          result,
        });

        functionResponseParts.push({
          functionResponse: {
            name: functionName,
            response: {
              result,
            },
          },
        });
      }

      state.contents.push({
        role: 'user',
        parts: functionResponseParts,
      });

      this.stateStore.save(runId, state);
    }

    state.status = 'failed';

    state.error = `Agent stopped after ${this.maxIterations} iterations.`;

    this.stateStore.save(runId, state);

    throw new Error(state.error);
  }
}

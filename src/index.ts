import 'dotenv/config';

import { Agent } from './agent/agent.js';
import { StateStore } from './persistence/state-store.js';
import { MemoryStore } from './memory/memory-store.js';

async function main() {
  const stateStore = new StateStore();

  const memoryStore = new MemoryStore();

  const agent = new Agent({
    apiKey: process.env['GEMINI_API_KEY']!,
    model: 'gemini-3.6-flash',
    maxIterations: 5,
    stateStore,
    memoryStore,
  });

  const answer = await agent.run(
    'run_002',
    'What programming language does this project use?'
  );
  console.log(stateStore.load('run_002'));

  console.log('\nFinal Answer:');
  console.log(answer);
}

main();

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
    'run_003',
    'Find why authentication tests are failing and fix the issue.'
  );

  console.log('\nFinal Answer:');

  console.log(answer);

  console.log('\nAgent State:');

  console.log(stateStore.load('run_003'));
}

main();

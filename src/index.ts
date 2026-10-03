import 'dotenv/config';

import { Planner } from './planner/planner.js';

async function main() {
  const planner = new Planner({
    apiKey: process.env['GEMINI_API_KEY']!,
    model: 'gemini-3.6-flash',
  });

  const plan = await planner.createPlan(
    'Find why authentication tests are failing and fix the issue.'
  );

  console.log(JSON.stringify(plan, null, 2));
}

main();

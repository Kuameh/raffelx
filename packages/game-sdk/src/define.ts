import type { GameDefinition } from './types';

/** Identity helper that validates a game definition at authoring time. */
export function defineGame(def: GameDefinition): GameDefinition {
  if (!/^[a-z0-9-]+$/.test(def.meta.id)) {
    throw new Error(`Game id "${def.meta.id}" must be kebab-case`);
  }
  if (def.meta.kind === 'instant' && !def.decideOutcome) {
    throw new Error(`Instant game "${def.meta.id}" must provide decideOutcome`);
  }
  return def;
}

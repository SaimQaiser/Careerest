// ------------------------------------------------------------
// AI provider abstraction
// ------------------------------------------------------------
// The portal talks to AI exclusively through this module. The
// default provider is the local deterministic engine (no API key
// required). To plug in a real LLM, implement the same function
// signatures in an adapter and select it via AI_PROVIDER.
//
//   AI_PROVIDER=deterministic   (default)
//   AI_PROVIDER=openai          -> reads OPENAI_API_KEY
//   AI_PROVIDER=ollama          -> reads OLLAMA_BASE_URL / OLLAMA_MODEL
//
// LLM adapters should always fall back to the deterministic engine
// on error so the product never hard-fails on a flaky model call.
// ------------------------------------------------------------
import * as deterministic from './deterministicEngine.js';

const PROVIDER = process.env.AI_PROVIDER || 'deterministic';

// The deterministic engine is the canonical implementation and the
// fallback for every other provider. LLM adapters (openai/ollama)
// can wrap these to enrich narrative copy while reusing the scoring.
const engine = deterministic;

export const aiProvider = PROVIDER;

export const nextQuestion = (...args) => engine.nextQuestion(...args);
export const getQuestion = (...args) => engine.getQuestion(...args);
export const analyzePersonality = (...args) => engine.analyzePersonality(...args);
export const matchCareers = (...args) => engine.matchCareers(...args);

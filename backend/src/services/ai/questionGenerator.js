import Anthropic from '@anthropic-ai/sdk';

// ------------------------------------------------------------
// AI question drafting (Claude)
// ------------------------------------------------------------
// Drafts a single multiple-choice scenario question for a given
// career + role, in the exact shape the admin question form uses.
// The output is a *draft for human review* — it still flows through
// the same server-side validation (parseQuestion) on save, and the
// role scoring engine remains fully deterministic.
// ------------------------------------------------------------

const MODEL = process.env.ANTHROPIC_MODEL || 'claude-opus-4-8';

/** Thrown when no API key is configured — mapped to a 503 by the controller. */
export class MissingApiKeyError extends Error {
  constructor() {
    super('ANTHROPIC_API_KEY is not set. Add it to backend/.env to use AI generation.');
    this.name = 'MissingApiKeyError';
  }
}

// Structured-output schema matching the admin question payload. Length/range
// constraints (2–5 options, xp 0–100) aren't expressible in JSON schema here,
// so they're stated in the prompt and enforced by parseQuestion on save.
const QUESTION_SCHEMA = {
  type: 'object',
  properties: {
    title: { type: 'string' },
    description: { type: 'string' },
    options: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          text: { type: 'string' },
          xp: { type: 'integer' },
          feedback: { type: 'string' },
        },
        required: ['text', 'xp', 'feedback'],
        additionalProperties: false,
      },
    },
  },
  required: ['title', 'description', 'options'],
  additionalProperties: false,
};

const SYSTEM_PROMPT = `You write realistic decision-making scenario questions for a career-simulation game.

Each question puts the player in a concrete on-the-job situation for a specific career and seniority level, then offers exactly THREE choices:
- a STRONG choice (award xp 18-20) — the wise, professional move
- a PASSABLE choice (award xp 5-15) — defensible but flawed
- a POOR choice (award xp 0-4) — a clear mistake

Rules:
- "title" is a short situation headline (a few words).
- "description" is 1-3 sentences of concrete context ending in a decision point.
- Each option's "feedback" is ONE sentence explaining the trade-off (shown after answering).
- Calibrate difficulty and stakes to the seniority level (an Intern faces first-week basics; a Senior faces strategy, mentoring, and architecture).
- Vary the order of the three options; do not always put the strong one first.
- Return exactly 3 options.`;

/**
 * Draft one question. Returns { title, description, options:[{text,xp,feedback}] }.
 * @throws {MissingApiKeyError} when ANTHROPIC_API_KEY is unset.
 */
export async function generateQuestion({ careerTitle, roleTitle, topic }) {
  if (!process.env.ANTHROPIC_API_KEY) throw new MissingApiKeyError();

  const client = new Anthropic();

  const ask = (topic || '').trim()
    ? `Focus the scenario on: ${topic.trim()}`
    : 'Pick a fresh, relevant situation for this role.';

  const response = await client.messages.create({
    model: MODEL,
    max_tokens: 2048,
    system: SYSTEM_PROMPT,
    output_config: { format: { type: 'json_schema', schema: QUESTION_SCHEMA } },
    messages: [
      {
        role: 'user',
        content: `Career: ${careerTitle}\nRole / seniority: ${roleTitle}\n${ask}`,
      },
    ],
  });

  if (response.stop_reason === 'refusal') {
    throw new Error('The model declined to generate this question. Try a different topic.');
  }

  const textBlock = response.content.find((b) => b.type === 'text');
  if (!textBlock) throw new Error('No question was generated. Please try again.');

  const draft = JSON.parse(textBlock.text);
  // Light normalization; full validation happens in parseQuestion on save.
  return {
    title: String(draft.title || '').trim(),
    description: String(draft.description || '').trim(),
    options: (Array.isArray(draft.options) ? draft.options : []).slice(0, 5).map((o) => ({
      text: String(o.text || '').trim(),
      xp: Math.max(0, Math.min(100, Math.round(Number(o.xp) || 0))),
      feedback: String(o.feedback || '').trim(),
    })),
  };
}

// ------------------------------------------------------------
// Deterministic AI engine
// ------------------------------------------------------------
// A fully local, key-free implementation of every "AI" surface in
// the portal: an adaptive assessment, a personality analysis, and
// a career-matching model. It is the default provider and the
// guaranteed fallback if an LLM call fails. All outputs are shaped
// identically to what the LLM adapters return.
// ------------------------------------------------------------
import { CAREER_CATALOG, PERSONALITY_AXES } from './careerCatalog.js';

const clamp = (n, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, Math.round(n)));

// ---- skill name -> personality axis contributions ----------
const SKILL_TO_AXES = {
  Coding: { technical: 1 },
  Design: { creative: 1 },
  Leadership: { leadership: 1 },
  Communication: { communication: 1 },
  'Problem Solving': { analytical: 1 },
  Mathematics: { analytical: 0.6, technical: 0.4 },
  Creativity: { creative: 0.6, curiosity: 0.4 },
};

// ============================================================
// 1. ADAPTIVE ASSESSMENT
// ============================================================
// Each question carries per-option axis weights. The flow is
// adaptive: the follow-up at step 4 depends on the step-3 answer.
// ------------------------------------------------------------
const QUESTIONS = {
  q_excites: {
    key: 'q_excites',
    text: 'What excites you most about work?',
    subtitle: 'There are no wrong answers — go with your gut.',
    options: [
      { value: 'solving', label: 'Solving hard problems', weights: { analytical: 3, technical: 2, curiosity: 2 } },
      { value: 'creating', label: 'Building & creating things', weights: { creative: 3, technical: 2 } },
      { value: 'leading', label: 'Leading and growing people', weights: { leadership: 3, communication: 3 } },
      { value: 'exploring', label: 'Exploring new ideas', weights: { curiosity: 3, creative: 2, adaptability: 2 } },
    ],
  },
  q_drains: {
    key: 'q_drains',
    text: 'What type of work drains you the most?',
    options: [
      { value: 'repetitive', label: 'Repetitive, predictable tasks', weights: { curiosity: 2, adaptability: 2 } },
      { value: 'ambiguity', label: 'Vague goals with no structure', weights: { analytical: 2, technical: 1 } },
      { value: 'conflict', label: 'Constant interpersonal conflict', weights: { creative: 2, analytical: 1 } },
      { value: 'isolation', label: 'Working alone for long stretches', weights: { communication: 3, leadership: 2 } },
    ],
  },
  q_build_vs_manage: {
    key: 'q_build_vs_manage',
    text: 'Would you rather build products or manage people?',
    options: [
      { value: 'build', label: 'Build products', weights: { technical: 3, analytical: 2 } },
      { value: 'manage', label: 'Manage people', weights: { leadership: 3, communication: 2 } },
      { value: 'both', label: 'A bit of both', weights: { adaptability: 3, leadership: 1, technical: 1 } },
    ],
  },
  // --- adaptive branch at step 4 ---
  q_tech_depth: {
    key: 'q_tech_depth',
    text: 'How deep do you like to go technically?',
    options: [
      { value: 'cutting_edge', label: 'Cutting-edge, research-y depth', weights: { technical: 3, curiosity: 3 } },
      { value: 'pragmatic', label: 'Pragmatic, ship-it depth', weights: { technical: 2, analytical: 2 } },
    ],
  },
  q_lead_style: {
    key: 'q_lead_style',
    text: 'Which leadership style feels most like you?',
    options: [
      { value: 'coach', label: 'The supportive coach', weights: { communication: 3, leadership: 2 } },
      { value: 'visionary', label: 'The bold visionary', weights: { leadership: 3, riskTaking: 2, creative: 2 } },
    ],
  },
  q_balance: {
    key: 'q_balance',
    text: 'When pulled between hands-on work and strategy, you...',
    options: [
      { value: 'switch', label: 'Happily switch contexts', weights: { adaptability: 3, curiosity: 1 } },
      { value: 'strategy', label: 'Lean toward the strategy', weights: { leadership: 2, analytical: 2 } },
    ],
  },
  q_risk: {
    key: 'q_risk',
    text: 'A stable job, or a risky bet with huge upside?',
    options: [
      { value: 'stable', label: 'Stability, please', weights: { analytical: 1 } },
      { value: 'balanced', label: 'A calculated risk', weights: { riskTaking: 2, adaptability: 1 } },
      { value: 'bet', label: 'Go big', weights: { riskTaking: 4, creative: 2 } },
    ],
  },
  q_learning: {
    key: 'q_learning',
    text: 'How do you learn best?',
    options: [
      { value: 'hands_on', label: 'Hands-on, by doing', weights: { technical: 2, adaptability: 1 }, learningStyle: 'Hands-on (kinesthetic)' },
      { value: 'reading', label: 'Reading & writing it out', weights: { analytical: 2 }, learningStyle: 'Reading / writing' },
      { value: 'watching', label: 'Watching & observing', weights: { curiosity: 1 }, learningStyle: 'Visual' },
      { value: 'discussing', label: 'Discussing with others', weights: { communication: 2 }, learningStyle: 'Social / discussion' },
    ],
  },
  q_motivation: {
    key: 'q_motivation',
    text: 'What does success look like for you in five years?',
    options: [
      { value: 'wealth', label: 'Financial freedom', weights: { riskTaking: 2, leadership: 1 } },
      { value: 'mastery', label: 'Mastery of my craft', weights: { technical: 2, curiosity: 2 } },
      { value: 'impact', label: 'Making a real impact', weights: { communication: 2, leadership: 2 } },
      { value: 'freedom', label: 'Autonomy & flexibility', weights: { adaptability: 2, creative: 2 } },
    ],
  },
};

/** Compute the ordered list of question keys given answers so far. */
function questionFlow(answers) {
  const flow = ['q_excites', 'q_drains', 'q_build_vs_manage'];
  const branch = answers.q_build_vs_manage;
  if (branch === 'build') flow.push('q_tech_depth');
  else if (branch === 'manage') flow.push('q_lead_style');
  else if (branch === 'both') flow.push('q_balance');
  flow.push('q_risk', 'q_learning', 'q_motivation');
  return flow;
}

/**
 * Return the next unanswered question (with step + total), or
 * { done: true } when the flow is complete.
 * @param {Record<string,string>} answers  question_key -> value
 */
export function nextQuestion(answers = {}) {
  const flow = questionFlow(answers);
  const total = flow.length;
  for (let i = 0; i < flow.length; i += 1) {
    const key = flow[i];
    if (answers[key] == null) {
      return { done: false, step: i + 1, total, question: QUESTIONS[key] };
    }
  }
  return { done: true, step: total, total };
}

export function getQuestion(key) {
  return QUESTIONS[key] || null;
}

// ============================================================
// 2. PERSONALITY ANALYSIS
// ============================================================
function baseScoresFromSkills(skills = []) {
  const sums = {};
  const counts = {};
  for (const { skill, rating } of skills) {
    const map = SKILL_TO_AXES[skill];
    if (!map) continue;
    for (const [axis, weight] of Object.entries(map)) {
      sums[axis] = (sums[axis] || 0) + Number(rating) * 10 * weight;
      counts[axis] = (counts[axis] || 0) + weight;
    }
  }
  const scores = {};
  for (const axis of PERSONALITY_AXES) {
    scores[axis] = counts[axis] ? clamp(sums[axis] / counts[axis]) : 50;
  }
  return scores;
}

const AXIS_LABELS = {
  analytical: 'Analytical thinking',
  creative: 'Creativity',
  leadership: 'Leadership',
  communication: 'Communication',
  riskTaking: 'Risk taking',
  technical: 'Technical aptitude',
  adaptability: 'Adaptability',
  curiosity: 'Curiosity',
};

/**
 * Produce the full personality profile from onboarding + answers.
 * @param {{ profile, skills, answers }} ctx  answers: {key:value}
 */
export function analyzePersonality({ profile, skills = [], answers = {} }) {
  const scores = baseScoresFromSkills(skills);
  let learningStyle = 'Balanced';

  for (const [key, value] of Object.entries(answers)) {
    const q = QUESTIONS[key];
    const opt = q?.options.find((o) => o.value === value);
    if (!opt) continue;
    for (const [axis, w] of Object.entries(opt.weights || {})) {
      scores[axis] = clamp((scores[axis] ?? 50) + w * 6);
    }
    if (opt.learningStyle) learningStyle = opt.learningStyle;
  }

  const ranked = [...PERSONALITY_AXES].sort((a, b) => scores[b] - scores[a]);
  const strengths = ranked.slice(0, 3).map((a) => AXIS_LABELS[a]);
  const weaknesses = ranked.slice(-2).map((a) => AXIS_LABELS[a]);

  const rt = scores.riskTaking;
  const riskTolerance = rt < 40 ? 'Low' : rt < 70 ? 'Moderate' : 'High';

  const top = ranked[0];
  const goals = Array.isArray(profile?.goals) ? profile.goals : [];
  const goalPhrase = goals.length
    ? ` You're driven by ${goals.slice(0, 2).map(goalLabel).join(' and ').toLowerCase()}.`
    : '';
  const summary =
    `You lead with ${AXIS_LABELS[top].toLowerCase()} and pair it with strong ${AXIS_LABELS[ranked[1]].toLowerCase()}. ` +
    `Your ${riskTolerance.toLowerCase()} appetite for risk and a ${learningStyle.toLowerCase()} learning style shape how you grow.` +
    goalPhrase;

  return { scores, strengths, weaknesses, riskTolerance, learningStyle, summary };
}

// ============================================================
// 3. CAREER MATCHING
// ============================================================
const GOAL_LABELS = {
  high_salary: 'High Salary',
  remote: 'Remote Work',
  entrepreneurship: 'Entrepreneurship',
  leadership: 'Leadership',
  stability: 'Stability',
  work_life_balance: 'Work-Life Balance',
};
function goalLabel(g) {
  return GOAL_LABELS[g] || g;
}

function similarity(userScores, ideal) {
  const axes = Object.keys(ideal);
  const totalDiff = axes.reduce((sum, a) => sum + Math.abs((userScores[a] ?? 50) - ideal[a]), 0);
  return 100 - totalDiff / axes.length; // 0..100, higher = closer
}

/**
 * Rank careers for a user. Returns the top `limit` with a 0-100
 * match score, a generated rationale, salary trajectory, etc.
 */
export function matchCareers({ scores, skills = [], goals = [] }, limit = 6) {
  const topAxes = [...PERSONALITY_AXES].sort((a, b) => scores[b] - scores[a]).slice(0, 3);

  const ranked = CAREER_CATALOG.map((career) => {
    const sim = similarity(scores, career.ideal); // 0..100
    const goalHits = career.goalTags.filter((t) => goals.includes(t));
    const goalBonus = Math.min(10, goalHits.length * 4);
    const raw = sim * 0.9 + goalBonus;
    const score = clamp(Math.round(58 + (raw - 58) * 0.95), 55, 98);

    const matchedAxis = topAxes.find((a) => career.ideal[a] >= 70);
    const reasonParts = [];
    if (matchedAxis) reasonParts.push(`your strength in ${AXIS_LABELS[matchedAxis].toLowerCase()}`);
    if (goalHits.length) reasonParts.push(`your goal of ${goalHits.map(goalLabel).join(' & ').toLowerCase()}`);
    const why =
      `A strong fit for ${reasonParts.join(' and ') || 'your overall profile'}. ` +
      `This path rewards ${career.title.toLowerCase()}s who ${career.demand === 'Very High' ? 'move fast in a hot market' : 'build durable, compounding skills'}.`;

    return {
      careerKey: career.key,
      title: career.title,
      score,
      why,
      skills: career.skills,
      salary: career.salary,
      demand: career.demand,
      growth: career.growth,
    };
  });

  return ranked.sort((a, b) => b.score - a.score).slice(0, limit);
}

export const engineMeta = { provider: 'deterministic' };

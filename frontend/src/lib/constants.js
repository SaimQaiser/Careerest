// ------------------------------------------------------------
// Shared domain constants for the portal (onboarding + display)
// ------------------------------------------------------------

export const SKILLS = [
  'Coding',
  'Design',
  'Leadership',
  'Communication',
  'Problem Solving',
  'Mathematics',
  'Creativity',
];

export const SITUATIONS = [
  { value: 'student', label: 'Student' },
  { value: 'employed', label: 'Employed' },
  { value: 'unemployed', label: 'Unemployed' },
  { value: 'freelancer', label: 'Freelancer' },
];

export const EDUCATION_LEVELS = [
  'High School',
  'Diploma / Associate',
  "Bachelor's Degree",
  "Master's Degree",
  'PhD',
  'Self-taught',
];

export const GOALS = [
  { value: 'high_salary', label: 'High Salary', icon: 'salary' },
  { value: 'remote', label: 'Remote Work', icon: 'remote' },
  { value: 'entrepreneurship', label: 'Entrepreneurship', icon: 'rocket' },
  { value: 'leadership', label: 'Leadership', icon: 'leader' },
  { value: 'stability', label: 'Stability', icon: 'shield' },
  { value: 'work_life_balance', label: 'Work-Life Balance', icon: 'balance' },
];

export const GOAL_LABEL = Object.fromEntries(GOALS.map((g) => [g.value, g.label]));

// Personality axes in display order (matches backend scores keys).
export const PERSONALITY_AXES = [
  { key: 'analytical', label: 'Analytical' },
  { key: 'creative', label: 'Creative' },
  { key: 'leadership', label: 'Leadership' },
  { key: 'communication', label: 'Communication' },
  { key: 'riskTaking', label: 'Risk Taking' },
  { key: 'technical', label: 'Technical' },
  { key: 'adaptability', label: 'Adaptability' },
  { key: 'curiosity', label: 'Curiosity' },
];

export const DEMAND_COLORS = {
  'Very High': '#1B873F',
  High: '#2C6E8F',
  Moderate: '#B7791F',
  'Self-created': '#7C5CBF',
};

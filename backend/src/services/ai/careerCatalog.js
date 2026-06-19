// ------------------------------------------------------------
// Career catalog — the reference set the matching engine scores
// a user against. Each career has an "ideal" personality vector
// (0-100 per axis), required skills, a salary trajectory, market
// demand and a growth outlook. Goal tags grant alignment bonuses.
// ------------------------------------------------------------

export const PERSONALITY_AXES = [
  'analytical',
  'creative',
  'leadership',
  'communication',
  'riskTaking',
  'technical',
  'adaptability',
  'curiosity',
];

// Salary trajectory helper: entry -> senior, in USD.
const traj = (a, b, c, d, e) => [
  { label: 'Entry', amount: a },
  { label: 'Junior', amount: b },
  { label: 'Mid', amount: c },
  { label: 'Senior', amount: d },
  { label: 'Lead', amount: e },
];

export const CAREER_CATALOG = [
  {
    key: 'fullstack_dev',
    title: 'Full Stack Developer',
    ideal: { analytical: 82, creative: 60, leadership: 45, communication: 60, riskTaking: 50, technical: 90, adaptability: 75, curiosity: 80 },
    skills: ['JavaScript / TypeScript', 'React & Node.js', 'Databases & APIs', 'System Design'],
    salary: traj(70000, 95000, 125000, 160000, 195000),
    demand: 'High',
    growth: 'Steady demand across every industry; clear ladder into senior, staff and architect roles.',
    goalTags: ['remote', 'stability', 'high_salary'],
  },
  {
    key: 'ai_engineer',
    title: 'AI / ML Engineer',
    ideal: { analytical: 92, creative: 65, leadership: 45, communication: 58, riskTaking: 60, technical: 95, adaptability: 78, curiosity: 92 },
    skills: ['Python', 'Machine Learning', 'LLMs & Prompt Engineering', 'Data Pipelines'],
    salary: traj(95000, 130000, 170000, 215000, 270000),
    demand: 'Very High',
    growth: 'Fastest-growing technical field; compounding leverage as AI adoption accelerates.',
    goalTags: ['high_salary', 'remote', 'entrepreneurship'],
  },
  {
    key: 'product_manager',
    title: 'Product Manager',
    ideal: { analytical: 80, creative: 70, leadership: 82, communication: 88, riskTaking: 60, technical: 60, adaptability: 80, curiosity: 80 },
    skills: ['Product Strategy', 'User Research', 'Roadmapping', 'Stakeholder Communication'],
    salary: traj(80000, 110000, 145000, 185000, 230000),
    demand: 'High',
    growth: 'Pivotal role connecting users, business and engineering; pathway to VP Product / CPO.',
    goalTags: ['leadership', 'high_salary'],
  },
  {
    key: 'ux_designer',
    title: 'UX / Product Designer',
    ideal: { analytical: 60, creative: 92, leadership: 50, communication: 78, riskTaking: 45, technical: 50, adaptability: 75, curiosity: 82 },
    skills: ['Interaction Design', 'Prototyping (Figma)', 'Design Systems', 'Usability Testing'],
    salary: traj(65000, 88000, 115000, 150000, 185000),
    demand: 'Moderate',
    growth: 'Maturing field; senior designers move into product leadership or design management.',
    goalTags: ['remote', 'work_life_balance'],
  },
  {
    key: 'data_scientist',
    title: 'Data Scientist',
    ideal: { analytical: 95, creative: 60, leadership: 48, communication: 65, riskTaking: 50, technical: 85, adaptability: 70, curiosity: 88 },
    skills: ['Statistics', 'Python / SQL', 'Data Visualization', 'Experimentation'],
    salary: traj(85000, 115000, 150000, 190000, 235000),
    demand: 'High',
    growth: 'Decision-making backbone of modern companies; strong overlap with the AI boom.',
    goalTags: ['high_salary', 'remote'],
  },
  {
    key: 'startup_founder',
    title: 'Startup Founder',
    ideal: { analytical: 75, creative: 85, leadership: 90, communication: 85, riskTaking: 95, technical: 65, adaptability: 92, curiosity: 88 },
    skills: ['Fundraising', 'Sales', 'Vision & Strategy', 'Resilience'],
    salary: traj(0, 40000, 90000, 200000, 1000000),
    demand: 'Self-created',
    growth: 'Highest variance path: most fail, a few create life-changing outcomes.',
    goalTags: ['entrepreneurship', 'high_salary', 'leadership'],
  },
  {
    key: 'engineering_manager',
    title: 'Engineering Manager',
    ideal: { analytical: 75, creative: 55, leadership: 90, communication: 88, riskTaking: 55, technical: 78, adaptability: 80, curiosity: 70 },
    skills: ['People Leadership', 'Technical Mentoring', 'Delivery & Planning', 'Hiring'],
    salary: traj(120000, 140000, 170000, 210000, 260000),
    demand: 'High',
    growth: 'Multiplier role; scales into Director, VP Engineering and CTO tracks.',
    goalTags: ['leadership', 'stability', 'high_salary'],
  },
  {
    key: 'devrel',
    title: 'Developer Advocate',
    ideal: { analytical: 65, creative: 80, leadership: 55, communication: 92, riskTaking: 55, technical: 80, adaptability: 82, curiosity: 85 },
    skills: ['Technical Writing', 'Public Speaking', 'Community Building', 'Coding Demos'],
    salary: traj(75000, 100000, 130000, 165000, 200000),
    demand: 'Moderate',
    growth: 'Bridges engineering and marketing; thrives at developer-first companies.',
    goalTags: ['remote', 'work_life_balance', 'entrepreneurship'],
  },
  {
    key: 'solutions_architect',
    title: 'Solutions Architect',
    ideal: { analytical: 85, creative: 60, leadership: 65, communication: 85, riskTaking: 50, technical: 88, adaptability: 75, curiosity: 75 },
    skills: ['Cloud (AWS/Azure)', 'System Architecture', 'Client Consulting', 'Integration Design'],
    salary: traj(95000, 125000, 160000, 200000, 245000),
    demand: 'High',
    growth: 'Premium role pairing deep tech with client-facing impact; strong cloud tailwinds.',
    goalTags: ['high_salary', 'stability'],
  },
  {
    key: 'growth_marketer',
    title: 'Growth Marketer',
    ideal: { analytical: 80, creative: 82, leadership: 55, communication: 82, riskTaking: 65, technical: 50, adaptability: 85, curiosity: 80 },
    skills: ['Analytics', 'Experimentation', 'Content & SEO', 'Paid Acquisition'],
    salary: traj(60000, 82000, 110000, 145000, 180000),
    demand: 'Moderate',
    growth: 'Data-driven creativity; natural springboard into entrepreneurship.',
    goalTags: ['entrepreneurship', 'remote', 'work_life_balance'],
  },
];

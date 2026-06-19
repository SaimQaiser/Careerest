-- ============================================================
-- CareerVerse AI — additive migration (v2)
-- ============================================================
-- This file is idempotent and NON-destructive: it only adds the
-- tables/columns the portal needs and leaves the original MVP
-- tables (careers, scenarios, user_progress, ...) untouched.
-- Safe to run repeatedly: `npm run db:migrate`.
-- ============================================================

-- ------------------------------------------------------------
-- users — extend for real authentication
-- ------------------------------------------------------------
ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar_url     TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS provider       VARCHAR(20)  NOT NULL DEFAULT 'email';
ALTER TABLE users ADD COLUMN IF NOT EXISTS created_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW();
ALTER TABLE users ADD COLUMN IF NOT EXISTS is_admin       BOOLEAN      NOT NULL DEFAULT FALSE;

-- ------------------------------------------------------------
-- profiles — onboarding step 1, 2 & 4 (one row per user)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS profiles (
    user_id             INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    age                 INTEGER,
    country             VARCHAR(120),
    education           VARCHAR(120),
    situation           VARCHAR(40),                 -- student / employed / unemployed / freelancer
    goals               JSONB   NOT NULL DEFAULT '[]'::jsonb,
    onboarding_complete BOOLEAN NOT NULL DEFAULT FALSE,
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ------------------------------------------------------------
-- user_skills — onboarding step 3 (rated 1-10)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS user_skills (
    id      SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    skill   VARCHAR(60) NOT NULL,
    rating  INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 10),
    UNIQUE (user_id, skill)
);

-- ------------------------------------------------------------
-- assessments — one conversational run
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS assessments (
    id           SERIAL PRIMARY KEY,
    user_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    status       VARCHAR(20) NOT NULL DEFAULT 'in_progress',  -- in_progress / complete
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMPTZ
);

-- ------------------------------------------------------------
-- assessment_answers — every Q&A turn, in order
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS assessment_answers (
    id            SERIAL PRIMARY KEY,
    assessment_id INTEGER NOT NULL REFERENCES assessments(id) ON DELETE CASCADE,
    step          INTEGER NOT NULL,
    question_key  VARCHAR(60) NOT NULL,
    question_text TEXT NOT NULL,
    answer        TEXT NOT NULL,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (assessment_id, question_key)
);

-- ------------------------------------------------------------
-- personality_profiles — generated from skills + answers
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS personality_profiles (
    id             SERIAL PRIMARY KEY,
    user_id        INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    assessment_id  INTEGER REFERENCES assessments(id) ON DELETE SET NULL,
    scores         JSONB NOT NULL,                       -- 8 axis scores 0-100
    strengths      JSONB NOT NULL DEFAULT '[]'::jsonb,
    weaknesses     JSONB NOT NULL DEFAULT '[]'::jsonb,
    risk_tolerance VARCHAR(20),
    learning_style VARCHAR(40),
    summary        TEXT,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_personality_user ON personality_profiles(user_id, created_at DESC);

-- ------------------------------------------------------------
-- career_matches — ranked recommendations from a run
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS career_matches (
    id            SERIAL PRIMARY KEY,
    user_id       INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    assessment_id INTEGER REFERENCES assessments(id) ON DELETE SET NULL,
    career_key    VARCHAR(60)  NOT NULL,
    title         VARCHAR(120) NOT NULL,
    score         INTEGER NOT NULL,
    why           TEXT,
    skills        JSONB NOT NULL DEFAULT '[]'::jsonb,
    salary        JSONB NOT NULL DEFAULT '[]'::jsonb,    -- [{year,label,amount}]
    demand        VARCHAR(20),
    growth        TEXT,
    rank          INTEGER NOT NULL DEFAULT 0,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_matches_user ON career_matches(user_id, created_at DESC);

-- ------------------------------------------------------------
-- career_roles — role ladder within a career (Intern -> Senior)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS career_roles (
    id          SERIAL PRIMARY KEY,
    career_id   INTEGER NOT NULL REFERENCES careers(id) ON DELETE CASCADE,
    title       VARCHAR(80)  NOT NULL,
    blurb       TEXT NOT NULL,
    position    INTEGER NOT NULL DEFAULT 0,
    pass_score  INTEGER NOT NULL DEFAULT 80
);
CREATE INDEX IF NOT EXISTS idx_roles_career ON career_roles(career_id);

-- scenarios become the "questions" of a role
ALTER TABLE scenarios ADD COLUMN IF NOT EXISTS role_id INTEGER REFERENCES career_roles(id) ON DELETE CASCADE;
CREATE INDEX IF NOT EXISTS idx_scenarios_role ON scenarios(role_id);

-- ------------------------------------------------------------
-- user_role_progress — best result per user per role
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS user_role_progress (
    id                SERIAL PRIMARY KEY,
    user_id           INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role_id           INTEGER NOT NULL REFERENCES career_roles(id) ON DELETE CASCADE,
    best_score        INTEGER NOT NULL DEFAULT 0,
    best_answer_score INTEGER NOT NULL DEFAULT 0,
    best_time_seconds INTEGER,
    attempts          INTEGER NOT NULL DEFAULT 0,
    completed         BOOLEAN NOT NULL DEFAULT FALSE,
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, role_id)
);
CREATE INDEX IF NOT EXISTS idx_role_progress_user ON user_role_progress(user_id);

-- ============================================================
-- Pre-screening — company-owned job postings + candidate tests
-- ============================================================
-- A company admin (HR) creates standalone job_postings (NOT derived from
-- the career catalog), enables/configures up to four modules per posting:
--   hr_assessment | technical | cognitive  -> MCQ question banks
--   coding                                 -> code exercises graded by hidden tests
-- and ASSIGNS individual candidates to specific modules (tests). Candidates
-- only see/take what they're assigned. All scoring is deterministic.

-- ------------------------------------------------------------
-- job_postings — owned by the company (created_by admin)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS job_postings (
    id              SERIAL PRIMARY KEY,
    title           VARCHAR(160) NOT NULL,
    department      VARCHAR(120) NOT NULL DEFAULT '',
    location        VARCHAR(120) NOT NULL DEFAULT '',
    employment_type VARCHAR(40)  NOT NULL DEFAULT 'Full-time',
    description     TEXT NOT NULL DEFAULT '',
    status          VARCHAR(20)  NOT NULL DEFAULT 'open',   -- open | closed
    created_by      INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_job_postings_status ON job_postings(status);

-- ------------------------------------------------------------
-- prescreen_config — per-posting, per-module settings
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS prescreen_config (
    id                 SERIAL PRIMARY KEY,
    job_posting_id     INTEGER NOT NULL REFERENCES job_postings(id) ON DELETE CASCADE,
    module             VARCHAR(30) NOT NULL,           -- hr_assessment | coding | technical | cognitive
    enabled            BOOLEAN NOT NULL DEFAULT TRUE,
    pass_score         INTEGER NOT NULL DEFAULT 70,
    question_count     INTEGER,                         -- MCQ random subset; null = serve all
    time_limit_seconds INTEGER,                         -- null = untimed
    updated_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (job_posting_id, module)
);

CREATE TABLE IF NOT EXISTS prescreen_questions (
    id             SERIAL PRIMARY KEY,
    job_posting_id INTEGER NOT NULL REFERENCES job_postings(id) ON DELETE CASCADE,
    module         VARCHAR(30) NOT NULL,                -- hr_assessment | technical | cognitive
    title          VARCHAR(200) NOT NULL,
    prompt         TEXT NOT NULL DEFAULT '',
    position       INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS prescreen_options (
    id          SERIAL PRIMARY KEY,
    question_id INTEGER NOT NULL REFERENCES prescreen_questions(id) ON DELETE CASCADE,
    option_text TEXT NOT NULL,
    points      INTEGER NOT NULL DEFAULT 0,
    feedback    TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_prescreen_options_q ON prescreen_options(question_id);

CREATE TABLE IF NOT EXISTS prescreen_coding (
    id             SERIAL PRIMARY KEY,
    job_posting_id INTEGER NOT NULL REFERENCES job_postings(id) ON DELETE CASCADE,
    title          VARCHAR(200) NOT NULL,
    prompt         TEXT NOT NULL DEFAULT '',
    language       VARCHAR(20) NOT NULL DEFAULT 'python',
    starter_code   TEXT NOT NULL DEFAULT '',
    tests          JSONB NOT NULL DEFAULT '[]'::jsonb,  -- [{ input, expectedOutput }]
    position       INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS prescreen_attempts (
    id             SERIAL PRIMARY KEY,
    user_id        INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    job_posting_id INTEGER NOT NULL REFERENCES job_postings(id) ON DELETE CASCADE,
    module         VARCHAR(30) NOT NULL,
    score          INTEGER NOT NULL DEFAULT 0,
    passed         BOOLEAN NOT NULL DEFAULT FALSE,
    time_seconds   INTEGER,
    details        JSONB NOT NULL DEFAULT '[]'::jsonb,  -- per-item breakdown
    created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ------------------------------------------------------------
-- prescreen_assignments — company assigns a candidate to tests
-- ------------------------------------------------------------
-- `modules` is the JSONB list of module keys this candidate must take.
-- An empty list means "all enabled modules for the posting".
CREATE TABLE IF NOT EXISTS prescreen_assignments (
    id             SERIAL PRIMARY KEY,
    job_posting_id INTEGER NOT NULL REFERENCES job_postings(id) ON DELETE CASCADE,
    user_id        INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    modules        JSONB NOT NULL DEFAULT '[]'::jsonb,
    status         VARCHAR(20) NOT NULL DEFAULT 'invited',  -- invited | in_progress | completed
    assigned_by    INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (job_posting_id, user_id)
);
CREATE INDEX IF NOT EXISTS idx_prescreen_assign_posting ON prescreen_assignments(job_posting_id);
CREATE INDEX IF NOT EXISTS idx_prescreen_assign_user ON prescreen_assignments(user_id);

-- ------------------------------------------------------------
-- Transition: re-point earlier (role_id) pre-screening tables at
-- job_posting_id. Idempotent — safe whether or not role_id exists.
-- ------------------------------------------------------------
ALTER TABLE prescreen_config     ADD COLUMN IF NOT EXISTS job_posting_id INTEGER REFERENCES job_postings(id) ON DELETE CASCADE;
ALTER TABLE prescreen_config     DROP COLUMN IF EXISTS role_id;
ALTER TABLE prescreen_questions  ADD COLUMN IF NOT EXISTS job_posting_id INTEGER REFERENCES job_postings(id) ON DELETE CASCADE;
ALTER TABLE prescreen_questions  DROP COLUMN IF EXISTS role_id;
ALTER TABLE prescreen_coding     ADD COLUMN IF NOT EXISTS job_posting_id INTEGER REFERENCES job_postings(id) ON DELETE CASCADE;
ALTER TABLE prescreen_coding     DROP COLUMN IF EXISTS role_id;
ALTER TABLE prescreen_attempts   ADD COLUMN IF NOT EXISTS job_posting_id INTEGER REFERENCES job_postings(id) ON DELETE CASCADE;
ALTER TABLE prescreen_attempts   DROP COLUMN IF EXISTS role_id;

CREATE INDEX IF NOT EXISTS idx_prescreen_config_posting    ON prescreen_config(job_posting_id);
CREATE INDEX IF NOT EXISTS idx_prescreen_questions_posting ON prescreen_questions(job_posting_id, module);
CREATE INDEX IF NOT EXISTS idx_prescreen_coding_posting    ON prescreen_coding(job_posting_id);
CREATE INDEX IF NOT EXISTS idx_prescreen_attempts_posting  ON prescreen_attempts(job_posting_id, module);
CREATE INDEX IF NOT EXISTS idx_prescreen_attempts_user     ON prescreen_attempts(user_id);

-- The UNIQUE(role_id, module) constraint on prescreen_config went away with
-- the dropped column; ensure the new uniqueness exists.
CREATE UNIQUE INDEX IF NOT EXISTS uq_prescreen_config_posting_module ON prescreen_config(job_posting_id, module);

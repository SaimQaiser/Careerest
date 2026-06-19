-- ============================================================
-- Career Simulator — PostgreSQL schema
-- ============================================================
-- Running this file drops and recreates everything, so it is
-- safe to re-run during development.

DROP TABLE IF EXISTS user_role_progress CASCADE;
DROP TABLE IF EXISTS user_decisions     CASCADE;
DROP TABLE IF EXISTS user_progress      CASCADE;
DROP TABLE IF EXISTS scenario_options   CASCADE;
DROP TABLE IF EXISTS scenarios          CASCADE;
DROP TABLE IF EXISTS career_roles       CASCADE;
DROP TABLE IF EXISTS careers            CASCADE;
DROP TABLE IF EXISTS users              CASCADE;

-- ------------------------------------------------------------
-- users
-- ------------------------------------------------------------
CREATE TABLE users (
    id       SERIAL PRIMARY KEY,
    name     VARCHAR(120) NOT NULL,
    email    VARCHAR(180) NOT NULL UNIQUE,
    is_admin BOOLEAN NOT NULL DEFAULT FALSE
);

-- ------------------------------------------------------------
-- careers
-- ------------------------------------------------------------
CREATE TABLE careers (
    id          SERIAL PRIMARY KEY,
    title       VARCHAR(120) NOT NULL,
    description TEXT NOT NULL,
    difficulty  VARCHAR(20) NOT NULL DEFAULT 'Beginner'
);

-- ------------------------------------------------------------
-- career_roles  (a tier within a career: Intern -> Junior -> ...)
-- ------------------------------------------------------------
CREATE TABLE career_roles (
    id          SERIAL PRIMARY KEY,
    career_id   INTEGER NOT NULL REFERENCES careers(id) ON DELETE CASCADE,
    title       VARCHAR(80)  NOT NULL,        -- 'Intern', 'Junior', 'Senior', ...
    blurb       TEXT NOT NULL,                -- short context shown before starting
    position    INTEGER NOT NULL DEFAULT 0,   -- ladder order; 0 = entry (always unlocked)
    pass_score  INTEGER NOT NULL DEFAULT 80   -- % needed to unlock the next role
);

-- ------------------------------------------------------------
-- scenarios  (a "question" belonging to a role)
-- ------------------------------------------------------------
CREATE TABLE scenarios (
    id          SERIAL PRIMARY KEY,
    career_id   INTEGER NOT NULL REFERENCES careers(id) ON DELETE CASCADE,
    role_id     INTEGER REFERENCES career_roles(id) ON DELETE CASCADE,
    title       VARCHAR(160) NOT NULL,
    description TEXT NOT NULL,
    position    INTEGER NOT NULL DEFAULT 0   -- ordering of questions within a role
);

-- ------------------------------------------------------------
-- scenario_options
-- ------------------------------------------------------------
CREATE TABLE scenario_options (
    id          SERIAL PRIMARY KEY,
    scenario_id INTEGER NOT NULL REFERENCES scenarios(id) ON DELETE CASCADE,
    option_text TEXT NOT NULL,
    xp_reward   INTEGER NOT NULL DEFAULT 0,
    feedback    TEXT NOT NULL
);

-- ------------------------------------------------------------
-- user_progress  (one row per user per career)
-- ------------------------------------------------------------
CREATE TABLE user_progress (
    id         SERIAL PRIMARY KEY,
    user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    career_id  INTEGER NOT NULL REFERENCES careers(id) ON DELETE CASCADE,
    xp         INTEGER NOT NULL DEFAULT 0,
    level      INTEGER NOT NULL DEFAULT 1,
    UNIQUE (user_id, career_id)
);

-- ------------------------------------------------------------
-- user_decisions  (history of every answered scenario)
-- Supports the dashboard: completed scenarios + recent decisions.
-- ------------------------------------------------------------
CREATE TABLE user_decisions (
    id          SERIAL PRIMARY KEY,
    user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    career_id   INTEGER NOT NULL REFERENCES careers(id) ON DELETE CASCADE,
    scenario_id INTEGER NOT NULL REFERENCES scenarios(id) ON DELETE CASCADE,
    option_id   INTEGER NOT NULL REFERENCES scenario_options(id) ON DELETE CASCADE,
    xp_earned   INTEGER NOT NULL DEFAULT 0,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ------------------------------------------------------------
-- user_role_progress  (best result per user per role)
-- ------------------------------------------------------------
CREATE TABLE user_role_progress (
    id                SERIAL PRIMARY KEY,
    user_id           INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role_id           INTEGER NOT NULL REFERENCES career_roles(id) ON DELETE CASCADE,
    best_score        INTEGER NOT NULL DEFAULT 0,   -- final % (answers + time bonus)
    best_answer_score INTEGER NOT NULL DEFAULT 0,   -- % from answers only
    best_time_seconds INTEGER,                      -- time of the best run
    attempts          INTEGER NOT NULL DEFAULT 0,
    completed         BOOLEAN NOT NULL DEFAULT FALSE, -- true once best_score >= pass_score
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, role_id)
);

CREATE INDEX idx_roles_career          ON career_roles(career_id);
CREATE INDEX idx_scenarios_career      ON scenarios(career_id);
CREATE INDEX idx_scenarios_role        ON scenarios(role_id);
CREATE INDEX idx_options_scenario      ON scenario_options(scenario_id);
CREATE INDEX idx_progress_user         ON user_progress(user_id);
CREATE INDEX idx_decisions_user        ON user_decisions(user_id, created_at DESC);
CREATE INDEX idx_role_progress_user    ON user_role_progress(user_id);

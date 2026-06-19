// ------------------------------------------------------------
// Piston code-execution client (public API, keyless).
// Runs a candidate's source against a stdin and returns stdout/stderr.
// Used to grade coding exercises by comparing stdout to expectedOutput.
// ------------------------------------------------------------

const PISTON_URL = process.env.PISTON_URL || 'https://emkc.org/api/v2/piston';
const FILE_NAMES = {
  python: 'main.py',
  javascript: 'main.js',
  typescript: 'main.ts',
  java: 'Main.java',
  c: 'main.c',
  'c++': 'main.cpp',
  cpp: 'main.cpp',
  go: 'main.go',
  ruby: 'main.rb',
  rust: 'main.rs',
  'c#': 'main.cs',
  csharp: 'main.cs',
  php: 'main.php',
};

export class CodeExecutionError extends Error {}

let runtimesCache = null;

/** Fetch and cache the available runtimes so we can resolve a version per language. */
async function getRuntimes() {
  if (runtimesCache) return runtimesCache;
  const res = await fetch(`${PISTON_URL}/runtimes`);
  if (!res.ok) throw new CodeExecutionError('Code execution service is unavailable. Try again shortly.');
  runtimesCache = await res.json();
  return runtimesCache;
}

/** Resolve the newest version string Piston offers for a language (or its alias). */
async function resolveVersion(language) {
  const lang = language.toLowerCase();
  const runtimes = await getRuntimes();
  const match = runtimes.find(
    (r) => r.language === lang || (Array.isArray(r.aliases) && r.aliases.includes(lang))
  );
  if (!match) {
    throw new CodeExecutionError(`Language "${language}" is not supported by the code runner.`);
  }
  return { language: match.language, version: match.version };
}

/**
 * Execute source code with the given stdin.
 * @returns {Promise<{ stdout:string, stderr:string }>}
 */
export async function runCode({ language, source, stdin = '' }) {
  let resolved;
  try {
    resolved = await resolveVersion(language);
  } catch (err) {
    if (err instanceof CodeExecutionError) throw err;
    throw new CodeExecutionError('Could not reach the code execution service.');
  }

  const fileName = FILE_NAMES[language.toLowerCase()] || 'main.txt';
  let res;
  try {
    res = await fetch(`${PISTON_URL}/execute`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        language: resolved.language,
        version: resolved.version,
        files: [{ name: fileName, content: source }],
        stdin,
      }),
    });
  } catch {
    throw new CodeExecutionError('Could not reach the code execution service.');
  }

  if (res.status === 429) {
    throw new CodeExecutionError('The code runner is rate-limited right now. Please retry in a moment.');
  }
  if (res.status === 401 || res.status === 403) {
    // The public Piston API (emkc.org) became whitelist-only on 2026-02-15.
    // Point operators at a self-hosted instance via the PISTON_URL env var.
    throw new CodeExecutionError(
      'The code runner is not available. The public Piston API now requires a whitelist — ' +
      'set PISTON_URL in backend/.env to a self-hosted Piston instance.'
    );
  }
  if (!res.ok) {
    throw new CodeExecutionError('The code runner returned an error. Please try again.');
  }

  const data = await res.json();
  const run = data.run || {};
  return { stdout: run.stdout ?? '', stderr: run.stderr ?? '' };
}

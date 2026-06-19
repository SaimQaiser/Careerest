import { useEffect, useState, useCallback, useRef } from 'react';
import {
  Container, Box, Typography, Stack, Card, CardContent, Button, Chip,
  CircularProgress, Alert, LinearProgress, Divider,
} from '@mui/material';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import RadioButtonUncheckedRoundedIcon from '@mui/icons-material/RadioButtonUncheckedRounded';
import TimerRoundedIcon from '@mui/icons-material/TimerRounded';
import WorkOutlineRoundedIcon from '@mui/icons-material/WorkOutlineRounded';
import { useParams } from 'react-router-dom';
import { fetchPostings, fetchBattery, submitPrescreenModule, apiError } from '../../services/api.js';
import { tokens } from '../../theme/theme.js';
import CodeRunner from './CodeRunner.jsx';

const letters = ['A', 'B', 'C', 'D', 'E'];

const SLUG_TO_MODULE = {
  'hr-assessment': 'hr_assessment',
  coding: 'coding',
  technical: 'technical',
  cognitive: 'cognitive',
};

const META = {
  hr_assessment: { title: 'HR Assessment', blurb: 'Role-fit and behavioural questions configured by the hiring team.' },
  coding: { title: 'Coding Exercise', blurb: 'Write code that is run against hidden test cases.' },
  technical: { title: 'Technical Scenario', blurb: 'Applied technical judgement for this job posting.' },
  cognitive: { title: 'Cognitive Ability', blurb: 'Timed reasoning — logical, numerical and verbal.' },
};

const fmtTime = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

export default function PrescreenModulePage() {
  const { moduleSlug } = useParams();
  const module = SLUG_TO_MODULE[moduleSlug] || 'hr_assessment';
  const meta = META[module];

  const [status, setStatus] = useState('loading');     // loading | ready | error
  const [postings, setPostings] = useState([]);
  const [battery, setBattery] = useState(null);         // { role, config, questions|exercises }
  const [phase, setPhase] = useState('pick');           // pick | take | done
  const [answers, setAnswers] = useState({});           // questionId -> optionId
  const [result, setResult] = useState(null);           // MCQ final result
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [remaining, setRemaining] = useState(null);     // seconds left (timed modules)
  const startedAt = useRef(null);

  const loadPostings = useCallback(() => {
    setStatus('loading'); setPhase('pick'); setBattery(null); setResult(null); setAnswers({});
    fetchPostings()
      .then((d) => {
        setPostings((d.postings || []).filter((p) => p.modules.includes(module)));
        setStatus('ready');
      })
      .catch(() => setStatus('error'));
  }, [module]);

  useEffect(() => { loadPostings(); }, [loadPostings]);

  const startBattery = async (postingId) => {
    setError(''); setStatus('loading');
    try {
      const b = await fetchBattery(postingId, module);
      setBattery(b);
      setAnswers({});
      setResult(null);
      setPhase('take');
      startedAt.current = Date.now();
      setRemaining(b.config?.time_limit_seconds || null);
      setStatus('ready');
    } catch (e) {
      setError(apiError(e));
      setStatus('ready');
    }
  };

  const submitMcq = useCallback(async () => {
    if (submitting || !battery) return;
    setSubmitting(true); setError('');
    try {
      const payload = {
        answers: Object.entries(answers).map(([questionId, optionId]) => ({ questionId: Number(questionId), optionId })),
        timeSeconds: startedAt.current ? Math.round((Date.now() - startedAt.current) / 1000) : null,
      };
      const r = await submitPrescreenModule(battery.posting.id, module, payload);
      setResult(r);
      setPhase('done');
    } catch (e) {
      setError(apiError(e));
    } finally {
      setSubmitting(false);
    }
  }, [submitting, battery, answers, module]);

  // Countdown for timed modules → auto-submit at zero.
  useEffect(() => {
    if (phase !== 'take' || remaining == null || module === 'coding') return undefined;
    if (remaining <= 0) { submitMcq(); return undefined; }
    const t = setTimeout(() => setRemaining((s) => (s == null ? s : s - 1)), 1000);
    return () => clearTimeout(t);
  }, [phase, remaining, module, submitMcq]);

  // ---- render helpers ---------------------------------------------------
  if (status === 'loading') {
    return <Box sx={{ display: 'grid', placeItems: 'center', py: 14 }}><CircularProgress /></Box>;
  }
  if (status === 'error') {
    return (
      <Container maxWidth="sm" sx={{ py: 10 }}>
        <Alert severity="error" sx={{ borderRadius: '18px', mb: 2 }}>Could not load pre-screening.</Alert>
        <Button variant="contained" onClick={loadPostings}>Try again</Button>
      </Container>
    );
  }

  const Header = (
    <Box sx={{ mb: 3 }}>
      <Typography variant="h2" sx={{ fontSize: { xs: '1.8rem', md: '2.3rem' }, mb: 0.5 }}>{meta.title}</Typography>
      <Typography variant="h6" sx={{ fontWeight: 400, color: 'text.secondary', maxWidth: 640 }}>{meta.blurb}</Typography>
    </Box>
  );

  // ---- phase: pick a job posting ---------------------------------------
  if (phase === 'pick') {
    return (
      <Container maxWidth="md" sx={{ py: { xs: 3, md: 5 } }}>
        {Header}
        {error && <Alert severity="error" sx={{ borderRadius: '14px', mb: 2 }} onClose={() => setError('')}>{error}</Alert>}
        <Typography variant="subtitle1" sx={{ mb: 1.5 }}>Choose a job posting to be assessed for</Typography>
        {postings.length === 0 ? (
          <Alert severity="info" sx={{ borderRadius: '16px' }}>
            No job postings have this module enabled yet. Ask the hiring team to configure it in Admin Studio.
          </Alert>
        ) : (
          <Stack spacing={1.5}>
            {postings.map((p) => (
              <Card key={p.jobPostingId}>
                <CardContent sx={{ p: 2.5, '&:last-child': { pb: 2.5 } }}>
                  <Stack direction="row" alignItems="center" spacing={2}>
                    <Box sx={{ width: 44, height: 44, borderRadius: '14px', bgcolor: tokens.bgSecondary, color: tokens.buttonPrimary, display: 'grid', placeItems: 'center' }}>
                      <WorkOutlineRoundedIcon />
                    </Box>
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Typography sx={{ fontWeight: 700 }} noWrap>{p.title}</Typography>
                      {p.department && <Typography variant="body2" color="text.secondary" noWrap>{p.department}</Typography>}
                    </Box>
                    <Button variant="contained" endIcon={<ArrowForwardRoundedIcon />} onClick={() => startBattery(p.jobPostingId)}>
                      Start
                    </Button>
                  </Stack>
                </CardContent>
              </Card>
            ))}
          </Stack>
        )}
      </Container>
    );
  }

  // ---- phase: take (coding) --------------------------------------------
  if (phase === 'take' && module === 'coding') {
    const exercises = battery.exercises || [];
    return (
      <Container maxWidth="md" sx={{ py: { xs: 3, md: 5 } }}>
        <Button startIcon={<ArrowBackRoundedIcon />} variant="text" onClick={loadPostings} sx={{ mb: 1, px: 0 }}>
          Job postings
        </Button>
        {Header}
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          {battery.posting.title} · pass mark {battery.config.pass_score}%
        </Typography>
        {error && <Alert severity="error" sx={{ borderRadius: '14px', mb: 2 }} onClose={() => setError('')}>{error}</Alert>}
        {exercises.length === 0 ? (
          <Alert severity="info" sx={{ borderRadius: '16px' }}>No coding exercises configured for this posting yet.</Alert>
        ) : (
          <Stack spacing={3}>
            {exercises.map((ex) => (
              <CodeRunner key={ex.id} exercise={ex} passScore={battery.config.pass_score} />
            ))}
          </Stack>
        )}
      </Container>
    );
  }

  // ---- phase: take (MCQ) -----------------------------------------------
  if (phase === 'take') {
    const questions = battery.questions || [];
    const allAnswered = questions.length > 0 && questions.every((q) => answers[q.id] != null);
    return (
      <Container maxWidth="md" sx={{ py: { xs: 3, md: 5 } }}>
        <Button startIcon={<ArrowBackRoundedIcon />} variant="text" onClick={loadPostings} sx={{ mb: 1, px: 0 }}>
          Job postings
        </Button>
        <Stack direction="row" alignItems="flex-start" justifyContent="space-between" sx={{ mb: 1 }}>
          <Box>{Header}</Box>
          {remaining != null && (
            <Chip
              icon={<TimerRoundedIcon />}
              label={fmtTime(Math.max(0, remaining))}
              color={remaining <= 15 ? 'error' : 'default'}
              sx={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums', flexShrink: 0 }}
            />
          )}
        </Stack>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          {battery.posting.title} · {questions.length} questions · pass mark {battery.config.pass_score}%
        </Typography>
        <LinearProgress
          variant="determinate"
          value={questions.length ? (Object.keys(answers).length / questions.length) * 100 : 0}
          sx={{ mb: 3 }}
        />
        {error && <Alert severity="error" sx={{ borderRadius: '14px', mb: 2 }} onClose={() => setError('')}>{error}</Alert>}

        {questions.length === 0 ? (
          <Alert severity="info" sx={{ borderRadius: '16px' }}>No questions configured for this posting yet.</Alert>
        ) : (
          <Stack spacing={2.5}>
            {questions.map((q, qi) => (
              <Card key={q.id}>
                <CardContent sx={{ p: { xs: 2.5, md: 3.5 } }}>
                  <Typography variant="overline" sx={{ color: tokens.buttonPrimary, fontWeight: 700 }}>Question {qi + 1}</Typography>
                  <Typography variant="h6" sx={{ mb: q.prompt ? 0.5 : 1.5 }}>{q.title}</Typography>
                  {q.prompt && <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>{q.prompt}</Typography>}
                  <Stack spacing={1.25}>
                    {q.options.map((opt, i) => {
                      const chosen = answers[q.id] === opt.id;
                      return (
                        <Box
                          key={opt.id}
                          onClick={() => setAnswers((a) => ({ ...a, [q.id]: opt.id }))}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setAnswers((a) => ({ ...a, [q.id]: opt.id })); } }}
                          sx={{
                            display: 'flex', alignItems: 'center', gap: 1.75, p: 1.75, borderRadius: '14px',
                            border: `1.5px solid ${chosen ? tokens.buttonPrimary : tokens.border}`,
                            bgcolor: chosen ? tokens.bgSecondary : tokens.card,
                            cursor: 'pointer', transition: 'all .15s ease', outline: 'none',
                            '&:hover': { borderColor: tokens.accent, bgcolor: tokens.bgPrimary },
                            '&:focus-visible': { borderColor: tokens.buttonPrimary, boxShadow: `0 0 0 3px ${tokens.accent}` },
                          }}
                        >
                          <Box sx={{ width: 30, height: 30, flexShrink: 0, borderRadius: '9px', display: 'grid', placeItems: 'center', fontWeight: 700, bgcolor: chosen ? tokens.buttonPrimary : tokens.bgSecondary, color: chosen ? '#fff' : tokens.buttonPrimary }}>
                            {letters[i]}
                          </Box>
                          <Typography variant="body1" sx={{ flex: 1, fontWeight: 500 }}>{opt.option_text}</Typography>
                          {chosen
                            ? <CheckCircleRoundedIcon sx={{ color: tokens.buttonPrimary }} />
                            : <RadioButtonUncheckedRoundedIcon sx={{ color: tokens.border }} />}
                        </Box>
                      );
                    })}
                  </Stack>
                </CardContent>
              </Card>
            ))}
            <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
              <Button variant="contained" onClick={submitMcq} disabled={submitting || !allAnswered}>
                {submitting ? 'Submitting…' : allAnswered ? 'Submit assessment' : 'Answer all to submit'}
              </Button>
            </Box>
          </Stack>
        )}
      </Container>
    );
  }

  // ---- phase: done (MCQ scorecard) -------------------------------------
  const passed = result?.passed;
  return (
    <Container maxWidth="sm" sx={{ py: { xs: 4, md: 7 } }}>
      <Card>
        <CardContent sx={{ p: { xs: 3, md: 5 }, textAlign: 'center' }}>
          <Typography variant="overline" sx={{ color: tokens.buttonPrimary, fontWeight: 700 }}>{meta.title}</Typography>
          <Typography variant="h1" sx={{ fontSize: '3.4rem', my: 1 }}>{result?.score}%</Typography>
          <Chip
            label={passed ? 'Passed' : `Below pass mark (${result?.passScore}%)`}
            color={passed ? 'success' : 'default'}
            sx={{ fontWeight: 700, mb: 2 }}
          />
          <LinearProgress variant="determinate" value={result?.score || 0} sx={{ mb: 3 }} />
          <Divider sx={{ mb: 2 }} />
          <Stack spacing={1.25} sx={{ textAlign: 'left' }}>
            {(result?.breakdown || []).map((b, i) => (
              <Box key={b.questionId} sx={{ p: 1.5, borderRadius: '12px', bgcolor: tokens.bgPrimary }}>
                <Stack direction="row" justifyContent="space-between" alignItems="center">
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>Question {i + 1}</Typography>
                  <Chip size="small" label={`${b.earned}/${b.max} pts`} sx={{ bgcolor: tokens.bgSecondary }} />
                </Stack>
                {b.feedback && <Typography variant="caption" color="text.secondary">{b.feedback}</Typography>}
              </Box>
            ))}
          </Stack>
          <Stack direction="row" spacing={1.5} justifyContent="center" sx={{ mt: 3 }}>
            <Button variant="outlined" onClick={() => startBattery(battery.posting.id)}>Retake</Button>
            <Button variant="contained" onClick={loadPostings}>Other postings</Button>
          </Stack>
        </CardContent>
      </Card>
    </Container>
  );
}

import { useEffect, useState, useCallback, useRef } from 'react';
import {
  Container, Grid, Box, Typography, CircularProgress, Alert, Button, Card, CardContent, Stack, Chip, LinearProgress,
} from '@mui/material';
import ReplayRoundedIcon from '@mui/icons-material/ReplayRounded';
import SpaceDashboardRoundedIcon from '@mui/icons-material/SpaceDashboardRounded';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import ViewListRoundedIcon from '@mui/icons-material/ViewListRounded';
import TimerRoundedIcon from '@mui/icons-material/TimerRounded';
import LockOpenRoundedIcon from '@mui/icons-material/LockOpenRounded';
import { useParams, useNavigate } from 'react-router-dom';
import ScenarioCard from '../../components/ScenarioCard/ScenarioCard.jsx';
import ProgressCard from '../../components/ProgressCard/ProgressCard.jsx';
import { fetchRole, fetchUserProgress, submitAnswer, completeRole } from '../../services/api.js';
import { careerIcon } from '../../services/careerIcons.jsx';
import { tokens } from '../../theme/theme.js';

function formatTime(seconds) {
  if (seconds == null) return '—';
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

const scoreColor = (passed) => (passed ? { bg: '#E3F4EA', fg: '#1B7B45' } : { bg: '#FBE3E3', fg: '#A53333' });

export default function SimulationPage() {
  const { careerId, roleId } = useParams();
  const navigate = useNavigate();

  const [career, setCareer] = useState(null);
  const [role, setRole] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [progress, setProgress] = useState({ xp: 0, level: 1, percentToNextLevel: 0, xpToNextLevel: 100, nextLevelXp: 100 });

  const [index, setIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState(null);
  const [result, setResult] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [sessionXp, setSessionXp] = useState(0);
  const [status, setStatus] = useState('loading'); // loading | ready | locked | error
  const [answers, setAnswers] = useState([]);

  const [scorecard, setScorecard] = useState(null); // result of completeRole
  const [completing, setCompleting] = useState(false);
  const [elapsed, setElapsed] = useState(0);

  const startRef = useRef(null);

  const load = useCallback(() => {
    setStatus('loading');
    fetchRole(roleId)
      .then((data) => {
        setCareer(data.career);
        setRole(data.role);
        setQuestions(data.questions);
        startRef.current = Date.now();
        setStatus('ready');
        return fetchUserProgress({ careerId }).catch(() => null);
      })
      .then((prog) => { if (prog) setProgress(prog); })
      .catch((err) => {
        if (err?.response?.status === 403) setStatus('locked');
        else setStatus('error');
      });
  }, [roleId, careerId]);

  useEffect(() => { load(); }, [load]);

  // Live timer — runs until the role is scored.
  useEffect(() => {
    if (status !== 'ready' || scorecard) return undefined;
    const id = setInterval(() => {
      if (startRef.current) setElapsed(Math.round((Date.now() - startRef.current) / 1000));
    }, 1000);
    return () => clearInterval(id);
  }, [status, scorecard]);

  const handleSelect = async (option) => {
    if (submitting || result) return;
    setSelectedOption(option);
    setSubmitting(true);
    try {
      const res = await submitAnswer(option.id);
      setResult(res);
      setProgress(res.progress);
      setSessionXp((x) => x + res.xpEarned);
      setAnswers((prev) => [...prev, { scenarioId: questions[index].id, optionId: option.id }]);
    } catch {
      setSelectedOption(null);
      setStatus('error');
    } finally {
      setSubmitting(false);
    }
  };

  const finishRole = async (finalAnswers) => {
    setCompleting(true);
    const timeSeconds = startRef.current ? Math.round((Date.now() - startRef.current) / 1000) : elapsed;
    try {
      const card = await completeRole(roleId, { answers: finalAnswers, timeSeconds });
      setScorecard(card);
    } catch {
      setStatus('error');
    } finally {
      setCompleting(false);
    }
  };

  const handleNext = () => {
    const justAnswered = [...answers];
    if (index + 1 >= questions.length) {
      finishRole(justAnswered);
      return;
    }
    setIndex((i) => i + 1);
    setSelectedOption(null);
    setResult(null);
  };

  const restart = () => {
    setIndex(0);
    setSelectedOption(null);
    setResult(null);
    setSessionXp(0);
    setAnswers([]);
    setScorecard(null);
    setElapsed(0);
    startRef.current = Date.now();
  };

  if (status === 'loading') {
    return <Box sx={{ display: 'grid', placeItems: 'center', py: 14 }}><CircularProgress /></Box>;
  }

  if (status === 'locked') {
    return (
      <Container maxWidth="sm" sx={{ py: 12, textAlign: 'center' }}>
        <Alert severity="warning" sx={{ borderRadius: '18px', mb: 3, justifyContent: 'center' }}>
          This role is locked. Clear the previous role with 80%+ to unlock it.
        </Alert>
        <Button variant="contained" startIcon={<ViewListRoundedIcon />} onClick={() => navigate(`/app/simulation/${careerId}`)}>
          Back to the ladder
        </Button>
      </Container>
    );
  }

  if (status === 'error') {
    return (
      <Container maxWidth="sm" sx={{ py: 10 }}>
        <Alert severity="error" sx={{ borderRadius: '18px', mb: 2 }}>
          Something went wrong loading this role. Make sure the API is running.
        </Alert>
        <Button variant="contained" onClick={load}>Try again</Button>
      </Container>
    );
  }

  const passed = scorecard?.passed;
  const sc = scorecard ? scoreColor(passed) : null;

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 5, md: 7 } }}>
      {/* Header */}
      <Stack direction="row" alignItems="center" spacing={2} mb={3}>
        <Box sx={{ width: 50, height: 50, borderRadius: '16px', bgcolor: tokens.bgSecondary, color: tokens.buttonPrimary, display: 'grid', placeItems: 'center' }}>
          {careerIcon(career.title)}
        </Box>
        <Box>
          <Typography variant="h4">{career.title} · {role.title}</Typography>
          <Chip size="small" label={career.difficulty} sx={{ bgcolor: tokens.accent, color: tokens.text, mt: 0.5 }} />
        </Box>
      </Stack>

      <Grid container spacing={3}>
        <Grid item xs={12} md={4} order={{ xs: 1, md: 2 }}>
          <ProgressCard careerTitle={career.title} progress={progress} />
          <Card sx={{ mt: 3 }}>
            <CardContent sx={{ p: 3 }}>
              <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 0.5 }}>
                <TimerRoundedIcon fontSize="small" sx={{ color: tokens.buttonPrimary }} />
                <Typography variant="h5">{formatTime(scorecard ? scorecard.timeSeconds : elapsed)}</Typography>
              </Stack>
              <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                {scorecard ? 'Total time' : 'Time elapsed — faster earns a bonus'}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
                {scorecard ? questions.length : Math.min(index + (result ? 1 : 0), questions.length)} of {questions.length} answered · +{sessionXp} XP
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={8} order={{ xs: 2, md: 1 }}>
          {scorecard ? (
            <Card>
              <CardContent sx={{ p: { xs: 4, md: 5 }, textAlign: 'center' }}>
                <Box sx={{ width: 96, height: 96, mx: 'auto', mb: 2, borderRadius: '28px', bgcolor: sc.bg, color: sc.fg, display: 'grid', placeItems: 'center' }}>
                  <Typography variant="h3" sx={{ color: sc.fg, fontSize: '2.1rem' }}>{scorecard.finalScore}%</Typography>
                </Box>
                <Typography variant="h3" sx={{ mb: 0.5 }}>{scorecard.rating}</Typography>
                <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
                  {passed
                    ? `You cleared ${role.title} — nicely handled.`
                    : `You scored ${scorecard.finalScore}% on ${role.title}. Reach ${scorecard.passScore}% to advance.`}
                </Typography>

                {/* Breakdown */}
                <Stack spacing={1.25} sx={{ maxWidth: 380, mx: 'auto', mb: 3, textAlign: 'left' }}>
                  <Row label="Answer score" value={`${scorecard.answerScore}%`} />
                  <Row label="Speed bonus" value={`+${scorecard.timeBonus}%`} />
                  <Row label="Time taken" value={formatTime(scorecard.timeSeconds)} />
                  <Box>
                    <Stack direction="row" justifyContent="space-between" sx={{ mb: 0.5 }}>
                      <Typography variant="subtitle1">Final score</Typography>
                      <Typography variant="subtitle1" sx={{ color: sc.fg }}>{scorecard.finalScore}% (pass {scorecard.passScore}%)</Typography>
                    </Stack>
                    <LinearProgress variant="determinate" value={scorecard.finalScore} sx={{ '& .MuiLinearProgress-bar': { backgroundColor: sc.fg } }} />
                  </Box>
                </Stack>

                {/* Unlock banner */}
                {scorecard.nextRole ? (
                  <Alert
                    severity={scorecard.nextRole.unlocked ? 'success' : 'info'}
                    icon={scorecard.nextRole.unlocked ? <LockOpenRoundedIcon /> : false}
                    sx={{ borderRadius: '16px', mb: 3, justifyContent: 'center' }}
                  >
                    {scorecard.nextRole.unlocked
                      ? `🔓 ${scorecard.nextRole.title} unlocked!`
                      : `Score ${scorecard.passScore}%+ to unlock ${scorecard.nextRole.title}.`}
                  </Alert>
                ) : passed ? (
                  <Alert severity="success" sx={{ borderRadius: '16px', mb: 3, justifyContent: 'center' }}>
                    🏆 You’ve cleared the top role in this career!
                  </Alert>
                ) : null}

                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} justifyContent="center">
                  {scorecard.nextRole?.unlocked && (
                    <Button
                      variant="contained"
                      endIcon={<ArrowForwardRoundedIcon />}
                      onClick={() => navigate(`/app/simulation/${careerId}/role/${scorecard.nextRole.id}`)}
                    >
                      Next role
                    </Button>
                  )}
                  <Button variant="outlined" startIcon={<ReplayRoundedIcon />} onClick={restart}>
                    {passed ? 'Replay' : 'Try again'}
                  </Button>
                  <Button variant="outlined" startIcon={<ViewListRoundedIcon />} onClick={() => navigate(`/app/simulation/${careerId}`)}>
                    Ladder
                  </Button>
                  <Button variant="text" startIcon={<SpaceDashboardRoundedIcon />} onClick={() => navigate('/app')}>
                    Dashboard
                  </Button>
                </Stack>
              </CardContent>
            </Card>
          ) : completing ? (
            <Box sx={{ display: 'grid', placeItems: 'center', py: 12 }}><CircularProgress /></Box>
          ) : (
            <ScenarioCard
              scenario={questions[index]}
              index={index}
              total={questions.length}
              result={result}
              selectedOptionId={selectedOption?.id}
              submitting={submitting}
              onSelect={handleSelect}
              onNext={handleNext}
              isLast={index + 1 >= questions.length}
            />
          )}
        </Grid>
      </Grid>
    </Container>
  );
}

function Row({ label, value }) {
  return (
    <Stack direction="row" justifyContent="space-between">
      <Typography variant="body2" color="text.secondary">{label}</Typography>
      <Typography variant="body2" sx={{ fontWeight: 600 }}>{value}</Typography>
    </Stack>
  );
}

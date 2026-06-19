import { useEffect, useRef, useState } from 'react';
import {
  Box, Container, Paper, Typography, Button, Stack, LinearProgress, Avatar, CircularProgress, Alert,
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import AutoAwesomeRoundedIcon from '@mui/icons-material/AutoAwesomeRounded';
import PsychologyRoundedIcon from '@mui/icons-material/PsychologyRounded';
import { tokens } from '../../theme/theme.js';
import { glassCard, pageGradient, gradientText } from '../../theme/ui.js';
import { startAssessment, answerQuestion, completeAssessment, apiError } from '../../services/api.js';

function Bubble({ role, children }) {
  const ai = role === 'ai';
  return (
    <Box
      component={motion.div}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      sx={{ display: 'flex', justifyContent: ai ? 'flex-start' : 'flex-end', mb: 1.5 }}
    >
      {ai && (
        <Avatar sx={{ width: 32, height: 32, mr: 1, bgcolor: tokens.buttonPrimary }}>
          <AutoAwesomeRoundedIcon sx={{ fontSize: 18 }} />
        </Avatar>
      )}
      <Box
        sx={{
          maxWidth: '78%', px: 2, py: 1.25, borderRadius: 3,
          bgcolor: ai ? tokens.card : tokens.buttonPrimary,
          color: ai ? tokens.text : '#fff',
          border: ai ? `1px solid ${tokens.border}` : 'none',
          borderTopLeftRadius: ai ? 4 : undefined,
          borderTopRightRadius: ai ? undefined : 4,
          fontWeight: 500,
        }}
      >
        {children}
      </Box>
    </Box>
  );
}

export default function AssessmentPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const scrollRef = useRef(null);

  const [assessmentId, setAssessmentId] = useState(null);
  const [messages, setMessages] = useState([]); // {role, text}
  const [current, setCurrent] = useState(null); // current question object
  const [progress, setProgress] = useState({ step: 0, total: 1 });
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    startAssessment()
      .then((data) => {
        setAssessmentId(data.assessmentId);
        applyNext(data, true);
      })
      .catch((err) => setError(apiError(err, 'Could not start your assessment.')))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, current]);

  function applyNext(data, intro = false) {
    setProgress({ step: data.step || 0, total: data.total || 1 });
    if (data.done) {
      setCurrent(null);
      setDone(true);
      setMessages((m) => [...m, { role: 'ai', text: "That's everything I need. Ready to see your results?" }]);
      return;
    }
    if (intro) {
      setMessages([{ role: 'ai', text: "Hi! I'm your AI career coach. I'll ask a few quick questions to understand how you think and work." }]);
    }
    setCurrent(data.question);
    setMessages((m) => [...m, { role: 'ai', text: data.question.text }]);
  }

  const choose = async (option) => {
    if (busy || !current) return;
    setBusy(true);
    setError('');
    const answeredKey = current.key;
    setMessages((m) => [...m, { role: 'user', text: option.label }]);
    setCurrent(null);
    try {
      const data = await answerQuestion(assessmentId, { questionKey: answeredKey, value: option.value });
      applyNext(data);
    } catch (err) {
      setError(apiError(err, 'Could not save your answer.'));
    } finally {
      setBusy(false);
    }
  };

  const analyze = async () => {
    setBusy(true);
    setError('');
    try {
      await completeAssessment(assessmentId);
      await queryClient.invalidateQueries();
      navigate('/app/matches');
    } catch (err) {
      setError(apiError(err, 'Could not analyze your assessment.'));
      setBusy(false);
    }
  };

  const pct = Math.round(((progress.step ? progress.step - (current ? 1 : 0) : 0) / progress.total) * 100);

  return (
    <Box sx={{ minHeight: '100vh', ...pageGradient, py: { xs: 3, md: 6 } }}>
      <Container maxWidth="sm">
        <Box sx={{ textAlign: 'center', mb: 3 }}>
          <Typography variant="overline" sx={{ color: tokens.buttonPrimary, fontWeight: 700, letterSpacing: '0.1em' }}>
            AI CAREER ASSESSMENT
          </Typography>
          <Typography variant="h4">
            Let's discover your <Box component="span" sx={gradientText}>strengths</Box>
          </Typography>
        </Box>

        <Paper elevation={0} sx={{ ...glassCard, overflow: 'hidden' }}>
          <Box sx={{ px: 3, pt: 2.5, pb: 1 }}>
            <Stack direction="row" justifyContent="space-between" sx={{ mb: 0.75 }}>
              <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>Progress</Typography>
              <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                {Math.min(progress.step, progress.total)} / {progress.total}
              </Typography>
            </Stack>
            <LinearProgress variant="determinate" value={done ? 100 : Math.max(0, Math.min(100, pct))} />
          </Box>

          <Box ref={scrollRef} sx={{ px: 3, py: 2, height: { xs: 360, sm: 420 }, overflowY: 'auto' }}>
            {loading ? (
              <Box sx={{ display: 'grid', placeItems: 'center', height: '100%' }}><CircularProgress /></Box>
            ) : (
              <>
                {messages.map((m, i) => <Bubble key={i} role={m.role}>{m.text}</Bubble>)}
              </>
            )}
          </Box>

          <Box sx={{ borderTop: `1px solid ${tokens.border}`, p: 2.5, bgcolor: 'rgba(255,255,255,0.5)' }}>
            {error && <Alert severity="error" sx={{ mb: 1.5 }}>{error}</Alert>}
            <AnimatePresence mode="wait">
              {current && (
                <Stack key={current.key} component={motion.div} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} spacing={1.25}>
                  {current.options.map((opt) => (
                    <Button
                      key={opt.value}
                      variant="outlined"
                      onClick={() => choose(opt)}
                      disabled={busy}
                      sx={{ justifyContent: 'flex-start', textAlign: 'left', py: 1.25, borderRadius: 2.5, fontWeight: 600 }}
                    >
                      {opt.label}
                    </Button>
                  ))}
                </Stack>
              )}
              {done && (
                <Button
                  fullWidth size="large" variant="contained" onClick={analyze} disabled={busy}
                  startIcon={busy ? <CircularProgress size={18} color="inherit" /> : <PsychologyRoundedIcon />}
                >
                  {busy ? 'Analyzing your profile…' : 'Reveal my career matches'}
                </Button>
              )}
            </AnimatePresence>
          </Box>
        </Paper>
      </Container>
    </Box>
  );
}

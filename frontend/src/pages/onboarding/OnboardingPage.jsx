import { useEffect, useState } from 'react';
import {
  Box, Container, Paper, Typography, TextField, MenuItem, Button, Stack, Grid,
  Slider, Stepper, Step, StepLabel, Alert, CircularProgress,
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import SchoolRoundedIcon from '@mui/icons-material/SchoolRounded';
import WorkRoundedIcon from '@mui/icons-material/WorkRounded';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import LaptopMacRoundedIcon from '@mui/icons-material/LaptopMacRounded';
import { tokens } from '../../theme/theme.js';
import { glassCard, pageGradient, gradientText } from '../../theme/ui.js';
import { SKILLS, SITUATIONS, EDUCATION_LEVELS, GOALS } from '../../lib/constants.js';
import { fetchOnboarding, saveOnboarding, apiError } from '../../services/api.js';
import { useAuthStore } from '../../store/authStore.js';

const STEPS = ['Personal', 'Situation', 'Skills', 'Goals'];
const SITUATION_ICONS = {
  student: <SchoolRoundedIcon />, employed: <WorkRoundedIcon />,
  unemployed: <SearchRoundedIcon />, freelancer: <LaptopMacRoundedIcon />,
};

export default function OnboardingPage() {
  const navigate = useNavigate();
  const { user, setAuth, setOnboardingComplete } = useAuthStore();

  const [loading, setLoading] = useState(true);
  const [step, setStep] = useState(0);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    name: user?.name || '', age: '', country: '', education: '',
    situation: '', goals: [],
    skills: Object.fromEntries(SKILLS.map((s) => [s, 5])),
  });

  useEffect(() => {
    fetchOnboarding()
      .then((data) => {
        setForm((f) => ({
          ...f,
          name: data.user?.name || f.name,
          age: data.profile?.age ?? '',
          country: data.profile?.country ?? '',
          education: data.profile?.education ?? '',
          situation: data.profile?.situation ?? '',
          goals: Array.isArray(data.profile?.goals) ? data.profile.goals : [],
          skills: { ...f.skills, ...Object.fromEntries((data.skills || []).map((s) => [s.skill, s.rating])) },
        }));
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const toggleGoal = (g) =>
    setForm((f) => ({ ...f, goals: f.goals.includes(g) ? f.goals.filter((x) => x !== g) : [...f.goals, g] }));

  const canContinue = () => {
    if (step === 0) return form.name.trim() && form.age && form.country.trim() && form.education;
    if (step === 1) return Boolean(form.situation);
    if (step === 3) return form.goals.length > 0;
    return true;
  };

  const finish = async () => {
    setSaving(true);
    setError('');
    try {
      const payload = {
        name: form.name.trim(),
        age: Number(form.age),
        country: form.country.trim(),
        education: form.education,
        situation: form.situation,
        goals: form.goals,
        skills: SKILLS.map((s) => ({ skill: s, rating: form.skills[s] })),
        complete: true,
      };
      const data = await saveOnboarding(payload);
      if (data.user) setAuth({ user: data.user });
      setOnboardingComplete(true);
      navigate('/assessment');
    } catch (err) {
      setError(apiError(err, 'Could not save your profile.'));
    } finally {
      setSaving(false);
    }
  };

  const next = () => (step === STEPS.length - 1 ? finish() : setStep((s) => s + 1));

  if (loading) {
    return (
      <Box sx={{ minHeight: '100vh', ...pageGradient, display: 'grid', placeItems: 'center' }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ minHeight: '100vh', ...pageGradient, py: { xs: 4, md: 7 } }}>
      <Container maxWidth="md">
        <Box sx={{ textAlign: 'center', mb: 4 }}>
          <Typography variant="overline" sx={{ color: tokens.buttonPrimary, fontWeight: 700, letterSpacing: '0.1em' }}>
            STEP {step + 1} OF {STEPS.length}
          </Typography>
          <Typography variant="h3" sx={{ mt: 0.5 }}>
            Let's set up your <Box component="span" sx={gradientText}>profile</Box>
          </Typography>
        </Box>

        <Stepper activeStep={step} alternativeLabel sx={{ mb: 4 }}>
          {STEPS.map((label) => (
            <Step key={label}><StepLabel>{label}</StepLabel></Step>
          ))}
        </Stepper>

        <Paper elevation={0} sx={{ ...glassCard, p: { xs: 3, sm: 4.5 } }}>
          {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.25 }}
            >
              {step === 0 && (
                <Stack spacing={2.5}>
                  <Typography variant="h6">Tell us about you</Typography>
                  <TextField label="Full name" value={form.name} onChange={(e) => set('name', e.target.value)} fullWidth required />
                  <Grid container spacing={2}>
                    <Grid item xs={12} sm={6}>
                      <TextField label="Age" type="number" value={form.age} onChange={(e) => set('age', e.target.value)} fullWidth required inputProps={{ min: 13, max: 100 }} />
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <TextField label="Country" value={form.country} onChange={(e) => set('country', e.target.value)} fullWidth required />
                    </Grid>
                  </Grid>
                  <TextField select label="Education" value={form.education} onChange={(e) => set('education', e.target.value)} fullWidth required>
                    {EDUCATION_LEVELS.map((e) => <MenuItem key={e} value={e}>{e}</MenuItem>)}
                  </TextField>
                </Stack>
              )}

              {step === 1 && (
                <Stack spacing={2.5}>
                  <Typography variant="h6">What's your current situation?</Typography>
                  <Grid container spacing={2}>
                    {SITUATIONS.map((s) => {
                      const active = form.situation === s.value;
                      return (
                        <Grid item xs={6} key={s.value}>
                          <Paper
                            onClick={() => set('situation', s.value)}
                            elevation={0}
                            sx={{
                              p: 2.5, cursor: 'pointer', textAlign: 'center', borderRadius: 3,
                              border: `2px solid ${active ? tokens.buttonPrimary : tokens.border}`,
                              bgcolor: active ? tokens.bgSecondary : tokens.card,
                              transition: 'all .15s',
                            }}
                          >
                            <Box sx={{ color: tokens.buttonPrimary, mb: 1 }}>{SITUATION_ICONS[s.value]}</Box>
                            <Typography sx={{ fontWeight: 700 }}>{s.label}</Typography>
                          </Paper>
                        </Grid>
                      );
                    })}
                  </Grid>
                </Stack>
              )}

              {step === 2 && (
                <Stack spacing={1}>
                  <Typography variant="h6" sx={{ mb: 1 }}>Rate your skills</Typography>
                  <Typography color="text.secondary" sx={{ mb: 2 }}>Slide from 1 (beginner) to 10 (expert). This seeds your personality model.</Typography>
                  {SKILLS.map((skill) => (
                    <Box key={skill} sx={{ mb: 1 }}>
                      <Stack direction="row" justifyContent="space-between">
                        <Typography sx={{ fontWeight: 600 }}>{skill}</Typography>
                        <Typography sx={{ fontWeight: 700, color: tokens.buttonPrimary }}>{form.skills[skill]}</Typography>
                      </Stack>
                      <Slider
                        value={form.skills[skill]}
                        min={1} max={10} step={1} marks
                        onChange={(_, v) => set('skills', { ...form.skills, [skill]: v })}
                        sx={{ color: tokens.buttonPrimary }}
                      />
                    </Box>
                  ))}
                </Stack>
              )}

              {step === 3 && (
                <Stack spacing={2.5}>
                  <Typography variant="h6">What matters most to you?</Typography>
                  <Typography color="text.secondary" sx={{ mt: -1 }}>Pick all that apply.</Typography>
                  <Grid container spacing={2}>
                    {GOALS.map((g) => {
                      const active = form.goals.includes(g.value);
                      return (
                        <Grid item xs={12} sm={6} key={g.value}>
                          <Paper
                            onClick={() => toggleGoal(g.value)}
                            elevation={0}
                            sx={{
                              p: 2, cursor: 'pointer', borderRadius: 3, display: 'flex', alignItems: 'center', gap: 1.5,
                              border: `2px solid ${active ? tokens.buttonPrimary : tokens.border}`,
                              bgcolor: active ? tokens.bgSecondary : tokens.card,
                            }}
                          >
                            <Box sx={{ width: 26, height: 26, borderRadius: '8px', display: 'grid', placeItems: 'center', fontWeight: 800, bgcolor: active ? tokens.buttonPrimary : tokens.bgSecondary, color: active ? '#fff' : tokens.buttonPrimary }}>
                              {active ? '✓' : '+'}
                            </Box>
                            <Typography sx={{ fontWeight: 700 }}>{g.label}</Typography>
                          </Paper>
                        </Grid>
                      );
                    })}
                  </Grid>
                </Stack>
              )}
            </motion.div>
          </AnimatePresence>

          <Stack direction="row" justifyContent="space-between" sx={{ mt: 4 }}>
            <Button
              startIcon={<ArrowBackRoundedIcon />}
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              disabled={step === 0}
              sx={{ visibility: step === 0 ? 'hidden' : 'visible' }}
            >
              Back
            </Button>
            <Button
              variant="contained"
              endIcon={<ArrowForwardRoundedIcon />}
              onClick={next}
              disabled={!canContinue() || saving}
            >
              {step === STEPS.length - 1 ? (saving ? 'Saving…' : 'Start AI Assessment') : 'Continue'}
            </Button>
          </Stack>
        </Paper>
      </Container>
    </Box>
  );
}

import { Box, Typography, Grid, Paper, Stack, Chip, CircularProgress, Button, Divider, LinearProgress } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { Link as RouterLink } from 'react-router-dom';
import AutoAwesomeRoundedIcon from '@mui/icons-material/AutoAwesomeRounded';
import WorkspacesRoundedIcon from '@mui/icons-material/WorkspacesRounded';
import PsychologyRoundedIcon from '@mui/icons-material/PsychologyRounded';
import SchoolRoundedIcon from '@mui/icons-material/SchoolRounded';
import ShieldRoundedIcon from '@mui/icons-material/ShieldRounded';
import EmojiEventsRoundedIcon from '@mui/icons-material/EmojiEventsRounded';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import { tokens } from '../../theme/theme.js';
import { glassCard, gradientText } from '../../theme/ui.js';
import { useAuthStore } from '../../store/authStore.js';
import { fetchPersonality, fetchMatches } from '../../services/api.js';
import PersonalityRadar from '../../components/charts/PersonalityRadar.jsx';
import StatCard from '../../components/portal/StatCard.jsx';
import EmptyState from '../../components/portal/EmptyState.jsx';

export default function PortalDashboard() {
  const user = useAuthStore((s) => s.user);
  const { data: personality, isLoading: pLoading } = useQuery({ queryKey: ['personality'], queryFn: fetchPersonality });
  const { data: matches = [], isLoading: mLoading } = useQuery({ queryKey: ['matches'], queryFn: fetchMatches });

  const firstName = (user?.name || 'there').split(' ')[0];
  const loading = pLoading || mLoading;

  const Hero = (
    <Box sx={{ mb: 4 }}>
      <Typography variant="h3">
        Welcome back, <Box component="span" sx={gradientText}>{firstName}</Box>
      </Typography>
      <Typography color="text.secondary" sx={{ mt: 0.5 }}>
        Here's your AI-generated career intelligence.
      </Typography>
    </Box>
  );

  if (loading) {
    return (
      <>
        {Hero}
        <Box sx={{ display: 'grid', placeItems: 'center', py: 8 }}><CircularProgress /></Box>
      </>
    );
  }

  if (!personality) {
    return (
      <>
        {Hero}
        <EmptyState
          icon={<AutoAwesomeRoundedIcon />}
          title="Discover your career DNA"
          description="Take the conversational AI assessment to generate your personality profile, strengths and ranked career matches."
          ctaLabel="Start AI Assessment"
          ctaTo="/assessment"
        />
      </>
    );
  }

  const scores = personality.scores || {};
  const strengths = personality.strengths || [];
  const weaknesses = personality.weaknesses || [];
  const topMatch = matches[0];

  return (
    <>
      {Hero}

      {/* KPI row */}
      <Grid container spacing={2.5} sx={{ mb: 3 }}>
        <Grid item xs={6} md={3}>
          <StatCard icon={<EmojiEventsRoundedIcon />} label="Top match" value={topMatch ? `${topMatch.score}%` : '—'} hint={topMatch?.title} />
        </Grid>
        <Grid item xs={6} md={3}>
          <StatCard icon={<ShieldRoundedIcon />} label="Risk tolerance" value={personality.risk_tolerance || '—'} />
        </Grid>
        <Grid item xs={6} md={3}>
          <StatCard icon={<SchoolRoundedIcon />} label="Learning style" value={(personality.learning_style || '—').split(' ')[0]} hint={personality.learning_style} />
        </Grid>
        <Grid item xs={6} md={3}>
          <StatCard icon={<WorkspacesRoundedIcon />} label="Paths explored" value={matches.length} hint="AI-ranked careers" />
        </Grid>
      </Grid>

      <Grid container spacing={3}>
        {/* Personality */}
        <Grid item xs={12} md={7}>
          <Paper elevation={0} sx={{ ...glassCard, p: 3, height: '100%' }}>
            <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 1 }}>
              <PsychologyRoundedIcon sx={{ color: tokens.buttonPrimary }} />
              <Typography variant="h6" sx={{ fontWeight: 800 }}>Personality profile</Typography>
            </Stack>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>{personality.summary}</Typography>
            <PersonalityRadar scores={scores} />
          </Paper>
        </Grid>

        {/* Strengths + top matches */}
        <Grid item xs={12} md={5}>
          <Stack spacing={3} sx={{ height: '100%' }}>
            <Paper elevation={0} sx={{ ...glassCard, p: 3 }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: 1.5 }}>Strengths</Typography>
              <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mb: 2 }}>
                {strengths.map((s) => <Chip key={s} label={s} sx={{ bgcolor: tokens.bgSecondary, fontWeight: 700 }} />)}
              </Stack>
              <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: 1.5 }}>Growth areas</Typography>
              <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                {weaknesses.map((s) => <Chip key={s} variant="outlined" label={s} sx={{ fontWeight: 600 }} />)}
              </Stack>
            </Paper>

            <Paper elevation={0} sx={{ ...glassCard, p: 3, flex: 1 }}>
              <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 800 }}>Top career matches</Typography>
                <Button size="small" component={RouterLink} to="/app/matches" endIcon={<ArrowForwardRoundedIcon />}>All</Button>
              </Stack>
              <Stack spacing={1.5}>
                {matches.slice(0, 3).map((m, i) => (
                  <Box key={m.id ?? i}>
                    <Stack direction="row" justifyContent="space-between" sx={{ mb: 0.5 }}>
                      <Typography sx={{ fontWeight: 700 }}>{i + 1}. {m.title}</Typography>
                      <Typography sx={{ fontWeight: 800, color: tokens.buttonPrimary }}>{m.score}%</Typography>
                    </Stack>
                    <LinearProgress variant="determinate" value={m.score} />
                    {i < 2 && <Divider sx={{ mt: 1.5 }} />}
                  </Box>
                ))}
              </Stack>
            </Paper>
          </Stack>
        </Grid>
      </Grid>
    </>
  );
}

import { useEffect, useState } from 'react';
import {
  Container, Grid, Box, Typography, Card, CardContent, CircularProgress, Alert,
  Button, Stack, Chip, Divider,
} from '@mui/material';
import BoltRoundedIcon from '@mui/icons-material/BoltRounded';
import MilitaryTechRoundedIcon from '@mui/icons-material/MilitaryTechRounded';
import TaskAltRoundedIcon from '@mui/icons-material/TaskAltRounded';
import WorkspacesRoundedIcon from '@mui/icons-material/WorkspacesRounded';
import HistoryRoundedIcon from '@mui/icons-material/HistoryRounded';
import { useNavigate } from 'react-router-dom';
import DashboardStats from '../../components/DashboardStats/DashboardStats.jsx';
import ProgressCard from '../../components/ProgressCard/ProgressCard.jsx';
import AchievementCard from '../../components/AchievementCard/AchievementCard.jsx';
import { fetchDashboard } from '../../services/api.js';
import { tokens } from '../../theme/theme.js';

function formatWhen(iso) {
  const d = new Date(iso);
  return d.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}

export default function DashboardPage() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [status, setStatus] = useState('loading');

  useEffect(() => {
    let active = true;
    fetchDashboard()
      .then((d) => active && (setData(d), setStatus('ready')))
      .catch(() => active && setStatus('error'));
    return () => { active = false; };
  }, []);

  if (status === 'loading') {
    return <Box sx={{ display: 'grid', placeItems: 'center', py: 14 }}><CircularProgress /></Box>;
  }

  if (status === 'error') {
    return (
      <Container maxWidth="sm" sx={{ py: 10 }}>
        <Alert severity="error" sx={{ borderRadius: '18px' }}>Could not load your dashboard. Make sure the API is running.</Alert>
      </Container>
    );
  }

  const topCareer = data.progress[0] || null;
  const earnedCount = data.achievements.filter((a) => a.earned).length;

  const stats = [
    { label: 'Total XP', value: data.totalXp, icon: <BoltRoundedIcon /> },
    { label: 'Highest Level', value: topCareer ? topCareer.level : 1, icon: <MilitaryTechRoundedIcon /> },
    { label: 'Scenarios Completed', value: data.completedScenarios, icon: <TaskAltRoundedIcon /> },
    { label: 'Careers Explored', value: data.progress.length, icon: <WorkspacesRoundedIcon /> },
  ];

  const empty = data.progress.length === 0;

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 6, md: 9 } }}>
      <Box sx={{ mb: 4 }}>
        <Typography variant="h2" sx={{ fontSize: { xs: '2rem', md: '2.6rem' }, mb: 1 }}>Your dashboard</Typography>
        <Typography variant="h6" sx={{ fontWeight: 400, color: 'text.secondary' }}>
          {empty ? 'Run a career simulation to start tracking your progress.' : 'Track your progress, achievements, and recent decisions.'}
        </Typography>
      </Box>

      {empty ? (
        <Card>
          <CardContent sx={{ p: 6, textAlign: 'center' }}>
            <Typography variant="h5" sx={{ mb: 1.5 }}>No progress yet</Typography>
            <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
              Pick a career and make your first decision to begin earning XP.
            </Typography>
            <Button variant="contained" onClick={() => navigate('/careers')}>Explore careers</Button>
          </CardContent>
        </Card>
      ) : (
        <Stack spacing={4}>
          <DashboardStats stats={stats} />

          <Grid container spacing={3}>
            {/* Current career progress */}
            <Grid item xs={12} md={5}>
              <Stack spacing={3}>
                <Box>
                  <Typography variant="overline" sx={{ fontWeight: 700, color: tokens.buttonPrimary }}>Current career</Typography>
                  <Box sx={{ mt: 1 }}>
                    <ProgressCard careerTitle={topCareer.career_title} progress={topCareer} />
                  </Box>
                </Box>

                {data.progress.length > 1 && (
                  <Card>
                    <CardContent sx={{ p: 3 }}>
                      <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1.5 }}>All careers</Typography>
                      <Stack spacing={1.5}>
                        {data.progress.map((p) => (
                          <Stack key={p.career_id} direction="row" justifyContent="space-between" alignItems="center">
                            <Typography variant="body2">{p.career_title}</Typography>
                            <Chip size="small" label={`Lvl ${p.level} · ${p.xp} XP`} sx={{ bgcolor: tokens.bgSecondary }} />
                          </Stack>
                        ))}
                      </Stack>
                    </CardContent>
                  </Card>
                )}
              </Stack>
            </Grid>

            {/* Recent decisions */}
            <Grid item xs={12} md={7}>
              <Card sx={{ height: '100%' }}>
                <CardContent sx={{ p: 3.5 }}>
                  <Stack direction="row" alignItems="center" spacing={1} mb={2}>
                    <HistoryRoundedIcon sx={{ color: tokens.buttonPrimary }} />
                    <Typography variant="h6">Recent decisions</Typography>
                  </Stack>

                  {data.recentDecisions.length === 0 ? (
                    <Typography variant="body2" color="text.secondary">No decisions recorded yet.</Typography>
                  ) : (
                    <Stack divider={<Divider flexItem />} spacing={1.5}>
                      {data.recentDecisions.map((d) => (
                        <Box key={d.id} sx={{ py: 0.5 }}>
                          <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={2}>
                            <Box>
                              <Typography variant="body2" sx={{ fontWeight: 600 }}>{d.scenario_title}</Typography>
                              <Typography variant="caption" color="text.secondary">
                                {d.career_title} · {formatWhen(d.created_at)}
                              </Typography>
                              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                                {d.option_text}
                              </Typography>
                            </Box>
                            <Chip size="small" label={`+${d.xp_earned} XP`} sx={{ bgcolor: tokens.buttonPrimary, color: '#fff', flexShrink: 0 }} />
                          </Stack>
                        </Box>
                      ))}
                    </Stack>
                  )}
                </CardContent>
              </Card>
            </Grid>
          </Grid>

          {/* Achievements */}
          <Box>
            <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}>
              <Typography variant="h5">Achievements</Typography>
              <Chip label={`${earnedCount} / ${data.achievements.length} unlocked`} sx={{ bgcolor: tokens.bgSecondary }} />
            </Stack>
            <Grid container spacing={3}>
              {data.achievements.map((a) => (
                <Grid item xs={6} sm={4} md={2} key={a.code}>
                  <AchievementCard achievement={a} />
                </Grid>
              ))}
            </Grid>
          </Box>
        </Stack>
      )}
    </Container>
  );
}

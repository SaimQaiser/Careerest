import { Box, Typography, Grid, Paper, Stack, Chip, CircularProgress, Button, Avatar, Divider, LinearProgress } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { Link as RouterLink } from 'react-router-dom';
import EditRoundedIcon from '@mui/icons-material/EditRounded';
import { tokens } from '../../theme/theme.js';
import { glassCard, gradientText } from '../../theme/ui.js';
import { fetchOnboarding } from '../../services/api.js';
import { GOAL_LABEL, SITUATIONS } from '../../lib/constants.js';

const situationLabel = (v) => SITUATIONS.find((s) => s.value === v)?.label || v || '—';

function Field({ label, value }) {
  return (
    <Box>
      <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700, letterSpacing: '0.05em' }}>
        {label.toUpperCase()}
      </Typography>
      <Typography sx={{ fontWeight: 600 }}>{value || '—'}</Typography>
    </Box>
  );
}

export default function ProfilePage() {
  const { data, isLoading } = useQuery({ queryKey: ['onboarding'], queryFn: fetchOnboarding });

  if (isLoading) {
    return <Box sx={{ display: 'grid', placeItems: 'center', py: 10 }}><CircularProgress /></Box>;
  }

  const user = data?.user;
  const profile = data?.profile || {};
  const skills = data?.skills || [];
  const goals = Array.isArray(profile.goals) ? profile.goals : [];
  const initials = (user?.name || 'U').split(' ').map((s) => s[0]).slice(0, 2).join('').toUpperCase();

  return (
    <Box>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 3 }}>
        <Typography variant="h4">Your <Box component="span" sx={gradientText}>profile</Box></Typography>
        <Button variant="outlined" startIcon={<EditRoundedIcon />} component={RouterLink} to="/onboarding">Edit</Button>
      </Stack>

      <Grid container spacing={3}>
        <Grid item xs={12} md={5}>
          <Paper elevation={0} sx={{ ...glassCard, p: 3 }}>
            <Stack direction="row" spacing={2} alignItems="center" sx={{ mb: 3 }}>
              <Avatar sx={{ width: 60, height: 60, bgcolor: tokens.buttonPrimary, fontSize: '1.4rem', fontWeight: 800 }}>{initials}</Avatar>
              <Box>
                <Typography variant="h6" sx={{ fontWeight: 800 }}>{user?.name}</Typography>
                <Typography variant="body2" color="text.secondary">{user?.email}</Typography>
              </Box>
            </Stack>
            <Stack spacing={2}>
              <Field label="Age" value={profile.age} />
              <Field label="Country" value={profile.country} />
              <Field label="Education" value={profile.education} />
              <Field label="Current situation" value={situationLabel(profile.situation)} />
            </Stack>
          </Paper>
        </Grid>

        <Grid item xs={12} md={7}>
          <Stack spacing={3}>
            <Paper elevation={0} sx={{ ...glassCard, p: 3 }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: 2 }}>Skills</Typography>
              <Stack spacing={1.5}>
                {skills.map((s) => (
                  <Box key={s.skill}>
                    <Stack direction="row" justifyContent="space-between" sx={{ mb: 0.5 }}>
                      <Typography sx={{ fontWeight: 600 }}>{s.skill}</Typography>
                      <Typography sx={{ fontWeight: 700, color: tokens.buttonPrimary }}>{s.rating}/10</Typography>
                    </Stack>
                    <LinearProgress variant="determinate" value={s.rating * 10} />
                  </Box>
                ))}
                {skills.length === 0 && <Typography color="text.secondary">No skills recorded yet.</Typography>}
              </Stack>
            </Paper>

            <Paper elevation={0} sx={{ ...glassCard, p: 3 }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: 2 }}>Goals</Typography>
              <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                {goals.map((g) => <Chip key={g} label={GOAL_LABEL[g] || g} sx={{ bgcolor: tokens.bgSecondary, fontWeight: 700 }} />)}
                {goals.length === 0 && <Typography color="text.secondary">No goals selected yet.</Typography>}
              </Stack>
            </Paper>
          </Stack>
        </Grid>
      </Grid>
    </Box>
  );
}

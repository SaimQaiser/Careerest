import { Box, Typography, Grid, CircularProgress, Stack, Button } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import WorkspacesRoundedIcon from '@mui/icons-material/WorkspacesRounded';
import ReplayRoundedIcon from '@mui/icons-material/ReplayRounded';
import { fetchMatches } from '../../services/api.js';
import { gradientText } from '../../theme/ui.js';
import CareerMatchCard from '../../components/portal/CareerMatchCard.jsx';
import EmptyState from '../../components/portal/EmptyState.jsx';

export default function MatchesPage() {
  const navigate = useNavigate();
  const { data: matches = [], isLoading } = useQuery({ queryKey: ['matches'], queryFn: fetchMatches });

  if (isLoading) {
    return <Box sx={{ display: 'grid', placeItems: 'center', py: 10 }}><CircularProgress /></Box>;
  }

  if (!matches.length) {
    return (
      <EmptyState
        icon={<WorkspacesRoundedIcon />}
        title="No career matches yet"
        description="Take the AI assessment and we'll rank the careers that fit how you think, work and what you value."
        ctaLabel="Start AI Assessment"
        ctaTo="/assessment"
      />
    );
  }

  return (
    <Box>
      <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={2} sx={{ mb: 1 }}>
        <Box>
          <Typography variant="h4">
            Your <Box component="span" sx={gradientText}>career matches</Box>
          </Typography>
          <Typography color="text.secondary">Ranked by fit with your personality, skills and goals.</Typography>
        </Box>
        <Button variant="outlined" startIcon={<ReplayRoundedIcon />} onClick={() => navigate('/assessment')}>
          Retake assessment
        </Button>
      </Stack>

      <Grid container spacing={3} sx={{ mt: 0.5 }}>
        {matches.map((m, i) => (
          <Grid item xs={12} md={6} key={m.id ?? m.career_key}>
            <CareerMatchCard
              rank={m.rank ?? i + 1}
              match={{
                title: m.title,
                score: m.score,
                why: m.why,
                skills: m.skills,
                salary: m.salary,
                demand: m.demand,
                growth: m.growth,
              }}
            />
          </Grid>
        ))}
      </Grid>
    </Box>
  );
}

import { Card, CardContent, Typography, Box, LinearProgress, Stack, Chip } from '@mui/material';
import { tokens } from '../../theme/theme.js';

export default function ProgressCard({ careerTitle, progress }) {
  const { xp = 0, level = 1, percentToNextLevel = 0, xpToNextLevel = 0, nextLevelXp } = progress || {};
  const atMax = xpToNextLevel === 0;

  return (
    <Card>
      <CardContent sx={{ p: 3.5 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}>
          <Box>
            <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
              {careerTitle}
            </Typography>
            <Typography variant="h5">Level {level}</Typography>
          </Box>
          <Chip label={`${xp} XP`} sx={{ bgcolor: tokens.buttonPrimary, color: '#fff' }} />
        </Stack>

        <LinearProgress variant="determinate" value={atMax ? 100 : percentToNextLevel} />

        <Stack direction="row" justifyContent="space-between" mt={1.25}>
          <Typography variant="caption" color="text.secondary">
            {percentToNextLevel}% to next level
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {atMax ? 'Max level reached' : `${xpToNextLevel} XP to Level ${level + 1} (${nextLevelXp} XP)`}
          </Typography>
        </Stack>
      </CardContent>
    </Card>
  );
}

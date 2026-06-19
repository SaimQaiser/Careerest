import { Card, CardContent, Typography, Chip, Button, Box, Stack } from '@mui/material';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import { tokens } from '../../theme/theme.js';

const difficultyColor = {
  Beginner: { bg: '#E3F4EA', fg: '#1B7B45' },
  Intermediate: { bg: '#FFF3DA', fg: '#9A6A12' },
  Advanced: { bg: '#FBE3E3', fg: '#A53333' },
};

export default function CareerCard({ career, icon, onStart }) {
  const diff = difficultyColor[career.difficulty] || difficultyColor.Beginner;

  return (
    <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column', transition: 'transform .2s ease, box-shadow .2s ease', '&:hover': { transform: 'translateY(-6px)', boxShadow: '0 28px 50px -30px rgba(16,42,67,0.4)' } }}>
      <CardContent sx={{ p: 3.5, display: 'flex', flexDirection: 'column', flex: 1 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="flex-start" mb={2}>
          <Box
            sx={{
              width: 54, height: 54, borderRadius: '18px',
              bgcolor: tokens.bgSecondary, color: tokens.buttonPrimary,
              display: 'grid', placeItems: 'center',
            }}
          >
            {icon}
          </Box>
          <Chip
            label={career.difficulty}
            size="small"
            sx={{ bgcolor: diff.bg, color: diff.fg }}
          />
        </Stack>

        <Typography variant="h5" gutterBottom>{career.title}</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ flex: 1 }}>
          {career.description}
        </Typography>

        {typeof career.scenario_count === 'number' && (
          <Typography variant="caption" color="text.secondary" sx={{ mt: 2, fontWeight: 600 }}>
            {career.scenario_count} scenarios
          </Typography>
        )}

        <Button
          variant="contained"
          fullWidth
          endIcon={<ArrowForwardRoundedIcon />}
          onClick={() => onStart(career)}
          sx={{ mt: 2.5 }}
        >
          Start Career
        </Button>
      </CardContent>
    </Card>
  );
}

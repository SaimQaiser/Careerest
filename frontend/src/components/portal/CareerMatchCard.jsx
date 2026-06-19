import { Paper, Box, Typography, Stack, Chip, LinearProgress, Divider } from '@mui/material';
import { motion } from 'framer-motion';
import TrendingUpRoundedIcon from '@mui/icons-material/TrendingUpRounded';
import { tokens } from '../../theme/theme.js';
import { glassCard } from '../../theme/ui.js';
import { DEMAND_COLORS } from '../../lib/constants.js';
import SalaryChart from '../charts/SalaryChart.jsx';

/**
 * Rich career match card: score ring, rationale, skills, salary
 * trajectory, demand and growth.
 * @param {{ match: object, rank?: number }} props
 */
export default function CareerMatchCard({ match, rank }) {
  const demandColor = DEMAND_COLORS[match.demand] || tokens.buttonPrimary;
  const salary = Array.isArray(match.salary) ? match.salary : [];

  return (
    <Paper
      component={motion.div}
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: (rank ? rank - 1 : 0) * 0.05 }}
      elevation={0}
      sx={{ ...glassCard, p: 3, height: '100%' }}
    >
      <Stack direction="row" justifyContent="space-between" alignItems="flex-start" sx={{ mb: 1 }}>
        <Box>
          {rank && <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary' }}>#{rank} MATCH</Typography>}
          <Typography variant="h6" sx={{ fontWeight: 800 }}>{match.title}</Typography>
        </Box>
        <Box sx={{ textAlign: 'center', minWidth: 64 }}>
          <Typography variant="h4" sx={{ fontWeight: 800, color: tokens.buttonPrimary, lineHeight: 1 }}>
            {match.score}<Typography component="span" variant="body2">%</Typography>
          </Typography>
          <Typography variant="caption" color="text.secondary">match</Typography>
        </Box>
      </Stack>

      <LinearProgress variant="determinate" value={match.score} sx={{ mb: 2 }} />

      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>{match.why}</Typography>

      <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mb: 2 }}>
        {(match.skills || []).map((s) => (
          <Chip key={s} label={s} size="small" sx={{ bgcolor: tokens.bgSecondary, fontWeight: 600 }} />
        ))}
      </Stack>

      <Divider sx={{ my: 1.5 }} />

      <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
        <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary' }}>SALARY TRAJECTORY</Typography>
        <Box sx={{ flex: 1 }} />
        <Chip
          label={`Demand: ${match.demand}`}
          size="small"
          sx={{ bgcolor: `${demandColor}1A`, color: demandColor, fontWeight: 700 }}
        />
      </Stack>
      {salary.length > 0 && <SalaryChart data={salary} height={150} />}

      <Stack direction="row" spacing={1} alignItems="flex-start" sx={{ mt: 1.5 }}>
        <TrendingUpRoundedIcon sx={{ fontSize: 18, color: tokens.buttonPrimary, mt: '2px' }} />
        <Typography variant="body2" color="text.secondary">{match.growth}</Typography>
      </Stack>
    </Paper>
  );
}

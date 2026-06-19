import { Paper, Box, Typography, Stack } from '@mui/material';
import { tokens } from '../../theme/theme.js';
import { glassCard, iconTile } from '../../theme/ui.js';

/** Compact KPI card for the dashboard. */
export default function StatCard({ icon, label, value, hint }) {
  return (
    <Paper elevation={0} sx={{ ...glassCard, p: 2.5, height: '100%' }}>
      <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 1.5 }}>
        <Box sx={iconTile}>{icon}</Box>
        <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 600 }}>{label}</Typography>
      </Stack>
      <Typography variant="h4" sx={{ fontWeight: 800, color: tokens.buttonPrimary, lineHeight: 1 }}>{value}</Typography>
      {hint && <Typography variant="caption" color="text.secondary">{hint}</Typography>}
    </Paper>
  );
}

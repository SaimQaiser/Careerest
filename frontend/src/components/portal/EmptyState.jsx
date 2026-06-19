import { Paper, Box, Typography, Button, Stack } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import { tokens } from '../../theme/theme.js';
import { glassCard, iconTile } from '../../theme/ui.js';

/** Friendly placeholder used when there's no data yet. */
export default function EmptyState({ icon, title, description, ctaLabel, ctaTo, onCta }) {
  return (
    <Paper elevation={0} sx={{ ...glassCard, p: { xs: 4, sm: 6 }, textAlign: 'center' }}>
      <Stack spacing={2} alignItems="center">
        <Box sx={{ ...iconTile, width: 64, height: 64, borderRadius: '20px' }}>{icon}</Box>
        <Typography variant="h5" sx={{ fontWeight: 800 }}>{title}</Typography>
        <Typography color="text.secondary" sx={{ maxWidth: 460 }}>{description}</Typography>
        {ctaLabel && (
          <Button
            variant="contained"
            size="large"
            {...(ctaTo ? { component: RouterLink, to: ctaTo } : {})}
            onClick={onCta}
            sx={{ mt: 1 }}
          >
            {ctaLabel}
          </Button>
        )}
      </Stack>
    </Paper>
  );
}

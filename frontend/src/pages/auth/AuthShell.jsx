import { Box, Container, Paper, Typography, Stack, Chip } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import { motion } from 'framer-motion';
import ExploreOutlinedIcon from '@mui/icons-material/ExploreOutlined';
import AutoAwesomeRoundedIcon from '@mui/icons-material/AutoAwesomeRounded';
import { tokens } from '../../theme/theme.js';
import { glassCard, pageGradient, gradientText } from '../../theme/ui.js';

const HIGHLIGHTS = [
  'AI-powered career assessment',
  'Personality radar & strengths',
  'Ranked, explained career matches',
  'Simulate multiple career futures',
];

/** Two-panel auth scaffold: marketing rail (md+) + form card. */
export default function AuthShell({ title, subtitle, children, footer }) {
  return (
    <Box sx={{ minHeight: '100vh', ...pageGradient, display: 'flex', alignItems: 'center', py: { xs: 4, md: 0 } }}>
      <Container maxWidth="lg">
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1.05fr 1fr' }, gap: { xs: 4, md: 8 }, alignItems: 'center' }}>
          {/* Marketing rail */}
          <Box sx={{ display: { xs: 'none', md: 'block' } }}>
            <Box component={RouterLink} to="/" sx={{ display: 'inline-flex', alignItems: 'center', gap: 1.2, textDecoration: 'none', color: tokens.text, mb: 4 }}>
              <Box sx={{ width: 40, height: 40, borderRadius: '12px', bgcolor: tokens.buttonPrimary, color: '#fff', display: 'grid', placeItems: 'center' }}>
                <ExploreOutlinedIcon fontSize="small" />
              </Box>
              <Typography sx={{ fontFamily: '"Plus Jakarta Sans", sans-serif', fontWeight: 800, fontSize: '1.2rem' }}>
                CareerVerse AI
              </Typography>
            </Box>
            <Chip icon={<AutoAwesomeRoundedIcon />} label="Your AI career simulator" sx={{ mb: 3, bgcolor: tokens.card, border: `1px solid ${tokens.border}` }} />
            <Typography variant="h2" sx={{ fontSize: '2.8rem', lineHeight: 1.1, mb: 2 }}>
              Explore every <Box component="span" sx={gradientText}>future career</Box> before you choose one.
            </Typography>
            <Typography variant="h6" sx={{ fontWeight: 400, color: 'text.secondary', mb: 4, maxWidth: 460 }}>
              Discover, simulate and compare career paths with an AI coach that adapts to you.
            </Typography>
            <Stack spacing={1.5}>
              {HIGHLIGHTS.map((h) => (
                <Stack key={h} direction="row" spacing={1.5} alignItems="center">
                  <Box sx={{ width: 22, height: 22, borderRadius: '7px', bgcolor: tokens.accent, color: tokens.buttonPrimary, display: 'grid', placeItems: 'center', fontSize: 14, fontWeight: 800 }}>✓</Box>
                  <Typography sx={{ fontWeight: 500 }}>{h}</Typography>
                </Stack>
              ))}
            </Stack>
          </Box>

          {/* Form card */}
          <Box component={motion.div} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
            <Paper elevation={0} sx={{ ...glassCard, p: { xs: 3, sm: 4.5 } }}>
              <Typography variant="h4" sx={{ mb: 0.5 }}>{title}</Typography>
              {subtitle && <Typography color="text.secondary" sx={{ mb: 3 }}>{subtitle}</Typography>}
              {children}
              {footer && <Box sx={{ mt: 3, textAlign: 'center' }}>{footer}</Box>}
            </Paper>
          </Box>
        </Box>
      </Container>
    </Box>
  );
}

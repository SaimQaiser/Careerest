import { Box, Container, Typography, Button, Grid, Card, CardContent, Stack, Chip } from '@mui/material';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import WorkspacePremiumRoundedIcon from '@mui/icons-material/WorkspacePremiumRounded';
import TrendingUpRoundedIcon from '@mui/icons-material/TrendingUpRounded';
import BoltRoundedIcon from '@mui/icons-material/BoltRounded';
import SchoolRoundedIcon from '@mui/icons-material/SchoolRounded';
import { useNavigate } from 'react-router-dom';
import { tokens } from '../../theme/theme.js';

const features = [
  { icon: <WorkspacePremiumRoundedIcon />, title: 'Real Career Scenarios', text: 'Face the kinds of decisions professionals make on the job, drawn from real workplace situations.' },
  { icon: <TrendingUpRoundedIcon />, title: 'Career Progression', text: 'Level up as you make smart choices and watch your expertise grow across five distinct careers.' },
  { icon: <BoltRoundedIcon />, title: 'XP System', text: 'Earn experience points for every decision and unlock new levels as your judgment sharpens.' },
  { icon: <SchoolRoundedIcon />, title: 'Learning Experience', text: 'Get instant, honest feedback on each choice so you understand the trade-offs behind it.' },
];

export default function LandingPage() {
  const navigate = useNavigate();

  return (
    <Box>
      {/* Hero */}
      <Box
        sx={{
          background: `linear-gradient(180deg, ${tokens.bgPrimary} 0%, ${tokens.bgSecondary} 100%)`,
          pt: { xs: 8, md: 12 },
          pb: { xs: 10, md: 16 },
        }}
      >
        <Container maxWidth="md" sx={{ textAlign: 'center' }}>
          <Chip
            label="Explore your future, risk-free"
            sx={{ mb: 3, bgcolor: tokens.card, border: `1px solid ${tokens.border}`, px: 1 }}
          />
          <Typography variant="h1" sx={{ fontSize: { xs: '2.4rem', md: '3.6rem' }, lineHeight: 1.08, mb: 2.5 }}>
            Experience Your Future Career Before You Choose It
          </Typography>
          <Typography variant="h6" sx={{ fontWeight: 400, color: 'text.secondary', maxWidth: 620, mx: 'auto', mb: 4.5 }}>
            Explore real workplace situations and discover if a career is right for you.
          </Typography>

          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} justifyContent="center">
            <Button
              variant="contained"
              size="large"
              endIcon={<ArrowForwardRoundedIcon />}
              onClick={() => navigate('/register')}
            >
              Start Assessment
            </Button>
            <Button variant="outlined" size="large" onClick={() => navigate('/login')}>
              Sign in
            </Button>
          </Stack>
        </Container>
      </Box>

      {/* Features */}
      <Container maxWidth="lg" sx={{ py: { xs: 8, md: 12 } }}>
        <Box sx={{ textAlign: 'center', mb: 6 }}>
          <Typography variant="overline" sx={{ color: tokens.buttonPrimary, fontWeight: 700, letterSpacing: '0.08em' }}>
            How it works
          </Typography>
          <Typography variant="h3" sx={{ mt: 1 }}>Built to help you decide</Typography>
        </Box>

        <Grid container spacing={3}>
          {features.map((f) => (
            <Grid item xs={12} sm={6} md={3} key={f.title}>
              <Card sx={{ height: '100%' }}>
                <CardContent sx={{ p: 3.5 }}>
                  <Box
                    sx={{
                      width: 52, height: 52, mb: 2, borderRadius: '16px',
                      bgcolor: tokens.bgSecondary, color: tokens.buttonPrimary,
                      display: 'grid', placeItems: 'center',
                    }}
                  >
                    {f.icon}
                  </Box>
                  <Typography variant="h6" gutterBottom>{f.title}</Typography>
                  <Typography variant="body2" color="text.secondary">{f.text}</Typography>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      </Container>
    </Box>
  );
}

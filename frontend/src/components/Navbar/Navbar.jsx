import { AppBar, Toolbar, Box, Button, Container, Stack } from '@mui/material';
import ExploreOutlinedIcon from '@mui/icons-material/ExploreOutlined';
import { Link as RouterLink } from 'react-router-dom';
import { tokens } from '../../theme/theme.js';
import { useAuthStore } from '../../store/authStore.js';

export default function Navbar() {
  const { token } = useAuthStore();

  return (
    <AppBar position="sticky" sx={{ backdropFilter: 'blur(8px)', backgroundColor: 'rgba(234,244,246,0.8)', borderBottom: `1px solid ${tokens.border}` }}>
      <Container maxWidth="lg">
        <Toolbar disableGutters sx={{ py: 1, justifyContent: 'space-between' }}>
          <Box
            component={RouterLink}
            to="/"
            sx={{ display: 'flex', alignItems: 'center', gap: 1, textDecoration: 'none', color: tokens.text }}
          >
            <Box
              sx={{
                width: 38, height: 38, borderRadius: '12px',
                bgcolor: tokens.buttonPrimary, color: '#fff',
                display: 'grid', placeItems: 'center',
              }}
            >
              <ExploreOutlinedIcon fontSize="small" />
            </Box>
            <Box sx={{ fontFamily: '"Plus Jakarta Sans", sans-serif', fontWeight: 800, fontSize: '1.15rem' }}>
              CareerVerse AI
            </Box>
          </Box>

          <Stack direction="row" spacing={{ xs: 0.5, sm: 1.5 }} alignItems="center">
            {token ? (
              <Button variant="contained" component={RouterLink} to="/app">
                Open Portal
              </Button>
            ) : (
              <>
                <Button component={RouterLink} to="/login" sx={{ color: tokens.text, fontWeight: 600 }}>
                  Sign in
                </Button>
                <Button variant="contained" component={RouterLink} to="/register">
                  Get started
                </Button>
              </>
            )}
          </Stack>
        </Toolbar>
      </Container>
    </AppBar>
  );
}

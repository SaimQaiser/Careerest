import { Button, Stack, Divider, Typography } from '@mui/material';
import GoogleIcon from '@mui/icons-material/Google';
import GitHubIcon from '@mui/icons-material/GitHub';
import { tokens } from '../../theme/theme.js';

/**
 * Google / GitHub buttons. The backend /auth/oauth upsert endpoint is
 * ready; wiring a provider client ID enables the real consent flow.
 * Until configured, these surface a helpful message via onSocial.
 */
export default function SocialButtons({ onSocial }) {
  const btn = {
    flex: 1,
    py: 1.1,
    borderColor: tokens.border,
    color: tokens.text,
    bgcolor: tokens.card,
    '&:hover': { borderColor: tokens.accent, bgcolor: tokens.bgSecondary },
  };
  return (
    <>
      <Stack direction="row" spacing={1.5}>
        <Button variant="outlined" startIcon={<GoogleIcon />} sx={btn} onClick={() => onSocial('google')}>
          Google
        </Button>
        <Button variant="outlined" startIcon={<GitHubIcon />} sx={btn} onClick={() => onSocial('github')}>
          GitHub
        </Button>
      </Stack>
      <Divider sx={{ my: 2.5 }}>
        <Typography variant="caption" color="text.secondary">or with email</Typography>
      </Divider>
    </>
  );
}

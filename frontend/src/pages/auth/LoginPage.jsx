import { useState } from 'react';
import { Box, TextField, Button, Stack, Alert, Typography, Link, InputAdornment, IconButton } from '@mui/material';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import Visibility from '@mui/icons-material/Visibility';
import VisibilityOff from '@mui/icons-material/VisibilityOff';
import AuthShell from './AuthShell.jsx';
import SocialButtons from './SocialButtons.jsx';
import { login as loginApi, apiError } from '../../services/api.js';
import { useAuthStore } from '../../store/authStore.js';

export default function LoginPage() {
  const navigate = useNavigate();
  const setAuth = useAuthStore((s) => s.setAuth);
  const [form, setForm] = useState({ email: '', password: '' });
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);

  const update = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await loginApi(form);
      setAuth(data);
      navigate(data.onboardingComplete ? '/app' : '/onboarding');
    } catch (err) {
      setError(apiError(err, 'Could not sign you in.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to continue your career simulations."
      footer={
        <Typography variant="body2" color="text.secondary">
          New here?{' '}
          <Link component={RouterLink} to="/register" sx={{ fontWeight: 700 }}>Create an account</Link>
        </Typography>
      }
    >
      <SocialButtons onSocial={(p) => setInfo(`Connect a ${p === 'google' ? 'Google' : 'GitHub'} OAuth client ID to enable social sign-in. Email sign-in works now.`)} />
      <form onSubmit={submit}>
        <Stack spacing={2}>
          {info && <Alert severity="info" onClose={() => setInfo('')}>{info}</Alert>}
          {error && <Alert severity="error">{error}</Alert>}
          <TextField label="Email" type="email" value={form.email} onChange={update('email')} fullWidth required autoFocus />
          <TextField
            label="Password"
            type={show ? 'text' : 'password'}
            value={form.password}
            onChange={update('password')}
            fullWidth
            required
            InputProps={{
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton onClick={() => setShow((s) => !s)} edge="end">
                    {show ? <VisibilityOff /> : <Visibility />}
                  </IconButton>
                </InputAdornment>
              ),
            }}
          />
          <Box sx={{ textAlign: 'right', mt: -1 }} component="div">
            <Link component={RouterLink} to="/forgot-password" variant="body2">Forgot password?</Link>
          </Box>
          <Button type="submit" variant="contained" size="large" disabled={loading}>
            {loading ? 'Signing in…' : 'Sign in'}
          </Button>
        </Stack>
      </form>
    </AuthShell>
  );
}

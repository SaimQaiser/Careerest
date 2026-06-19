import { useState } from 'react';
import { TextField, Button, Stack, Alert, Typography, Link, InputAdornment, IconButton } from '@mui/material';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import Visibility from '@mui/icons-material/Visibility';
import VisibilityOff from '@mui/icons-material/VisibilityOff';
import AuthShell from './AuthShell.jsx';
import SocialButtons from './SocialButtons.jsx';
import { register as registerApi, apiError } from '../../services/api.js';
import { useAuthStore } from '../../store/authStore.js';

export default function RegisterPage() {
  const navigate = useNavigate();
  const setAuth = useAuthStore((s) => s.setAuth);
  const [form, setForm] = useState({ name: '', email: '', password: '' });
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
      const data = await registerApi(form);
      setAuth(data);
      navigate('/onboarding');
    } catch (err) {
      setError(apiError(err, 'Could not create your account.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Create your account"
      subtitle="Start simulating your career futures in minutes."
      footer={
        <Typography variant="body2" color="text.secondary">
          Already have an account?{' '}
          <Link component={RouterLink} to="/login" sx={{ fontWeight: 700 }}>Sign in</Link>
        </Typography>
      }
    >
      <SocialButtons onSocial={(p) => setInfo(`Connect a ${p === 'google' ? 'Google' : 'GitHub'} OAuth client ID to enable social sign-in. Email sign-up works now.`)} />
      <form onSubmit={submit}>
        <Stack spacing={2}>
          {info && <Alert severity="info" onClose={() => setInfo('')}>{info}</Alert>}
          {error && <Alert severity="error">{error}</Alert>}
          <TextField label="Full name" value={form.name} onChange={update('name')} fullWidth required autoFocus />
          <TextField label="Email" type="email" value={form.email} onChange={update('email')} fullWidth required />
          <TextField
            label="Password"
            type={show ? 'text' : 'password'}
            value={form.password}
            onChange={update('password')}
            fullWidth
            required
            helperText="At least 6 characters"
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
          <Button type="submit" variant="contained" size="large" disabled={loading}>
            {loading ? 'Creating account…' : 'Create account'}
          </Button>
        </Stack>
      </form>
    </AuthShell>
  );
}

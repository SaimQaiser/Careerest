import { useState } from 'react';
import { TextField, Button, Stack, Alert, Typography, Link } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import AuthShell from './AuthShell.jsx';

/**
 * Password reset request. The email-delivery backend is not part of
 * this slice, so we acknowledge the request without leaking whether
 * the address exists (standard practice).
 */
export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);

  const submit = (e) => {
    e.preventDefault();
    setSent(true);
  };

  return (
    <AuthShell
      title="Reset your password"
      subtitle="We'll email you a link to set a new password."
      footer={
        <Typography variant="body2" color="text.secondary">
          Remembered it?{' '}
          <Link component={RouterLink} to="/login" sx={{ fontWeight: 700 }}>Back to sign in</Link>
        </Typography>
      }
    >
      {sent ? (
        <Alert severity="success">
          If an account exists for <strong>{email}</strong>, a reset link is on its way.
        </Alert>
      ) : (
        <form onSubmit={submit}>
          <Stack spacing={2}>
            <TextField label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} fullWidth required autoFocus />
            <Button type="submit" variant="contained" size="large">Send reset link</Button>
          </Stack>
        </form>
      )}
    </AuthShell>
  );
}

import { useState } from 'react';
import {
  Card, CardContent, Typography, Box, Button, Stack, Chip, Alert, LinearProgress, TextField,
} from '@mui/material';
import PlayArrowRoundedIcon from '@mui/icons-material/PlayArrowRounded';
import { submitCoding, apiError } from '../../services/api.js';
import { tokens } from '../../theme/theme.js';

/**
 * In-browser coding exercise. The candidate edits code (monospace editor)
 * and submits; the backend runs it on Piston against the hidden tests and
 * returns a per-test pass/fail summary + score.
 */
export default function CodeRunner({ exercise, passScore, onScored }) {
  const [source, setSource] = useState(exercise.starter_code || '');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null); // { score, passed, total, results }

  const run = async () => {
    setSubmitting(true); setError(''); setResult(null);
    try {
      const r = await submitCoding(exercise.id, { source });
      setResult(r);
      onScored?.(r);
    } catch (e) {
      setError(apiError(e));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card>
      <CardContent sx={{ p: { xs: 2.5, md: 3.5 } }}>
        <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1 }}>
          <Typography variant="h5" sx={{ flex: 1 }}>{exercise.title}</Typography>
          <Chip size="small" label={exercise.language} sx={{ bgcolor: tokens.bgSecondary, color: tokens.buttonPrimary, fontWeight: 700 }} />
        </Stack>
        {exercise.prompt && (
          <Typography variant="body1" color="text.secondary" sx={{ whiteSpace: 'pre-wrap', mb: 2.5 }}>
            {exercise.prompt}
          </Typography>
        )}

        <TextField
          multiline
          minRows={10}
          fullWidth
          value={source}
          onChange={(e) => setSource(e.target.value)}
          disabled={submitting}
          spellCheck={false}
          InputProps={{
            sx: {
              fontFamily: '"JetBrains Mono", "Fira Code", ui-monospace, monospace',
              fontSize: '0.85rem',
              bgcolor: '#0B1F33',
              color: '#E2E8F0',
              borderRadius: '14px',
              '& textarea': { lineHeight: 1.6 },
            },
          }}
        />

        {error && <Alert severity="error" sx={{ borderRadius: '14px', mt: 2 }} onClose={() => setError('')}>{error}</Alert>}

        {result && (
          <Box sx={{ mt: 2.5 }}>
            <Stack direction="row" alignItems="center" spacing={1.5} sx={{ mb: 1 }}>
              <Typography variant="h6">{result.score}%</Typography>
              <Chip
                size="small"
                label={result.passed ? 'Passed' : `Needs ${passScore}%`}
                color={result.passed ? 'success' : 'default'}
                sx={{ fontWeight: 700 }}
              />
              <Typography variant="body2" color="text.secondary">
                {result.results.filter((t) => t.passed).length} / {result.total} tests passed
              </Typography>
            </Stack>
            <LinearProgress variant="determinate" value={result.score} sx={{ mb: 1.5 }} />
            <Stack spacing={0.75}>
              {result.results.map((t) => (
                <Stack key={t.index} direction="row" spacing={1} alignItems="center">
                  <Chip size="small" label={`Test ${t.index}`} sx={{ bgcolor: tokens.bgPrimary }} />
                  <Typography variant="body2" sx={{ color: t.passed ? 'success.main' : 'error.main', fontWeight: 600 }}>
                    {t.passed ? 'Passed' : 'Failed'}
                  </Typography>
                  {t.stderr && (
                    <Typography variant="caption" color="text.secondary" sx={{ fontFamily: 'monospace', flex: 1, minWidth: 0 }} noWrap>
                      {t.stderr}
                    </Typography>
                  )}
                </Stack>
              ))}
            </Stack>
          </Box>
        )}

        <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 3 }}>
          <Button variant="contained" startIcon={<PlayArrowRoundedIcon />} onClick={run} disabled={submitting}>
            {submitting ? 'Running…' : 'Run & submit'}
          </Button>
        </Box>
      </CardContent>
    </Card>
  );
}

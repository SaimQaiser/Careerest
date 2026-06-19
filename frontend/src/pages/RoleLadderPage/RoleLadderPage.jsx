import { useEffect, useState, useCallback } from 'react';
import {
  Container, Box, Typography, Stack, Chip, Card, CardContent, Button,
  CircularProgress, Alert, LinearProgress,
} from '@mui/material';
import LockRoundedIcon from '@mui/icons-material/LockRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import PlayArrowRoundedIcon from '@mui/icons-material/PlayArrowRounded';
import ReplayRoundedIcon from '@mui/icons-material/ReplayRounded';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import { useParams, useNavigate } from 'react-router-dom';
import { fetchRoles } from '../../services/api.js';
import { careerIcon } from '../../services/careerIcons.jsx';
import { tokens } from '../../theme/theme.js';

function formatTime(seconds) {
  if (!seconds && seconds !== 0) return '—';
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

export default function RoleLadderPage() {
  const { careerId } = useParams();
  const navigate = useNavigate();

  const [career, setCareer] = useState(null);
  const [roles, setRoles] = useState([]);
  const [status, setStatus] = useState('loading');

  const load = useCallback(() => {
    setStatus('loading');
    fetchRoles(careerId)
      .then((data) => {
        setCareer(data.career);
        setRoles(data.roles);
        setStatus('ready');
      })
      .catch(() => setStatus('error'));
  }, [careerId]);

  useEffect(() => { load(); }, [load]);

  if (status === 'loading') {
    return <Box sx={{ display: 'grid', placeItems: 'center', py: 14 }}><CircularProgress /></Box>;
  }

  if (status === 'error') {
    return (
      <Container maxWidth="sm" sx={{ py: 10 }}>
        <Alert severity="error" sx={{ borderRadius: '18px', mb: 2 }}>
          Could not load this career’s roles. Make sure the API is running.
        </Alert>
        <Button variant="contained" onClick={load}>Try again</Button>
      </Container>
    );
  }

  return (
    <Container maxWidth="md" sx={{ py: { xs: 5, md: 7 } }}>
      <Button
        startIcon={<ArrowBackRoundedIcon />}
        onClick={() => navigate('/app/simulation')}
        sx={{ mb: 2, px: 0, '&:hover': { background: 'none', color: tokens.buttonPrimary } }}
        variant="text"
      >
        All careers
      </Button>

      {/* Career header */}
      <Stack direction="row" alignItems="center" spacing={2} mb={1}>
        <Box sx={{ width: 54, height: 54, borderRadius: '18px', bgcolor: tokens.bgSecondary, color: tokens.buttonPrimary, display: 'grid', placeItems: 'center' }}>
          {careerIcon(career.title)}
        </Box>
        <Box>
          <Typography variant="h3" sx={{ fontSize: { xs: '1.8rem', md: '2.2rem' } }}>{career.title}</Typography>
          <Chip size="small" label={career.difficulty} sx={{ bgcolor: tokens.accent, color: tokens.text, mt: 0.5 }} />
        </Box>
      </Stack>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 4, maxWidth: 620 }}>
        Climb the career ladder. Clear each role with <b>80%+</b> to unlock the next one. Answer fast for a speed bonus.
      </Typography>

      {/* Role ladder */}
      <Stack spacing={2.5}>
        {roles.map((role, i) => {
          const prevTitle = i > 0 ? roles[i - 1].title : null;
          const locked = !role.unlocked;
          return (
            <Card
              key={role.id}
              sx={{
                opacity: locked ? 0.7 : 1,
                borderColor: role.completed ? tokens.buttonPrimary : tokens.border,
                borderWidth: role.completed ? 1.5 : 1,
              }}
            >
              <CardContent sx={{ p: { xs: 2.5, md: 3.5 } }}>
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2.5} alignItems={{ sm: 'center' }}>
                  {/* Step badge */}
                  <Box
                    sx={{
                      width: 52, height: 52, flexShrink: 0, borderRadius: '16px',
                      display: 'grid', placeItems: 'center', fontWeight: 800, fontSize: '1.2rem',
                      bgcolor: locked ? tokens.bgPrimary : tokens.bgSecondary,
                      color: locked ? tokens.border : tokens.buttonPrimary,
                    }}
                  >
                    {locked ? <LockRoundedIcon /> : role.completed ? <CheckCircleRoundedIcon /> : i + 1}
                  </Box>

                  {/* Role info */}
                  <Box sx={{ flex: 1 }}>
                    <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 0.5 }}>
                      <Typography variant="h5">{role.title}</Typography>
                      {role.completed && (
                        <Chip size="small" label={`Best ${role.bestScore}%`} sx={{ bgcolor: '#E3F4EA', color: '#1B7B45' }} />
                      )}
                    </Stack>
                    <Typography variant="body2" color="text.secondary">{role.blurb}</Typography>
                    <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: 'block', fontWeight: 600 }}>
                      {role.questionCount} questions
                      {role.completed && ` · best time ${formatTime(role.bestTimeSeconds)}`}
                      {!role.completed && role.attempts > 0 && ` · last best ${role.bestScore}%`}
                    </Typography>
                    {locked && (
                      <Typography variant="caption" sx={{ mt: 0.75, display: 'block', color: '#9A6A12', fontWeight: 600 }}>
                        🔒 Reach {role.passScore}% on {prevTitle} to unlock
                      </Typography>
                    )}
                  </Box>

                  {/* Action */}
                  <Box sx={{ flexShrink: 0 }}>
                    {locked ? (
                      <Button variant="outlined" disabled startIcon={<LockRoundedIcon />}>Locked</Button>
                    ) : role.completed ? (
                      <Button
                        variant="outlined"
                        startIcon={<ReplayRoundedIcon />}
                        onClick={() => navigate(`/app/simulation/${careerId}/role/${role.id}`)}
                      >
                        Replay
                      </Button>
                    ) : (
                      <Button
                        variant="contained"
                        startIcon={<PlayArrowRoundedIcon />}
                        onClick={() => navigate(`/app/simulation/${careerId}/role/${role.id}`)}
                      >
                        {role.attempts > 0 ? 'Try again' : 'Start role'}
                      </Button>
                    )}
                  </Box>
                </Stack>

                {role.completed && (
                  <LinearProgress variant="determinate" value={Math.min(100, role.bestScore)} sx={{ mt: 2 }} />
                )}
              </CardContent>
            </Card>
          );
        })}
      </Stack>
    </Container>
  );
}

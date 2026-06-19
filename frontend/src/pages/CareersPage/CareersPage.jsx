import { useEffect, useState } from 'react';
import { Container, Typography, Grid, Box, CircularProgress, Alert } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import CareerCard from '../../components/CareerCard/CareerCard.jsx';
import { fetchCareers } from '../../services/api.js';
import { careerIcon } from '../../services/careerIcons.jsx';

export default function CareersPage() {
  const navigate = useNavigate();
  const [careers, setCareers] = useState([]);
  const [status, setStatus] = useState('loading'); // loading | ready | error

  useEffect(() => {
    let active = true;
    fetchCareers()
      .then((data) => active && (setCareers(data), setStatus('ready')))
      .catch(() => active && setStatus('error'));
    return () => { active = false; };
  }, []);

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 6, md: 9 } }}>
      <Box sx={{ mb: 5 }}>
        <Typography variant="h2" sx={{ fontSize: { xs: '2rem', md: '2.6rem' }, mb: 1.5 }}>
          Choose a career to explore
        </Typography>
        <Typography variant="h6" sx={{ fontWeight: 400, color: 'text.secondary', maxWidth: 560 }}>
          Start as an intern and climb the ladder. Clear each role with 80%+ to unlock the next.
        </Typography>
      </Box>

      {status === 'loading' && (
        <Box sx={{ display: 'grid', placeItems: 'center', py: 10 }}>
          <CircularProgress />
        </Box>
      )}

      {status === 'error' && (
        <Alert severity="error" sx={{ borderRadius: '18px' }}>
          Could not load careers. Make sure the API is running and try again.
        </Alert>
      )}

      {status === 'ready' && (
        <Grid container spacing={3}>
          {careers.map((career) => (
            <Grid item xs={12} sm={6} md={4} key={career.id}>
              <CareerCard
                career={career}
                icon={careerIcon(career.title)}
                onStart={(c) => navigate(`/app/simulation/${c.id}`)}
              />
            </Grid>
          ))}
        </Grid>
      )}
    </Container>
  );
}

import { Card, CardContent, Typography, Box, Grid } from '@mui/material';
import { tokens } from '../../theme/theme.js';

function StatCard({ label, value, icon }) {
  return (
    <Card sx={{ height: '100%' }}>
      <CardContent sx={{ p: 3 }}>
        <Box
          sx={{
            width: 46, height: 46, mb: 1.5, borderRadius: '14px',
            bgcolor: tokens.bgSecondary, color: tokens.buttonPrimary,
            display: 'grid', placeItems: 'center',
          }}
        >
          {icon}
        </Box>
        <Typography variant="h3" sx={{ fontSize: '2rem' }}>{value}</Typography>
        <Typography variant="body2" color="text.secondary">{label}</Typography>
      </CardContent>
    </Card>
  );
}

export default function DashboardStats({ stats }) {
  return (
    <Grid container spacing={3}>
      {stats.map((s) => (
        <Grid item xs={6} md={3} key={s.label}>
          <StatCard {...s} />
        </Grid>
      ))}
    </Grid>
  );
}

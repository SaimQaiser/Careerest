import { Box, Typography } from '@mui/material';
import RocketLaunchRoundedIcon from '@mui/icons-material/RocketLaunchRounded';
import EmptyState from '../../components/portal/EmptyState.jsx';
import { gradientText } from '../../theme/ui.js';

/** Placeholder for modules planned in the next build slices. */
export default function ComingSoon({ title, blurb }) {
  return (
    <Box>
      <Typography variant="h4" sx={{ mb: 3 }}>
        <Box component="span" sx={gradientText}>{title}</Box>
      </Typography>
      <EmptyState
        icon={<RocketLaunchRoundedIcon />}
        title="Coming soon"
        description={blurb}
      />
    </Box>
  );
}

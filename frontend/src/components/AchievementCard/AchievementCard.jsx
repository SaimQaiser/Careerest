import { Card, CardContent, Typography, Box } from '@mui/material';
import RocketLaunchRoundedIcon from '@mui/icons-material/RocketLaunchRounded';
import LocalFireDepartmentRoundedIcon from '@mui/icons-material/LocalFireDepartmentRounded';
import LightbulbRoundedIcon from '@mui/icons-material/LightbulbRounded';
import TrendingUpRoundedIcon from '@mui/icons-material/TrendingUpRounded';
import ExploreRoundedIcon from '@mui/icons-material/ExploreRounded';
import EmojiEventsRoundedIcon from '@mui/icons-material/EmojiEventsRounded';
import StarRoundedIcon from '@mui/icons-material/StarRounded';
import { tokens } from '../../theme/theme.js';

const iconMap = {
  rocket: RocketLaunchRoundedIcon,
  flame: LocalFireDepartmentRoundedIcon,
  bulb: LightbulbRoundedIcon,
  trending: TrendingUpRoundedIcon,
  compass: ExploreRoundedIcon,
  trophy: EmojiEventsRoundedIcon,
};

export default function AchievementCard({ achievement }) {
  const Icon = iconMap[achievement.icon] || StarRoundedIcon;
  const earned = achievement.earned;

  return (
    <Card sx={{ height: '100%', opacity: earned ? 1 : 0.6, borderStyle: earned ? 'solid' : 'dashed' }}>
      <CardContent sx={{ p: 3, textAlign: 'center' }}>
        <Box
          sx={{
            width: 58, height: 58, mx: 'auto', mb: 1.5, borderRadius: '18px',
            display: 'grid', placeItems: 'center',
            bgcolor: earned ? tokens.buttonPrimary : tokens.bgSecondary,
            color: earned ? '#fff' : tokens.buttonPrimary,
          }}
        >
          <Icon />
        </Box>
        <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>{achievement.title}</Typography>
        <Typography variant="caption" color="text.secondary">{achievement.description}</Typography>
        {!earned && (
          <Typography variant="caption" sx={{ display: 'block', mt: 1, fontWeight: 700, color: tokens.buttonPrimary, opacity: 0.7 }}>
            Locked
          </Typography>
        )}
      </CardContent>
    </Card>
  );
}

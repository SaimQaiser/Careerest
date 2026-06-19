import CodeRoundedIcon from '@mui/icons-material/CodeRounded';
import InsightsRoundedIcon from '@mui/icons-material/InsightsRounded';
import ViewKanbanRoundedIcon from '@mui/icons-material/ViewKanbanRounded';
import ShieldRoundedIcon from '@mui/icons-material/ShieldRounded';
import BrushRoundedIcon from '@mui/icons-material/BrushRounded';
import WorkRoundedIcon from '@mui/icons-material/WorkRounded';

const map = {
  'Software Engineer': CodeRoundedIcon,
  'Product Manager': ViewKanbanRoundedIcon,
  'Data Scientist': InsightsRoundedIcon,
  'Cybersecurity Analyst': ShieldRoundedIcon,
  'UX Designer': BrushRoundedIcon,
};

export function careerIcon(title, props = {}) {
  const Icon = map[title] || WorkRoundedIcon;
  return <Icon {...props} />;
}

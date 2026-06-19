import { Card, CardContent, Typography, Box, Button, Stack, Fade, Alert } from '@mui/material';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import RadioButtonUncheckedRoundedIcon from '@mui/icons-material/RadioButtonUncheckedRounded';
import { tokens } from '../../theme/theme.js';

const letters = ['A', 'B', 'C', 'D', 'E'];

export default function ScenarioCard({
  scenario,
  index,
  total,
  result,           // { feedback, xpEarned, optionId } once answered
  selectedOptionId,
  submitting,
  onSelect,
  onNext,
  isLast,
}) {
  const answered = Boolean(result);

  return (
    <Card>
      <CardContent sx={{ p: { xs: 3, md: 4.5 } }}>
        <Typography variant="overline" sx={{ color: tokens.buttonPrimary, fontWeight: 700, letterSpacing: '0.08em' }}>
          Scenario {index + 1} of {total}
        </Typography>

        <Typography variant="h4" sx={{ mt: 1, mb: 1.5 }}>{scenario.title}</Typography>
        <Typography variant="body1" color="text.secondary" sx={{ mb: 3.5 }}>
          {scenario.description}
        </Typography>

        <Stack spacing={1.75}>
          {scenario.options.map((opt, i) => {
            const isChosen = selectedOptionId === opt.id;
            const showAsChosen = answered && isChosen;
            return (
              <Box
                key={opt.id}
                onClick={() => !answered && !submitting && onSelect(opt)}
                role="button"
                tabIndex={answered ? -1 : 0}
                onKeyDown={(e) => {
                  if (!answered && (e.key === 'Enter' || e.key === ' ')) {
                    e.preventDefault();
                    onSelect(opt);
                  }
                }}
                sx={{
                  display: 'flex', alignItems: 'center', gap: 2,
                  p: 2.25, borderRadius: '18px',
                  border: `1.5px solid ${showAsChosen ? tokens.buttonPrimary : tokens.border}`,
                  bgcolor: showAsChosen ? tokens.bgSecondary : tokens.card,
                  cursor: answered ? 'default' : 'pointer',
                  opacity: answered && !isChosen ? 0.55 : 1,
                  transition: 'all .18s ease',
                  outline: 'none',
                  '&:hover': answered ? {} : { borderColor: tokens.accent, bgcolor: tokens.bgPrimary },
                  '&:focus-visible': { borderColor: tokens.buttonPrimary, boxShadow: `0 0 0 3px ${tokens.accent}` },
                }}
              >
                <Box
                  sx={{
                    width: 34, height: 34, flexShrink: 0, borderRadius: '10px',
                    display: 'grid', placeItems: 'center', fontWeight: 700,
                    bgcolor: showAsChosen ? tokens.buttonPrimary : tokens.bgSecondary,
                    color: showAsChosen ? '#fff' : tokens.buttonPrimary,
                  }}
                >
                  {letters[i]}
                </Box>
                <Typography variant="body1" sx={{ flex: 1, fontWeight: 500 }}>
                  {opt.option_text}
                </Typography>
                {showAsChosen ? (
                  <CheckCircleRoundedIcon sx={{ color: tokens.buttonPrimary }} />
                ) : (
                  !answered && <RadioButtonUncheckedRoundedIcon sx={{ color: tokens.border }} />
                )}
              </Box>
            );
          })}
        </Stack>

        {answered && (
          <Fade in={answered}>
            <Box sx={{ mt: 3.5 }}>
              <Alert
                icon={<CheckCircleRoundedIcon />}
                severity="success"
                sx={{
                  borderRadius: '18px',
                  bgcolor: tokens.bgSecondary,
                  color: tokens.text,
                  border: `1px solid ${tokens.accent}`,
                  '& .MuiAlert-icon': { color: tokens.buttonPrimary },
                }}
              >
                <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 0.5 }}>
                  +{result.xpEarned} XP
                </Typography>
                {result.feedback}
              </Alert>

              <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 3 }}>
                <Button
                  variant="contained"
                  endIcon={<ArrowForwardRoundedIcon />}
                  onClick={onNext}
                >
                  {isLast ? 'View results' : 'Next scenario'}
                </Button>
              </Box>
            </Box>
          </Fade>
        )}
      </CardContent>
    </Card>
  );
}

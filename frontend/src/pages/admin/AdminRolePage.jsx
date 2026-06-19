import { useEffect, useState, useCallback } from 'react';
import {
  Container, Box, Typography, Stack, Card, CardContent, Button, Chip, IconButton,
  CircularProgress, Alert, Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, Tooltip, Divider,
} from '@mui/material';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import EditRoundedIcon from '@mui/icons-material/EditRounded';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import AutoAwesomeRoundedIcon from '@mui/icons-material/AutoAwesomeRounded';
import { useParams, useNavigate } from 'react-router-dom';
import {
  adminFetchQuestions, adminCreateQuestion, adminUpdateQuestion, adminDeleteQuestion,
  adminGenerateQuestion, apiError,
} from '../../services/api.js';
import { tokens } from '../../theme/theme.js';

const letters = ['A', 'B', 'C', 'D', 'E'];
const blankOptions = () => [
  { text: '', xp: 20, feedback: '' },
  { text: '', xp: 10, feedback: '' },
  { text: '', xp: 0, feedback: '' },
];

export default function AdminRolePage() {
  const { roleId } = useParams();
  const navigate = useNavigate();

  const [role, setRole] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');

  const [dlg, setDlg] = useState(null);          // { mode, id?, title, description, options[] }
  const [confirm, setConfirm] = useState(null);  // { message, run }
  const [saving, setSaving] = useState(false);
  const [topic, setTopic] = useState('');
  const [generating, setGenerating] = useState(false);

  const load = useCallback(() => {
    setStatus('loading');
    adminFetchQuestions(roleId)
      .then((d) => { setRole(d.role); setQuestions(d.questions); setStatus('ready'); })
      .catch(() => setStatus('error'));
  }, [roleId]);

  useEffect(() => { load(); }, [load]);

  const openCreate = () => { setTopic(''); setError(''); setDlg({ mode: 'create', title: '', description: '', options: blankOptions() }); };
  const openEdit = (q) => setDlg({
    mode: 'edit', id: q.id, title: q.title, description: q.description,
    options: q.options.map((o) => ({ text: o.option_text, xp: o.xp_reward, feedback: o.feedback })),
  });

  const setOpt = (i, field, value) =>
    setDlg((d) => ({ ...d, options: d.options.map((o, idx) => (idx === i ? { ...o, [field]: value } : o)) }));
  const addOpt = () => setDlg((d) => (d.options.length >= 5 ? d : { ...d, options: [...d.options, { text: '', xp: 0, feedback: '' }] }));
  const removeOpt = (i) => setDlg((d) => (d.options.length <= 2 ? d : { ...d, options: d.options.filter((_, idx) => idx !== i) }));

  const handleGenerate = async () => {
    setGenerating(true); setError('');
    try {
      const draft = await adminGenerateQuestion(roleId, { topic });
      // Pad to at least 2 option rows so the form is always editable.
      const options = draft.options?.length >= 2 ? draft.options : blankOptions();
      setDlg((d) => ({ ...d, title: draft.title || '', description: draft.description || '', options }));
    } catch (e) { setError(apiError(e)); } finally { setGenerating(false); }
  };

  const submit = async () => {
    setSaving(true); setError('');
    try {
      const body = {
        title: dlg.title,
        description: dlg.description,
        options: dlg.options.map((o) => ({ text: o.text, xp: Number(o.xp), feedback: o.feedback })),
      };
      if (dlg.mode === 'create') await adminCreateQuestion(roleId, body);
      else await adminUpdateQuestion(dlg.id, body);
      setDlg(null); load();
    } catch (e) { setError(apiError(e)); } finally { setSaving(false); }
  };

  const runConfirm = async () => {
    setSaving(true); setError('');
    try { await confirm.run(); setConfirm(null); load(); }
    catch (e) { setError(apiError(e)); }
    finally { setSaving(false); }
  };

  if (status === 'loading') {
    return <Box sx={{ display: 'grid', placeItems: 'center', py: 14 }}><CircularProgress /></Box>;
  }
  if (status === 'error') {
    return (
      <Container maxWidth="sm" sx={{ py: 10 }}>
        <Alert severity="error" sx={{ borderRadius: '18px', mb: 2 }}>Could not load this role’s questions.</Alert>
        <Button variant="contained" onClick={load}>Try again</Button>
      </Container>
    );
  }

  return (
    <Container maxWidth="md" sx={{ py: { xs: 4, md: 6 } }}>
      <Button startIcon={<ArrowBackRoundedIcon />} variant="text" onClick={() => navigate('/app/admin')}
        sx={{ mb: 2, px: 0, '&:hover': { background: 'none', color: tokens.buttonPrimary } }}>
        Admin Studio
      </Button>

      <Stack direction="row" justifyContent="space-between" alignItems="flex-start" sx={{ mb: 1 }}>
        <Box>
          <Typography variant="h3" sx={{ fontSize: { xs: '1.7rem', md: '2.1rem' } }}>{role.title} — questions</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            {questions.length} in the pool · each play randomly serves 5 (all if fewer).
          </Typography>
        </Box>
        <Button variant="contained" startIcon={<AddRoundedIcon />} sx={{ flexShrink: 0 }} onClick={openCreate}>
          Add question
        </Button>
      </Stack>

      {error && <Alert severity="error" sx={{ borderRadius: '14px', my: 2 }} onClose={() => setError('')}>{error}</Alert>}

      <Stack spacing={2.5} sx={{ mt: 3 }}>
        {questions.length === 0 && (
          <Alert severity="info" sx={{ borderRadius: '16px' }}>No questions yet — add the first one.</Alert>
        )}
        {questions.map((q, qi) => (
          <Card key={q.id}>
            <CardContent sx={{ p: { xs: 2.5, md: 3 } }}>
              <Stack direction="row" alignItems="flex-start" spacing={1}>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography variant="overline" sx={{ color: tokens.buttonPrimary, fontWeight: 700 }}>Question {qi + 1}</Typography>
                  <Typography variant="h6">{q.title}</Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>{q.description}</Typography>
                </Box>
                <Tooltip title="Edit"><IconButton onClick={() => openEdit(q)}><EditRoundedIcon /></IconButton></Tooltip>
                <Tooltip title="Delete"><IconButton onClick={() => setConfirm({ message: `Delete question “${q.title}”?`, run: () => adminDeleteQuestion(q.id) })}><DeleteOutlineRoundedIcon /></IconButton></Tooltip>
              </Stack>

              <Divider sx={{ my: 1.5 }} />

              <Stack spacing={1}>
                {q.options.map((o, i) => (
                  <Stack key={o.id} direction="row" spacing={1.5} alignItems="flex-start">
                    <Box sx={{ width: 26, height: 26, flexShrink: 0, borderRadius: '8px', display: 'grid', placeItems: 'center', fontWeight: 700, fontSize: '0.8rem', bgcolor: tokens.bgSecondary, color: tokens.buttonPrimary }}>{letters[i]}</Box>
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>{o.option_text}</Typography>
                      <Typography variant="caption" color="text.secondary">{o.feedback}</Typography>
                    </Box>
                    <Chip size="small" label={`${o.xp_reward} XP`} sx={{ bgcolor: tokens.bgPrimary }} />
                  </Stack>
                ))}
              </Stack>
            </CardContent>
          </Card>
        ))}
      </Stack>

      {/* Question dialog */}
      <Dialog open={Boolean(dlg)} onClose={() => !saving && setDlg(null)} fullWidth maxWidth="md">
        <DialogTitle>{dlg?.mode === 'create' ? 'New question' : 'Edit question'}</DialogTitle>
        <DialogContent>
          <Stack spacing={2.5} sx={{ mt: 1 }}>
            {dlg?.mode === 'create' && (
              <Box sx={{ p: 2, borderRadius: '14px', bgcolor: tokens.bgSecondary, border: `1px solid ${tokens.accent}` }}>
                <Stack direction="row" spacing={1} alignItems="flex-start">
                  <TextField
                    size="small" fullWidth
                    placeholder="Optional topic — e.g. 'handling an on-call incident'"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleGenerate(); } }}
                    disabled={generating}
                  />
                  <Button
                    variant="contained" startIcon={<AutoAwesomeRoundedIcon />}
                    onClick={handleGenerate} disabled={generating} sx={{ flexShrink: 0 }}
                  >
                    {generating ? 'Generating…' : 'Generate'}
                  </Button>
                </Stack>
                <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
                  Drafts a question with Claude — review and edit it below, then save.
                </Typography>
              </Box>
            )}
            <TextField label="Title" fullWidth value={dlg?.title || ''} onChange={(e) => setDlg((d) => ({ ...d, title: e.target.value }))} />
            <TextField label="Scenario / description" fullWidth multiline minRows={2} value={dlg?.description || ''} onChange={(e) => setDlg((d) => ({ ...d, description: e.target.value }))} />

            <Box>
              <Typography variant="subtitle2" sx={{ mb: 1 }}>Options (2–5) — strong answers should award more XP</Typography>
              <Stack spacing={2}>
                {dlg?.options.map((o, i) => (
                  <Box key={i} sx={{ p: 2, borderRadius: '14px', border: `1px solid ${tokens.border}` }}>
                    <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1.5 }}>
                      <Box sx={{ width: 26, height: 26, borderRadius: '8px', display: 'grid', placeItems: 'center', fontWeight: 700, fontSize: '0.8rem', bgcolor: tokens.bgSecondary, color: tokens.buttonPrimary }}>{letters[i]}</Box>
                      <Box sx={{ flex: 1 }} />
                      <TextField label="XP" type="number" size="small" sx={{ width: 100 }} value={o.xp}
                        onChange={(e) => setOpt(i, 'xp', e.target.value)} />
                      <Tooltip title={dlg.options.length <= 2 ? 'At least 2 options' : 'Remove option'}>
                        <span><IconButton size="small" disabled={dlg.options.length <= 2} onClick={() => removeOpt(i)}><DeleteOutlineRoundedIcon fontSize="small" /></IconButton></span>
                      </Tooltip>
                    </Stack>
                    <Stack spacing={1.25}>
                      <TextField label="Option text" fullWidth size="small" value={o.text} onChange={(e) => setOpt(i, 'text', e.target.value)} />
                      <TextField label="Feedback (shown after answering)" fullWidth size="small" value={o.feedback} onChange={(e) => setOpt(i, 'feedback', e.target.value)} />
                    </Stack>
                  </Box>
                ))}
              </Stack>
              {dlg?.options.length < 5 && (
                <Button size="small" startIcon={<AddRoundedIcon />} sx={{ mt: 1.5 }} onClick={addOpt}>Add option</Button>
              )}
            </Box>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setDlg(null)} disabled={saving}>Cancel</Button>
          <Button variant="contained" onClick={submit} disabled={saving}>{saving ? 'Saving…' : 'Save question'}</Button>
        </DialogActions>
      </Dialog>

      {/* Confirm delete */}
      <Dialog open={Boolean(confirm)} onClose={() => !saving && setConfirm(null)} fullWidth maxWidth="xs">
        <DialogTitle>Confirm delete</DialogTitle>
        <DialogContent><Typography variant="body2">{confirm?.message}</Typography></DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setConfirm(null)} disabled={saving}>Cancel</Button>
          <Button color="error" variant="contained" onClick={runConfirm} disabled={saving}>{saving ? 'Deleting…' : 'Delete'}</Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
}

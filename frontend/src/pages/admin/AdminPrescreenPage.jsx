import { useEffect, useState, useCallback } from 'react';
import {
  Container, Box, Typography, Stack, Card, CardContent, Button, Chip, IconButton,
  CircularProgress, Alert, Divider, Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, MenuItem, Tooltip, Tabs, Tab, Switch, FormControlLabel, Table, TableHead,
  TableRow, TableCell, TableBody,
} from '@mui/material';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import EditRoundedIcon from '@mui/icons-material/EditRounded';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import AutoAwesomeRoundedIcon from '@mui/icons-material/AutoAwesomeRounded';
import UploadFileRoundedIcon from '@mui/icons-material/UploadFileRounded';
import PersonAddAlt1RoundedIcon from '@mui/icons-material/PersonAddAlt1Rounded';
import { useParams, useNavigate } from 'react-router-dom';
import {
  adminPrescreenOverview, adminSavePrescreenConfig, adminPrescreenResults,
  adminPrescreenQuestions, adminPrescreenCreateQuestion, adminPrescreenUpdateQuestion,
  adminPrescreenDeleteQuestion, adminPrescreenImport, adminPrescreenGenerate,
  adminCodingExercises, adminCreateCoding, adminUpdateCoding, adminDeleteCoding,
  adminListCandidates, adminGetAssignments, adminAssignCandidate, adminUnassignCandidate,
  apiError,
} from '../../services/api.js';
import { tokens } from '../../theme/theme.js';

const letters = ['A', 'B', 'C', 'D', 'E'];
const LANGUAGES = ['python', 'javascript', 'typescript', 'java', 'c++', 'c', 'go', 'ruby', 'rust', 'c#', 'php'];

const MCQ_MODULES = ['hr_assessment', 'technical', 'cognitive'];
const MODULE_LABELS = {
  hr_assessment: 'HR Assessment', coding: 'Coding Exercise',
  technical: 'Technical Scenario', cognitive: 'Cognitive Ability',
};
const TABS = [
  { key: 'hr_assessment', label: 'HR Assessment' },
  { key: 'coding', label: 'Coding Exercise' },
  { key: 'technical', label: 'Technical Scenario' },
  { key: 'cognitive', label: 'Cognitive Ability' },
  { key: 'candidates', label: 'Candidates' },
  { key: 'results', label: 'Results' },
];

const blankOptions = () => [
  { text: '', points: 10, feedback: '' },
  { text: '', points: 0, feedback: '' },
];

export default function AdminPrescreenPage() {
  const { postingId } = useParams();
  const navigate = useNavigate();

  const [overview, setOverview] = useState(null);   // { role, modules }
  const [status, setStatus] = useState('loading');
  const [tab, setTab] = useState('hr_assessment');
  const [error, setError] = useState('');

  const load = useCallback(() => {
    setStatus('loading');
    adminPrescreenOverview(postingId)
      .then((d) => { setOverview(d); setStatus('ready'); })
      .catch(() => setStatus('error'));
  }, [postingId]);

  useEffect(() => { load(); }, [load]);

  if (status === 'loading') {
    return <Box sx={{ display: 'grid', placeItems: 'center', py: 14 }}><CircularProgress /></Box>;
  }
  if (status === 'error') {
    return (
      <Container maxWidth="sm" sx={{ py: 10 }}>
        <Alert severity="error" sx={{ borderRadius: '18px', mb: 2 }}>Could not load pre-screening config.</Alert>
        <Button variant="contained" onClick={load}>Try again</Button>
      </Container>
    );
  }

  return (
    <Container maxWidth="md" sx={{ py: { xs: 4, md: 6 } }}>
      <Button startIcon={<ArrowBackRoundedIcon />} variant="text" onClick={() => navigate('/app/admin/postings')}
        sx={{ mb: 2, px: 0, '&:hover': { background: 'none', color: tokens.buttonPrimary } }}>
        Job Postings
      </Button>
      <Typography variant="h3" sx={{ fontSize: { xs: '1.7rem', md: '2.1rem' } }}>{overview.posting.title}</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, mb: 2 }}>
        Configure the pre-screening tests for this posting, then assign candidates in the Candidates tab.
      </Typography>

      {error && <Alert severity="error" sx={{ borderRadius: '14px', mb: 2 }} onClose={() => setError('')}>{error}</Alert>}

      <Tabs value={tab} onChange={(_e, v) => setTab(v)} variant="scrollable" scrollButtons="auto" sx={{ mb: 3, borderBottom: `1px solid ${tokens.border}` }}>
        {TABS.map((t) => (
          <Tab key={t.key} value={t.key} label={
            <Stack direction="row" spacing={1} alignItems="center">
              <span>{t.label}</span>
              {overview.modules[t.key] && <Chip size="small" label={overview.modules[t.key].count} sx={{ height: 18, fontSize: '0.65rem', bgcolor: tokens.bgSecondary }} />}
            </Stack>
          } />
        ))}
      </Tabs>

      {MCQ_MODULES.includes(tab) && (
        <McqModule postingId={postingId} module={tab} info={overview.modules[tab]} onChanged={load} setError={setError} />
      )}
      {tab === 'coding' && (
        <CodingModule postingId={postingId} info={overview.modules.coding} onChanged={load} setError={setError} />
      )}
      {tab === 'candidates' && <CandidatesTab postingId={postingId} modules={overview.modules} setError={setError} />}
      {tab === 'results' && <ResultsTab postingId={postingId} setError={setError} />}
    </Container>
  );
}

// ============================================================
// Shared: per-module configuration row
// ============================================================
function ConfigBar({ postingId, module, config, onSaved, setError, showCounts = true }) {
  const [form, setForm] = useState({
    enabled: config.enabled,
    passScore: config.pass_score,
    questionCount: config.question_count ?? '',
    timeLimitSeconds: config.time_limit_seconds ?? '',
  });
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true); setError('');
    try {
      await adminSavePrescreenConfig(postingId, module, {
        enabled: form.enabled,
        passScore: Number(form.passScore),
        questionCount: form.questionCount === '' ? null : Number(form.questionCount),
        timeLimitSeconds: form.timeLimitSeconds === '' ? null : Number(form.timeLimitSeconds),
      });
      onSaved?.();
    } catch (e) { setError(apiError(e)); } finally { setSaving(false); }
  };

  return (
    <Card sx={{ mb: 3 }}>
      <CardContent sx={{ p: { xs: 2.5, md: 3 } }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ sm: 'center' }}>
          <FormControlLabel
            control={<Switch checked={form.enabled} onChange={(e) => setForm((f) => ({ ...f, enabled: e.target.checked }))} />}
            label="Enabled"
          />
          <TextField label="Pass score (%)" type="number" size="small" sx={{ width: 130 }}
            value={form.passScore} onChange={(e) => setForm((f) => ({ ...f, passScore: e.target.value }))} />
          {showCounts && (
            <TextField label="Questions served" type="number" size="small" sx={{ width: 150 }}
              placeholder="all" value={form.questionCount}
              onChange={(e) => setForm((f) => ({ ...f, questionCount: e.target.value }))}
              helperText="blank = all" />
          )}
          {showCounts && (
            <TextField label="Time limit (s)" type="number" size="small" sx={{ width: 140 }}
              placeholder="none" value={form.timeLimitSeconds}
              onChange={(e) => setForm((f) => ({ ...f, timeLimitSeconds: e.target.value }))}
              helperText="blank = untimed" />
          )}
          <Box sx={{ flex: 1 }} />
          <Button variant="contained" onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save config'}</Button>
        </Stack>
      </CardContent>
    </Card>
  );
}

// ============================================================
// MCQ module (hr_assessment | technical | cognitive)
// ============================================================
function McqModule({ postingId, module, info, onChanged, setError }) {
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dlg, setDlg] = useState(null);          // { mode, id?, title, prompt, options[] }
  const [confirm, setConfirm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [topic, setTopic] = useState('');
  const [generating, setGenerating] = useState(false);
  const [importDlg, setImportDlg] = useState(null); // { format, content, fileName }

  const reload = useCallback(() => {
    setLoading(true);
    adminPrescreenQuestions(postingId, module)
      .then((d) => setQuestions(d.questions))
      .catch((e) => setError(apiError(e)))
      .finally(() => setLoading(false));
  }, [postingId, module, setError]);

  useEffect(() => { reload(); }, [reload]);

  const openCreate = () => { setTopic(''); setDlg({ mode: 'create', title: '', prompt: '', options: blankOptions() }); };
  const openEdit = (q) => setDlg({
    mode: 'edit', id: q.id, title: q.title, prompt: q.prompt,
    options: q.options.map((o) => ({ text: o.option_text, points: o.points, feedback: o.feedback })),
  });

  const setOpt = (i, field, value) =>
    setDlg((d) => ({ ...d, options: d.options.map((o, idx) => (idx === i ? { ...o, [field]: value } : o)) }));
  const addOpt = () => setDlg((d) => (d.options.length >= 5 ? d : { ...d, options: [...d.options, { text: '', points: 0, feedback: '' }] }));
  const removeOpt = (i) => setDlg((d) => (d.options.length <= 2 ? d : { ...d, options: d.options.filter((_, idx) => idx !== i) }));

  const generate = async () => {
    setGenerating(true); setError('');
    try {
      const draft = await adminPrescreenGenerate(postingId, module, { topic });
      const options = draft.options?.length >= 2 ? draft.options : blankOptions();
      setDlg((d) => ({ ...d, title: draft.title || '', prompt: draft.prompt || '', options }));
    } catch (e) { setError(apiError(e)); } finally { setGenerating(false); }
  };

  const submit = async () => {
    setSaving(true); setError('');
    try {
      const body = {
        title: dlg.title, prompt: dlg.prompt,
        options: dlg.options.map((o) => ({ text: o.text, points: Number(o.points), feedback: o.feedback })),
      };
      if (dlg.mode === 'create') await adminPrescreenCreateQuestion(postingId, module, body);
      else await adminPrescreenUpdateQuestion(dlg.id, body);
      setDlg(null); reload(); onChanged?.();
    } catch (e) { setError(apiError(e)); } finally { setSaving(false); }
  };

  const runConfirm = async () => {
    setSaving(true); setError('');
    try { await confirm.run(); setConfirm(null); reload(); onChanged?.(); }
    catch (e) { setError(apiError(e)); } finally { setSaving(false); }
  };

  const onFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const format = file.name.toLowerCase().endsWith('.json') ? 'json' : 'csv';
    const reader = new FileReader();
    reader.onload = () => setImportDlg({ format, content: String(reader.result || ''), fileName: file.name });
    reader.readAsText(file);
    e.target.value = '';
  };

  const runImport = async () => {
    setSaving(true); setError('');
    try {
      await adminPrescreenImport(postingId, module, { format: importDlg.format, content: importDlg.content });
      setImportDlg(null); reload(); onChanged?.();
    } catch (e) { setError(apiError(e)); } finally { setSaving(false); }
  };

  return (
    <>
      <ConfigBar postingId={postingId} module={module} config={info.config} onSaved={onChanged} setError={setError} />

      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
        <Typography variant="subtitle1">{questions.length} questions</Typography>
        <Stack direction="row" spacing={1}>
          <Button variant="outlined" component="label" startIcon={<UploadFileRoundedIcon />}>
            Import
            <input type="file" hidden accept=".csv,.json" onChange={onFile} />
          </Button>
          <Button variant="contained" startIcon={<AddRoundedIcon />} onClick={openCreate}>Add question</Button>
        </Stack>
      </Stack>

      {loading ? (
        <Box sx={{ display: 'grid', placeItems: 'center', py: 6 }}><CircularProgress size={28} /></Box>
      ) : questions.length === 0 ? (
        <Alert severity="info" sx={{ borderRadius: '16px' }}>No questions yet — add one or import a CSV/JSON bank.</Alert>
      ) : (
        <Stack spacing={2}>
          {questions.map((q, qi) => (
            <Card key={q.id}>
              <CardContent sx={{ p: { xs: 2.5, md: 3 } }}>
                <Stack direction="row" alignItems="flex-start" spacing={1}>
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography variant="overline" sx={{ color: tokens.buttonPrimary, fontWeight: 700 }}>Question {qi + 1}</Typography>
                    <Typography variant="h6">{q.title}</Typography>
                    {q.prompt && <Typography variant="body2" color="text.secondary">{q.prompt}</Typography>}
                  </Box>
                  <Tooltip title="Edit"><IconButton onClick={() => openEdit(q)}><EditRoundedIcon /></IconButton></Tooltip>
                  <Tooltip title="Delete"><IconButton onClick={() => setConfirm({ run: () => adminPrescreenDeleteQuestion(q.id) })}><DeleteOutlineRoundedIcon /></IconButton></Tooltip>
                </Stack>
                <Divider sx={{ my: 1.5 }} />
                <Stack spacing={1}>
                  {q.options.map((o, i) => (
                    <Stack key={o.id} direction="row" spacing={1.5} alignItems="flex-start">
                      <Box sx={{ width: 26, height: 26, flexShrink: 0, borderRadius: '8px', display: 'grid', placeItems: 'center', fontWeight: 700, fontSize: '0.8rem', bgcolor: tokens.bgSecondary, color: tokens.buttonPrimary }}>{letters[i]}</Box>
                      <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>{o.option_text}</Typography>
                        {o.feedback && <Typography variant="caption" color="text.secondary">{o.feedback}</Typography>}
                      </Box>
                      <Chip size="small" label={`${o.points} pts`} sx={{ bgcolor: tokens.bgPrimary }} />
                    </Stack>
                  ))}
                </Stack>
              </CardContent>
            </Card>
          ))}
        </Stack>
      )}

      {/* Question dialog */}
      <Dialog open={Boolean(dlg)} onClose={() => !saving && setDlg(null)} fullWidth maxWidth="md">
        <DialogTitle>{dlg?.mode === 'create' ? 'New question' : 'Edit question'}</DialogTitle>
        <DialogContent>
          <Stack spacing={2.5} sx={{ mt: 1 }}>
            {dlg?.mode === 'create' && (
              <Box sx={{ p: 2, borderRadius: '14px', bgcolor: tokens.bgSecondary, border: `1px solid ${tokens.accent}` }}>
                <Stack direction="row" spacing={1}>
                  <TextField size="small" fullWidth placeholder="Optional topic for an AI draft"
                    value={topic} onChange={(e) => setTopic(e.target.value)} disabled={generating}
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); generate(); } }} />
                  <Button variant="contained" startIcon={<AutoAwesomeRoundedIcon />} onClick={generate} disabled={generating} sx={{ flexShrink: 0 }}>
                    {generating ? 'Generating…' : 'Generate'}
                  </Button>
                </Stack>
              </Box>
            )}
            <TextField label="Title / question" fullWidth value={dlg?.title || ''} onChange={(e) => setDlg((d) => ({ ...d, title: e.target.value }))} />
            <TextField label="Prompt / context (optional)" fullWidth multiline minRows={2} value={dlg?.prompt || ''} onChange={(e) => setDlg((d) => ({ ...d, prompt: e.target.value }))} />
            <Box>
              <Typography variant="subtitle2" sx={{ mb: 1 }}>Options (2–5) — the correct answer should award the most points</Typography>
              <Stack spacing={2}>
                {dlg?.options.map((o, i) => (
                  <Box key={i} sx={{ p: 2, borderRadius: '14px', border: `1px solid ${tokens.border}` }}>
                    <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1.5 }}>
                      <Box sx={{ width: 26, height: 26, borderRadius: '8px', display: 'grid', placeItems: 'center', fontWeight: 700, fontSize: '0.8rem', bgcolor: tokens.bgSecondary, color: tokens.buttonPrimary }}>{letters[i]}</Box>
                      <Box sx={{ flex: 1 }} />
                      <TextField label="Points" type="number" size="small" sx={{ width: 100 }} value={o.points} onChange={(e) => setOpt(i, 'points', e.target.value)} />
                      <Tooltip title={dlg.options.length <= 2 ? 'At least 2 options' : 'Remove'}>
                        <span><IconButton size="small" disabled={dlg.options.length <= 2} onClick={() => removeOpt(i)}><DeleteOutlineRoundedIcon fontSize="small" /></IconButton></span>
                      </Tooltip>
                    </Stack>
                    <Stack spacing={1.25}>
                      <TextField label="Option text" fullWidth size="small" value={o.text} onChange={(e) => setOpt(i, 'text', e.target.value)} />
                      <TextField label="Feedback (optional)" fullWidth size="small" value={o.feedback} onChange={(e) => setOpt(i, 'feedback', e.target.value)} />
                    </Stack>
                  </Box>
                ))}
              </Stack>
              {dlg?.options.length < 5 && <Button size="small" startIcon={<AddRoundedIcon />} sx={{ mt: 1.5 }} onClick={addOpt}>Add option</Button>}
            </Box>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setDlg(null)} disabled={saving}>Cancel</Button>
          <Button variant="contained" onClick={submit} disabled={saving}>{saving ? 'Saving…' : 'Save question'}</Button>
        </DialogActions>
      </Dialog>

      {/* Import preview dialog */}
      <Dialog open={Boolean(importDlg)} onClose={() => !saving && setImportDlg(null)} fullWidth maxWidth="sm">
        <DialogTitle>Import questions</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
            {importDlg?.fileName} · parsed as {importDlg?.format?.toUpperCase()}.
          </Typography>
          <Alert severity="info" sx={{ borderRadius: '12px' }}>
            CSV columns: <b>title, prompt, option_text, points, feedback</b> (one row per option, grouped by title).
            JSON: an array of <b>{'{ title, prompt, options:[{ text, points, feedback }] }'}</b>.
          </Alert>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setImportDlg(null)} disabled={saving}>Cancel</Button>
          <Button variant="contained" onClick={runImport} disabled={saving}>{saving ? 'Importing…' : 'Import'}</Button>
        </DialogActions>
      </Dialog>

      {/* Confirm delete */}
      <Dialog open={Boolean(confirm)} onClose={() => !saving && setConfirm(null)} fullWidth maxWidth="xs">
        <DialogTitle>Delete question?</DialogTitle>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setConfirm(null)} disabled={saving}>Cancel</Button>
          <Button color="error" variant="contained" onClick={runConfirm} disabled={saving}>{saving ? 'Deleting…' : 'Delete'}</Button>
        </DialogActions>
      </Dialog>
    </>
  );
}

// ============================================================
// Coding module
// ============================================================
function CodingModule({ postingId, info, onChanged, setError }) {
  const [exercises, setExercises] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dlg, setDlg] = useState(null);          // { mode, id?, title, prompt, language, starterCode, tests[] }
  const [confirm, setConfirm] = useState(null);
  const [saving, setSaving] = useState(false);

  const reload = useCallback(() => {
    setLoading(true);
    adminCodingExercises(postingId)
      .then((d) => setExercises(d.exercises))
      .catch((e) => setError(apiError(e)))
      .finally(() => setLoading(false));
  }, [postingId, setError]);

  useEffect(() => { reload(); }, [reload]);

  const openCreate = () => setDlg({ mode: 'create', title: '', prompt: '', language: 'python', starterCode: '', tests: [{ input: '', expectedOutput: '' }] });
  const openEdit = (ex) => setDlg({
    mode: 'edit', id: ex.id, title: ex.title, prompt: ex.prompt, language: ex.language,
    starterCode: ex.starter_code, tests: ex.tests?.length ? ex.tests : [{ input: '', expectedOutput: '' }],
  });

  const setTest = (i, field, value) =>
    setDlg((d) => ({ ...d, tests: d.tests.map((t, idx) => (idx === i ? { ...t, [field]: value } : t)) }));
  const addTest = () => setDlg((d) => ({ ...d, tests: [...d.tests, { input: '', expectedOutput: '' }] }));
  const removeTest = (i) => setDlg((d) => (d.tests.length <= 1 ? d : { ...d, tests: d.tests.filter((_, idx) => idx !== i) }));

  const submit = async () => {
    setSaving(true); setError('');
    try {
      const body = { title: dlg.title, prompt: dlg.prompt, language: dlg.language, starterCode: dlg.starterCode, tests: dlg.tests };
      if (dlg.mode === 'create') await adminCreateCoding(postingId, body);
      else await adminUpdateCoding(dlg.id, body);
      setDlg(null); reload(); onChanged?.();
    } catch (e) { setError(apiError(e)); } finally { setSaving(false); }
  };

  const runConfirm = async () => {
    setSaving(true); setError('');
    try { await confirm.run(); setConfirm(null); reload(); onChanged?.(); }
    catch (e) { setError(apiError(e)); } finally { setSaving(false); }
  };

  return (
    <>
      <ConfigBar postingId={postingId} module="coding" config={info.config} onSaved={onChanged} setError={setError} showCounts={false} />

      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
        <Typography variant="subtitle1">{exercises.length} exercises</Typography>
        <Button variant="contained" startIcon={<AddRoundedIcon />} onClick={openCreate}>Add exercise</Button>
      </Stack>

      {loading ? (
        <Box sx={{ display: 'grid', placeItems: 'center', py: 6 }}><CircularProgress size={28} /></Box>
      ) : exercises.length === 0 ? (
        <Alert severity="info" sx={{ borderRadius: '16px' }}>No coding exercises yet.</Alert>
      ) : (
        <Stack spacing={2}>
          {exercises.map((ex) => (
            <Card key={ex.id}>
              <CardContent sx={{ p: { xs: 2.5, md: 3 } }}>
                <Stack direction="row" alignItems="center" spacing={1}>
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <Typography variant="h6" noWrap>{ex.title}</Typography>
                      <Chip size="small" label={ex.language} sx={{ bgcolor: tokens.bgSecondary, color: tokens.buttonPrimary }} />
                      <Chip size="small" label={`${ex.tests?.length || 0} tests`} sx={{ bgcolor: tokens.bgPrimary }} />
                    </Stack>
                    {ex.prompt && <Typography variant="body2" color="text.secondary" noWrap>{ex.prompt}</Typography>}
                  </Box>
                  <Tooltip title="Edit"><IconButton onClick={() => openEdit(ex)}><EditRoundedIcon /></IconButton></Tooltip>
                  <Tooltip title="Delete"><IconButton onClick={() => setConfirm({ run: () => adminDeleteCoding(ex.id) })}><DeleteOutlineRoundedIcon /></IconButton></Tooltip>
                </Stack>
              </CardContent>
            </Card>
          ))}
        </Stack>
      )}

      {/* Exercise dialog */}
      <Dialog open={Boolean(dlg)} onClose={() => !saving && setDlg(null)} fullWidth maxWidth="md">
        <DialogTitle>{dlg?.mode === 'create' ? 'New exercise' : 'Edit exercise'}</DialogTitle>
        <DialogContent>
          <Stack spacing={2.5} sx={{ mt: 1 }}>
            <TextField label="Title" fullWidth value={dlg?.title || ''} onChange={(e) => setDlg((d) => ({ ...d, title: e.target.value }))} />
            <TextField label="Problem statement" fullWidth multiline minRows={3} value={dlg?.prompt || ''} onChange={(e) => setDlg((d) => ({ ...d, prompt: e.target.value }))} />
            <TextField label="Language" select fullWidth value={dlg?.language || 'python'} onChange={(e) => setDlg((d) => ({ ...d, language: e.target.value }))}>
              {LANGUAGES.map((l) => <MenuItem key={l} value={l}>{l}</MenuItem>)}
            </TextField>
            <TextField label="Starter code (optional)" fullWidth multiline minRows={3}
              value={dlg?.starterCode || ''} onChange={(e) => setDlg((d) => ({ ...d, starterCode: e.target.value }))}
              InputProps={{ sx: { fontFamily: 'monospace', fontSize: '0.85rem' } }} />
            <Box>
              <Typography variant="subtitle2" sx={{ mb: 1 }}>Hidden tests — stdin in, expected stdout out (trimmed compare)</Typography>
              <Stack spacing={2}>
                {dlg?.tests.map((t, i) => (
                  <Box key={i} sx={{ p: 2, borderRadius: '14px', border: `1px solid ${tokens.border}` }}>
                    <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1 }}>
                      <Chip size="small" label={`Test ${i + 1}`} sx={{ bgcolor: tokens.bgSecondary }} />
                      <Box sx={{ flex: 1 }} />
                      <Tooltip title={dlg.tests.length <= 1 ? 'At least 1 test' : 'Remove'}>
                        <span><IconButton size="small" disabled={dlg.tests.length <= 1} onClick={() => removeTest(i)}><DeleteOutlineRoundedIcon fontSize="small" /></IconButton></span>
                      </Tooltip>
                    </Stack>
                    <Stack spacing={1.25}>
                      <TextField label="Input (stdin)" fullWidth size="small" multiline value={t.input}
                        onChange={(e) => setTest(i, 'input', e.target.value)} InputProps={{ sx: { fontFamily: 'monospace', fontSize: '0.82rem' } }} />
                      <TextField label="Expected output (stdout)" fullWidth size="small" multiline value={t.expectedOutput}
                        onChange={(e) => setTest(i, 'expectedOutput', e.target.value)} InputProps={{ sx: { fontFamily: 'monospace', fontSize: '0.82rem' } }} />
                    </Stack>
                  </Box>
                ))}
              </Stack>
              <Button size="small" startIcon={<AddRoundedIcon />} sx={{ mt: 1.5 }} onClick={addTest}>Add test</Button>
            </Box>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setDlg(null)} disabled={saving}>Cancel</Button>
          <Button variant="contained" onClick={submit} disabled={saving}>{saving ? 'Saving…' : 'Save exercise'}</Button>
        </DialogActions>
      </Dialog>

      {/* Confirm delete */}
      <Dialog open={Boolean(confirm)} onClose={() => !saving && setConfirm(null)} fullWidth maxWidth="xs">
        <DialogTitle>Delete exercise?</DialogTitle>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setConfirm(null)} disabled={saving}>Cancel</Button>
          <Button color="error" variant="contained" onClick={runConfirm} disabled={saving}>{saving ? 'Deleting…' : 'Delete'}</Button>
        </DialogActions>
      </Dialog>
    </>
  );
}

// ============================================================
// Results — candidates × module scores
// ============================================================
const RESULT_COLS = [
  { key: 'hr_assessment', label: 'HR' },
  { key: 'coding', label: 'Coding' },
  { key: 'technical', label: 'Technical' },
  { key: 'cognitive', label: 'Cognitive' },
];

function ResultsTab({ postingId, setError }) {
  const [candidates, setCandidates] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    adminPrescreenResults(postingId)
      .then((d) => setCandidates(d.candidates))
      .catch((e) => setError(apiError(e)))
      .finally(() => setLoading(false));
  }, [postingId, setError]);

  if (loading) return <Box sx={{ display: 'grid', placeItems: 'center', py: 6 }}><CircularProgress size={28} /></Box>;
  if (candidates.length === 0) {
    return <Alert severity="info" sx={{ borderRadius: '16px' }}>No candidates have taken this posting’s pre-screening yet.</Alert>;
  }

  const cell = (m) => {
    if (!m) return <Typography variant="body2" color="text.secondary">—</Typography>;
    return (
      <Chip size="small" label={`${m.score}%`}
        color={m.passed ? 'success' : 'default'}
        sx={{ fontWeight: 700, bgcolor: m.passed ? undefined : tokens.bgPrimary }} />
    );
  };

  return (
    <Card>
      <CardContent sx={{ p: { xs: 1, md: 2 }, overflowX: 'auto' }}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell sx={{ fontWeight: 700 }}>Candidate</TableCell>
              {RESULT_COLS.map((c) => <TableCell key={c.key} align="center" sx={{ fontWeight: 700 }}>{c.label}</TableCell>)}
              <TableCell align="center" sx={{ fontWeight: 700 }}>Overall</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {candidates.map((c) => (
              <TableRow key={c.userId}>
                <TableCell>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>{c.name}</Typography>
                  <Typography variant="caption" color="text.secondary">{c.email}</Typography>
                </TableCell>
                {RESULT_COLS.map((col) => <TableCell key={col.key} align="center">{cell(c.modules[col.key])}</TableCell>)}
                <TableCell align="center"><Chip size="small" label={`${c.overall}%`} sx={{ fontWeight: 700, bgcolor: tokens.bgSecondary, color: tokens.buttonPrimary }} /></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

// ============================================================
// Candidates — assign users to specific tests for this posting
// ============================================================
const ALL_MODULES = ['hr_assessment', 'coding', 'technical', 'cognitive'];

function CandidatesTab({ postingId, modules, setError }) {
  const [assignments, setAssignments] = useState([]);
  const [candidates, setCandidates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dlg, setDlg] = useState(null);     // { userId, modules: Set }
  const [saving, setSaving] = useState(false);

  // Only modules the company actually enabled can be assigned.
  const enabledModules = ALL_MODULES.filter((m) => modules[m]?.config?.enabled);

  const reload = useCallback(() => {
    setLoading(true);
    Promise.all([adminGetAssignments(postingId), adminListCandidates()])
      .then(([a, c]) => { setAssignments(a.assignments); setCandidates(c.candidates); })
      .catch((e) => setError(apiError(e)))
      .finally(() => setLoading(false));
  }, [postingId, setError]);

  useEffect(() => { reload(); }, [reload]);

  const openAssign = (existing) => {
    setError('');
    if (existing) {
      setDlg({ userId: existing.user_id, modules: new Set(existing.modules?.length ? existing.modules : enabledModules), editing: true });
    } else {
      setDlg({ userId: '', modules: new Set(enabledModules), editing: false });
    }
  };

  const toggleModule = (m) => setDlg((d) => {
    const next = new Set(d.modules);
    if (next.has(m)) next.delete(m); else next.add(m);
    return { ...d, modules: next };
  });

  const save = async () => {
    setSaving(true); setError('');
    try {
      await adminAssignCandidate(postingId, { userId: Number(dlg.userId), modules: [...dlg.modules] });
      setDlg(null); reload();
    } catch (e) { setError(apiError(e)); } finally { setSaving(false); }
  };

  const unassign = async (userId) => {
    setError('');
    try { await adminUnassignCandidate(postingId, userId); reload(); }
    catch (e) { setError(apiError(e)); }
  };

  if (loading) return <Box sx={{ display: 'grid', placeItems: 'center', py: 6 }}><CircularProgress size={28} /></Box>;

  const assignedIds = new Set(assignments.map((a) => a.user_id));
  const available = candidates.filter((c) => !assignedIds.has(c.id) || c.id === dlg?.userId);

  return (
    <>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
        <Typography variant="subtitle1">{assignments.length} candidate{assignments.length === 1 ? '' : 's'} assigned</Typography>
        <Button variant="contained" startIcon={<PersonAddAlt1RoundedIcon />} onClick={() => openAssign(null)}
          disabled={enabledModules.length === 0}>
          Assign candidate
        </Button>
      </Stack>

      {enabledModules.length === 0 && (
        <Alert severity="info" sx={{ borderRadius: '16px', mb: 2 }}>Enable at least one module first, then assign candidates to it.</Alert>
      )}

      {assignments.length === 0 ? (
        <Alert severity="info" sx={{ borderRadius: '16px' }}>No candidates assigned yet.</Alert>
      ) : (
        <Stack spacing={1.5}>
          {assignments.map((a) => (
            <Card key={a.id}>
              <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
                <Stack direction="row" alignItems="center" spacing={1.5}>
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography sx={{ fontWeight: 600 }} noWrap>{a.name}</Typography>
                    <Typography variant="caption" color="text.secondary">{a.email}</Typography>
                    <Stack direction="row" spacing={0.75} sx={{ mt: 0.75, flexWrap: 'wrap', gap: 0.75 }}>
                      {(a.modules?.length ? a.modules : enabledModules).map((m) => (
                        <Chip key={m} size="small" label={MODULE_LABELS[m] || m} sx={{ bgcolor: tokens.bgSecondary, color: tokens.buttonPrimary }} />
                      ))}
                    </Stack>
                  </Box>
                  <Tooltip title="Edit tests"><IconButton onClick={() => openAssign(a)}><EditRoundedIcon /></IconButton></Tooltip>
                  <Tooltip title="Remove"><IconButton onClick={() => unassign(a.user_id)}><DeleteOutlineRoundedIcon /></IconButton></Tooltip>
                </Stack>
              </CardContent>
            </Card>
          ))}
        </Stack>
      )}

      <Dialog open={Boolean(dlg)} onClose={() => !saving && setDlg(null)} fullWidth maxWidth="sm">
        <DialogTitle>{dlg?.editing ? 'Edit assigned tests' : 'Assign candidate'}</DialogTitle>
        <DialogContent>
          <Stack spacing={2.5} sx={{ mt: 1 }}>
            <TextField label="Candidate" select fullWidth value={dlg?.userId || ''} disabled={dlg?.editing}
              onChange={(e) => setDlg((d) => ({ ...d, userId: e.target.value }))}>
              {available.length === 0 && <MenuItem value="" disabled>No candidates available</MenuItem>}
              {available.map((c) => <MenuItem key={c.id} value={c.id}>{c.name} — {c.email}</MenuItem>)}
            </TextField>
            <Box>
              <Typography variant="subtitle2" sx={{ mb: 1 }}>Which tests must this candidate take?</Typography>
              <Stack spacing={0.5}>
                {enabledModules.map((m) => (
                  <FormControlLabel
                    key={m}
                    control={<Switch checked={dlg?.modules.has(m) || false} onChange={() => toggleModule(m)} />}
                    label={MODULE_LABELS[m]}
                  />
                ))}
              </Stack>
            </Box>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setDlg(null)} disabled={saving}>Cancel</Button>
          <Button variant="contained" onClick={save} disabled={saving || !dlg?.userId || dlg?.modules.size === 0}>
            {saving ? 'Saving…' : 'Save'}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}

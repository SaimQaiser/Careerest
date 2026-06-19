import { useEffect, useState, useCallback } from 'react';
import {
  Container, Box, Typography, Stack, Card, CardContent, Button, Chip, IconButton,
  CircularProgress, Alert, Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, MenuItem, Tooltip,
} from '@mui/material';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import EditRoundedIcon from '@mui/icons-material/EditRounded';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import WorkRoundedIcon from '@mui/icons-material/WorkRounded';
import TuneRoundedIcon from '@mui/icons-material/TuneRounded';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import { useNavigate } from 'react-router-dom';
import {
  adminListPostings, adminCreatePosting, adminUpdatePosting, adminDeletePosting, apiError,
} from '../../services/api.js';
import { tokens } from '../../theme/theme.js';

const EMPLOYMENT_TYPES = ['Full-time', 'Part-time', 'Contract', 'Internship'];
const STATUSES = ['open', 'closed'];

const blankPosting = () => ({
  mode: 'create', title: '', department: '', location: '',
  employmentType: 'Full-time', description: '', status: 'open',
});

export default function JobPostingsPage() {
  const navigate = useNavigate();
  const [postings, setPostings] = useState([]);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [dlg, setDlg] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    setStatus('loading');
    adminListPostings()
      .then((d) => { setPostings(d.postings); setStatus('ready'); })
      .catch(() => setStatus('error'));
  }, []);

  useEffect(() => { load(); }, [load]);

  const submit = async () => {
    setSaving(true); setError('');
    try {
      const body = {
        title: dlg.title, department: dlg.department, location: dlg.location,
        employmentType: dlg.employmentType, description: dlg.description, status: dlg.status,
      };
      if (dlg.mode === 'create') await adminCreatePosting(body);
      else await adminUpdatePosting(dlg.id, body);
      setDlg(null); load();
    } catch (e) { setError(apiError(e)); } finally { setSaving(false); }
  };

  const runConfirm = async () => {
    setSaving(true); setError('');
    try { await confirm.run(); setConfirm(null); load(); }
    catch (e) { setError(apiError(e)); } finally { setSaving(false); }
  };

  if (status === 'loading') {
    return <Box sx={{ display: 'grid', placeItems: 'center', py: 14 }}><CircularProgress /></Box>;
  }
  if (status === 'error') {
    return (
      <Container maxWidth="sm" sx={{ py: 10 }}>
        <Alert severity="error" sx={{ borderRadius: '18px', mb: 2 }}>Could not load job postings.</Alert>
        <Button variant="contained" onClick={load}>Try again</Button>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 4, md: 6 } }}>
      <Stack direction="row" justifyContent="space-between" alignItems="flex-start" sx={{ mb: 1 }}>
        <Box>
          <Typography variant="h2" sx={{ fontSize: { xs: '1.9rem', md: '2.4rem' }, mb: 1 }}>Job Postings</Typography>
          <Typography variant="h6" sx={{ fontWeight: 400, color: 'text.secondary', maxWidth: 640 }}>
            Create the company’s job postings, configure their pre-screening tests, and assign candidates.
          </Typography>
        </Box>
        <Button variant="contained" startIcon={<AddRoundedIcon />} sx={{ flexShrink: 0, mt: 1 }}
          onClick={() => { setError(''); setDlg(blankPosting()); }}>
          New posting
        </Button>
      </Stack>

      {error && <Alert severity="error" sx={{ borderRadius: '14px', my: 2 }} onClose={() => setError('')}>{error}</Alert>}

      <Stack spacing={2.5} sx={{ mt: 3 }}>
        {postings.length === 0 && (
          <Alert severity="info" sx={{ borderRadius: '16px' }}>No job postings yet — create your first one.</Alert>
        )}
        {postings.map((p) => (
          <Card key={p.id}>
            <CardContent sx={{ p: { xs: 2.5, md: 3.5 } }}>
              <Stack direction="row" alignItems="center" spacing={2}>
                <Box sx={{ width: 46, height: 46, borderRadius: '14px', bgcolor: tokens.bgSecondary, color: tokens.buttonPrimary, display: 'grid', placeItems: 'center' }}>
                  <WorkRoundedIcon />
                </Box>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Stack direction="row" alignItems="center" spacing={1}>
                    <Typography variant="h5" noWrap>{p.title}</Typography>
                    <Chip size="small" label={p.status} color={p.status === 'open' ? 'success' : 'default'} sx={{ fontWeight: 700 }} />
                  </Stack>
                  <Typography variant="body2" color="text.secondary" noWrap>
                    {[p.department, p.location, p.employment_type].filter(Boolean).join(' · ')}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {p.enabled_modules} test{p.enabled_modules === 1 ? '' : 's'} enabled · {p.assigned_count} candidate{p.assigned_count === 1 ? '' : 's'} assigned
                  </Typography>
                </Box>
                <Button variant="contained" startIcon={<TuneRoundedIcon />} endIcon={<ArrowForwardRoundedIcon />}
                  onClick={() => navigate(`/app/admin/postings/${p.id}`)}>
                  Configure
                </Button>
                <Tooltip title="Edit posting"><IconButton onClick={() => setDlg({ mode: 'edit', id: p.id, title: p.title, department: p.department, location: p.location, employmentType: p.employment_type, description: p.description, status: p.status })}><EditRoundedIcon /></IconButton></Tooltip>
                <Tooltip title="Delete posting"><IconButton onClick={() => setConfirm({ message: `Delete “${p.title}” and all its pre-screening config, questions and results?`, run: () => adminDeletePosting(p.id) })}><DeleteOutlineRoundedIcon /></IconButton></Tooltip>
              </Stack>
            </CardContent>
          </Card>
        ))}
      </Stack>

      {/* Posting dialog */}
      <Dialog open={Boolean(dlg)} onClose={() => !saving && setDlg(null)} fullWidth maxWidth="sm">
        <DialogTitle>{dlg?.mode === 'create' ? 'New job posting' : 'Edit job posting'}</DialogTitle>
        <DialogContent>
          <Stack spacing={2.5} sx={{ mt: 1 }}>
            <TextField label="Title" fullWidth value={dlg?.title || ''} onChange={(e) => setDlg((d) => ({ ...d, title: e.target.value }))} />
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField label="Department / role area" fullWidth value={dlg?.department || ''} onChange={(e) => setDlg((d) => ({ ...d, department: e.target.value }))} />
              <TextField label="Location" fullWidth value={dlg?.location || ''} onChange={(e) => setDlg((d) => ({ ...d, location: e.target.value }))} />
            </Stack>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField label="Employment type" select fullWidth value={dlg?.employmentType || 'Full-time'} onChange={(e) => setDlg((d) => ({ ...d, employmentType: e.target.value }))}>
                {EMPLOYMENT_TYPES.map((t) => <MenuItem key={t} value={t}>{t}</MenuItem>)}
              </TextField>
              <TextField label="Status" select fullWidth value={dlg?.status || 'open'} onChange={(e) => setDlg((d) => ({ ...d, status: e.target.value }))}>
                {STATUSES.map((s) => <MenuItem key={s} value={s}>{s}</MenuItem>)}
              </TextField>
            </Stack>
            <TextField label="Description" fullWidth multiline minRows={3} value={dlg?.description || ''} onChange={(e) => setDlg((d) => ({ ...d, description: e.target.value }))} />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setDlg(null)} disabled={saving}>Cancel</Button>
          <Button variant="contained" onClick={submit} disabled={saving}>{saving ? 'Saving…' : 'Save posting'}</Button>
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

import { useEffect, useState, useCallback } from 'react';
import {
  Container, Box, Typography, Stack, Card, CardContent, Button, Chip, IconButton,
  CircularProgress, Alert, Divider, Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, MenuItem, Tooltip,
} from '@mui/material';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import EditRoundedIcon from '@mui/icons-material/EditRounded';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import QuizRoundedIcon from '@mui/icons-material/QuizRounded';
import { useNavigate } from 'react-router-dom';
import {
  adminOverview,
  adminCreateCareer, adminUpdateCareer, adminDeleteCareer,
  adminCreateRole, adminUpdateRole, adminDeleteRole,
} from '../../services/api.js';
import { apiError } from '../../services/api.js';
import { careerIcon } from '../../services/careerIcons.jsx';
import { tokens } from '../../theme/theme.js';

const DIFFICULTIES = ['Beginner', 'Intermediate', 'Advanced'];

export default function AdminPage() {
  const navigate = useNavigate();
  const [careers, setCareers] = useState([]);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');

  const [careerDlg, setCareerDlg] = useState(null); // { mode, id?, title, description, difficulty }
  const [roleDlg, setRoleDlg] = useState(null);      // { mode, careerId, id?, title, blurb, passScore }
  const [confirm, setConfirm] = useState(null);      // { message, run }
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    setStatus('loading');
    adminOverview()
      .then((d) => { setCareers(d.careers); setStatus('ready'); })
      .catch(() => setStatus('error'));
  }, []);

  useEffect(() => { load(); }, [load]);

  const submitCareer = async () => {
    setSaving(true); setError('');
    try {
      const body = { title: careerDlg.title, description: careerDlg.description, difficulty: careerDlg.difficulty };
      if (careerDlg.mode === 'create') await adminCreateCareer(body);
      else await adminUpdateCareer(careerDlg.id, body);
      setCareerDlg(null); load();
    } catch (e) { setError(apiError(e)); } finally { setSaving(false); }
  };

  const submitRole = async () => {
    setSaving(true); setError('');
    try {
      const body = { title: roleDlg.title, blurb: roleDlg.blurb, passScore: Number(roleDlg.passScore) };
      if (roleDlg.mode === 'create') await adminCreateRole(roleDlg.careerId, body);
      else await adminUpdateRole(roleDlg.id, body);
      setRoleDlg(null); load();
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
        <Alert severity="error" sx={{ borderRadius: '18px', mb: 2 }}>Could not load the admin console.</Alert>
        <Button variant="contained" onClick={load}>Try again</Button>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 4, md: 6 } }}>
      <Stack direction="row" justifyContent="space-between" alignItems="flex-start" sx={{ mb: 1 }}>
        <Box>
          <Typography variant="h2" sx={{ fontSize: { xs: '1.9rem', md: '2.4rem' }, mb: 1 }}>Admin Studio</Typography>
          <Typography variant="h6" sx={{ fontWeight: 400, color: 'text.secondary', maxWidth: 620 }}>
            Author careers, roles, and an unlimited pool of questions. Each play randomly serves 5 questions from a role’s pool.
          </Typography>
        </Box>
        <Button variant="contained" startIcon={<AddRoundedIcon />} sx={{ flexShrink: 0, mt: 1 }}
          onClick={() => setCareerDlg({ mode: 'create', title: '', description: '', difficulty: 'Beginner' })}>
          New career
        </Button>
      </Stack>

      {error && <Alert severity="error" sx={{ borderRadius: '14px', my: 2 }} onClose={() => setError('')}>{error}</Alert>}

      <Stack spacing={3} sx={{ mt: 3 }}>
        {careers.length === 0 && (
          <Alert severity="info" sx={{ borderRadius: '16px' }}>No careers yet — create your first one.</Alert>
        )}
        {careers.map((c) => (
          <Card key={c.id}>
            <CardContent sx={{ p: { xs: 2.5, md: 3.5 } }}>
              <Stack direction="row" alignItems="center" spacing={2}>
                <Box sx={{ width: 46, height: 46, borderRadius: '14px', bgcolor: tokens.bgSecondary, color: tokens.buttonPrimary, display: 'grid', placeItems: 'center' }}>
                  {careerIcon(c.title)}
                </Box>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Stack direction="row" alignItems="center" spacing={1}>
                    <Typography variant="h5" noWrap>{c.title}</Typography>
                    <Chip size="small" label={c.difficulty} sx={{ bgcolor: tokens.accent, color: tokens.text }} />
                  </Stack>
                  <Typography variant="body2" color="text.secondary" noWrap>{c.description}</Typography>
                </Box>
                <Tooltip title="Edit career"><IconButton onClick={() => setCareerDlg({ mode: 'edit', id: c.id, title: c.title, description: c.description, difficulty: c.difficulty })}><EditRoundedIcon /></IconButton></Tooltip>
                <Tooltip title="Delete career"><IconButton onClick={() => setConfirm({ message: `Delete “${c.title}” and all its roles, questions and player progress? This cannot be undone.`, run: () => adminDeleteCareer(c.id) })}><DeleteOutlineRoundedIcon /></IconButton></Tooltip>
              </Stack>

              <Divider sx={{ my: 2 }} />

              <Stack spacing={1.25}>
                {c.roles.length === 0 && (
                  <Typography variant="body2" color="text.secondary">No roles yet.</Typography>
                )}
                {c.roles.map((r) => (
                  <Stack key={r.id} direction="row" alignItems="center" spacing={1.5}
                    sx={{ p: 1.5, borderRadius: '14px', border: `1px solid ${tokens.border}`, bgcolor: tokens.bgPrimary }}>
                    <Chip size="small" label={`#${r.position + 1}`} sx={{ bgcolor: tokens.bgSecondary, color: tokens.buttonPrimary, fontWeight: 700 }} />
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Typography sx={{ fontWeight: 600 }} noWrap>{r.title}</Typography>
                      <Typography variant="caption" color="text.secondary">
                        {r.question_count} questions · pass {r.pass_score}%
                      </Typography>
                    </Box>
                    <Button size="small" variant="outlined" startIcon={<QuizRoundedIcon />}
                      onClick={() => navigate(`/app/admin/roles/${r.id}`)}>
                      Questions
                    </Button>
                    <Tooltip title="Edit role"><IconButton size="small" onClick={() => setRoleDlg({ mode: 'edit', id: r.id, careerId: c.id, title: r.title, blurb: r.blurb, passScore: r.pass_score })}><EditRoundedIcon fontSize="small" /></IconButton></Tooltip>
                    <Tooltip title="Delete role"><IconButton size="small" onClick={() => setConfirm({ message: `Delete role “${r.title}” and its questions? This cannot be undone.`, run: () => adminDeleteRole(r.id) })}><DeleteOutlineRoundedIcon fontSize="small" /></IconButton></Tooltip>
                  </Stack>
                ))}
              </Stack>

              <Button size="small" startIcon={<AddRoundedIcon />} sx={{ mt: 1.5 }}
                onClick={() => setRoleDlg({ mode: 'create', careerId: c.id, title: '', blurb: '', passScore: 80 })}>
                Add role
              </Button>
            </CardContent>
          </Card>
        ))}
      </Stack>

      {/* Career dialog */}
      <Dialog open={Boolean(careerDlg)} onClose={() => !saving && setCareerDlg(null)} fullWidth maxWidth="sm">
        <DialogTitle>{careerDlg?.mode === 'create' ? 'New career' : 'Edit career'}</DialogTitle>
        <DialogContent>
          <Stack spacing={2.5} sx={{ mt: 1 }}>
            <TextField label="Title" fullWidth value={careerDlg?.title || ''} onChange={(e) => setCareerDlg((d) => ({ ...d, title: e.target.value }))} />
            <TextField label="Description" fullWidth multiline minRows={2} value={careerDlg?.description || ''} onChange={(e) => setCareerDlg((d) => ({ ...d, description: e.target.value }))} />
            <TextField label="Difficulty" select fullWidth value={careerDlg?.difficulty || 'Beginner'} onChange={(e) => setCareerDlg((d) => ({ ...d, difficulty: e.target.value }))}>
              {DIFFICULTIES.map((x) => <MenuItem key={x} value={x}>{x}</MenuItem>)}
            </TextField>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setCareerDlg(null)} disabled={saving}>Cancel</Button>
          <Button variant="contained" onClick={submitCareer} disabled={saving}>{saving ? 'Saving…' : 'Save'}</Button>
        </DialogActions>
      </Dialog>

      {/* Role dialog */}
      <Dialog open={Boolean(roleDlg)} onClose={() => !saving && setRoleDlg(null)} fullWidth maxWidth="sm">
        <DialogTitle>{roleDlg?.mode === 'create' ? 'New role' : 'Edit role'}</DialogTitle>
        <DialogContent>
          <Stack spacing={2.5} sx={{ mt: 1 }}>
            <TextField label="Title (e.g. Intern, Senior)" fullWidth value={roleDlg?.title || ''} onChange={(e) => setRoleDlg((d) => ({ ...d, title: e.target.value }))} />
            <TextField label="Blurb" fullWidth multiline minRows={2} value={roleDlg?.blurb || ''} onChange={(e) => setRoleDlg((d) => ({ ...d, blurb: e.target.value }))} />
            <TextField label="Pass score (%)" type="number" fullWidth value={roleDlg?.passScore ?? 80}
              onChange={(e) => setRoleDlg((d) => ({ ...d, passScore: e.target.value }))}
              helperText="Score needed to unlock the next role (0–100)." />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setRoleDlg(null)} disabled={saving}>Cancel</Button>
          <Button variant="contained" onClick={submitRole} disabled={saving}>{saving ? 'Saving…' : 'Save'}</Button>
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

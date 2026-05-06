import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Alert, Box, Button, CircularProgress, Container, Dialog, DialogActions,
  DialogContent, DialogTitle, IconButton, Stack, Table, TableBody, TableCell,
  TableHead, TableRow, TextField, Typography,
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import client from '../api/client';
import { useAuth } from '../context/AuthContext';

interface Role {
  id: string;
  nombre: string;
  descripcion?: string;
}

type PageState = 'loading' | 'idle' | 'error' | 'empty';

export default function RolesPage() {
  const navigate = useNavigate();
  const { claims } = useAuth();

  const [roles, setRoles] = useState<Role[]>([]);
  const [pageState, setPageState] = useState<PageState>('loading');
  const [errorMsg, setErrorMsg] = useState('');

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Role | null>(null);
  const [formName, setFormName] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [saving, setSaving] = useState(false);

  async function loadRoles() {
    setPageState('loading');
    try {
      const res = await client.get<Role[]>('/roles');
      setRoles(res.data);
      setPageState(res.data.length === 0 ? 'empty' : 'idle');
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } };
      setErrorMsg(axiosErr.response?.data?.message ?? 'Failed to load roles.');
      setPageState('error');
    }
  }

  useEffect(() => { loadRoles(); }, []);

  // Admin-only guard
  useEffect(() => {
    if (claims && !claims.mfaVerified) navigate('/mfa/verify');
  }, [claims, navigate]);

  function openCreate() {
    setEditing(null);
    setFormName('');
    setFormDesc('');
    setDialogOpen(true);
  }

  function openEdit(role: Role) {
    setEditing(role);
    setFormName(role.nombre);
    setFormDesc(role.descripcion ?? '');
    setDialogOpen(true);
  }

  async function handleSave() {
    setSaving(true);
    try {
      if (editing) {
        await client.put(`/roles/${editing.id}`, { nombre: formName, descripcion: formDesc });
      } else {
        await client.post('/roles', { nombre: formName, descripcion: formDesc });
      }
      setDialogOpen(false);
      loadRoles();
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } };
      setErrorMsg(axiosErr.response?.data?.message ?? 'Save failed.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Delete this role?')) return;
    try {
      await client.delete(`/roles/${id}`);
      loadRoles();
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } };
      setErrorMsg(axiosErr.response?.data?.message ?? 'Delete failed.');
    }
  }

  return (
    <Container maxWidth="md">
      <Box sx={{ mt: 4, display: 'flex', flexDirection: 'column', gap: 2 }}>
        <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography variant="h5">Roles</Typography>
          <Stack direction="row" spacing={1}>
            <Button onClick={() => navigate('/dashboard')}>← Dashboard</Button>
            <Button variant="contained" onClick={openCreate}>New Role</Button>
          </Stack>
        </Stack>

        {errorMsg && <Alert severity="error" onClose={() => setErrorMsg('')}>{errorMsg}</Alert>}

        {pageState === 'loading' && <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}><CircularProgress /></Box>}
        {pageState === 'empty' && <Alert severity="info">No roles found.</Alert>}
        {(pageState === 'idle' || pageState === 'error') && roles.length > 0 && (
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Name</TableCell>
                <TableCell>Description</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {roles.map((role) => (
                <TableRow key={role.id}>
                  <TableCell>{role.nombre}</TableCell>
                  <TableCell>{role.descripcion ?? '—'}</TableCell>
                  <TableCell align="right">
                    <IconButton size="small" onClick={() => openEdit(role)}><EditIcon fontSize="small" /></IconButton>
                    <IconButton size="small" color="error" onClick={() => handleDelete(role.id)}><DeleteIcon fontSize="small" /></IconButton>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Box>

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} fullWidth maxWidth="xs">
        <DialogTitle>{editing ? 'Edit Role' : 'New Role'}</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 2 }}>
          <TextField label="Name" value={formName} onChange={(e) => setFormName(e.target.value)} required />
          <TextField label="Description" value={formDesc} onChange={(e) => setFormDesc(e.target.value)} />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleSave} disabled={saving || !formName}>
            {saving ? <CircularProgress size={18} /> : 'Save'}
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
}

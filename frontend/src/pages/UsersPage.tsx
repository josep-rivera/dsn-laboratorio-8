import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Alert, Box, Button, Chip, CircularProgress, Container, Dialog, DialogActions,
  DialogContent, DialogTitle, IconButton, MenuItem, Select, Stack,
  Table, TableBody, TableCell, TableHead, TableRow, Typography,
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import AddIcon from '@mui/icons-material/Add';
import LockOpenIcon from '@mui/icons-material/LockOpen';
import client from '../api/client';

interface Role {
  id: string;
  nombre: string;
}

interface User {
  id: string;
  email: string;
  bloqueado: boolean;
  roles?: { rol: Role }[];
}

type PageState = 'loading' | 'idle' | 'error' | 'empty';

export default function UsersPage() {
  const navigate = useNavigate();
  const [users, setUsers] = useState<User[]>([]);
  const [allRoles, setAllRoles] = useState<Role[]>([]);
  const [pageState, setPageState] = useState<PageState>('loading');
  const [errorMsg, setErrorMsg] = useState('');

  const [assignDialog, setAssignDialog] = useState<{ open: boolean; userId: string }>({ open: false, userId: '' });
  const [selectedRoleId, setSelectedRoleId] = useState('');
  const [saving, setSaving] = useState(false);

  async function loadData() {
    setPageState('loading');
    try {
      const [usersRes, rolesRes] = await Promise.all([
        client.get<User[]>('/users'),
        client.get<Role[]>('/roles'),
      ]);
      setUsers(usersRes.data);
      setAllRoles(rolesRes.data);
      setPageState(usersRes.data.length === 0 ? 'empty' : 'idle');
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } };
      setErrorMsg(axiosErr.response?.data?.message ?? 'Failed to load data.');
      setPageState('error');
    }
  }

  useEffect(() => { loadData(); }, []);

  async function handleReactivate(userId: string) {
    try {
      await client.put(`/users/${userId}`, { bloqueado: false });
      loadData();
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } };
      setErrorMsg(axiosErr.response?.data?.message ?? 'Reactivation failed.');
    }
  }

  async function handleRemoveRole(userId: string, roleId: string) {
    try {
      await client.delete(`/users/${userId}/roles/${roleId}`);
      loadData();
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } };
      setErrorMsg(axiosErr.response?.data?.message ?? 'Remove role failed.');
    }
  }

  async function handleAssignRole() {
    if (!selectedRoleId) return;
    setSaving(true);
    try {
      await client.post(`/users/${assignDialog.userId}/roles`, { rolId: selectedRoleId });
      setAssignDialog({ open: false, userId: '' });
      loadData();
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } };
      setErrorMsg(axiosErr.response?.data?.message ?? 'Assign role failed.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Container maxWidth="lg">
      <Box sx={{ mt: 4, display: 'flex', flexDirection: 'column', gap: 2 }}>
        <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography variant="h5">Users</Typography>
          <Button onClick={() => navigate('/dashboard')}>← Dashboard</Button>
        </Stack>

        {errorMsg && <Alert severity="error" onClose={() => setErrorMsg('')}>{errorMsg}</Alert>}

        {pageState === 'loading' && <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}><CircularProgress /></Box>}
        {pageState === 'empty' && <Alert severity="info">No users found.</Alert>}

        {(pageState === 'idle' || pageState === 'error') && users.length > 0 && (
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Email</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Roles</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {users.map((user) => (
                <TableRow key={user.id}>
                  <TableCell>{user.email}</TableCell>
                  <TableCell>
                    {user.bloqueado
                      ? <Chip label="Locked" color="error" size="small" />
                      : <Chip label="Active" color="success" size="small" />}
                  </TableCell>
                  <TableCell>
                    <Stack direction="row" spacing={0.5} sx={{ flexWrap: 'wrap' }}>
                      {(user.roles ?? []).map(({ rol }) => (
                        <Chip
                          key={rol.id}
                          label={rol.nombre}
                          size="small"
                          onDelete={() => handleRemoveRole(user.id, rol.id)}
                          deleteIcon={<DeleteIcon />}
                        />
                      ))}
                    </Stack>
                  </TableCell>
                  <TableCell align="right">
                    <IconButton
                      size="small"
                      title="Assign role"
                      onClick={() => { setAssignDialog({ open: true, userId: user.id }); setSelectedRoleId(''); }}
                    >
                      <AddIcon fontSize="small" />
                    </IconButton>
                    {user.bloqueado && (
                      <IconButton size="small" color="success" title="Reactivate" onClick={() => handleReactivate(user.id)}>
                        <LockOpenIcon fontSize="small" />
                      </IconButton>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Box>

      <Dialog open={assignDialog.open} onClose={() => setAssignDialog({ open: false, userId: '' })} fullWidth maxWidth="xs">
        <DialogTitle>Assign Role</DialogTitle>
        <DialogContent sx={{ pt: 2 }}>
          <Select
            fullWidth
            value={selectedRoleId}
            onChange={(e) => setSelectedRoleId(e.target.value)}
            displayEmpty
          >
            <MenuItem value="" disabled>Select a role</MenuItem>
            {allRoles.map((r) => <MenuItem key={r.id} value={r.id}>{r.nombre}</MenuItem>)}
          </Select>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAssignDialog({ open: false, userId: '' })}>Cancel</Button>
          <Button variant="contained" onClick={handleAssignRole} disabled={saving || !selectedRoleId}>
            {saving ? <CircularProgress size={18} /> : 'Assign'}
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
}

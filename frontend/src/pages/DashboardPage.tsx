import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Button, CircularProgress, Container, Divider, Stack, Typography, Alert,
} from '@mui/material';
import client from '../api/client';
import { useAuth } from '../context/AuthContext';

interface Role {
  id: string;
  nombre: string;
}

type State = 'loading' | 'idle' | 'error';

export default function DashboardPage() {
  const navigate = useNavigate();
  const { claims, logout } = useAuth();

  const [roles, setRoles] = useState<Role[]>([]);
  const [state, setState] = useState<State>('loading');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    client.get<Role[]>('/roles')
      .then((res) => {
        setRoles(res.data);
        setState('idle');
      })
      .catch((err: unknown) => {
        const axiosErr = err as { response?: { data?: { message?: string } } };
        setErrorMsg(axiosErr.response?.data?.message ?? 'Failed to load roles.');
        setState('error');
      });
  }, []);

  const myRoleIds = new Set(claims?.roleIds ?? []);
  const myRoleNames = roles.filter((r) => myRoleIds.has(r.id)).map((r) => r.nombre);
  const isAdmin = myRoleNames.includes('Admin');

  function handleLogout() {
    logout();
    navigate('/login');
  }

  if (state === 'loading') {
    return (
      <Container maxWidth="sm">
        <Box sx={{ mt: 8, display: 'flex', justifyContent: 'center' }}>
          <CircularProgress />
        </Box>
      </Container>
    );
  }

  return (
    <Container maxWidth="sm">
      <Box sx={{ mt: 8, display: 'flex', flexDirection: 'column', gap: 2 }}>
        <Typography variant="h4">Dashboard</Typography>

        {state === 'error' && <Alert severity="error">{errorMsg}</Alert>}

        <Typography variant="body1">
          Welcome! Your roles: <strong>{myRoleNames.join(', ') || 'none'}</strong>
        </Typography>

        <Divider />

        <Stack spacing={1}>
          <Button variant="outlined" onClick={() => navigate('/products')}>Products</Button>
          {isAdmin && (
            <>
              <Button variant="outlined" onClick={() => navigate('/roles')}>Roles (Admin)</Button>
              <Button variant="outlined" onClick={() => navigate('/users')}>Users (Admin)</Button>
              <Button variant="outlined" onClick={() => navigate('/audit')}>Audit Log (Admin)</Button>
            </>
          )}
        </Stack>

        <Divider />
        <Button variant="text" color="error" onClick={handleLogout}>Log out</Button>
      </Box>
    </Container>
  );
}

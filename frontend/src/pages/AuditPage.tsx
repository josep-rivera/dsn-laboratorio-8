import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Alert, Box, Button, CircularProgress, Container, Stack,
  Table, TableBody, TableCell, TableHead, TableRow, Typography,
} from '@mui/material';
import client from '../api/client';

interface AuditLog {
  id: string;
  accion: string;
  entidad: string;
  entidadId?: string;
  usuarioId?: string;
  createdAt: string;
}

interface AuditResponse {
  data: AuditLog[];
  total: number;
  page: number;
  limit: number;
}

type PageState = 'loading' | 'idle' | 'error' | 'empty';

export default function AuditPage() {
  const navigate = useNavigate();
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [pageState, setPageState] = useState<PageState>('loading');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    client.get<AuditResponse>('/audit')
      .then((res) => {
        setLogs(res.data.data);
        setPageState(res.data.data.length === 0 ? 'empty' : 'idle');
      })
      .catch((err: unknown) => {
        const axiosErr = err as { response?: { data?: { message?: string } } };
        setErrorMsg(axiosErr.response?.data?.message ?? 'Failed to load audit log.');
        setPageState('error');
      });
  }, []);

  return (
    <Container maxWidth="lg">
      <Box sx={{ mt: 4, display: 'flex', flexDirection: 'column', gap: 2 }}>
        <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography variant="h5">Audit Log</Typography>
          <Button onClick={() => navigate('/dashboard')}>← Dashboard</Button>
        </Stack>

        {errorMsg && <Alert severity="error">{errorMsg}</Alert>}

        {pageState === 'loading' && (
          <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}><CircularProgress /></Box>
        )}
        {pageState === 'empty' && <Alert severity="info">No audit entries found.</Alert>}

        {(pageState === 'idle' || pageState === 'error') && logs.length > 0 && (
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Timestamp</TableCell>
                <TableCell>Action</TableCell>
                <TableCell>Entity</TableCell>
                <TableCell>Entity ID</TableCell>
                <TableCell>User ID</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {logs.map((log) => (
                <TableRow key={log.id}>
                  <TableCell>{new Date(log.createdAt).toLocaleString()}</TableCell>
                  <TableCell>{log.accion}</TableCell>
                  <TableCell>{log.entidad}</TableCell>
                  <TableCell>{log.entidadId ?? '—'}</TableCell>
                  <TableCell>{log.usuarioId ?? '—'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Box>
    </Container>
  );
}

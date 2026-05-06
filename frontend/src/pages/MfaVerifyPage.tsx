import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Button, CircularProgress, Container, TextField, Typography, Alert,
} from '@mui/material';
import client from '../api/client';
import { useAuth } from '../context/AuthContext';

type State = 'idle' | 'loading' | 'error' | 'success';

export default function MfaVerifyPage() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [code, setCode] = useState('');
  const [state, setState] = useState<State>('idle');
  const [errorMsg, setErrorMsg] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (code.length !== 6) {
      setErrorMsg('Code must be 6 digits.');
      setState('error');
      return;
    }
    setState('loading');
    setErrorMsg('');
    try {
      const res = await client.post<{ status: string; data: { token: string } }>('/auth/mfa/verify', { token: code });
      login(res.data.data.token);
      setState('success');
      navigate('/dashboard');
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } };
      setState('error');
      setErrorMsg(axiosErr.response?.data?.message ?? 'Invalid code.');
    }
  }

  return (
    <Container maxWidth="xs">
      <Box sx={{ mt: 8, display: 'flex', flexDirection: 'column', gap: 2 }}>
        <Typography variant="h5">Verify MFA</Typography>
        <Typography variant="body2">Enter the 6-digit code from your authenticator app.</Typography>

        {state === 'error' && <Alert severity="error">{errorMsg}</Alert>}
        {state === 'success' && <Alert severity="success">Verified! Redirecting…</Alert>}

        <Box component="form" onSubmit={handleSubmit} sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <TextField
            label="6-digit code"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            slotProps={{ htmlInput: { inputMode: 'numeric', maxLength: 6 } }}
            required
            disabled={state === 'loading' || state === 'success'}
          />
          <Button
            type="submit"
            variant="contained"
            disabled={state === 'loading' || state === 'success'}
            startIcon={state === 'loading' ? <CircularProgress size={18} color="inherit" /> : undefined}
          >
            {state === 'loading' ? 'Verifying…' : 'Verify'}
          </Button>
        </Box>
      </Box>
    </Container>
  );
}

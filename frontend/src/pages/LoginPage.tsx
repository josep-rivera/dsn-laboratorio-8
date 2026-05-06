import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Button, CircularProgress, Container, TextField, Typography, Alert,
} from '@mui/material';
import client from '../api/client';
import { useAuth } from '../context/AuthContext';

type State = 'idle' | 'loading' | 'error' | 'locked';

export default function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [state, setState] = useState<State>('idle');
  const [errorMsg, setErrorMsg] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setState('loading');
    setErrorMsg('');
    try {
      const res = await client.post<{ status: string; data: { token?: string; mfaRequired?: boolean } }>('/auth/login', { email, password });
      const { token, mfaRequired } = res.data.data;

      if (mfaRequired && !token) {
        // Backend requires MFA setup first — redirect without storing token
        navigate('/mfa/setup');
        return;
      }

      if (token) {
        login(token);
        if (mfaRequired) {
          navigate('/mfa/verify');
        } else {
          navigate('/dashboard');
        }
      }
    } catch (err: unknown) {
      const axiosErr = err as { response?: { status?: number; data?: { message?: string } } };
      if (axiosErr.response?.status === 403) {
        setState('locked');
        setErrorMsg(axiosErr.response.data?.message ?? 'Account locked.');
      } else {
        setState('error');
        setErrorMsg(axiosErr.response?.data?.message ?? 'Login failed.');
      }
    }
  }

  return (
    <Container maxWidth="xs">
      <Box sx={{ mt: 8, display: 'flex', flexDirection: 'column', gap: 2 }}>
        <Typography variant="h5">TechStore Login</Typography>

        {state === 'error' && <Alert severity="error">{errorMsg}</Alert>}
        {state === 'locked' && <Alert severity="warning">{errorMsg}</Alert>}

        <Box component="form" onSubmit={handleSubmit} sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <TextField
            label="Email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            disabled={state === 'loading'}
          />
          <TextField
            label="Password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            disabled={state === 'loading'}
          />
          <Button
            type="submit"
            variant="contained"
            disabled={state === 'loading' || state === 'locked'}
            startIcon={state === 'loading' ? <CircularProgress size={18} color="inherit" /> : undefined}
          >
            {state === 'loading' ? 'Signing in…' : 'Sign In'}
          </Button>
        </Box>
      </Box>
    </Container>
  );
}

import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Button, CircularProgress, Container, Link, TextField, Typography, Alert,
} from '@mui/material';
import client from '../api/client';

type State = 'loading' | 'idle' | 'error' | 'success';

export default function MfaSetupPage() {
  const navigate = useNavigate();
  const [state, setState] = useState<State>('loading');
  const [otpauthUrl, setOtpauthUrl] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    client.post<{ status: string; data: { otpauthUrl: string } }>('/auth/mfa/setup')
      .then((res) => {
        setOtpauthUrl(res.data.data.otpauthUrl);
        setState('idle');
      })
      .catch((err: unknown) => {
        const axiosErr = err as { response?: { data?: { message?: string } } };
        setErrorMsg(axiosErr.response?.data?.message ?? 'Failed to start MFA setup.');
        setState('error');
      });
  }, []);

  if (state === 'loading') {
    return (
      <Container maxWidth="xs">
        <Box sx={{ mt: 8, display: 'flex', justifyContent: 'center' }}>
          <CircularProgress />
        </Box>
      </Container>
    );
  }

  if (state === 'error') {
    return (
      <Container maxWidth="xs">
        <Box sx={{ mt: 8 }}>
          <Alert severity="error">{errorMsg}</Alert>
          <Button sx={{ mt: 2 }} onClick={() => navigate('/login')}>Back to Login</Button>
        </Box>
      </Container>
    );
  }

  const secret = otpauthUrl.match(/secret=([^&]+)/)?.[1] ?? '';

  return (
    <Container maxWidth="xs">
      <Box sx={{ mt: 8, display: 'flex', flexDirection: 'column', gap: 2 }}>
        <Typography variant="h5">Set Up MFA</Typography>
        <Typography variant="body2">
          Scan the QR code with your authenticator app, or enter the secret manually.
        </Typography>

        <Link href={otpauthUrl} target="_blank" rel="noopener noreferrer" sx={{ wordBreak: 'break-all' }}>
          Open OTP Auth URL
        </Link>

        <TextField
          label="Manual Secret"
          value={secret}
          slotProps={{ input: { readOnly: true } }}
          helperText="Enter this secret in your authenticator app if you cannot scan the QR."
        />

        <Button variant="contained" onClick={() => navigate('/mfa/verify')}>
          I've set it up — Verify
        </Button>
      </Box>
    </Container>
  );
}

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
import { canPerform } from '../utils/canPerform';

interface Role {
  id: string;
  nombre: string;
}

interface Product {
  id: string;
  nombre: string;
  precio: number;
  stock: number;
  categoria: string;
  tiendaId: string;
}

type PageState = 'loading' | 'idle' | 'error' | 'empty';

export default function ProductsPage() {
  const navigate = useNavigate();
  const { claims } = useAuth();

  const [products, setProducts] = useState<Product[]>([]);
  const [allRoles, setAllRoles] = useState<Role[]>([]);
  const [pageState, setPageState] = useState<PageState>('loading');
  const [errorMsg, setErrorMsg] = useState('');

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [form, setForm] = useState({ nombre: '', precio: '', stock: '', categoria: '' });
  const [saving, setSaving] = useState(false);

  async function loadData() {
    setPageState('loading');
    try {
      const [prodRes, rolesRes] = await Promise.all([
        client.get<Product[]>('/products'),
        client.get<Role[]>('/roles'),
      ]);
      setProducts(prodRes.data);
      setAllRoles(rolesRes.data);
      setPageState(prodRes.data.length === 0 ? 'empty' : 'idle');
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } };
      setErrorMsg(axiosErr.response?.data?.message ?? 'Failed to load products.');
      setPageState('error');
    }
  }

  useEffect(() => { loadData(); }, []);

  const myRoleIds = new Set(claims?.roleIds ?? []);
  const myRoleNames = allRoles.filter((r) => myRoleIds.has(r.id)).map((r) => r.nombre);

  function userCanCreate() {
    return myRoleNames.some((n) => canPerform(n, 'create'));
  }

  function userCanEdit(product: Product) {
    return myRoleNames.some((n) => canPerform(n, 'update', product, claims?.tiendaId));
  }

  function userCanDelete(product: Product) {
    return myRoleNames.some((n) => canPerform(n, 'delete', product, claims?.tiendaId));
  }

  function openCreate() {
    setEditing(null);
    setForm({ nombre: '', precio: '', stock: '', categoria: '' });
    setDialogOpen(true);
  }

  function openEdit(product: Product) {
    setEditing(product);
    setForm({
      nombre: product.nombre,
      precio: String(product.precio),
      stock: String(product.stock),
      categoria: product.categoria,
    });
    setDialogOpen(true);
  }

  async function handleSave() {
    setSaving(true);
    const payload = {
      nombre: form.nombre,
      precio: parseFloat(form.precio),
      stock: parseInt(form.stock, 10),
      categoria: form.categoria,
    };
    try {
      if (editing) {
        await client.put(`/products/${editing.id}`, payload);
      } else {
        await client.post('/products', payload);
      }
      setDialogOpen(false);
      loadData();
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } };
      setErrorMsg(axiosErr.response?.data?.message ?? 'Save failed.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Delete this product?')) return;
    try {
      await client.delete(`/products/${id}`);
      loadData();
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } };
      setErrorMsg(axiosErr.response?.data?.message ?? 'Delete failed.');
    }
  }

  return (
    <Container maxWidth="lg">
      <Box sx={{ mt: 4, display: 'flex', flexDirection: 'column', gap: 2 }}>
        <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography variant="h5">Products</Typography>
          <Stack direction="row" spacing={1}>
            <Button onClick={() => navigate('/dashboard')}>← Dashboard</Button>
            {userCanCreate() && (
              <Button variant="contained" onClick={openCreate}>New Product</Button>
            )}
          </Stack>
        </Stack>

        {errorMsg && <Alert severity="error" onClose={() => setErrorMsg('')}>{errorMsg}</Alert>}

        {pageState === 'loading' && (
          <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}><CircularProgress /></Box>
        )}
        {pageState === 'empty' && <Alert severity="info">No products found.</Alert>}

        {(pageState === 'idle' || pageState === 'error') && products.length > 0 && (
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Name</TableCell>
                <TableCell>Category</TableCell>
                <TableCell align="right">Price</TableCell>
                <TableCell align="right">Stock</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {products.map((product) => (
                <TableRow key={product.id}>
                  <TableCell>{product.nombre}</TableCell>
                  <TableCell>{product.categoria}</TableCell>
                  <TableCell align="right">${product.precio.toFixed(2)}</TableCell>
                  <TableCell align="right">{product.stock}</TableCell>
                  <TableCell align="right">
                    {userCanEdit(product) && (
                      <IconButton size="small" onClick={() => openEdit(product)}>
                        <EditIcon fontSize="small" />
                      </IconButton>
                    )}
                    {userCanDelete(product) && (
                      <IconButton size="small" color="error" onClick={() => handleDelete(product.id)}>
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Box>

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} fullWidth maxWidth="xs">
        <DialogTitle>{editing ? 'Edit Product' : 'New Product'}</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 2 }}>
          <TextField label="Name" value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} required />
          <TextField label="Category" value={form.categoria} onChange={(e) => setForm({ ...form, categoria: e.target.value })} required />
          <TextField label="Price" type="number" value={form.precio} onChange={(e) => setForm({ ...form, precio: e.target.value })} required />
          <TextField label="Stock" type="number" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} required />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogOpen(false)}>Cancel</Button>
          <Button
            variant="contained"
            onClick={handleSave}
            disabled={saving || !form.nombre || !form.categoria}
          >
            {saving ? <CircularProgress size={18} /> : 'Save'}
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
}

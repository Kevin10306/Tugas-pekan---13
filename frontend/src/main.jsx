import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';

// Diisi saat build lewat VITE_API_URL; nilai cadangan hanya untuk pengembangan lokal
const API = import.meta.env.VITE_API_URL || 'http://localhost:3000';
const empty = { title: '', content: '', category: 'lainnya' };
const CATEGORIES = ['kuliah', 'kerja', 'pribadi', 'belanja', 'lainnya'];

function App() {
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [auth, setAuth] = useState({ email: '', password: '' });
  const [notes, setNotes] = useState([]);
  const [form, setForm] = useState(empty);
  const [editId, setEditId] = useState(null);
  const [msg, setMsg] = useState('');
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);

  const logout = () => { localStorage.removeItem('token'); setToken(null); setNotes([]); };

  async function api(path, method = 'GET', body) {
    const res = await fetch(API + path, {
      method,
      headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
      body: body && JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      if (res.status === 401 && token) logout();
      throw new Error(res.status === 429 ? 'Terlalu banyak percobaan. Coba lagi 1 menit.' : [data.message].flat().join(', '));
    }
    return data;
  }
  const run = async (fn) => { setMsg(''); try { await fn(); } catch (e) { setMsg(e.message); } };
  const load = async () => setNotes(await api('/notes'));
  useEffect(() => { if (token) run(load); }, [token]);

  const login = () => run(async () => {
    const { accessToken } = await api('/auth/login', 'POST', auth);
    localStorage.setItem('token', accessToken);
    setToken(accessToken);
  });
  const register = () => run(async () => {
    await api('/auth/register', 'POST', auth);
    setMsg('Akun dibuat. Silakan masuk.');
  });
  const save = (e) => {
    e.preventDefault();
    run(async () => {
      await api(editId ? `/notes/${editId}` : '/notes', editId ? 'PUT' : 'POST', form);
      setForm(empty); setEditId(null); await load();
    });
  };

  // AI hanya mengisi form sebagai draf; penyimpanan tetap lewat tombol simpan
  const draft = (e) => {
    e.preventDefault();
    run(async () => {
      setLoading(true);
      try {
        const { fallback, ...result } = await api('/ai/draft-note', 'POST', { text });
        setForm(result); setEditId(null);
        setMsg(fallback.length
          ? 'Sebagian hasil AI tidak sesuai format dan diisi nilai cadangan. Periksa sebelum menyimpan.'
          : 'Draf dari AI, belum tersimpan. Periksa lalu klik "Tambah catatan".');
      } finally {
        setLoading(false);
      }
    });
  };

  if (!token) return (
    <main>
      <h1>Catatan</h1>
      <form onSubmit={(e) => { e.preventDefault(); login(); }}>
        <input type="email" placeholder="Email" required value={auth.email} onChange={(e) => setAuth({ ...auth, email: e.target.value })} />
        <input type="password" placeholder="Password (min. 8 karakter)" required minLength={8} value={auth.password} onChange={(e) => setAuth({ ...auth, password: e.target.value })} />
        <button>Masuk</button>
        <button type="button" className="alt" onClick={register}>Daftar</button>
      </form>
      <p role="status">{msg}</p>
    </main>
  );

  return (
    <main>
      <header><h1>Catatan</h1><button className="alt" onClick={logout}>Keluar</button></header>
      <form onSubmit={draft}>
        <textarea placeholder="Tulis bebas, biar AI yang merapikan (min. 10 karakter)" rows={3} required minLength={10} maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} />
        <button disabled={loading}>{loading ? 'Memproses...' : 'Buat draf dengan AI'}</button>
      </form>
      <hr />
      <form onSubmit={save}>
        <input placeholder="Judul" required maxLength={100} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        <textarea placeholder="Isi catatan" rows={4} value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} />
        <select aria-label="Kategori" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
          {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </select>
        <button>{editId ? 'Simpan perubahan' : 'Tambah catatan'}</button>
        {editId && <button type="button" className="alt" onClick={() => { setEditId(null); setForm(empty); }}>Batal</button>}
      </form>
      <p role="status">{msg}</p>
      {!notes.length && <p>Belum ada catatan.</p>}
      {notes.map((n) => (
        <article key={n.id}>
          <h2>{n.title}</h2>
          <small>{n.category}</small>
          <p>{n.content}</p>
          <button className="alt" onClick={() => { setEditId(n.id); setForm({ title: n.title, content: n.content, category: n.category }); }}>Ubah</button>
          <button className="alt" onClick={() => run(async () => { await api(`/notes/${n.id}`, 'DELETE'); await load(); })}>Hapus</button>
        </article>
      ))}
    </main>
  );
}
createRoot(document.getElementById('root')).render(<App />);

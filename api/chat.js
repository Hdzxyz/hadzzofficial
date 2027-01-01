// Versi khusus Groq: chat teks dan file teks/kode.
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Gunakan POST.' });
  const { GROQ_API_KEY } = process.env;
  if (!GROQ_API_KEY) return res.status(500).json({ error: 'GROQ_API_KEY belum diisi di Vercel.' });
  try {
    const { messages } = req.body;
    if (messages.some(m => [].concat(m.content).some(b => b.source)))
      return res.status(400).json({ error: 'Foto dan PDF belum didukung. Tekan Chat Baru, lalu kirim teks saja.' });
    const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: 'Bearer ' + GROQ_API_KEY.trim() },
      body: JSON.stringify({
        model: 'openai/gpt-oss-120b',
        messages: [
          { role: 'system', content: 'Nama kamu Bloody-Ai, asisten AI di website HadzzOfficial. Jawab dalam bahasa yang dipakai pengguna.' },
          ...messages.map(m => ({ role: m.role, content: typeof m.content === 'string' ? m.content : m.content.map(b => b.text).join('\n') }))
        ]
      })
    });
    const data = await r.json();
    if (!r.ok) return res.status(502).json({ error: 'Groq: ' + (data.error?.message || r.status) });
    res.status(200).json({ reply: data.choices?.[0]?.message?.content || '(Tidak ada jawaban.)' });
  } catch (e) {
    res.status(500).json({ error: 'Gagal: ' + e.message });
  }
}

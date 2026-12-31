// Versi Google Gemini (tingkat gratis). ai.html tidak perlu diubah.
const MODEL = 'gemini-3.5-flash-lite';

const toPart = b => typeof b === 'string' ? { text: b }
  : b.type === 'text' ? { text: b.text }
  : { inlineData: { mimeType: b.source.media_type, data: b.source.data } };

// Cadangan: Groq, hanya untuk chat tanpa foto/PDF.
fungsi asinkron tanyaGroq(pesan) {
  const key = process.env.GROQ_API_KEY;
  Jika (!key || messages.some(m => [].concat(m.content).some(b => b.source))) kembalikan null;
  mencoba {
    const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      metode: 'POST',
      header: { 'content-type': 'application/json', authorization: 'Bearer ' + key },
      isi: JSON.stringify({
        model: 'openai/gpt-oss-120b',
        pesan: [
          { peran: 'sistem', konten: 'Nama kamu Bloody-Ai, asisten AI di situs web HadzzOfficial. Jawab dalam bahasa yang dipakai pengguna.' },
          ...messages.map(m => ({ role: m.role, content: typeof m.content === 'string' ? m.content : m.content.map(b => b.text).join('\n') }))
        ]
      })
    });
    jika (!r.ok) kembalikan null;
    kembalikan (await r.json()).choices?.[0]?.message?.content || null;
  } tangkap (e) {
    kembalikan null;
  }
}

modul.ekspor = async (req, res) => {
  Jika metode permintaan tidak sama dengan 'POST', kembalikan status res.json(405).json({ error: 'Gunakan POST.' });
  const { GEMINI_API_KEY, CHAT_PASSWORD } = process.env;
  if (!GEMINI_API_KEY || !CHAT_PASSWORD) return res.status(500).json({ error: 'Variabel lingkungan belum terisi di Vercel.' });
  Jika (req.headers['x-pass'] !== encodeURIComponent(CHAT_PASSWORD)) kembalikan res.status(401).json({ error: 'Kata sandi salah.' });
  mencoba {
    const contents = req.body.messages.map(m => ({
      peran: m.role === 'asisten' ? 'model' : 'pengguna',
      bagian: [].concat(m.content).map(toPart)
    }));
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
      metode: 'POST',
      header: { 'content-type': 'application/json', 'x-goog-api-key': GEMINI_API_KEY },
      body: JSON.stringify({ content, systemInstruction: { parts: [{ text: 'Nama kamu Bloody-Ai, asisten AI di website HadzzOfficial. Jawab dalam bahasa yang dipakai pengguna.' }] } })
    });
    const data = await r.json();
    jika (r.status === 429 || r.status >= 500) {
      const cadangan = await tanyaGroq(req.body.messages);
      jika (cadangan) kembalikan res.status(200).json({ balasan: cadangan });
    }
    if (r.status === 429) return res.status(429).json({ error: 'Batas gratis tercapai. Coba lagi nanti.' });
    Jika (!r.ok) kembalikan res.status(502).json({ error: data.error?.message || 'Kesalahan API.' });
    const reply = (data.candidates?.[0]?.content?.parts || []).filter(p => !p.thought).map(p => p.text || '').join('');
    res.status(200).json({ reply: reply || '(Tidak ada jawaban.)' });
  } tangkap (e) {
    res.status(500).json({ error: 'Gagal menghubungi AI.' });
  }
};

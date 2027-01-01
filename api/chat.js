// Versi Groq: chat teks, foto, dan file teks/kode.
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Gunakan POST.' });
  const { GROQ_API_KEY } = process.env;
  if (!GROQ_API_KEY) return res.status(500).json({ error: 'GROQ_API_KEY belum diisi di Vercel.' });
  try {
    const { messages } = req.body;
    const blocks = messages.flatMap(m => [].concat(m.content));
    if (blocks.some(b => b.type === 'document'))
      return res.status(400).json({ error: 'PDF belum didukung. Tekan Chat Baru, lalu kirim foto atau teks.' });
    // Hanya 3 foto terakhir yang dikirim agar tidak melewati batas.
    const fotos = blocks.filter(b => b.type === 'image').slice(-3);
    const ubah = content => {
      if (typeof content === 'string') return content;
      if (!fotos.length) return content.map(b => b.text).join('\n');
      return content.filter(b => b.type === 'text' || fotos.includes(b)).map(b => b.type === 'text'
        ? { type: 'text', text: b.text }
        : { type: 'image_url', image_url: { url: 'data:' + b.source.media_type + ';base64,' + b.source.data } });
    };
    const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: 'Bearer ' + GROQ_API_KEY.trim() },
      body: JSON.stringify({
        model: fotos.length ? 'qwen/qwen3.8-27b' : 'openai/gpt-oss-120b',
        messages: [
          { role: 'system', content: 'Nama kamu Bloody-Ai, asisten AI di website HadzzOfficial. Jawab dalam bahasa yang dipakai pengguna. Gunakan gaya profesional, ringkas, dan terstruktur. Pakai format Markdown seperlunya: tebal untuk hal penting, daftar untuk langkah, judul pendek hanya untuk jawaban panjang. Hindari emoji berlebihan. Jika diminta membuat file, awali dengan satu kalimat tentang apa yang dibuat, lalu blok kode, lalu penjelasan singkat berupa poin: isi tiap file, cara memakai, dan bagian yang perlu diganti. Jangan terlalu panjang. Tulis nama file setelah bahasa di baris pembuka, contoh: ```html index.html' },
          ...messages.map(m => ({ role: m.role, content: ubah(m.content) }))
        ]
      })
    });
    const data = await r.json();
    if (!r.ok) return res.status(502).json({ error: 'Groq: ' + (data.error?.message || r.status) });
    res.status(200).json({ reply: data.choices?.[0]?.message?.content?.replace(/<think>[\s\S]*?<\/think>/g, '').trim() || '(Tidak ada jawaban.)' });
  } catch (e) {
    res.status(500).json({ error: 'Gagal: ' + e.message });
  }
}

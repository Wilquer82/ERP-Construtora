import { useState, useEffect, useRef } from 'react';
import { fmtMoeda } from '../../../api.js';

export default function FotoWidget({ onFotoSelecionada, obrasSugeridas, onObraSelecionada, onTextoObra, onCancelar, loading }) {
  const [previewBase64, setPreviewBase64] = useState(null);
  const [etapa, setEtapa] = useState('enviando');
  const [dadosExtraidos, setDadosExtraidos] = useState(null);
  const [textoObra, setTextoObra] = useState('');
  const fileInputRef = useRef(null);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [modoCamera, setModoCamera] = useState(false);

  useEffect(() => {
    if (modoCamera && videoRef.current) {
      navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
        .then((stream) => { videoRef.current.srcObject = stream; })
        .catch(() => setModoCamera(false));
    }
    return () => {
      if (videoRef.current && videoRef.current.srcObject) {
        videoRef.current.srcObject.getTracks().forEach((t) => t.stop());
      }
    };
  }, [modoCamera]);

  const toBase64 = (file) => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.split(',')[1]);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

  const processarArquivo = async (file) => {
    const base64 = await toBase64(file);
    setPreviewBase64(base64);
    setEtapa('enviando');
    setDadosExtraidos(null);
    onFotoSelecionada(base64);
  };

  const capturarFoto = () => {
    const canvas = canvasRef.current;
    if (canvas && videoRef.current) {
      canvas.width = videoRef.current.videoWidth;
      canvas.height = videoRef.current.videoHeight;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(videoRef.current, 0, 0);
      canvas.toBlob(async (blob) => {
        const base64 = await toBase64(blob);
        setPreviewBase64(base64);
        setEtapa('enviando');
        onFotoSelecionada(base64);
      }, 'image/jpeg', 0.8);
      setModoCamera(false);
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) processarArquivo(file);
  };

  if (modoCamera) {
    return (
      <div style={{ marginTop: 12 }}>
        <video ref={videoRef} style={{ width: '100%', borderRadius: 8, background: '#000' }} playsInline autoPlay />
        <canvas ref={canvasRef} style={{ display: 'none' }} />
        <div style={{ display: 'flex', gap: 8, marginTop: 8, justifyContent: 'right' }}>
          <button type="button" className="btn btn-linha btn-mini" onClick={() => setModoCamera(false)}>Cancelar</button>
          <button type="button" onClick={capturarFoto} style={{ padding: '6px 14px', background: 'var(--primaria)', color: '#0c171c', border: 'none', borderRadius: 6, fontWeight: 600, fontSize: 12 }}>Capturar</button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ marginTop: 12, padding: 12, background: 'var(--fundo-card)', border: '1px solid var(--borda)', borderRadius: 8 }}>
      {!previewBase64 ? (
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" onClick={() => setModoCamera(true)} style={{ flex: 1, padding: '10px', background: 'var(--primaria-escuro)', border: '1px solid var(--borda)', borderRadius: 8, color: 'var(--texto)', cursor: 'pointer' }}>
            📷 Câmera
          </button>
          <button type="button" onClick={() => fileInputRef.current?.click()} style={{ flex: 1, padding: '10px', background: 'var(--primaria-escuro)', border: '1px solid var(--borda)', borderRadius: 8, color: 'var(--texto)', cursor: 'pointer' }}>
            📁 Galeria
          </button>
          <input type="file" ref={fileInputRef} accept="image/*" capture="environment" onChange={handleFileChange} style={{ display: 'none' }} />
        </div>
      ) : (
        <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
          <img src={`data:image/jpeg;base64,${previewBase64}`} alt="Nota" style={{ width: 80, height: 80, objectFit: 'cover', borderRadius: 6, flexShrink: 0 }} />
          <div style={{ flex: 1, fontSize: 12, color: '#91a4b2' }}>
            {etapa === 'enviando' && <div>📤 Enviando para IA... aguarde</div>}
            {etapa === 'confirmar' && dadosExtraidos && (
              <div>
                <div>✅ Recebido! Posto: {dadosExtraidos.nomePosto || '—'}</div>
                <div>Data: {dadosExtraidos.dataNota || '—'}</div>
                <div>Valor: {fmtMoeda(dadosExtraidos.valor || 0)}</div>
              </div>
            )}
          </div>
        </div>
      )}

      {etapa === 'confirmar' && obrasSugeridas.length > 0 && (
        <div style={{ marginTop: 8 }}>
          <div style={{ fontSize: 11, color: '#91a4b2', marginBottom: 4 }}>🏗️ Qual obra?</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {obrasSugeridas.map((o) => (
              <button key={String(o._id)} type="button" onClick={() => onObraSelecionada(o)} className="btn btn-linha btn-mini" style={{ textAlign: 'left', fontSize: 11 }}>
                {o.nome} ({o.codigo || ''})
              </button>
            ))}
            <input
              type="text"
              value={textoObra}
              onChange={(e) => { setTextoObra(e.target.value); onTextoObra(e.target.value); }}
              placeholder="Ou diga o nome da obra..."
              style={{ marginTop: 4, padding: '6px 8px', background: 'var(--fundo-input)', border: '1px solid var(--borda)', borderRadius: 6, color: 'var(--texto)', fontSize: 11 }}
            />
          </div>
        </div>
      )}
      <div style={{ marginTop: 8, display: 'flex', justifyContent: 'right', gap: 6 }}>
        <button type="button" onClick={onCancelar} className="btn btn-linha btn-mini" style={{ fontSize: 11 }}>Cancelar</button>
      </div>
    </div>
  );
}

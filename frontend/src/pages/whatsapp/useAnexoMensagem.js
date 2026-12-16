import { useState } from 'react';

// Anexo (comprovante) da mensagem: arquivo, preview e limite de 10MB.
export default function useAnexoMensagem() {
  const [anexo, setAnexo] = useState(null);
  const [anexoPreview, setAnexoPreview] = useState(null);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      alert('Arquivo muito grande (máx 10MB)');
      return;
    }
    const reader = new FileReader();
    reader.onload = (event) => {
      setAnexo(file);
      setAnexoPreview(event.target.result);
    };
    reader.readAsDataURL(file);
  };

  const removerAnexo = () => {
    setAnexo(null);
    setAnexoPreview(null);
  };

  return { anexo, setAnexo, anexoPreview, setAnexoPreview, handleFileChange, removerAnexo };
}

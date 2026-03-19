import React, { useState, useMemo } from 'react';
import { Lock, Unlock, Download, Upload } from 'lucide-react';

type VaultPackage = {
  version: 1;
  iv: string; // base64
  salt: string; // base64
  ciphertext: string; // base64
  tag: string;
};

async function deriveKey(password: string, salt: BufferSource) {
  const enc = new TextEncoder();
  const keyMaterial = await window.crypto.subtle.importKey(
    'raw',
    enc.encode(password),
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
  );
  const params = {
    name: 'PBKDF2',
    salt,
    iterations: 250_000,
    hash: 'SHA-256'
  } as unknown as Pbkdf2Params;

  return window.crypto.subtle.deriveKey(
    params,
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

async function encryptText(plain: string, password: string) {
  const iv = window.crypto.getRandomValues(new Uint8Array(12));
  const salt = window.crypto.getRandomValues(new Uint8Array(16));
  const key = await deriveKey(password, salt);
  const enc = new TextEncoder();
  const ciphertext = await window.crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    enc.encode(plain)
  );
  return {
    iv: btoa(String.fromCharCode(...new Uint8Array(iv))),
    salt: btoa(String.fromCharCode(...new Uint8Array(salt))),
    ciphertext: btoa(String.fromCharCode(...new Uint8Array(ciphertext)))
  };
}

async function decryptText(payload: VaultPackage, password: string) {
  const iv = Uint8Array.from(atob(payload.iv), c => c.charCodeAt(0));
  const saltStr = (payload as any).salt || payload.salt;
  if (!saltStr) throw new Error('Missing salt in vault package');
  const salt = Uint8Array.from(atob(saltStr), c => c.charCodeAt(0));
  const data = Uint8Array.from(atob(payload.ciphertext), c => c.charCodeAt(0));
  const key = await deriveKey(password, salt);
  const decrypted = await window.crypto.subtle.decrypt(
    { name: 'AES-GCM', iv },
    key,
    data
  );
  const dec = new TextDecoder();
  return dec.decode(decrypted);
}

function downloadBlob(filename: string, data: string) {
  const blob = new Blob([data], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export const TemporalVault: React.FC = () => {
  const [payload, setPayload] = useState<string>('');
  const [password, setPassword] = useState('');
  const [decrypted, setDecrypted] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  const vaultJson = useMemo(() => {
    try {
      return JSON.parse(payload);
    } catch {
      return null;
    }
  }, [payload]);

  const createVault = async () => {
    if (!password) {
      setStatus('Enter a password to encrypt.');
      return;
    }
    if (!payload) {
      setStatus('Enter some text or JSON to encrypt.');
      return;
    }

    try {
      const plain = typeof payload === 'string' ? payload : JSON.stringify(payload, null, 2);
      const encrypted = await encryptText(plain, password);
      const envelope = { version: 1, ...encrypted, tag: 'reality-vault' };
      downloadBlob(`vault-${Date.now()}.json`, JSON.stringify(envelope, null, 2));
      setStatus('Encrypted vault downloaded. Keep the password safe.');
      setDecrypted(null);
    } catch (err: any) {
      setStatus(`Encryption failed: ${err?.message ?? err}`);
    }
  };

  const handleFileUpload = async (file: File) => {
    const text = await file.text();
    try {
      const parsed = JSON.parse(text) as VaultPackage;
      if (!parsed || !parsed.ciphertext) {
        setStatus('Invalid vault file.');
        return;
      }
      if (!password) {
        setStatus('Enter password to decrypt.');
        return;
      }
      const result = await decryptText(parsed, password);
      setDecrypted(result);
      setStatus('Decrypted successfully.');
    } catch (err: any) {
      setStatus(`Decrypt failed: ${err?.message ?? err}`);
    }
  };

  return (
    <div className="bg-[#151619] border border-white/5 rounded-xl p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-[10px] font-mono text-white/40 uppercase tracking-widest flex items-center gap-2">
            <Lock className="w-3 h-3" /> Temporal Vault
          </div>
          <div className="text-sm font-semibold text-white mt-1">Encrypt & preserve your truths</div>
        </div>
        <div className="text-[10px] font-mono text-white/40">Offline, password protected</div>
      </div>

      <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="bg-black/40 border border-white/10 rounded-xl p-3">
          <div className="text-[10px] font-mono text-white/40 uppercase tracking-widest">Plaintext / JSON</div>
          <textarea
            value={payload}
            onChange={(e) => setPayload(e.target.value)}
            placeholder="Paste your document snapshot, notes, or JSON payload here..."
            className="mt-2 w-full min-h-[120px] bg-black/50 border border-white/10 rounded-lg p-2 text-white text-xs resize-none"
          />
          <div className="mt-2 text-[10px] text-white/40">Tip: Copy any JSON from the Reality Anchor panel to preserve its integrity.</div>
        </div>

        <div className="bg-black/40 border border-white/10 rounded-xl p-3">
          <div className="text-[10px] font-mono text-white/40 uppercase tracking-widest">Encryption</div>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Passphrase"
            className="mt-2 w-full bg-black/50 border border-white/10 rounded-lg p-2 text-white text-xs"
          />
          <button
            type="button"
            onClick={createVault}
            className="mt-3 w-full py-2 bg-emerald-500/10 hover:bg-emerald-500/20 rounded-lg text-[10px] uppercase tracking-widest flex items-center justify-center gap-2"
          >
            <Download className="w-3 h-3" /> Create Vault
          </button>
          <div className="mt-4">
            <label className="text-[10px] font-mono text-white/40 uppercase tracking-widest">Unlock Vault</label>
            <input
              type="file"
              accept="application/json"
              onChange={(e) => e.target.files?.[0] && handleFileUpload(e.target.files[0])}
              className="mt-2 w-full text-[10px] text-white"
            />
            <div className="mt-2 text-[10px] text-white/40">Then enter the same passphrase to reveal the contents.</div>
          </div>
        </div>
      </div>

      {status && (
        <div className="mt-4 text-[10px] font-mono text-white/40">Status: {status}</div>
      )}

      {decrypted && (
        <div className="mt-4 bg-black/50 border border-white/10 rounded-xl p-3">
          <div className="flex items-center justify-between">
            <div className="text-[10px] font-mono text-white/40 uppercase tracking-widest flex items-center gap-2">
              <Unlock className="w-3 h-3" /> Decrypted Vault
            </div>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(decrypted);
                setStatus('Copied decrypted content to clipboard.');
              }}
              className="text-[10px] text-emerald-300 hover:text-emerald-100"
            >
              Copy
            </button>
          </div>
          <pre className="mt-2 text-[10px] text-white/60 overflow-x-auto whitespace-pre-wrap">
            {decrypted}
          </pre>
        </div>
      )}

      <div className="mt-4 text-[10px] text-white/40">
        Tip: Use the Temporal Vault to archive the exact state of a proof without relying on external services.
      </div>
    </div>
  );
};

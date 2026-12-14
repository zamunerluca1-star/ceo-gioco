// db.js — l'unico punto del gioco che parla con Supabase.
// Il resto del gioco usa solo queste funzioni (tramite window.CLOUD).
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/+esm';
import { SUPABASE_URL, SUPABASE_KEY } from './config.js';

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: 'ceo-auth' }
});

const TABELLA = 'partite';
const VERSIONE_FORMATO = 1;

/* ---------- messaggi di errore in italiano ---------- */
export function messaggioErrore(e) {
  const m = String((e && (e.message || e.error_description)) || e || '').toLowerCase();
  const st = e && (e.status || e.code);
  if (st === 429 || m.includes('rate limit') || m.includes('security purposes') || m.includes('only request this after'))
    return 'Troppe richieste in poco tempo: riprova tra un minuto.';
  if (m.includes('expired') || m.includes('invalid') && m.includes('token') || m.includes('otp'))
    return 'Codice sbagliato o scaduto: controlla le cifre o chiedine uno nuovo.';
  if (m.includes('signups not allowed') || m.includes('signup is disabled'))
    return 'Le iscrizioni sono chiuse: con questa email non si può creare un nuovo account.';
  if (m.includes('email') && (m.includes('invalid') || m.includes('valid')))
    return 'L\'indirizzo email non sembra valido.';
  if (m.includes('failed to fetch') || m.includes('network') || m.includes('load failed'))
    return 'Connessione assente o instabile: riprova quando sei online.';
  if (m.includes('jwt') || m.includes('not authenticated') || st === 401)
    return 'Sessione scaduta: esci e rientra con un nuovo codice.';
  return 'Qualcosa non ha funzionato: riprova tra poco.';
}
function lancia(error) { if (error) { const e = new Error(error.message || 'errore'); e.status = error.status || error.code; throw e; } }

/* ---------- accesso con codice via email ---------- */
export async function inviaCodice(email) {
  const { error } = await supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: true } });
  lancia(error);
}
export async function verificaCodice(email, codice) {
  const { data, error } = await supabase.auth.verifyOtp({ email, token: codice, type: 'email' });
  lancia(error);
  return data.user;
}
export async function utenteCorrente() {
  const { data } = await supabase.auth.getSession();
  return data.session ? data.session.user : null;
}
export async function esci() {
  const { error } = await supabase.auth.signOut();
  lancia(error);
}

/* ---------- compressione dello stato (gzip + base64, con riserva LZ-String) ---------- */
function b64(buf) { const u = new Uint8Array(buf); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); }
function unb64(s) { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
const haGzip = typeof CompressionStream === 'function' && typeof DecompressionStream === 'function';
export async function comprimi(json) {
  if (haGzip) {
    const buf = await new Response(new Blob([json]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer();
    return 'gz:' + b64(buf);
  }
  return 'lz:' + window.LZString.compressToBase64(json);
}
export async function decomprimi(s) {
  if (s.startsWith('gz:')) return await new Response(new Blob([unb64(s.slice(3))]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
  if (s.startsWith('lz:')) return window.LZString.decompressFromBase64(s.slice(3));
  return s;
}

/* ---------- partite ---------- */
export async function elencoPartite() {
  const { data, error } = await supabase.from(TABELLA).select('id, nome, riepilogo, updated_at').order('updated_at', { ascending: false });
  lancia(error);
  return data;
}
export async function creaPartita(nome, statoJson, riepilogo) {
  const stato_compresso = await comprimi(statoJson);
  const { data, error } = await supabase.from(TABELLA)
    .insert({ nome: String(nome || 'Partita').slice(0, 80), stato_compresso, riepilogo: riepilogo || {}, versione_formato: VERSIONE_FORMATO })
    .select('id, updated_at').single();
  lancia(error);
  return data;
}
export async function caricaPartita(id) {
  const { data, error } = await supabase.from(TABELLA).select('id, nome, riepilogo, stato_compresso, versione_formato, updated_at').eq('id', id).single();
  lancia(error);
  return { ...data, stato: await decomprimi(data.stato_compresso) };
}
// atteso = updated_at caricato in precedenza: se nel cloud è cambiato, non sovrascrive e segnala il conflitto.
export async function salvaPartita(id, statoJson, riepilogo, atteso, nome) {
  const stato_compresso = await comprimi(statoJson);
  const campi = { stato_compresso, riepilogo: riepilogo || {}, versione_formato: VERSIONE_FORMATO };
  if (nome) campi.nome = String(nome).slice(0, 80);
  let q = supabase.from(TABELLA).update(campi).eq('id', id);
  if (atteso) q = q.eq('updated_at', atteso);
  const { data, error } = await q.select('updated_at');
  lancia(error);
  if (data && data.length) return { ok: true, updated_at: data[0].updated_at };
  const { data: cur, error: e2 } = await supabase.from(TABELLA).select('updated_at, riepilogo').eq('id', id).maybeSingle();
  lancia(e2);
  return cur ? { conflitto: true, cloud: cur } : { mancante: true };
}
export async function rinominaPartita(id, nome) {
  const { error } = await supabase.from(TABELLA).update({ nome: String(nome).slice(0, 80) }).eq('id', id);
  lancia(error);
}
export async function eliminaPartita(id) {
  const { error } = await supabase.from(TABELLA).delete().eq('id', id);
  lancia(error);
}

import { describe, it, expect } from 'vitest';
import { filterProviders, filterModels } from '../filters.js';

const PROVIDERS = [
  { id: 'groq', name: 'Groq', auth: 'API key gratuita', note: 'Inferencia mas rapida', freeModels: ['groq/openai/gpt-oss-120b'], freeTier: '30 req/min' },
  { id: 'deepseek', name: 'DeepSeek (API)', auth: 'API key (pay-as-you-go)', note: 'Increiblemente barato', freeModels: ['deepseek/deepseek-v4-flash'], freeTier: '' },
  { id: 'openrouter', name: 'OpenRouter', auth: 'API key (con saldo)', note: 'Modelos con :free', freeModels: ['openai/gpt-oss-120b:free'] },
  { id: 'noauth', name: 'No Auth Test', auth: '', note: '', freeModels: null, freeTier: undefined },
];

const MODELS = [
  { id: 'llama-3', name: 'Llama 3', provider: 'Meta', category: 'open-source', note: 'Corre local', run: 'ollama run llama3' },
  { id: 'gemini-web', name: 'Gemini', provider: 'Google', category: 'free-web', note: '1M contexto', run: null },
  { id: 'whisper', name: 'Whisper', provider: 'OpenAI', category: 'audio', note: 'Speech-to-text', run: 'pip install openai-whisper' },
  { id: 'flux', name: 'FLUX.1', provider: 'Black Forest Labs', category: 'image', note: 'Imagenes', run: null },
];

describe('filterProviders', () => {
  it('retorna todos si no hay query', () => {
    expect(filterProviders(PROVIDERS, '')).toHaveLength(4);
    expect(filterProviders(PROVIDERS, '   ')).toHaveLength(4);
  });

  it('filtra por name', () => {
    expect(filterProviders(PROVIDERS, 'groq')).toHaveLength(1);
  });

  it('filtra por id', () => {
    expect(filterProviders(PROVIDERS, 'deepseek')).toHaveLength(1);
  });

  it('filtra por note', () => {
    expect(filterProviders(PROVIDERS, 'barato')).toHaveLength(1);
    expect(filterProviders(PROVIDERS, 'rapida')).toHaveLength(1);
  });

  it('filtra por auth', () => {
    expect(filterProviders(PROVIDERS, 'saldo')).toHaveLength(1);
  });

  it('filtra por freeModels', () => {
    expect(filterProviders(PROVIDERS, 'gpt-oss-120b')).toHaveLength(3);
  });

  it('filtra por freeTier', () => {
    expect(filterProviders(PROVIDERS, 'req/min')).toHaveLength(1);
  });

  it('case insensitive', () => {
    expect(filterProviders(PROVIDERS, 'GROQ')).toHaveLength(1);
    expect(filterProviders(PROVIDERS, 'GrOq')).toHaveLength(1);
    expect(filterProviders(PROVIDERS, 'DEEPSEEK')).toHaveLength(1);
  });

  it('provider sin freeModels ni freeTier no rompe', () => {
    expect(filterProviders(PROVIDERS, 'noauth')).toHaveLength(1);
    expect(filterProviders(PROVIDERS, 'null')).toHaveLength(0);
  });

  it('query sin match devuelve vacio', () => {
    expect(filterProviders(PROVIDERS, 'zzzzz')).toHaveLength(0);
  });

  it('special chars no rompen includes', () => {
    expect(filterProviders(PROVIDERS, '(API)')).toHaveLength(1);
    expect(filterProviders(PROVIDERS, ':free')).toHaveLength(1);
  });
});

describe('filterModels', () => {
  const m = MODELS;

  it('retorna todos sin filtros', () => {
    expect(filterModels(m, {})).toHaveLength(4);
  });

  it('retorna todos si query vacio', () => {
    expect(filterModels(m, { query: '' })).toHaveLength(4);
    expect(filterModels(m, { query: '   ' })).toHaveLength(4);
  });

  it('filtra por name', () => {
    const r = filterModels(m, { query: 'llama' });
    expect(r).toHaveLength(1);
    expect(r[0].id).toBe('llama-3');
  });

  it('filtra por provider', () => {
    const r = filterModels(m, { query: 'google' });
    expect(r).toHaveLength(1);
    expect(r[0].id).toBe('gemini-web');
  });

  it('filtra por note', () => {
    const r = filterModels(m, { query: '1M contexto' });
    expect(r).toHaveLength(1);
    expect(r[0].id).toBe('gemini-web');
  });

  it('filtra por categoria', () => {
    expect(filterModels(m, { category: 'audio' })).toHaveLength(1);
    expect(filterModels(m, { category: 'audio' })[0].id).toBe('whisper');
  });

  it('combina categoria y query', () => {
    expect(filterModels(m, { category: 'audio', query: 'whisper' })).toHaveLength(1);
    expect(filterModels(m, { category: 'audio', query: 'gemini' })).toHaveLength(0);
  });

  it('categoria all no filtra', () => {
    expect(filterModels(m, { category: 'all' })).toHaveLength(4);
  });

  it('categoria sin match da vacio', () => {
    expect(filterModels(m, { category: 'vision' })).toHaveLength(0);
    expect(filterModels(m, { category: 'embeddings' })).toHaveLength(0);
  });

  it('case insensitive', () => {
    expect(filterModels(m, { query: 'LLAMA' })).toHaveLength(1);
    expect(filterModels(m, { query: 'META' })).toHaveLength(1);
  });

  it('query sin match devuelve vacio', () => {
    expect(filterModels(m, { query: 'zzzzz' })).toHaveLength(0);
  });

  it('run null no rompe', () => {
    const r = filterModels(m, { query: 'gemini' });
    expect(r).toHaveLength(1);
  });

  it('special chars no rompen', () => {
    expect(() => filterModels(m, { query: '$' })).not.toThrow();
    expect(() => filterModels(m, { query: '+' })).not.toThrow();
  });

  it('queries con espacios se trimmean', () => {
    expect(filterModels(m, { query: '  llama  ' })).toHaveLength(1);
  });
});

import { z } from 'zod';
import * as C from './contract.js';

export type {
  Manuscript,
  Book,
  Analysis,
  AnalysisSection,
  RefinedChapter,
  GlossaryPair,
  ActiveTerm,
  GlossarySuggestion,
  Glossary,
  SaveTerms,
  SavedTerms,
  RemoveTerms,
  RemovedTerms,
  ProjectActionRequired,
  Balance,
  StartOptions,
  AutoStart,
  AutoStartOptions,
  Upload,
  UploadRequest,
  Purchase,
} from './contract.js';
export type ProjectState = C.Book['state'];
export type DownloadFormat = 'txt' | 'docx';
/** The exact approved input travels with the quote. Persist securely for retries. */
export type Quote = C.Quote & { manuscript: C.Manuscript };
export interface ClientOptions {
  /** Keep the key on your server. */
  apiKey: string;
  /** Override for an HTTPS deployment or localhost test. Include /api/v1. */
  baseUrl?: string;
  /** Per request, including reading the body. Defaults to 120 seconds. */
  timeoutMs?: number;
}
export interface PurchaseOptions {
  /** Persist one ID per purchase. Reuse it only with the original quote. */
  idempotencyKey: string;
}

export class ApiError extends Error {
  readonly name = 'ApiError';
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly requestId: string,
    readonly retryAfterSeconds: number | null,
  ) {
    super(message);
  }
}
export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

function trustedUrl(value: string) {
  const url = new URL(value);
  if (
    url.username ||
    url.password ||
    !(
      url.protocol === 'https:' ||
      (url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname))
    )
  )
    throw new TypeError('Use HTTPS or a loopback test server.');
  return url;
}
function book(id: string) {
  if (!/^[a-zA-Z0-9_-]+$/.test(id)) throw new TypeError('Invalid project ID');
  return '/projects/' + id;
}
async function json(response: Response): Promise<unknown> {
  const data: unknown = await response.json();
  return data;
}

export class BookTranslate {
  readonly #base: string;
  readonly #key: string;
  readonly #timeout: number;
  constructor(options: ClientOptions) {
    this.#key = z.string().trim().min(1).parse(options.apiKey);
    this.#base = trustedUrl(options.baseUrl ?? 'https://www.booktranslate.ai/api/v1').href.replace(
      /\/$/,
      '',
    );
    this.#timeout = options.timeoutMs ?? 120000;
  }
  async #request(path: string, body?: object, id?: string): Promise<Response> {
    const response = await fetch(this.#base + path, {
      method: body ? 'POST' : 'GET',
      signal: AbortSignal.timeout(this.#timeout),
      redirect: 'error',
      headers: {
        Authorization: 'Bearer ' + this.#key,
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(id ? { 'Idempotency-Key': id } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    if (!response.ok) {
      const parsed = C.ErrorSchema.safeParse(await json(response).catch(() => null));
      const retry = response.headers.get('retry-after');
      throw new ApiError(
        response.status,
        parsed.data?.code ?? 'invalid_response',
        parsed.data?.message ?? 'Unexpected error response',
        parsed.data?.request_id ?? response.headers.get('x-request-id') ?? '',
        retry && /^\d+$/.test(retry) ? Number(retry) : null,
      );
    }
    return response;
  }
  async #read<T>(schema: z.ZodType<T>, path: string, body?: object, id?: string): Promise<T> {
    const response = await this.#request(path, body, id);
    const parsed = schema.safeParse(await json(response).catch(() => undefined));
    if (!parsed.success)
      throw new ApiError(
        response.status,
        'invalid_response',
        'Unexpected response format.',
        response.headers.get('x-request-id') ?? '',
        null,
      );
    return parsed.data;
  }
  /** Available USD cents and separate character credits. */
  balance(): Promise<C.Balance> {
    return this.#read(C.BalanceSchema, '/balance');
  }
  /** Send a DOCX or PDF to private storage. No project is created. */
  async upload(filename: string, bytes: Uint8Array): Promise<string> {
    const upload = await this.#read(
      C.UploadSchema,
      '/uploads',
      C.UploadRequestSchema.parse({ filename, size_bytes: bytes.byteLength }),
    );
    const response = await fetch(trustedUrl(upload.put_url), {
      method: 'PUT',
      body: new Uint8Array(bytes),
      headers: upload.put_headers,
      redirect: 'error',
      signal: AbortSignal.timeout(this.#timeout),
    });
    if (!response.ok)
      throw new ApiError(response.status, 'upload_failed', 'Storage rejected the file.', '', null);
    return upload.upload_token;
  }
  /** Preview price and review holds without spending. */
  async quote(input: C.Manuscript): Promise<Quote> {
    const manuscript = C.ManuscriptSchema.parse(input);
    const price = await this.#read(C.QuoteSchema, '/quotes', manuscript);
    return { ...price, manuscript };
  }
  /** Spend only the approved price. Never silently requote. */
  createProject(quote: Quote, options: PurchaseOptions): Promise<C.Book> {
    const { quote_token, amount_cents, manuscript } = quote;
    return this.#read(
      C.BookSchema,
      '/projects',
      C.PurchaseSchema.parse({ quote_token, amount_cents, manuscript }),
      z.string().trim().min(1).max(200).parse(options.idempotencyKey),
    );
  }
  listProjects(): Promise<C.Book[]> {
    return this.#read(C.BookSchema.array(), '/projects');
  }
  /** Poll with backoff. Check action_required and download_ready. */
  getProject(id: string): Promise<C.Book> {
    return this.#read(C.BookSchema, book(id));
  }
  /** Full analysis and chapter guidance, or null until preparation starts. */
  getAnalysis(id: string): Promise<C.Analysis | null> {
    return this.#read(C.AnalysisSchema.nullable(), book(id) + '/analysis');
  }
  getGlossary(id: string): Promise<C.Glossary> {
    return this.#read(C.GlossarySchema, book(id) + '/glossary');
  }
  /** Updating a term requires its ID and exact previous translation. */
  setGlossaryTerms(id: string, terms: C.SaveTerms['terms']): Promise<C.SavedTerms> {
    return this.#read(
      C.SavedTermsSchema,
      book(id) + '/glossary',
      C.SaveTermsSchema.parse({ terms }),
    );
  }
  removeGlossaryTerms(id: string, terms: C.RemoveTerms['terms']): Promise<C.RemovedTerms> {
    return this.#read(
      C.RemovedTermsSchema,
      book(id) + '/glossary/remove',
      C.RemoveTermsSchema.parse({ terms }),
    );
  }
  /** Start or resume. Confirm an empty glossary only after reviewing suggestions. */
  getAutoStart(id: string): Promise<C.AutoStart> {
    return this.#read(C.AutoStartSchema, book(id) + '/auto-start');
  }
  setAutoStart(id: string, action: C.AutoStartOptions['action']): Promise<C.AutoStart> {
    return this.#read(C.AutoStartSchema, book(id) + '/auto-start', C.AutoStartOptionsSchema.parse({ action }));
  }
  start(id: string, options: C.StartOptions = {}): Promise<C.Book> {
    return this.#read(C.BookSchema, book(id) + '/start', C.StartOptionsSchema.parse(options));
  }
  pause(id: string): Promise<C.Book> {
    return this.#read(C.BookSchema, book(id) + '/pause', {});
  }
  /** Retrieve the current final pass, including saved edits. */
  download(id: string, format: 'txt'): Promise<string>;
  download(id: string, format: 'docx'): Promise<Uint8Array>;
  download(id: string, format: DownloadFormat): Promise<string | Uint8Array>;
  async download(id: string, format: DownloadFormat): Promise<string | Uint8Array> {
    const response = await this.#request(
      book(id) + '/download?format=' + z.enum(['txt', 'docx']).parse(format),
    );
    const mime =
      format === 'txt'
        ? 'text/plain'
        : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    if (response.headers.get('content-type')?.split(';')[0] !== mime)
      throw new ApiError(
        response.status,
        'invalid_response',
        'Unexpected download type.',
        response.headers.get('x-request-id') ?? '',
        null,
      );
    return format === 'txt' ? response.text() : new Uint8Array(await response.arrayBuffer());
  }
}

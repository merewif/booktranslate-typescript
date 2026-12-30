// Generated from https://www.booktranslate.ai/developers/openapi.json

import { z } from 'zod';

export const ErrorSchema = z.strictObject({
  code: z.string().min(1),
  message: z.string().min(1),
  request_id: z.string().min(1),
});
export type Error = z.infer<typeof ErrorSchema>;

export const BalanceSchema = z.strictObject({
  /** Spendable prepaid balance in USD cents. */ available_cents: z.int().min(0),
  /** Account character credits. Separate from prepaid funds. */
  character_credits: z.int().min(0),
});
export type Balance = z.infer<typeof BalanceSchema>;

export const UploadRequestSchema = z.strictObject({
  filename: z.string().min(1).max(200).regex(new RegExp('\\.[dD][oO][cC][xX]$|\\.[pP][dD][fF]$')),
  /** Exact size in bytes of the Word or PDF original. Maximum 100 MiB. */
  size_bytes: z.int().min(1).max(104857600),
});
export type UploadRequest = z.infer<typeof UploadRequestSchema>;

export const UploadSchema = z.strictObject({
  upload_token: z.string().min(1),
  put_url: z.url(),
  put_headers: z.record(z.string(), z.string()),
  expires_at: z.iso.datetime({ offset: true }),
});
export type Upload = z.infer<typeof UploadSchema>;

export const GlossaryPairSchema = z.strictObject({
  term: z.string().min(1).max(1000).regex(new RegExp('\\S')),
  translation: z.string().min(1).max(1000).regex(new RegExp('\\S')),
});
export type GlossaryPair = z.infer<typeof GlossaryPairSchema>;

export const ManuscriptSchema = z.strictObject({
  title: z.string().min(1).max(500).regex(new RegExp('\\S')),
  author: z.string().min(1).max(500).regex(new RegExp('\\S')),
  /** Detected from the manuscript if omitted. Supply a correction when needed. */
  source_language: z.string().min(1).max(500).regex(new RegExp('\\S')).exactOptional(),
  /** Target language or custom Experimental target as entered on the upload page. */
  target_language: z.string().min(1).max(500).regex(new RegExp('\\S')),
  tier: z.enum(['lite', 'full']),
  source: z.union([
    z.strictObject({
      text: z.string().min(1),
      filename: z.string().regex(new RegExp('\\.[tT][xX][tT]$|\\.[mM][dD]$')).exactOptional(),
      upload_token: z.never().exactOptional(),
      paragraphs: z.never().exactOptional(),
    }),
    z.strictObject({
      upload_token: z.string().min(1),
      text: z.never().exactOptional(),
      filename: z.never().exactOptional(),
      paragraphs: z.never().exactOptional(),
    }),
    z.strictObject({
      paragraphs: z.array(z.string().min(1).max(7000).regex(new RegExp('\\S'))).min(1),
      /** Optional verified DOCX original only. PDFs cannot override extracted paragraphs. */
      upload_token: z.string().min(1).regex(new RegExp('\\S')).exactOptional(),
      text: z.never().exactOptional(),
      filename: z.never().exactOptional(),
    }),
  ]),
  apply_character_credits: z.boolean().exactOptional(),
  /** Use independent glossary review for this new book. With auto_start, adopt approved terms and start even if none qualify. Requires glossary permission and an enabled rollout. */
  review_glossary: z.boolean().exactOptional(),
  /** Request a single start once preparation and holds permit it. */
  auto_start: z.boolean().exactOptional(),
  is_fiction: z.boolean().exactOptional(),
  /** Instructions for the entire book. */
  custom_instructions: z.string().max(800).exactOptional(),
  /** Initial active project terms. Included in the approved manuscript. */
  glossary: z.array(GlossaryPairSchema).max(5000).exactOptional(),
  /** Explicit permission for automatic first start without active terms when analysis suggests some. Does not activate suggestions. */
  confirm_empty_glossary: z.boolean().exactOptional(),
});
export type Manuscript = z.infer<typeof ManuscriptSchema>;

export const QuoteSchema = z.strictObject({
  /** Signed approval token. Use with this exact manuscript and key. */ quote_token: z.string().min(1),
  /** Approved one-time deduction in USD cents. */
  amount_cents: z.int().min(0),
  /** Character credits deducted if this quote is accepted. */
  character_credits_used: z.int().min(0),
  /** UTC deadline to use this quote. An earlier upload deadline still applies. */
  expires_at: z.iso.datetime({ offset: true }),
  /** Required checks before translation. A free project requires free_run_approval. A PDF also requires manuscript_prep. */
  review_reasons: z.array(z.string().min(1)),
  source_language: z.string().min(1).regex(new RegExp('\\S')),
  character_count: z.int().min(1),
  paragraph_count: z.int().min(1),
});
export type Quote = z.infer<typeof QuoteSchema>;

export const PurchaseSchema = z.strictObject({
  quote_token: z.string().min(1),
  amount_cents: z.int().min(0),
  manuscript: ManuscriptSchema,
});
export type Purchase = z.infer<typeof PurchaseSchema>;

/** Next action needed from the publisher or owner. Null means no action is requested now. This field does not confer permission. Both start_translation and resume_translation use POST /projects/{id}/start. Payment and manual analysis require the website. */
export const ProjectActionRequiredSchema = z
  .enum([
    'review_glossary',
    'start_translation',
    'resume_translation',
    'complete_payment',
    'generate_analysis',
    'contact_support',
  ])
  .nullable();
export type ProjectActionRequired = z.infer<typeof ProjectActionRequiredSchema>;

export const AutoStartSchema = z.strictObject({
  auto_start: z.boolean(),
  glossary_review: z.enum(['legacy', 'pending', 'reviewing', 'paused', 'complete', 'skipped']),
  can_start_manually: z.boolean(),
});
export type AutoStart = z.infer<typeof AutoStartSchema>;

export const AutoStartOptionsSchema = z.strictObject({
  /** Enable approved term adoption and one automatic start, disable it, retry a failed review, or explicitly start a paused book with existing terms only. */
  action: z.enum(['enable', 'disable', 'retry', 'manual']),
});
export type AutoStartOptions = z.infer<typeof AutoStartOptionsSchema>;

export const BookSchema = z.strictObject({
  id: z.string().min(1),
  /** Machine-readable website state. Check action_required before starting or resuming. Use download_ready for file availability. */
  state: z.enum([
    'canceled',
    'unpaid',
    'held',
    'checking',
    'ready',
    'manual-analysis',
    'analysis-failed',
    'paused-check',
    'translating',
    'paused',
    'start',
    'preparing',
  ]),
  /** Short display label. Wording may change. */
  state_label: z.string().min(1),
  /** Human-readable explanation of the current situation. Wording may change. */
  state_description: z.string().min(1),
  action_required: ProjectActionRequiredSchema,
  tier: z.enum(['lite', 'full']),
  /** Current translation pass, starting at 1. */
  current_pass: z.int().min(1),
  total_passes: z.int().min(1),
  /** Paragraphs finished in the current pass. */
  completed_paragraphs: z.int().min(0),
  paragraph_count: z.int().min(0),
  holds: z.array(z.string().min(1)),
  analysis_available: z.boolean(),
  /** True when the final pass can be downloaded. */
  download_ready: z.boolean(),
});
export type Book = z.infer<typeof BookSchema>;

export const AnalysisSectionSchema = z.strictObject({
  section_title: z.string().exactOptional(),
  scope_description: z.string().exactOptional(),
  instruction: z.string(),
  /** First original manuscript paragraph, zero-based and inclusive. */
  paragraph_start_index: z.int().min(0),
  /** Last original manuscript paragraph, zero-based and inclusive. */
  paragraph_end_index: z.int().min(0),
});
export type AnalysisSection = z.infer<typeof AnalysisSectionSchema>;

export const RefinedChapterSchema = z.strictObject({
  /** Zero-based index into scoped_custom_instructions. */ original_chapter_index: z.int().min(0),
  /** First original paragraph, zero-based and inclusive. */
  original_chapter_start: z.int().min(0),
  /** Last original paragraph, zero-based and inclusive. */
  original_chapter_end: z.int().min(0),
  /** Chapter voice when distinct from the authorial stylistic fingerprint. */
  chapter_specific_fingerprint: z.string().nullable().exactOptional(),
  refined_sections: z.array(AnalysisSectionSchema),
  /** Number of incomplete attempts on an unfinished recovery checkpoint. */
  incomplete_attempts: z.int().min(1).exactOptional(),
});
export type RefinedChapter = z.infer<typeof RefinedChapterSchema>;

export const AnalysisSchema = z.strictObject({
  project_id: z.string().min(1),
  status: z.enum(['pending', 'generating_analysis', 'refining_chapters', 'analysis_complete', 'failed']),
  global_custom_instructions: z.string().nullable(),
  authorial_stylistic_fingerprint: z.string().nullable(),
  thematic_core: z
    .strictObject({ central_question: z.string(), central_argument: z.string() })
    .nullable(),
  voice_cheat_sheet: z.strictObject({ do: z.array(z.string()), dont: z.array(z.string()) }).nullable(),
  /** All analysis suggestions. Active project terms are exposed by the glossary endpoint. */
  glossary: z.array(z.strictObject({ original: z.string(), target: z.string() })),
  /** Original chapter or section guidance, in source order. */
  scoped_custom_instructions: z.array(AnalysisSectionSchema),
  /** All saved refinements, including partial chapters. Match by original_chapter_index. */
  refined_chapter_instructions: z.array(RefinedChapterSchema),
  analyzed_at: z.iso.datetime({ offset: true }),
  updated_at: z.iso.datetime({ offset: true }).nullable(),
});
export type Analysis = z.infer<typeof AnalysisSchema>;

export const ActiveTermSchema = z.strictObject({
  id: z.string().min(1).regex(new RegExp('\\S')),
  term: z.string().min(1).regex(new RegExp('\\S')),
  translation: z.string().min(1).regex(new RegExp('\\S')),
});
export type ActiveTerm = z.infer<typeof ActiveTermSchema>;

export const GlossarySuggestionSchema = z.strictObject({
  original: z.string().min(1).regex(new RegExp('\\S')),
  target: z.string().min(1).regex(new RegExp('\\S')),
  active: z.boolean(),
  active_translation: z.string().nullable(),
});
export type GlossarySuggestion = z.infer<typeof GlossarySuggestionSchema>;

export const GlossarySchema = z.strictObject({
  active: z.array(ActiveTermSchema),
  suggestions: z.array(GlossarySuggestionSchema),
});
export type Glossary = z.infer<typeof GlossarySchema>;

export const SaveTermsSchema = z.strictObject({
  terms: z
    .array(
      z.union([
        z.strictObject({
          term: z.string().min(1).max(1000).regex(new RegExp('\\S')),
          translation: z.string().min(1).max(1000).regex(new RegExp('\\S')),
          id: z.never().exactOptional(),
          previous_translation: z.never().exactOptional(),
        }),
        z.strictObject({
          id: z.string().min(1).regex(new RegExp('\\S')),
          term: z.string().min(1).max(1000).regex(new RegExp('\\S')),
          translation: z.string().min(1).max(1000).regex(new RegExp('\\S')),
          previous_translation: z.string().min(1).max(1000).regex(new RegExp('\\S')),
        }),
      ]),
    )
    .min(1)
    .max(50),
});
export type SaveTerms = z.infer<typeof SaveTermsSchema>;

export const RemoveTermsSchema = z.strictObject({
  terms: z
    .array(
      z.strictObject({
        id: z.string().min(1).regex(new RegExp('\\S')),
        term: z.string().min(1).max(1000).regex(new RegExp('\\S')),
        translation: z.string().min(1).max(1000).regex(new RegExp('\\S')),
      }),
    )
    .min(1)
    .max(50),
});
export type RemoveTerms = z.infer<typeof RemoveTermsSchema>;

export const SavedTermsSchema = z.strictObject({ saved: z.array(ActiveTermSchema) });
export type SavedTerms = z.infer<typeof SavedTermsSchema>;

export const RemovedTermsSchema = z.strictObject({ removed: z.array(ActiveTermSchema) });
export type RemovedTerms = z.infer<typeof RemovedTermsSchema>;

export const StartOptionsSchema = z.strictObject({
  confirm_empty_glossary: z.boolean().exactOptional(),
});
export type StartOptions = z.infer<typeof StartOptionsSchema>;

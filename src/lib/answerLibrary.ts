export interface ApprovedLibraryEntry {
  question_id: string
  questionnaire_id: string
  questionnaire_title: string
  question_text: string
  answer_text: string
  updated_at: string
}

export interface LibraryMatchSuggestion {
  entry: ApprovedLibraryEntry
  score: number
}

const STOP_WORDS = new Set([
  'the',
  'and',
  'for',
  'are',
  'you',
  'your',
  'with',
  'that',
  'this',
  'have',
  'has',
  'from',
  'does',
  'what',
  'how',
  'when',
  'where',
  'all',
  'any',
  'can',
  'will',
  'into',
  'about',
  'our',
  'their',
  'please',
  'describe',
  'explain',
  'provide',
])

function tokenize(text: string): Set<string> {
  const words = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]+/g, ' ')
    .split(/\s+/)
    .filter((word) => word.length >= 3 && !STOP_WORDS.has(word))
  return new Set(words)
}

function jaccardSimilarity(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0
  let intersection = 0
  for (const token of a) {
    if (b.has(token)) intersection += 1
  }
  const union = a.size + b.size - intersection
  return union === 0 ? 0 : intersection / union
}

/**
 * Finds the best reusable approved answers from previous questionnaires using
 * deterministic token overlap (zero external API calls, zero hallucinations).
 */
export function findMatchingApprovedAnswers(
  questionText: string,
  library: ApprovedLibraryEntry[],
  excludeQuestionId?: string,
  limit = 3,
): LibraryMatchSuggestion[] {
  const queryTokens = tokenize(questionText)
  if (queryTokens.size === 0) return []

  const scored: LibraryMatchSuggestion[] = []
  for (const entry of library) {
    if (entry.question_id === excludeQuestionId) continue
    const candidateTokens = tokenize(entry.question_text)
    const similarity = jaccardSimilarity(queryTokens, candidateTokens)
    if (similarity >= 0.18) {
      scored.push({
        entry,
        score: Math.round(similarity * 100),
      })
    }
  }

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
}

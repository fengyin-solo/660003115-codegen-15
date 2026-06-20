export interface NFAState {
  id: number
  isStart: boolean
  isAccept: boolean
  x: number
  y: number
}

export interface NFATransition {
  from: number
  to: number
  symbol: string | null // null = epsilon
  label: string
}

export interface NFA {
  states: NFAState[]
  transitions: NFATransition[]
  startState: number
  acceptStates: number[]
}

export interface MatchStep {
  stepIndex: number
  charIndex: number
  char: string
  currentState: number
  nextState: number
  transition: string
  isBacktrack: boolean
  isMatch: boolean
}

export interface MatchResult {
  matched: boolean
  matchText: string
  groups: string[]
  steps: MatchStep[]
  backtracks: number
  totalSteps: number
  duration: number
}

export interface RegexTemplate {
  name: string
  pattern: string
  description: string
  testString: string
  category: string
}

export interface ASTNode {
  type: 'char' | 'star' | 'plus' | 'question' | 'or' | 'concat' | 'group' | 'dot' | 'anchor' | 'charclass' | 'digit' | 'word' | 'space'
  value?: string
  children?: ASTNode[]
  groupIndex?: number
}

export interface ExpressionSegment {
  id: number
  text: string
  type: ASTNode['type'] | 'quantifier' | 'escape'
  explanation: string
  example?: string
  startPos: number
  endPos: number
}

export interface TutorialStep {
  id: number
  phase: 'intro' | 'structure' | 'state' | 'match' | 'conclusion'
  title: string
  description: string
  highlightedSegmentIds?: number[]
  highlightedStates?: number[]
  highlightedTransitions?: { from: number; to: number }[]
  matchStepIndex?: number
  code?: string
}

export interface TutorialData {
  pattern: string
  testString: string
  segments: ExpressionSegment[]
  steps: TutorialStep[]
  currentStepIndex: number
  isPlaying: boolean
}

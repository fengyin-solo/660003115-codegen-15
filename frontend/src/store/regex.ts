import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { NFA, MatchResult, MatchStep, RegexTemplate, ASTNode, ExpressionSegment, TutorialStep, TutorialData } from '../types'

const GROUP_COLORS = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#3b82f6', '#8b5cf6', '#ec4899', '#14b8a6']

export const TEMPLATES: RegexTemplate[] = [
  { name: '邮箱地址', pattern: '^([a-zA-Z0-9._%+-]+)@([a-zA-Z0-9.-]+)\\.([a-zA-Z]{2,})$', description: '匹配标准邮箱格式：用户名@域名.顶级域', testString: 'user@example.com admin@mail.org test.user+tag@sub.domain.co.uk', category: '常用' },
  { name: 'URL链接', pattern: '^(https?)://([^/:]+)(?::(\\d+))?(.*)$', description: '匹配HTTP/HTTPS URL：协议://主机:端口/路径', testString: 'https://www.example.com:8080/path/to/page http://localhost:3000/api', category: '常用' },
  { name: 'IPv4地址', pattern: '^(\\d{1,3})\\.(\\d{1,3})\\.(\\d{1,3})\\.(\\d{1,3})$', description: '匹配IPv4地址四段数字', testString: '192.168.1.1 10.0.0.1 255.255.255.0', category: '常用' },
  { name: '日期格式', pattern: '^(\\d{4})-(\\d{2})-(\\d{2})$', description: '匹配YYYY-MM-DD日期', testString: '2024-01-15 1999-12-31 2025-06-06', category: '常用' },
  { name: '手机号码', pattern: '^1[3-9]\\d{9}$', description: '匹配中国大陆手机号', testString: '13800138000 15912345678 18600000000', category: '常用' },
  { name: '身份证号', pattern: '^(\\d{6})(\\d{4})(\\d{2})(\\d{2})(\\d{3})([0-9Xx])$', description: '18位身份证：地区码+出生日期+顺序码+校验码', testString: '11010119900101001X 440304200512120039', category: '常用' },
  { name: '十六进制颜色', pattern: '^#?([0-9a-fA-F]{6}|[0-9a-fA-F]{3})$', description: '匹配#RGB或#RRGGBB格式', testString: '#FF5733 #abc #1A2B3C ff0000', category: '前端' },
  { name: '邮政编码', pattern: '^\\d{6}$', description: '6位中国邮编', testString: '100000 518000 200120', category: '常用' },
  { name: '浮点数', pattern: '^-?\\d+\\.\\d+$', description: '匹配带小数点的数字', testString: '3.14 -0.5 100.0', category: '数字' },
  { name: '科学计数法', pattern: '^-?\\d+(\\.\\d+)?[eE][+-]?\\d+$', description: '匹配科学计数法数字', testString: '1.5e10 -2.3E-4 6.022e23', category: '数字' },
  { name: 'MAC地址', pattern: '^([0-9A-Fa-f]{2}[:-]){5}[0-9A-Fa-f]{2}$', description: '匹配MAC地址XX:XX:XX:XX:XX:XX', testString: '00:1A:2B:3C:4D:5E AA-BB-CC-DD-EE-FF', category: '网络' },
  { name: 'UUID', pattern: '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$', description: '标准UUID格式', testString: '550e8400-e29b-41d4-a716-446655440000', category: '网络' },
  { name: 'QQ号', pattern: '^[1-9]\\d{4,10}$', description: '5-11位QQ号', testString: '12345 10000 1234567890', category: '常用' },
  { name: '密码强度', pattern: '^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[@$!%*?&])[A-Za-z\\d@$!%*?&]{8,}$', description: '至少8位含大小写字母数字特殊字符', testString: 'Passw0rd! Str0ng@Pass', category: '安全' },
  { name: '中文姓名', pattern: '^[\\u4e00-\\u9fa5]{2,4}$', description: '2-4位中文字符', testString: '张三 李世明 王小明', category: '常用' },
  { name: '车牌号', pattern: '^[京津沪渝冀豫云辽黑湘皖鲁新苏浙赣鄂桂甘晋蒙陕吉闽贵粤川青藏琼宁][A-Z][A-HJ-NP-Z0-9]{5}$', description: '中国车牌格式', testString: '京A12345 沪B6789X', category: '常用' },
  { name: 'HTML标签', pattern: '<(\\w+)(\\s[^>]*)?>(.*?)</\\1>', description: '匹配HTML开闭标签对', testString: '<div class="x">content</div> <span>text</span>', category: '前端' },
  { name: '文件扩展名', pattern: '^.+\\.(\\w+)$', description: '提取文件扩展名', testString: 'image.png doc.pdf index.html', category: '前端' },
  { name: '经纬度', pattern: '^(\\-?\\d{1,3}\\.\\d+)\\s*,\\s*(\\-?\\d{1,3}\\.\\d+)$', description: '匹配经纬度坐标', testString: '116.404,39.915 -73.9857,40.7484', category: '地理' },
  { name: '版本号', pattern: '^(\\d+)\\.(\\d+)\\.(\\d+)(?:-(\\w+))?$', description: '语义化版本号x.y.z-tag', testString: '1.0.0 2.3.1-beta 10.20.30', category: '常用' },
  { name: '时间格式', pattern: '^([01]?\\d|2[0-3]):([0-5]\\d)(?::([0-5]\\d))?$', description: 'HH:MM或HH:MM:SS', testString: '14:30 23:59:59 00:00', category: '常用' }
]

interface StateNode {
  id: number
  isAccept: boolean
  transitions: Map<string, number[]>
  epsilonTransitions: number[]
}

function buildNFA(pattern: string): { states: StateNode[]; startState: number; acceptStates: number[] } {
  const states: StateNode[] = []
  let stateCounter = 0
  let pos = 0
  let groupCount = 0

  function newState(): number {
    const id = stateCounter++
    states.push({ id, isAccept: false, transitions: new Map(), epsilonTransitions: [] })
    return id
  }

  function addTransition(from: number, symbol: string, to: number) {
    if (!states[from].transitions.has(symbol)) {
      states[from].transitions.set(symbol, [])
    }
    states[from].transitions.get(symbol)!.push(to)
  }

  function addEpsilon(from: number, to: number) {
    states[from].epsilonTransitions.push(to)
  }

  function parseCharClass(): (ch: string) => boolean {
    const negative = pattern[pos] === '^'
    if (negative) pos++
    const ranges: [string, string][] = []
    const chars: string[] = []
    while (pos < pattern.length && pattern[pos] !== ']') {
      if (pattern[pos + 1] === '-' && pattern[pos + 2] && pattern[pos + 2] !== ']') {
        ranges.push([pattern[pos], pattern[pos + 2]])
        pos += 3
      } else {
        chars.push(pattern[pos])
        pos++
      }
    }
    pos++ // skip ]
    return (ch: string) => {
      if (negative) {
        return !chars.includes(ch) && !ranges.some(([s, e]) => ch >= s && ch <= e)
      }
      return chars.includes(ch) || ranges.some(([s, e]) => ch >= s && ch <= e)
    }
  }

  function parseConcat(): [number, number] {
    let start = newState()
    let end = start
    while (pos < pattern.length && !['|', ')'].includes(pattern[pos])) {
      let segStart: number, segEnd: number
      const ch = pattern[pos]
      if (ch === '(') {
        pos++
        groupCount++
        if (pattern[pos] === '?') {
          pos++
          if (pattern[pos] === ':') { pos++; }
          const [s, e] = parseOr()
          segStart = s; segEnd = e
        } else {
          const [s, e] = parseOr()
          segStart = s; segEnd = e
        }
        pos++ // skip )
      } else if (ch === '[') {
        pos++
        segStart = newState()
        segEnd = newState()
        const matcher = parseCharClass()
        addTransition(segStart, '__class_' + segStart, segEnd)
        ;(states[segEnd] as any)._matcher = matcher
      } else if (ch === '.') {
        segStart = newState()
        segEnd = newState()
        addTransition(segStart, '__dot', segEnd)
        pos++
      } else if (ch === '\\') {
        pos++
        const escaped = pattern[pos]
        segStart = newState()
        segEnd = newState()
        if (escaped === 'd') addTransition(segStart, '__digit', segEnd)
        else if (escaped === 'w') addTransition(segStart, '__word', segEnd)
        else if (escaped === 's') addTransition(segStart, '__space', segEnd)
        else addTransition(segStart, escaped, segEnd)
        pos++
      } else if (ch === '^' || ch === '$') {
        segStart = newState()
        segEnd = segStart
        pos++
      } else {
        segStart = newState()
        segEnd = newState()
        addTransition(segStart, ch, segEnd)
        pos++
      }

      // Handle quantifiers
      while (pos < pattern.length && ['*', '+', '?', '{'].includes(pattern[pos])) {
        const q = pattern[pos]
        if (q === '{') {
          while (pos < pattern.length && pattern[pos] !== '}') pos++
          pos++
        } else {
          pos++
        }
        const qStart = newState()
        const qEnd = newState()
        addEpsilon(qStart, segStart)
        if (q === '*') { addEpsilon(qStart, qEnd); addEpsilon(segEnd, qEnd); addEpsilon(segEnd, segStart) }
        else if (q === '+') { addEpsilon(segEnd, qEnd); addEpsilon(segEnd, segStart) }
        else if (q === '?') { addEpsilon(qStart, qEnd); addEpsilon(segEnd, qEnd) }
        segStart = qStart; segEnd = qEnd
        if (pos < pattern.length && pattern[pos] === '?') pos++ // lazy
      }

      if (end !== segStart) addEpsilon(end, segStart)
      end = segEnd
    }
    return [start, end]
  }

  function parseOr(): [number, number] {
    const [s1, e1] = parseConcat()
    let start = s1, end = e1
    while (pos < pattern.length && pattern[pos] === '|') {
      pos++
      const [s2, e2] = parseConcat()
      const ns = newState(), ne = newState()
      addEpsilon(ns, start); addEpsilon(ns, s2)
      addEpsilon(end, ne); addEpsilon(e2, ne)
      start = ns; end = ne
    }
    return [start, end]
  }

  const [startState, acceptState] = parseOr()
  states[acceptState].isAccept = true
  return { states, startState, acceptStates: [acceptState] }
}

function epsilonClosure(states: StateNode[], stateId: number): Set<number> {
  const closure = new Set<number>([stateId])
  const stack = [stateId]
  while (stack.length) {
    const s = stack.pop()!
    for (const next of states[s].epsilonTransitions) {
      if (!closure.has(next)) {
        closure.add(next)
        stack.push(next)
      }
    }
  }
  return closure
}

function matchTransition(state: StateNode, symbol: string): number[] {
  const results: number[] = []
  for (const [sym, targets] of state.transitions) {
    if (sym === symbol) { results.push(...targets); continue }
    if (sym === '__dot' && symbol !== '\n') { results.push(...targets); continue }
    if (sym === '__digit' && /\d/.test(symbol)) { results.push(...targets); continue }
    if (sym === '__word' && /\w/.test(symbol)) { results.push(...targets); continue }
    if (sym === '__space' && /\s/.test(symbol)) { results.push(...targets); continue }
    if (sym.startsWith('__class_')) {
      const matcher = (state as any)._matcher
      if (matcher && matcher(symbol)) results.push(...targets)
    }
  }
  return results
}

function runMatch(states: StateNode[], startState: number, input: string): MatchResult {
  const steps: MatchStep[] = []
  let backtracks = 0
  let stepIndex = 0
  const startTime = performance.now()

  // Try to match from each position
  for (let startPos = 0; startPos <= input.length; startPos++) {
    let currentStates = Array.from(epsilonClosure(states, startState))
    let matched = false
    let matchEnd = startPos

    for (let i = startPos; i < input.length; i++) {
      const char = input[i]
      const nextStates: number[] = []
      const seen = new Set<number>()

      for (const s of currentStates) {
        const targets = matchTransition(states[s], char)
        for (const t of targets) {
          const closure = epsilonClosure(states, t)
          for (const c of closure) {
            if (!seen.has(c)) {
              seen.add(c)
              nextStates.push(c)
              steps.push({
                stepIndex: stepIndex++,
                charIndex: i,
                char,
                currentState: s,
                nextState: c,
                transition: char,
                isBacktrack: false,
                isMatch: true
              })
            }
          }
        }
      }

      if (nextStates.length === 0) {
        if (currentStates.some(s => states[s].isAccept)) { matched = true; matchEnd = i; break }
        backtracks++
        steps.push({
          stepIndex: stepIndex++,
          charIndex: i,
          char,
          currentState: currentStates[0] || -1,
          nextState: -1,
          transition: 'FAIL',
          isBacktrack: true,
          isMatch: false
        })
        break
      }
      currentStates = nextStates
      if (currentStates.some(s => states[s].isAccept)) { matched = true; matchEnd = i + 1 }
    }

    if (matched || (startPos === input.length && currentStates.some(s => states[s].isAccept))) {
      const matchText = input.substring(startPos, matchEnd)
      const duration = performance.now() - startTime
      return {
        matched: true,
        matchText,
        groups: [matchText],
        steps,
        backtracks,
        totalSteps: stepIndex,
        duration: Math.round(duration * 100) / 100
      }
    }
  }

  const duration = performance.now() - startTime
  return { matched: false, matchText: '', groups: [], steps, backtracks, totalSteps: stepIndex, duration: Math.round(duration * 100) / 100 }
}

export function computeNFA(nfaResult: ReturnType<typeof buildNFA>): NFA {
  const nodes = nfaResult.states.map((s, i) => ({
    id: s.id,
    isStart: i === nfaResult.startState,
    isAccept: nfaResult.acceptStates.includes(s.id),
    x: 0, y: 0
  }))

  // Layout: circular
  const cx = 400, cy = 300, radius = 200
  nodes.forEach((n, i) => {
    const angle = (i / nodes.length) * Math.PI * 2
    n.x = cx + Math.cos(angle) * radius
    n.y = cy + Math.sin(angle) * radius
  })

  const transitions: any[] = []
  nfaResult.states.forEach(s => {
    s.transitions.forEach((targets, symbol) => {
      targets.forEach(t => {
        transitions.push({ from: s.id, to: t, symbol: symbol.startsWith('__') ? symbol.replace('__', '') : symbol, label: symbol.startsWith('__') ? symbol.replace('__', '') : symbol })
      })
    })
    s.epsilonTransitions.forEach(t => {
      transitions.push({ from: s.id, to: t, symbol: null, label: 'ε' })
    })
  })

  return { states: nodes, transitions, startState: nfaResult.startState, acceptStates: nfaResult.acceptStates }
}

export function parseAST(pattern: string): ASTNode {
  let pos = 0
  let groupIdx = 0

  function parseAtom(): ASTNode {
    const ch = pattern[pos]
    if (ch === '(') {
      pos++
      if (pattern[pos] === '?') { pos++; if (pattern[pos] === ':') pos++ }
      else groupIdx++
      const node = parseOr()
      if (pattern[pos] === ')') pos++
      return { type: 'group', children: [node], groupIndex: groupIdx }
    }
    if (ch === '[') {
      pos++
      let cls = ''
      while (pos < pattern.length && pattern[pos] !== ']') { cls += pattern[pos]; pos++ }
      pos++
      return { type: 'charclass', value: cls }
    }
    if (ch === '.') { pos++; return { type: 'dot' } }
    if (ch === '\\') {
      pos++
      const e = pattern[pos]; pos++
      if (e === 'd') return { type: 'digit' }
      if (e === 'w') return { type: 'word' }
      if (e === 's') return { type: 'space' }
      return { type: 'char', value: e }
    }
    if (ch === '^' || ch === '$') { pos++; return { type: 'anchor', value: ch } }
    pos++
    return { type: 'char', value: ch }
  }

  function parseQuantifier(): ASTNode {
    let node = parseAtom()
    while (pos < pattern.length && ['*', '+', '?', '{'].includes(pattern[pos])) {
      const q = pattern[pos]
      if (q === '{') {
        while (pos < pattern.length && pattern[pos] !== '}') pos++
        pos++
      } else {
        pos++
      }
      const type = q === '*' ? 'star' : q === '+' ? 'plus' : 'question'
      node = { type, children: [node] }
      if (pos < pattern.length && pattern[pos] === '?') pos++
    }
    return node
  }

  function parseConcat(): ASTNode {
    const nodes: ASTNode[] = []
    while (pos < pattern.length && !['|', ')'].includes(pattern[pos])) {
      nodes.push(parseQuantifier())
    }
    if (nodes.length === 1) return nodes[0]
    return { type: 'concat', children: nodes }
  }

  function parseOr(): ASTNode {
    let left = parseConcat()
    while (pos < pattern.length && pattern[pos] === '|') {
      pos++
      const right = parseConcat()
      left = { type: 'or', children: [left, right] }
    }
    return left
  }

  return parseOr()
}

function getTypeExplanation(type: ExpressionSegment['type'], value?: string): string {
  const explanations: Record<string, string> = {
    char: `匹配单个字符 '${value}'`,
    dot: '匹配除换行符外的任意单个字符',
    digit: '匹配任意数字字符 (0-9)',
    word: '匹配单词字符 (字母、数字、下划线)',
    space: '匹配任意空白字符 (空格、制表符、换行等)',
    charclass: `匹配字符集合 [${value}] 中的任意一个字符`,
    anchor: value === '^' ? '匹配字符串的开头位置' : '匹配字符串的结尾位置',
    group: value ? `捕获分组 #${value}：将括号内的匹配结果保存到分组中` : '捕获分组：将括号内的匹配结果保存到分组中',
    or: '或运算：匹配左边或右边的表达式',
    concat: '连接运算：按顺序依次匹配',
    star: '匹配前面的元素 0 次或多次 (贪婪模式)',
    plus: '匹配前面的元素 1 次或多次 (贪婪模式)',
    question: '匹配前面的元素 0 次或 1 次 (可选)',
    quantifier: '量词：控制前面元素的重复次数',
    escape: `转义字符：匹配特殊字符 '${value}' 本身`
  }
  return explanations[type] || `${type} 元素`
}

function getTypeExample(type: ExpressionSegment['type'], value?: string): string {
  const examples: Record<string, string> = {
    char: `'a' 匹配字符 a`,
    dot: `'.' 可匹配 'a'、'1'、'#' 等`,
    digit: `'\\d' 可匹配 '0'-'9'`,
    word: `'\\w' 可匹配字母、数字、下划线`,
    space: `'\\s' 匹配空格、Tab等`,
    charclass: `'[${value || 'abc'}]' 匹配其中任一字符`,
    anchor: value === '^' ? `'^abc' 匹配以 abc 开头的字符串` : `'abc$' 匹配以 abc 结尾的字符串`,
    group: `'(abc)' 匹配 abc 并保存为分组`,
    or: `'a|b' 匹配 a 或 b`,
    concat: `'ab' 先匹配 a 再匹配 b`,
    star: `'a*' 匹配 '', 'a', 'aa', 'aaa'...`,
    plus: `'a+' 匹配 'a', 'aa', 'aaa'...`,
    question: `'a?' 匹配 '' 或 'a'`,
    quantifier: `'a{2,4}' 匹配 'aa','aaa','aaaa'`,
    escape: `'\\.' 匹配点号本身而非任意字符`
  }
  return examples[type] || ''
}

export function parseExpressionSegments(pattern: string): ExpressionSegment[] {
  const segments: ExpressionSegment[] = []
  let pos = 0
  let id = 0

  while (pos < pattern.length) {
    const ch = pattern[pos]

    if (ch === '^' || ch === '$') {
      segments.push({
        id: id++,
        text: ch,
        type: 'anchor',
        explanation: getTypeExplanation('anchor', ch),
        example: getTypeExample('anchor', ch),
        startPos: pos,
        endPos: pos + 1
      })
      pos++
    } else if (ch === '.') {
      segments.push({
        id: id++,
        text: '.',
        type: 'dot',
        explanation: getTypeExplanation('dot'),
        example: getTypeExample('dot'),
        startPos: pos,
        endPos: pos + 1
      })
      pos++
    } else if (ch === '\\') {
      pos++
      const escaped = pattern[pos]
      let type: ExpressionSegment['type'] = 'escape'
      let value = escaped
      if (escaped === 'd') { type = 'digit' }
      else if (escaped === 'w') { type = 'word' }
      else if (escaped === 's') { type = 'space' }
      else { type = 'escape'; value = escaped }
      segments.push({
        id: id++,
        text: '\\' + escaped,
        type,
        explanation: getTypeExplanation(type, value),
        example: getTypeExample(type, value),
        startPos: pos - 1,
        endPos: pos + 1
      })
      pos++
    } else if (ch === '[') {
      const start = pos
      pos++
      let cls = ''
      if (pattern[pos] === '^') { cls += '^'; pos++ }
      while (pos < pattern.length && pattern[pos] !== ']') {
        cls += pattern[pos]
        pos++
      }
      pos++
      segments.push({
        id: id++,
        text: pattern.substring(start, pos),
        type: 'charclass',
        explanation: getTypeExplanation('charclass', cls),
        example: getTypeExample('charclass', cls),
        startPos: start,
        endPos: pos
      })
    } else if (ch === '(') {
      const start = pos
      pos++
      let depth = 1
      let hasNonCapture = false
      if (pattern[pos] === '?' && pattern[pos + 1] === ':') { hasNonCapture = true; pos += 2 }
      while (pos < pattern.length && depth > 0) {
        if (pattern[pos] === '(') depth++
        else if (pattern[pos] === ')') depth--
        if (depth > 0) pos++
      }
      pos++
      segments.push({
        id: id++,
        text: pattern.substring(start, pos),
        type: 'group',
        explanation: hasNonCapture ? '非捕获分组：用于分组但不保存匹配结果' : getTypeExplanation('group', String(id)),
        example: getTypeExample('group'),
        startPos: start,
        endPos: pos
      })
    } else if (ch === '|') {
      segments.push({
        id: id++,
        text: '|',
        type: 'or',
        explanation: getTypeExplanation('or'),
        example: getTypeExample('or'),
        startPos: pos,
        endPos: pos + 1
      })
      pos++
    } else if (['*', '+', '?', '{'].includes(ch)) {
      const start = pos
      if (ch === '{') {
        while (pos < pattern.length && pattern[pos] !== '}') pos++
        pos++
      } else {
        pos++
      }
      if (pos < pattern.length && pattern[pos] === '?') pos++
      const qText = pattern.substring(start, pos)
      let qType: ExpressionSegment['type'] = 'quantifier'
      if (qText === '*' || qText === '*?') qType = 'star'
      else if (qText === '+' || qText === '+?') qType = 'plus'
      else if (qText === '?' || qText === '??') qType = 'question'
      segments.push({
        id: id++,
        text: qText,
        type: qType,
        explanation: getTypeExplanation(qType) + (qText.endsWith('?') && qText.length > 1 ? ' (惰性模式)' : ''),
        example: getTypeExample(qType),
        startPos: start,
        endPos: pos
      })
    } else {
      segments.push({
        id: id++,
        text: ch,
        type: 'char',
        explanation: getTypeExplanation('char', ch),
        example: getTypeExample('char', ch),
        startPos: pos,
        endPos: pos + 1
      })
      pos++
    }
  }

  return segments
}

export function generateTutorialSteps(
  pattern: string,
  testString: string,
  segments: ExpressionSegment[],
  nfa: NFA | null,
  matchResult: MatchResult | null
): TutorialStep[] {
  const steps: TutorialStep[] = []
  let stepId = 0

  steps.push({
    id: stepId++,
    phase: 'intro',
    title: '欢迎来到正则表达式教学模式',
    description: `本教程将逐步为你讲解正则表达式 \`${pattern}\` 的结构和工作原理。\n\n测试字符串：\`${testString}\`\n\n我们将经历以下阶段：\n1. 表达式结构解析 - 拆解每个组成部分的含义\n2. NFA 状态机构建 - 了解状态机如何工作\n3. 匹配过程演示 - 逐步观察字符匹配和状态转移\n4. 结果总结 - 回顾匹配结果`,
    code: pattern
  })

  steps.push({
    id: stepId++,
    phase: 'structure',
    title: '表达式整体结构',
    description: `该正则表达式共包含 ${segments.length} 个组成部分：\n\n${segments.map((s, i) => `${i + 1}. \`${s.text}\` - ${s.type}`).join('\n')}\n\n接下来我们逐一讲解每个部分。`,
    highlightedSegmentIds: segments.map(s => s.id),
    code: pattern
  })

  segments.forEach((seg, idx) => {
    steps.push({
      id: stepId++,
      phase: 'structure',
      title: `第 ${idx + 1} 部分：${seg.text}`,
      description: `**类型**: ${seg.type}\n\n**作用**: ${seg.explanation}\n\n${seg.example ? `**示例**: ${seg.example}` : ''}`,
      highlightedSegmentIds: [seg.id],
      code: pattern
    })
  })

  if (nfa) {
    steps.push({
      id: stepId++,
      phase: 'state',
      title: 'NFA 状态机总览',
      description: `正则表达式被编译为一个非确定性有限自动机 (NFA)：\n\n- **状态总数**: ${nfa.states.length} 个状态\n- **起始状态**: 状态 ${nfa.startState} (青色)\n- **接受状态**: ${nfa.acceptStates.map(s => '状态 ' + s).join(', ')} (绿色)\n- **转移边数**: ${nfa.transitions.length} 条\n\n匹配过程就是从起始状态出发，沿着转移边前进，看能否到达接受状态。`,
      highlightedStates: [nfa.startState, ...nfa.acceptStates],
      code: pattern
    })

    if (nfa.transitions.length > 0) {
      const sampleTransitions = nfa.transitions.slice(0, Math.min(5, nfa.transitions.length))
      steps.push({
        id: stepId++,
        phase: 'state',
        title: '状态转移示例',
        description: `以下是状态机中的关键转移：\n\n${sampleTransitions.map(t => `- 状态 ${t.from} → 状态 ${t.to}，通过 ${t.label === 'ε' ? 'ε (空转移，无需字符)' : '字符 `' + t.label + '`'}`).join('\n')}\n\n${nfa.transitions.length > 5 ? `...还有 ${nfa.transitions.length - 5} 条转移` : ''}`,
        highlightedTransitions: sampleTransitions.map(t => ({ from: t.from, to: t.to })),
        code: pattern
      })
    }
  }

  if (matchResult && matchResult.steps.length > 0) {
    steps.push({
      id: stepId++,
      phase: 'match',
      title: '匹配过程开始',
      description: matchResult.matched
        ? `匹配成功！共执行了 ${matchResult.steps.length} 步，经历 ${matchResult.backtracks} 次回溯。\n\n匹配到的文本: \`${matchResult.matchText}\`\n\n现在我们逐步演示匹配过程...`
        : `匹配失败！共执行了 ${matchResult.steps.length} 步，经历 ${matchResult.backtracks} 次回溯。\n\n让我们看看匹配过程中发生了什么...`,
      matchStepIndex: 0,
      code: pattern
    })

    const keySteps: number[] = []
    const stepCount = matchResult.steps.length
    if (stepCount <= 10) {
      for (let i = 0; i < stepCount; i++) keySteps.push(i)
    } else {
      keySteps.push(0)
      const step = Math.floor(stepCount / 6)
      for (let i = step; i < stepCount - 1; i += step) {
        keySteps.push(i)
      }
      keySteps.push(stepCount - 1)
      for (let i = 0; i < stepCount; i++) {
        if (matchResult.steps[i].isBacktrack && !keySteps.includes(i)) {
          keySteps.push(i)
        }
      }
      keySteps.sort((a, b) => a - b)
    }

    keySteps.forEach(idx => {
      const s = matchResult.steps[idx]
      const transitions = nfa?.transitions.filter(t => t.from === s.currentState && t.to === s.nextState) || []
      steps.push({
        id: stepId++,
        phase: 'match',
        title: `匹配步骤 #${idx + 1}${s.isBacktrack ? ' - 回溯发生' : ''}`,
        description: s.isBacktrack
          ? `**回溯发生！**\n\n- 当前位置: 第 ${s.charIndex} 个字符 \`${s.char}\`\n- 当前状态: 状态 ${s.currentState}\n- 原因: 无法找到有效的转移，需要回退到上一个决策点重新尝试`
          : `- 当前位置: 第 ${s.charIndex} 个字符 \`${s.char}\`\n- 状态转移: 状态 ${s.currentState} → 状态 ${s.nextState}\n- 匹配字符: \`${s.char}\`\n- 转移标签: \`${s.transition}\`\n\n${transitions.length > 0 ? `这是一条有效的转移路径。` : ''}`,
        matchStepIndex: idx,
        highlightedStates: s.currentState >= 0 ? [s.currentState] : [],
        highlightedTransitions: transitions.length > 0 ? transitions.map(t => ({ from: t.from, to: t.to })) : undefined,
        code: pattern
      })
    })
  }

  steps.push({
    id: stepId++,
    phase: 'conclusion',
    title: '教学总结',
    description: matchResult
      ? `**匹配结果**: ${matchResult.matched ? '✅ 匹配成功' : '❌ 匹配失败'}\n\n**统计数据**:\n- 总步数: ${matchResult.totalSteps}\n- 回溯次数: ${matchResult.backtracks}\n- 耗时: ${matchResult.duration}ms\n${matchResult.matched ? `\n**匹配文本**: \`${matchResult.matchText}\`` : ''}\n\n你现在应该对正则表达式的工作原理有了更深入的理解！可以尝试修改表达式或测试字符串，或者使用模板库中的其他模式继续学习。`
      : '教学演示已完成。你可以尝试修改正则表达式或测试字符串来观察不同的匹配过程。',
    code: pattern
  })

  return steps
}

export const useRegexStore = defineStore('regex', () => {
  const pattern = ref('^([a-zA-Z0-9._%+-]+)@([a-zA-Z0-9.-]+)\\.([a-zA-Z]{2,})$')
  const testString = ref('user@example.com admin@mail.org invalid-email')
  const currentStep = ref(0)
  const isPlaying = ref(false)
  const nfa = ref<NFA | null>(null)
  const matchResult = ref<MatchResult | null>(null)
  const ast = ref<ASTNode | null>(null)
  const error = ref('')
  const selectedTemplate = ref<string>('')

  const tutorialMode = ref(false)
  const tutorialSegments = ref<ExpressionSegment[]>([])
  const tutorialSteps = ref<TutorialStep[]>([])
  const tutorialCurrentStepIndex = ref(0)
  const tutorialIsPlaying = ref(false)
  let tutorialPlayInterval: ReturnType<typeof setInterval> | null = null

  const groupColors = GROUP_COLORS

  const matchHighlight = computed(() => {
    if (!matchResult.value || !matchResult.value.matched) return null
    const matchText = matchResult.value.matchText
    const idx = testString.value.indexOf(matchText)
    if (idx === -1) return null
    return {
      before: testString.value.substring(0, idx),
      match: matchText,
      after: testString.value.substring(idx + matchText.length)
    }
  })

  const currentTutorialStep = computed(() => {
    if (tutorialSteps.value.length === 0) return null
    return tutorialSteps.value[tutorialCurrentStepIndex.value]
  })

  const tutorialHighlightedStates = computed(() => {
    const step = currentTutorialStep.value
    if (!step || !step.highlightedStates) return new Set<number>()
    return new Set(step.highlightedStates)
  })

  const tutorialHighlightedTransitions = computed(() => {
    const step = currentTutorialStep.value
    if (!step || !step.highlightedTransitions) return new Set<string>()
    return new Set(step.highlightedTransitions.map(t => `${t.from}->${t.to}`))
  })

  const tutorialHighlightedSegments = computed(() => {
    const step = currentTutorialStep.value
    if (!step || !step.highlightedSegmentIds) return new Set<number>()
    return new Set(step.highlightedSegmentIds)
  })

  function execute() {
    error.value = ''
    try {
      const built = buildNFA(pattern.value)
      nfa.value = computeNFA(built)
      matchResult.value = runMatch(built.states, built.startState, testString.value)
      ast.value = parseAST(pattern.value)
      currentStep.value = 0
      tutorialSegments.value = parseExpressionSegments(pattern.value)
      tutorialSteps.value = generateTutorialSteps(
        pattern.value,
        testString.value,
        tutorialSegments.value,
        nfa.value,
        matchResult.value
      )
      tutorialCurrentStepIndex.value = 0
    } catch (e: any) {
      error.value = e.message || '正则表达式解析错误'
      nfa.value = null
      matchResult.value = null
      ast.value = null
      tutorialSegments.value = []
      tutorialSteps.value = []
    }
  }

  function setPattern(p: string) {
    pattern.value = p
    execute()
  }

  function setTestString(s: string) {
    testString.value = s
    execute()
  }

  function applyTemplate(t: RegexTemplate) {
    pattern.value = t.pattern
    testString.value = t.testString
    selectedTemplate.value = t.name
    execute()
  }

  function stepForward() {
    if (matchResult.value && currentStep.value < matchResult.value.steps.length - 1) {
      currentStep.value++
    }
  }

  function stepBackward() {
    if (currentStep.value > 0) currentStep.value--
  }

  function resetStep() {
    currentStep.value = 0
  }

  function play() {
    isPlaying.value = true
    const interval = setInterval(() => {
      if (matchResult.value && currentStep.value < matchResult.value.steps.length - 1) {
        currentStep.value++
      } else {
        isPlaying.value = false
        clearInterval(interval)
      }
    }, 200)
  }

  function stop() {
    isPlaying.value = false
  }

  function toggleTutorialMode() {
    tutorialMode.value = !tutorialMode.value
    if (tutorialMode.value) {
      tutorialCurrentStepIndex.value = 0
      stopTutorialPlay()
    }
  }

  function tutorialStepForward() {
    if (tutorialCurrentStepIndex.value < tutorialSteps.value.length - 1) {
      tutorialCurrentStepIndex.value++
      syncMatchStepFromTutorial()
    }
  }

  function tutorialStepBackward() {
    if (tutorialCurrentStepIndex.value > 0) {
      tutorialCurrentStepIndex.value--
      syncMatchStepFromTutorial()
    }
  }

  function tutorialResetStep() {
    tutorialCurrentStepIndex.value = 0
    syncMatchStepFromTutorial()
  }

  function syncMatchStepFromTutorial() {
    const step = currentTutorialStep.value
    if (step && step.matchStepIndex !== undefined && matchResult.value) {
      if (step.matchStepIndex < matchResult.value.steps.length) {
        currentStep.value = step.matchStepIndex
      }
    }
  }

  function tutorialPlay() {
    tutorialIsPlaying.value = true
    stopTutorialPlay()
    tutorialPlayInterval = setInterval(() => {
      if (tutorialCurrentStepIndex.value < tutorialSteps.value.length - 1) {
        tutorialCurrentStepIndex.value++
        syncMatchStepFromTutorial()
      } else {
        stopTutorialPlay()
      }
    }, 3000)
  }

  function stopTutorialPlay() {
    tutorialIsPlaying.value = false
    if (tutorialPlayInterval) {
      clearInterval(tutorialPlayInterval)
      tutorialPlayInterval = null
    }
  }

  function setTutorialStep(index: number) {
    if (index >= 0 && index < tutorialSteps.value.length) {
      tutorialCurrentStepIndex.value = index
      syncMatchStepFromTutorial()
    }
  }

  return {
    pattern, testString, currentStep, isPlaying, nfa, matchResult, ast, error,
    selectedTemplate, groupColors, matchHighlight,
    tutorialMode, tutorialSegments, tutorialSteps, tutorialCurrentStepIndex,
    tutorialIsPlaying, currentTutorialStep, tutorialHighlightedStates,
    tutorialHighlightedTransitions, tutorialHighlightedSegments,
    execute, setPattern, setTestString, applyTemplate,
    stepForward, stepBackward, resetStep, play, stop,
    toggleTutorialMode, tutorialStepForward, tutorialStepBackward,
    tutorialResetStep, tutorialPlay, stopTutorialPlay, setTutorialStep
  }
})

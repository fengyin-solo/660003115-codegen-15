<template>
  <div v-if="store.tutorialMode" class="space-y-4">
    <div class="bg-slate-800 rounded-lg p-4 border border-cyan-600 shadow-lg shadow-cyan-900/20">
      <div class="flex items-center justify-between mb-3">
        <div class="flex items-center gap-2">
          <span class="text-lg">📚</span>
          <h3 class="text-sm font-bold text-cyan-400">教学演示模式</h3>
          <span class="text-xs px-2 py-0.5 rounded bg-cyan-900 text-cyan-300">
            {{ phaseLabel(store.currentTutorialStep?.phase) }}
          </span>
        </div>
        <button @click="store.toggleTutorialMode" class="text-xs text-slate-400 hover:text-slate-200">
          ✕ 退出教学
        </button>
      </div>

      <div class="bg-slate-900 rounded-lg p-3 mb-3 overflow-x-auto">
        <div class="flex flex-wrap gap-0 font-mono text-sm">
          <span
            v-for="seg in store.tutorialSegments"
            :key="seg.id"
            :class="[
              'px-1 py-0.5 rounded transition-all duration-300 cursor-pointer',
              store.tutorialHighlightedSegments.has(seg.id)
                ? 'bg-yellow-500/30 text-yellow-300 ring-1 ring-yellow-500 font-bold scale-105'
                : 'text-slate-400 hover:bg-slate-700'
            ]"
            :title="seg.explanation"
            @click="jumpToSegment(seg.id)"
          >{{ seg.text }}</span>
        </div>
      </div>

      <div v-if="store.currentTutorialStep" class="mb-4">
        <h4 class="text-base font-bold text-white mb-2">
          {{ store.currentTutorialStep.title }}
        </h4>
        <div class="text-sm text-slate-300 whitespace-pre-line leading-relaxed">
          <component :is="renderDescription(store.currentTutorialStep.description)" />
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <button
          @click="store.tutorialStepBackward"
          :disabled="store.tutorialCurrentStepIndex === 0"
          class="px-3 py-1 bg-slate-700 hover:bg-slate-600 disabled:opacity-30 rounded text-sm flex items-center gap-1"
        >
          ⏮ 上一步
        </button>
        <button
          v-if="!store.tutorialIsPlaying"
          @click="store.tutorialPlay"
          class="px-3 py-1 bg-cyan-600 hover:bg-cyan-500 rounded text-sm flex items-center gap-1"
        >
          ▶ 自动播放
        </button>
        <button
          v-else
          @click="store.stopTutorialPlay"
          class="px-3 py-1 bg-red-600 hover:bg-red-500 rounded text-sm flex items-center gap-1"
        >
          ⏸ 暂停
        </button>
        <button
          @click="store.tutorialStepForward"
          :disabled="store.tutorialCurrentStepIndex >= store.tutorialSteps.length - 1"
          class="px-3 py-1 bg-slate-700 hover:bg-slate-600 disabled:opacity-30 rounded text-sm flex items-center gap-1"
        >
          下一步 ⏭
        </button>
        <button
          @click="store.tutorialResetStep"
          class="px-3 py-1 bg-slate-700 hover:bg-slate-600 rounded text-sm flex items-center gap-1"
        >
          ⟲ 从头开始
        </button>
        <div class="flex-1 min-w-[100px]">
          <input
            type="range"
            :min="0"
            :max="store.tutorialSteps.length - 1"
            :value="store.tutorialCurrentStepIndex"
            @input="onSliderChange"
            class="w-full h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-cyan-500"
          />
        </div>
        <span class="text-xs text-slate-400 font-mono">
          {{ store.tutorialCurrentStepIndex + 1 }} / {{ store.tutorialSteps.length }}
        </span>
      </div>
    </div>

    <div class="bg-slate-800 rounded-lg p-4 border border-slate-700">
      <h4 class="text-sm font-bold text-slate-400 mb-3">教程步骤进度</h4>
      <div class="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-1.5 max-h-40 overflow-y-auto">
        <button
          v-for="(step, idx) in store.tutorialSteps"
          :key="step.id"
          @click="store.setTutorialStep(idx)"
          :class="[
            'text-xs px-2 py-1 rounded truncate transition-all',
            idx === store.tutorialCurrentStepIndex
              ? 'bg-cyan-600 text-white font-bold ring-2 ring-cyan-400'
              : idx < store.tutorialCurrentStepIndex
                ? 'bg-slate-600 text-slate-300 hover:bg-slate-500'
                : 'bg-slate-900 text-slate-500 hover:bg-slate-700 hover:text-slate-300'
          ]"
          :title="step.title"
        >
          <span class="inline-block w-4 text-center mr-1">{{ getPhaseIcon(step.phase) }}</span>
          {{ idx + 1 }}
        </button>
      </div>
      <div class="mt-3 flex flex-wrap gap-3 text-xs text-slate-500">
        <span>📖 介绍</span>
        <span>🧩 结构</span>
        <span>⚙️ 状态机</span>
        <span>🔍 匹配</span>
        <span>🎉 总结</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { h } from 'vue'
import { useRegexStore } from '../store/regex'

const store = useRegexStore()

function phaseLabel(phase?: string): string {
  const labels: Record<string, string> = {
    intro: '介绍',
    structure: '结构解析',
    state: '状态机',
    match: '匹配过程',
    conclusion: '总结'
  }
  return labels[phase || ''] || ''
}

function getPhaseIcon(phase: string): string {
  const icons: Record<string, string> = {
    intro: '📖',
    structure: '🧩',
    state: '⚙️',
    match: '🔍',
    conclusion: '🎉'
  }
  return icons[phase] || '•'
}

function onSliderChange(e: Event) {
  const target = e.target as HTMLInputElement
  store.setTutorialStep(parseInt(target.value, 10))
}

function jumpToSegment(segId: number) {
  const idx = store.tutorialSteps.findIndex(
    s => s.highlightedSegmentIds?.length === 1 && s.highlightedSegmentIds[0] === segId
  )
  if (idx !== -1) {
    store.setTutorialStep(idx)
  }
}

function renderDescription(text: string) {
  const parts: any[] = []
  const regex = /(\*\*[^*]+\*\*|`[^`]+`|\n)/g
  let lastIndex = 0
  let match

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index))
    }

    const token = match[0]
    if (token === '\n') {
      parts.push(h('br'))
    } else if (token.startsWith('**') && token.endsWith('**')) {
      parts.push(h('span', { class: 'text-cyan-400 font-bold' }, token.slice(2, -2)))
    } else if (token.startsWith('`') && token.endsWith('`')) {
      parts.push(
        h('span', { class: 'bg-slate-700 px-1 py-0.5 rounded text-yellow-300 font-mono text-xs' }, token.slice(1, -1))
      )
    }

    lastIndex = regex.lastIndex
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex))
  }

  return h('span', {}, parts)
}
</script>

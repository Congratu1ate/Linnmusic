<template>
  <div class="mx-auto max-w-5xl space-y-6" data-testid="page-discover">
    <GlassPanel glass elevated class="relative overflow-hidden p-7">
      <div class="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div class="space-y-2">
          <div class="flex items-center gap-2">
            <StatusBadge tone="accent" label="M0 · Architecture Ready" />
            <StatusBadge
              v-if="appStore.systemInfo"
              tone="success"
              :label="`Electron ${appStore.systemInfo.electronVersion}`"
            />
          </div>
          <h1 class="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
            {{ appStore.isZh ? 'One Search, All Music.' : 'One Search, All Music.' }}
          </h1>
          <p class="max-w-2xl text-sm leading-relaxed text-[var(--text-secondary)]">
            {{
              appStore.isZh
                ? 'Linnmusic 桌面端技术骨架已就绪。当前处于 M0 初始化与技术验证阶段：安全 IPC、主进程凭据边界、设计系统与模块契约已完成冻结，不使用任何模拟平台数据。'
                : 'Linnmusic desktop skeleton is ready in M0 initialization & validation: secure IPC, main-process credential boundary, design system, and shared contracts are frozen with zero mock platform data.'
            }}
          </p>
        </div>

        <div class="flex shrink-0 items-center gap-3">
          <button
            type="button"
            class="rounded-[var(--radius-md)] bg-[var(--accent-primary)] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[var(--accent-primary-hover)]"
            @click="router.push('/search')"
          >
            {{ appStore.isZh ? '查看搜索壳层' : 'Inspect Search Shell' }}
          </button>
          <button
            type="button"
            class="rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--bg-surface-elevated)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-hover)]"
            @click="router.push('/settings')"
          >
            {{ appStore.isZh ? '安全与环境诊断' : 'Diagnostics' }}
          </button>
        </div>
      </div>
    </GlassPanel>

    <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <GlassPanel>
        <p class="text-xs text-[var(--text-muted)]">
          {{ appStore.isZh ? '已登记待核验平台' : 'Tracked Platforms' }}
        </p>
        <p class="mt-2 text-2xl font-semibold tabular-nums">{{ appStore.platforms.length }}</p>
      </GlassPanel>
      <GlassPanel>
        <p class="text-xs text-[var(--text-muted)]">
          {{ appStore.isZh ? '本地曲目索引' : 'Local Tracks' }}
        </p>
        <p class="mt-2 text-2xl font-semibold tabular-nums">
          {{ appStore.libraryOverview.localTracksCount }}
        </p>
      </GlassPanel>
      <GlassPanel>
        <p class="text-xs text-[var(--text-muted)]">
          {{ appStore.isZh ? '收藏曲目' : 'Favorites' }}
        </p>
        <p class="mt-2 text-2xl font-semibold tabular-nums">
          {{ appStore.libraryOverview.favoritesCount }}
        </p>
      </GlassPanel>
      <GlassPanel>
        <p class="text-xs text-[var(--text-muted)]">
          {{ appStore.isZh ? '数据库状态 (MySQL)' : 'Database Engine (MySQL)' }}
        </p>
        <p class="mt-2 text-sm font-medium text-[var(--text-secondary)]">
          {{
            appStore.libraryOverview.databaseReady
              ? appStore.isZh
                ? '已连接'
                : 'Ready'
              : appStore.isZh
                ? '待 M1 阶段接入'
                : 'Pending M1'
          }}
        </p>
      </GlassPanel>
    </div>

    <GlassPanel>
      <div class="mb-4 flex items-center justify-between">
        <div>
          <h2 class="text-base font-semibold text-[var(--text-primary)]">
            {{
              appStore.isZh
                ? '音乐平台接入能力矩阵（真实 M0 状态）'
                : 'Platform Capability Matrix (M0 Truthful Status)'
            }}
          </h2>
          <p class="mt-0.5 text-xs text-[var(--text-muted)]">
            {{
              appStore.isZh
                ? '所有平台当前均诚实标记为「待核验」，等待 DeepSeek Harness 完成官方开发者政策与接口评估。'
                : 'All platforms are honestly marked as unverified until DeepSeek Harness completes official API evaluation.'
            }}
          </p>
        </div>
      </div>

      <div class="divide-y divide-[var(--border-subtle)]">
        <div
          v-for="platform in appStore.platforms"
          :key="platform.id"
          class="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
        >
          <div class="min-w-0">
            <div class="flex items-center gap-2">
              <span class="text-sm font-medium text-[var(--text-primary)]">{{
                platform.name
              }}</span>
              <span
                class="rounded bg-[var(--bg-surface-elevated)] px-1.5 py-0.5 text-[10px] text-[var(--text-muted)]"
              >
                {{ platform.priority }}
              </span>
              <span
                class="rounded bg-[var(--bg-surface-elevated)] px-1.5 py-0.5 text-[10px] text-[var(--text-muted)]"
              >
                {{ platform.regionScope === 'cn' ? 'CN' : 'Global' }}
              </span>
            </div>
            <p class="mt-0.5 truncate text-xs text-[var(--text-muted)]">{{ platform.notes }}</p>
          </div>
          <StatusBadge
            tone="warning"
            :label="appStore.isZh ? '待核验 (Unverified)' : 'Unverified'"
          />
        </div>
      </div>
    </GlassPanel>
  </div>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router';
import GlassPanel from '../components/ui/GlassPanel.vue';
import StatusBadge from '../components/ui/StatusBadge.vue';
import { useAppStore } from '../stores/app.store';

const router = useRouter();
const appStore = useAppStore();
</script>

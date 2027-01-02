<template>
  <div class="mx-auto max-w-4xl space-y-6" data-testid="page-settings">
    <GlassPanel glass>
      <h1 class="text-xl font-semibold text-[var(--text-primary)]">
        {{ appStore.isZh ? '个性化与系统诊断' : 'Preferences & Diagnostics' }}
      </h1>
      <p class="mt-1 text-xs text-[var(--text-secondary)]">
        {{
          appStore.isZh
            ? '配置会通过安全白名单 IPC 持久化至 Main 进程本地配置文件。'
            : 'Preferences persist via validated whitelist IPC to the Main process.'
        }}
      </p>

      <div class="mt-6 space-y-5">
        <div class="flex items-center justify-between border-b border-[var(--border-subtle)] pb-4">
          <div>
            <p class="text-sm font-medium text-[var(--text-primary)]">
              {{ appStore.isZh ? '键盘快捷键' : 'Keyboard Shortcuts' }}
            </p>
            <p class="text-xs text-[var(--text-muted)]">
              {{
                appStore.isZh
                  ? '查看当前版本已实现的应用内与系统媒体快捷键（也可按 ? 打开）'
                  : 'View implemented in-app and system media shortcuts (press ? to open)'
              }}
            </p>
          </div>
          <button
            type="button"
            data-testid="settings-shortcut-help"
            class="rounded-[var(--radius-sm)] border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
            @click="appStore.openShortcutHelp()"
          >
            {{ appStore.isZh ? '查看快捷键' : 'View shortcuts' }}
          </button>
        </div>

        <div class="flex items-center justify-between border-b border-[var(--border-subtle)] pb-4">
          <div>
            <p class="text-sm font-medium text-[var(--text-primary)]">
              {{ appStore.isZh ? '主题模式' : 'Theme Mode' }}
            </p>
            <p class="text-xs text-[var(--text-muted)]">
              {{
                appStore.isZh
                  ? '默认采用深色黑曜石沉浸主题'
                  : 'Obsidian dark theme is active by default'
              }}
            </p>
          </div>
          <div class="flex gap-2">
            <button
              type="button"
              data-testid="settings-theme-dark"
              class="rounded-[var(--radius-sm)] border px-3 py-1.5 text-xs font-medium transition-colors"
              :class="
                appStore.settings.theme === 'dark'
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                  : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
              "
              @click="appStore.setTheme('dark')"
            >
              Dark
            </button>
            <button
              type="button"
              data-testid="settings-theme-light"
              class="rounded-[var(--radius-sm)] border px-3 py-1.5 text-xs font-medium transition-colors"
              :class="
                appStore.settings.theme === 'light'
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                  : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
              "
              @click="appStore.setTheme('light')"
            >
              Light
            </button>
          </div>
        </div>

        <div class="flex items-center justify-between border-b border-[var(--border-subtle)] pb-4">
          <div>
            <p class="text-sm font-medium text-[var(--text-primary)]">
              {{ appStore.isZh ? '界面语言' : 'Language' }}
            </p>
            <p class="text-xs text-[var(--text-muted)]">
              {{ appStore.isZh ? '首期支持简体中文与英文' : 'Simplified Chinese & English' }}
            </p>
          </div>
          <div class="flex gap-2">
            <button
              type="button"
              data-testid="settings-locale-zh"
              class="rounded-[var(--radius-sm)] border px-3 py-1.5 text-xs font-medium transition-colors"
              :class="
                appStore.settings.locale === 'zh-CN'
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                  : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
              "
              @click="appStore.setLocale('zh-CN')"
            >
              简体中文
            </button>
            <button
              type="button"
              data-testid="settings-locale-en"
              class="rounded-[var(--radius-sm)] border px-3 py-1.5 text-xs font-medium transition-colors"
              :class="
                appStore.settings.locale === 'en-US'
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                  : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
              "
              @click="appStore.setLocale('en-US')"
            >
              English
            </button>
          </div>
        </div>

        <div class="flex items-center justify-between border-b border-[var(--border-subtle)] pb-4">
          <div>
            <p class="text-sm font-medium text-[var(--text-primary)]">
              {{ appStore.isZh ? '减少动态效果' : 'Reduced Motion' }}
            </p>
            <p class="text-xs text-[var(--text-muted)]">
              {{
                appStore.isZh
                  ? '降低过渡动画强度以提升可访问性'
                  : 'Minimize transitions for accessibility'
              }}
            </p>
          </div>
          <button
            type="button"
            data-testid="settings-reduced-motion"
            class="rounded-[var(--radius-sm)] border px-3 py-1.5 text-xs font-medium transition-colors"
            :class="
              appStore.settings.reducedMotion
                ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
            "
            @click="appStore.setReducedMotion(!appStore.settings.reducedMotion)"
          >
            {{ appStore.settings.reducedMotion ? 'ON' : 'OFF' }}
          </button>
        </div>

        <div class="flex items-center justify-between border-b border-[var(--border-subtle)] pb-4">
          <div>
            <p class="text-sm font-medium text-[var(--text-primary)]">
              {{ appStore.isZh ? '最小化到系统托盘' : 'Minimize to Tray' }}
            </p>
            <p class="text-xs text-[var(--text-muted)]">
              {{
                appStore.isZh
                  ? '最小化窗口时隐藏到系统托盘；托盘不可用时保持普通最小化'
                  : 'Minimizing hides the window to the system tray; falls back to a normal minimize when the tray is unavailable'
              }}
            </p>
          </div>
          <button
            type="button"
            data-testid="settings-minimize-to-tray"
            class="rounded-[var(--radius-sm)] border px-3 py-1.5 text-xs font-medium transition-colors"
            :class="
              appStore.settings.minimizeToTray
                ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
            "
            @click="appStore.setMinimizeToTray(!appStore.settings.minimizeToTray)"
          >
            {{ appStore.settings.minimizeToTray ? 'ON' : 'OFF' }}
          </button>
        </div>

        <div class="flex items-center justify-between border-b border-[var(--border-subtle)] pb-4">
          <div>
            <p class="text-sm font-medium text-[var(--text-primary)]">
              {{ appStore.isZh ? '开机自启' : 'Launch at Login' }}
            </p>
            <p class="text-xs text-[var(--text-muted)]">
              {{
                appStore.isZh
                  ? '登录系统时自动启动 Linnmusic（开发模式下仅记录、不修改系统自启项）'
                  : 'Start Linnmusic when you sign in (development mode only logs and never changes startup items)'
              }}
            </p>
          </div>
          <button
            type="button"
            data-testid="settings-launch-at-login"
            class="rounded-[var(--radius-sm)] border px-3 py-1.5 text-xs font-medium transition-colors"
            :class="
              appStore.settings.launchAtLogin
                ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
            "
            @click="appStore.setLaunchAtLogin(!appStore.settings.launchAtLogin)"
          >
            {{ appStore.settings.launchAtLogin ? 'ON' : 'OFF' }}
          </button>
        </div>

        <div class="space-y-3">
          <div>
            <p class="text-sm font-medium text-[var(--text-primary)]">
              {{ appStore.isZh ? '默认搜索平台' : 'Default Search Platforms' }}
            </p>
            <p class="text-xs text-[var(--text-muted)]">
              {{
                appStore.isZh
                  ? '偏好已持久化；搜索执行器暂未消费该偏好'
                  : 'Persisted; search execution does not consume this preference yet'
              }}
            </p>
          </div>
          <div class="flex flex-wrap gap-2">
            <button
              v-for="platform in appStore.platforms"
              :key="platform.id"
              type="button"
              :data-testid="`settings-platform-${platform.id}`"
              class="rounded-full border px-3 py-1 text-xs font-medium transition-colors"
              :class="
                appStore.settings.defaultSearchPlatforms.includes(platform.id)
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                  : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
              "
              @click="appStore.toggleDefaultSearchPlatform(platform.id)"
            >
              {{ platform.name }}
            </button>
          </div>
          <p v-if="appStore.platforms.length === 0" class="text-xs text-[var(--text-muted)]">
            {{ appStore.isZh ? '暂无可选搜索平台。' : 'No search platforms available.' }}
          </p>
        </div>
      </div>
    </GlassPanel>

    <GlassPanel data-testid="about-section">
      <h2 class="text-base font-semibold text-[var(--text-primary)]">
        {{ appStore.isZh ? `关于 ${aboutAppName}` : `About ${aboutAppName}` }}
      </h2>
      <p class="mt-1 text-xs text-[var(--text-secondary)]">
        {{
          appStore.isZh
            ? '以下版本号通过安全 IPC 从桌面主进程实时获取。'
            : 'Version numbers are retrieved live from the desktop main process via secure IPC.'
        }}
      </p>
      <div class="mt-4 grid gap-3 sm:grid-cols-2">
        <div
          v-for="row in aboutVersionRows"
          :key="row.id"
          :data-testid="`about-version-${row.id}`"
          class="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-3"
        >
          <p class="text-xs text-[var(--text-muted)]">{{ row.label }}</p>
          <p class="mt-1 font-mono text-sm text-[var(--text-primary)]">{{ row.value }}</p>
        </div>
      </div>
      <p
        v-if="!appStore.systemInfo"
        data-testid="about-unavailable"
        class="mt-3 text-xs text-[var(--text-muted)]"
      >
        {{
          appStore.isZh
            ? '版本信息不可用：未能通过安全 IPC 从主进程获取。'
            : 'Version information unavailable: could not be retrieved from the main process via secure IPC.'
        }}
      </p>
    </GlassPanel>

    <GlassPanel data-testid="security-diagnostics">
      <h2 class="text-base font-semibold text-[var(--text-primary)]">
        {{
          appStore.isZh
            ? 'Electron 安全基线与运行环境（IPC 实时获取）'
            : 'Electron Security Baseline & Runtime (Live IPC)'
        }}
      </h2>

      <div v-if="appStore.systemInfo" class="mt-4 grid gap-3 sm:grid-cols-2">
        <div
          class="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-3"
        >
          <p class="text-xs text-[var(--text-muted)]">OS / Architecture</p>
          <p class="mt-1 font-mono text-sm text-[var(--text-primary)]">
            {{ appStore.systemInfo.platform }} ({{ appStore.systemInfo.arch }})
          </p>
        </div>
        <div
          class="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-3"
        >
          <p class="text-xs text-[var(--text-muted)]">Electron / Node / Chromium</p>
          <p class="mt-1 font-mono text-xs text-[var(--text-primary)]">
            {{ appStore.systemInfo.electronVersion }} / {{ appStore.systemInfo.nodeVersion }} /
            {{ appStore.systemInfo.chromeVersion }}
          </p>
        </div>
        <div
          class="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-3"
        >
          <p class="text-xs text-[var(--text-muted)]">Renderer Isolation</p>
          <p class="mt-1 font-mono text-xs text-[var(--status-success)]">
            contextIsolation={{ appStore.systemInfo.security.contextIsolation }} ·
            nodeIntegration={{ appStore.systemInfo.security.nodeIntegration }} · sandbox={{
              appStore.systemInfo.security.sandbox
            }}
          </p>
        </div>
        <div
          class="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-3"
        >
          <p class="text-xs text-[var(--text-muted)]">OS Credential Vault (Main-only)</p>
          <p class="mt-1 font-mono text-xs text-[var(--text-primary)]">
            safeStorageAvailable={{ appStore.systemInfo.security.safeStorageAvailable }}
          </p>
        </div>
      </div>

      <p v-else class="mt-3 text-xs text-[var(--text-muted)]">
        {{
          appStore.isZh
            ? '未检测到桌面 IPC 桥接（纯浏览器模式）。'
            : 'Desktop IPC bridge unavailable.'
        }}
      </p>
    </GlassPanel>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import GlassPanel from '../components/ui/GlassPanel.vue';
import { formatAboutVersionRows, normalizeAboutInfo } from '../services/about-info';
import { useAppStore } from '../stores/app.store';

const appStore = useAppStore();
const aboutVersionRows = computed(() =>
  formatAboutVersionRows(appStore.systemInfo, appStore.settings.locale),
);
const aboutAppName = computed(
  () => normalizeAboutInfo(appStore.systemInfo)?.appName ?? 'Linnmusic',
);
</script>

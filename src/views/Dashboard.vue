<template>
  <div class="page">
    <header class="page-header">
      <div>
        <h1>Dashboard</h1>
        <p><time :datetime="date">{{ formatDay(date) }}</time></p>
      </div>
      <div class="page-header-actions">
        <button type="button" class="button" :disabled="isLoading" @click="loadTasks">Atualizar</button>
        <RouterLink class="button button-primary" :to="{ name: 'Home' }">Abrir quadro</RouterLink>
      </div>
    </header>

    <p v-if="isLoading" class="notice subtle" role="status">Carregando as tarefas de hoje…</p>
    <div v-else-if="hasError" class="notice notice-error" role="alert">
      <p>Não foi possível carregar as tarefas de hoje.</p>
      <button type="button" class="button" @click="loadTasks">Tentar novamente</button>
    </div>
    <div v-else class="stack">
      <section class="progress-sheet" aria-labelledby="progress-heading">
        <div class="progress-sheet-head">
          <div>
            <h2 id="progress-heading" class="section-title">Progresso do dia</h2>
            <p>{{ counts.completed }} de {{ tasks.length }} tarefas concluídas</p>
          </div>
          <strong class="progress-number numeric" aria-hidden="true">{{ completionRate }}%</strong>
        </div>
        <progress class="progress-meter" aria-labelledby="progress-heading" :value="completionRate" max="100" />
      </section>

      <section class="metrics" aria-label="Filtrar tarefas de hoje">
        <button
          v-for="metric in metrics" :key="metric.key"
          class="metric" type="button" :data-status="metric.key"
          :aria-pressed="activeStatus === metric.key" aria-controls="today-tasks"
          @click="activeStatus = metric.key"
        >
          <span class="small">{{ metric.label }}</span>
          <strong class="numeric">{{ metric.count }}</strong>
        </button>
      </section>

      <section id="today-tasks" class="sheet" aria-labelledby="tasks-heading">
        <div class="sheet-heading">
          <h2 id="tasks-heading" class="section-title">Tarefas de hoje</h2>
          <span class="subtle small" aria-live="polite">{{ visibleTasks.length }} {{ visibleTasks.length === 1 ? 'tarefa' : 'tarefas' }}</span>
        </div>
        <p v-if="!visibleTasks.length" class="sheet-empty">
          {{ tasks.length ? 'Nenhuma tarefa neste status.' : 'Seu quadro de hoje está vazio. Abra o quadro para criar uma tarefa.' }}
        </p>
        <ul v-else class="task-list">
          <li v-for="task in visibleTasks" :key="task.id">
            <div class="break-text">
              <p><strong>{{ task.title }}</strong></p>
              <p class="small subtle">{{ task.description }}</p>
            </div>
            <span class="status-label" :data-status="task.status">{{ taskStatuses[task.status]?.label || task.status }}</span>
          </li>
        </ul>
      </section>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { getTasks } from '../services/api'
import { formatDay, localDay, taskStatuses } from '../taskPresentation'

const tasks = ref([])
const activeStatus = ref('all')
const isLoading = ref(true)
const hasError = ref(false)
const date = ref(localDay.format(new Date()))

const counts = computed(() => ({
  pending: tasks.value.filter(task => task.status === 'pending').length,
  in_progress: tasks.value.filter(task => task.status === 'in_progress').length,
  completed: tasks.value.filter(task => task.status === 'completed').length
}))
const metrics = computed(() => [
  { key: 'all', label: 'Todas', count: tasks.value.length },
  ...Object.entries(taskStatuses).map(([key, status]) => ({ key, label: status.plural, count: counts.value[key] }))
])
const completionRate = computed(() => tasks.value.length ? Math.round(counts.value.completed / tasks.value.length * 100) : 0)
const visibleTasks = computed(() => tasks.value.filter(task => activeStatus.value === 'all' || task.status === activeStatus.value))

async function loadTasks() {
  isLoading.value = true
  hasError.value = false
  try {
    tasks.value = await getTasks()
    date.value = localDay.format(new Date())
  } catch {
    hasError.value = true
  } finally {
    isLoading.value = false
  }
}

onMounted(loadTasks)
</script>

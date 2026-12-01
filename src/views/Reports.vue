<template>
  <div class="page">
    <header class="page-header">
      <div>
        <h1>Relatórios</h1>
        <p>Criações e conclusões por dia, no horário de São Paulo.</p>
      </div>
    </header>

    <div class="stack">
      <form class="report-filters" @submit.prevent="loadReport">
        <label class="field">
          Período
          <select v-model="preset" class="control" @change="setPeriod">
            <option value="yesterday">Ontem</option>
            <option value="7">Últimos 7 dias</option>
            <option value="30">Últimos 30 dias</option>
            <option value="custom">Personalizado</option>
          </select>
        </label>
        <template v-if="preset === 'custom'">
          <label class="field">De <input v-model="from" type="date" required class="control" /></label>
          <label class="field">Até <input v-model="to" type="date" :min="from" required class="control" /></label>
        </template>
        <button type="submit" class="button button-primary" :disabled="isLoading">Aplicar período</button>
      </form>

      <p v-if="isLoading" class="notice subtle" role="status">Carregando relatório…</p>
      <div v-else-if="error" class="notice notice-error" role="alert">
        <p>{{ error }}</p>
      </div>
      <template v-else-if="report">
        <section class="report-totals" aria-label="Totais do período">
          <div class="report-total"><span>Criadas</span><strong class="numeric">{{ totals.created }}</strong></div>
          <div class="report-total"><span>Concluídas</span><strong class="numeric">{{ totals.completed }}</strong></div>
        </section>

        <section class="sheet" aria-labelledby="days-heading">
          <header class="sheet-heading">
            <h2 id="days-heading" class="section-title">Resumo por dia</h2>
            <p class="small subtle">{{ shortDate.format(new Date(report.days[0].date)) }} a {{ shortDate.format(new Date(report.days.at(-1).date)) }}</p>
          </header>
          <div class="table-scroll" tabindex="0" role="region" aria-label="Contagens por dia">
            <table class="report-table">
              <thead>
                <tr><th scope="col">Dia</th><th scope="col">Criadas</th><th scope="col">Concluídas</th></tr>
              </thead>
              <tbody>
                <tr v-for="day in daysNewestFirst" :key="day.date">
                  <th scope="row"><time :datetime="day.date">{{ shortDate.format(new Date(day.date)) }}</time></th>
                  <td class="numeric">
                    {{ day.created }}
                    <meter v-if="day.created" class="report-bar" data-status="in_progress" aria-hidden="true" :value="day.created" :max="maxDailyCount" />
                  </td>
                  <td class="numeric">
                    {{ day.completed }}
                    <meter v-if="day.completed" class="report-bar" data-status="completed" aria-hidden="true" :value="day.completed" :max="maxDailyCount" />
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section class="sheet" aria-labelledby="report-tasks-heading">
          <header class="sheet-heading">
            <div>
              <h2 id="report-tasks-heading" class="section-title">Tarefas do período</h2>
              <p class="small subtle">Tarefas criadas ou concluídas no intervalo.</p>
            </div>
            <label class="field">
              Status atual
              <select v-model="status" class="control">
                <option value="">Todos os status</option>
                <option v-for="(item, key) in taskStatuses" :key="key" :value="key">{{ item.label }}</option>
              </select>
            </label>
          </header>
          <p v-if="!visibleTasks.length" class="sheet-empty">Nenhuma tarefa encontrada.</p>
          <div v-else class="table-scroll" tabindex="0" role="region" aria-label="Tarefas filtradas">
            <table class="report-table report-table-wide">
              <thead>
                <tr><th scope="col">Tarefa</th><th scope="col">Status atual</th><th scope="col">Criada em</th><th scope="col">Concluída em</th></tr>
              </thead>
              <tbody>
                <tr v-for="task in visibleTasks" :key="task.id">
                  <th scope="row">
                    {{ task.title }}
                    <p class="small subtle font-normal">{{ task.description }}</p>
                  </th>
                  <td><span class="status-label" :data-status="task.status">{{ taskStatuses[task.status]?.label || task.status }}</span></td>
                  <td><time :datetime="task.created_at">{{ timestampFormatter.format(new Date(task.created_at)) }}</time></td>
                  <td>
                    <time v-if="task.completed_at" :datetime="task.completed_at">{{ timestampFormatter.format(new Date(task.completed_at)) }}</time>
                    <span v-else>{{ task.status === 'completed' ? 'Data indisponível' : '—' }}</span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </template>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { getTaskReport } from '../services/api'
import { localDay, shortDate, taskStatuses, timezone } from '../taskPresentation'

const timestampFormatter = new Intl.DateTimeFormat('pt-BR', { timeZone: timezone })
const preset = ref('7')
const from = ref('')
const to = ref('')
const status = ref('')
const isLoading = ref(true)
const error = ref('')
const report = ref(null)

const totals = computed(() => report.value.days.reduce((total, day) => ({
  created: total.created + day.created,
  completed: total.completed + day.completed
}), { created: 0, completed: 0 }))
const maxDailyCount = computed(() => Math.max(1, ...report.value.days.flatMap(day => [day.created, day.completed])))
const daysNewestFirst = computed(() => [...report.value.days].reverse())
const visibleTasks = computed(() => report.value.tasks.filter(task => !status.value || task.status === status.value))

function setPeriod() {
  if (preset.value === 'custom') return

  const day = new Date(localDay.format(new Date()))
  if (preset.value === 'yesterday') day.setUTCDate(day.getUTCDate() - 1)
  to.value = day.toISOString().slice(0, 10)
  if (preset.value !== 'yesterday') day.setUTCDate(day.getUTCDate() - Number(preset.value) + 1)
  from.value = day.toISOString().slice(0, 10)
}

async function loadReport() {
  setPeriod()
  isLoading.value = true
  error.value = ''
  try {
    report.value = await getTaskReport(from.value, to.value)
  } catch (failure) {
    const fields = failure.response?.data?.errors
    error.value = fields?.from?.[0] || fields?.to?.[0] || 'Não foi possível carregar o relatório. Tente novamente.'
  } finally {
    isLoading.value = false
  }
}

onMounted(loadReport)
</script>

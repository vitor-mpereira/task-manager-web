<template>
  <div class="page">
    <header class="page-header">
      <div>
        <h1>Quadro de tarefas</h1>
        <p><time :datetime="date">{{ formatDay(date) }}</time></p>
      </div>
      <div class="page-header-actions">
        <span v-if="!isLoading && !loadFailed" class="small subtle numeric">{{ tasks.length }} de {{ dailyLimit }} vagas</span>
        <button type="button" class="button button-primary" :disabled="isLoading || loadFailed || isFull" @click="openCreate">
          Nova tarefa
        </button>
      </div>
    </header>

    <p aria-live="polite" class="sr-only">{{ announcement }}</p>
    <p v-if="isFull" class="notice subtle">Você atingiu o limite diário. Excluir uma tarefa em aberto libera uma vaga.</p>
    <p v-if="isLoading" class="notice subtle" role="status">Carregando o quadro…</p>
    <div v-else-if="loadFailed" class="notice notice-error" role="alert">
      <p>Não foi possível carregar o quadro.</p>
      <button type="button" class="button" @click="loadTasks">Tentar novamente</button>
    </div>
    <div v-else class="stack">
      <p v-if="remainingTime" class="small subtle">Tempo restante no quadro de hoje <strong class="numeric">{{ remainingTime }}</strong></p>
      <p v-if="moveError" class="notice notice-error" role="alert">{{ moveError }}</p>
      <div class="board">
        <section
          v-for="(column, status) in taskStatuses"
          :key="status"
          class="lane"
          :class="{ 'lane-drop': dropTarget === status }"
          :data-status="status"
          :aria-labelledby="'lane-' + status"
          @dragover="markTarget($event, status)"
          @dragleave="clearTarget($event, status)"
          @drop="dropTask($event, status)"
        >
          <div class="lane-heading">
            <h2 :id="'lane-' + status">{{ column.plural }}</h2>
            <span class="numeric" :aria-label="groupedTasks[status].length + ' tarefas'">{{ groupedTasks[status].length }}</span>
          </div>
          <div v-if="groupedTasks[status].length" class="lane-items">
            <TaskItem
              v-for="task in groupedTasks[status]"
              :key="task.id"
              :task="task"
              :busy="movingTaskIds.has(task.id)"
              @delete="openDelete"
              @move="moveTask"
              @dragstart="startDrag"
              @dragend="resetDrag"
            />
          </div>
          <p v-else class="lane-blank">{{ emptyColumn[status] }}</p>
        </section>
      </div>
    </div>

    <dialog ref="createDialog" class="dialog" aria-labelledby="create-title" @cancel="preventCancelWhileSaving">
      <form @submit.prevent="createTask">
        <h2 id="create-title" class="section-title">Nova tarefa</h2>
        <label class="field">
          Título
          <input v-model.trim="draft.title" class="control" required maxlength="255" autofocus />
        </label>
        <label class="field">
          Descrição
          <textarea v-model.trim="draft.description" class="control" rows="4" required />
        </label>
        <p v-if="dialogError" class="notice-error small" role="alert">{{ dialogError }}</p>
        <div class="dialog-actions">
          <button type="button" class="button" :disabled="saving" @click="createDialog.close()">Cancelar</button>
          <button type="submit" class="button button-primary" :disabled="saving">{{ saving ? 'Criando…' : 'Criar tarefa' }}</button>
        </div>
      </form>
    </dialog>

    <dialog ref="deleteDialog" class="dialog" aria-labelledby="delete-title" @cancel="preventCancelWhileSaving">
      <div class="dialog-content">
        <h2 id="delete-title" class="section-title">Excluir tarefa?</h2>
        <p class="break-text">“{{ taskToDelete?.title }}” será removida do quadro e dos relatórios.</p>
        <p v-if="dialogError" class="notice-error small" role="alert">{{ dialogError }}</p>
        <div class="dialog-actions">
          <button type="button" class="button" :disabled="saving" autofocus @click="deleteDialog.close()">Cancelar</button>
          <button type="button" class="button button-danger" :disabled="saving" @click="deleteTask">
            {{ saving ? 'Excluindo…' : 'Excluir tarefa' }}
          </button>
        </div>
      </div>
    </dialog>
  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, onUnmounted, reactive, ref } from 'vue'
import TaskItem from './TaskItem.vue'
import { createTask as apiCreate, deleteTask as apiDelete, getTasks, updateTask } from '../services/api'
import { formatDay, localDay, taskStatuses, timezone } from '../taskPresentation'

const dailyLimit = 10
const localTime = new Intl.DateTimeFormat('sv-SE', { timeStyle: 'short', timeZone: timezone, hourCycle: 'h23' })
const emptyColumn = {
  pending: 'Nenhuma tarefa pendente.',
  in_progress: 'Nenhuma tarefa em andamento.',
  completed: 'Nenhuma tarefa concluída.'
}
const now = ref(Date.now())
const date = ref(localDay.format(now.value))
const tasks = ref([])
const isLoading = ref(true)
const loadFailed = ref(false)
const draft = ref({ title: '', description: '' })
const createDialog = ref(null)
const deleteDialog = ref(null)
const taskToDelete = ref(null)
const dialogError = ref('')
const moveError = ref('')
const announcement = ref('')
const saving = ref(false)
const movingTaskIds = reactive(new Set())
const draggedTask = ref(null)
const dropTarget = ref(null)
let clock

const isFull = computed(() => tasks.value.length >= dailyLimit)
const groupedTasks = computed(() => Object.fromEntries(Object.keys(taskStatuses).map(status =>
  [status, tasks.value.filter(task => task.status === status)]
)))
const remainingTime = computed(() => {
  if (localDay.format(now.value) !== date.value || !tasks.value.some(task => task.status !== 'completed')) return ''
  const [hour, minute] = localTime.format(now.value).split(':').map(Number)
  const remaining = 1440 - hour * 60 - minute
  return `${Math.floor(remaining / 60)}h ${String(remaining % 60).padStart(2, '0')}m`
})

async function loadTasks() {
  isLoading.value = true
  loadFailed.value = false
  try {
    tasks.value = await getTasks()
    date.value = localDay.format(new Date())
  } catch {
    loadFailed.value = true
  } finally {
    isLoading.value = false
  }
}

function openCreate() {
  draft.value = { title: '', description: '' }
  dialogError.value = ''
  createDialog.value.showModal()
}

function openDelete(task) {
  taskToDelete.value = task
  dialogError.value = ''
  deleteDialog.value.showModal()
}

function preventCancelWhileSaving(event) {
  if (saving.value) event.preventDefault()
}

function focusTask(id) {
  document.getElementById('task-' + id)?.focus()
}

async function createTask() {
  if (!draft.value.title || !draft.value.description) {
    dialogError.value = 'Preencha o título e a descrição.'
    return
  }
  saving.value = true
  dialogError.value = ''
  try {
    const task = await apiCreate(draft.value)
    if (date.value !== localDay.format(new Date())) await loadTasks()
    else tasks.value.push(task)
    createDialog.value.close()
    announcement.value = 'Tarefa criada.'
    await nextTick()
    focusTask(task.id)
  } catch (error) {
    const data = error.response?.data
    dialogError.value = data?.errors?.title?.[0] || data?.errors?.description?.[0] || data?.message || 'Não foi possível criar a tarefa.'
  } finally {
    saving.value = false
  }
}

async function deleteTask() {
  const task = taskToDelete.value
  saving.value = true
  dialogError.value = ''
  try {
    await apiDelete(task.id)
    tasks.value = tasks.value.filter(item => item.id !== task.id)
    deleteDialog.value.close()
    announcement.value = 'Tarefa excluída.'
    await nextTick()
    document.getElementById('conteudo')?.focus()
  } catch (error) {
    dialogError.value = error.response?.data?.message || 'Não foi possível excluir a tarefa.'
  } finally {
    saving.value = false
  }
}

async function moveTask(task, status) {
  if (task.status === status || task.status === 'completed' || movingTaskIds.has(task.id)) return
  movingTaskIds.add(task.id)
  moveError.value = ''
  try {
    const updated = await updateTask(task.id, { status })
    tasks.value = tasks.value.map(item => item.id === task.id ? { ...item, ...updated } : item)
    announcement.value = `“${task.title}” foi movida para ${taskStatuses[status].plural}.`
    await nextTick()
    focusTask(task.id)
  } catch (error) {
    moveError.value = error.response?.data?.message || 'Não foi possível mover a tarefa.'
  } finally {
    movingTaskIds.delete(task.id)
  }
}

function startDrag(event, task) {
  event.dataTransfer.setData('text/plain', String(task.id))
  event.dataTransfer.effectAllowed = 'move'
  draggedTask.value = task
}

function markTarget(event, status) {
  if (!draggedTask.value || draggedTask.value.status === status) return
  event.preventDefault()
  event.dataTransfer.dropEffect = 'move'
  dropTarget.value = status
}

function clearTarget(event, status) {
  if (dropTarget.value === status && !event.currentTarget.contains(event.relatedTarget)) dropTarget.value = null
}

function resetDrag() {
  draggedTask.value = null
  dropTarget.value = null
}

function dropTask(event, status) {
  if (!draggedTask.value) return
  event.preventDefault()
  const task = draggedTask.value
  resetDrag()
  moveTask(task, status)
}

onMounted(() => {
  clock = window.setInterval(() => { now.value = Date.now() }, 15000)
  loadTasks()
})
onUnmounted(() => window.clearInterval(clock))
</script>

<template>
  <article
    :id="'task-' + task.id"
    class="task-card"
    :aria-label="task.title"
    :draggable="task.status !== 'completed' && !busy"
    tabindex="-1"
    @dragstart="$emit('dragstart', $event, task)"
    @dragend="$emit('dragend')"
  >
    <h3 class="break-text">{{ task.title }}</h3>
    <p class="small subtle">{{ task.description }}</p>
    <div v-if="task.status !== 'completed'" class="task-card-edit">
      <select
        class="control"
        :aria-label="'Mover tarefa ' + task.title"
        :disabled="busy"
        value=""
        @change="changeStatus"
      >
        <option value="" disabled>{{ busy ? 'Movendo…' : 'Mover para…' }}</option>
        <template v-for="(status, key) in taskStatuses" :key="key">
          <option v-if="key !== task.status" :value="key">{{ status.plural }}</option>
        </template>
      </select>
      <button class="button button-text button-danger" type="button" :aria-label="'Excluir tarefa ' + task.title" :disabled="busy" @click="$emit('delete', task)">
        Excluir
      </button>
    </div>
  </article>
</template>

<script setup>
import { taskStatuses } from '../taskPresentation'

const props = defineProps({
  task: { type: Object, required: true },
  busy: Boolean
})
const emit = defineEmits(['delete', 'move', 'dragstart', 'dragend'])

function changeStatus(event) {
  const status = event.target.value
  event.target.value = ''
  emit('move', props.task, status)
}
</script>

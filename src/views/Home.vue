<template>
  <a class="skip-link button" href="#conteudo" @click.prevent="focusContent">Pular para o conteúdo</a>
  <Sidebar />
  <main id="conteudo" ref="content" tabindex="-1">
    <RouterView />
  </main>
</template>

<script setup>
import { nextTick, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import Sidebar from '../components/Sidebar.vue'

const content = ref(null)
const route = useRoute()

function focusContent() {
  content.value?.focus()
}

watch(() => route.name, async () => {
  await nextTick()
  window.scrollTo(0, 0)
  focusContent()
})
</script>

<template>
  <header class="app-top">
    <div class="app-top-inner">
      <RouterLink class="brand" :to="{ name: 'Dashboard' }">
        <span class="brand-mark" aria-hidden="true">D</span>
        Daily Task Manager
      </RouterLink>
      <nav class="nav-links" aria-label="Menu principal">
        <RouterLink v-for="item in menu" :key="item.name" class="nav-link" :to="{ name: item.name }">
          {{ item.label }}
        </RouterLink>
      </nav>
      <button type="button" class="button button-text account" :disabled="isLoggingOut" @click="logout">
        {{ isLoggingOut ? 'Saindo…' : 'Sair' }}
      </button>
    </div>
    <p v-if="logoutError" class="logout-message notice-error" role="alert">{{ logoutError }}</p>
  </header>
</template>

<script setup>
import { useRouter } from 'vue-router'
import { ref } from 'vue'
import { logout as revokeToken } from '../services/api'

const router = useRouter()
const isLoggingOut = ref(false)
const logoutError = ref('')
const menu = [
  { name: 'Dashboard', label: 'Dashboard' },
  { name: 'Home', label: 'Tarefas' },
  { name: 'Reports', label: 'Relatórios' }
]

async function logout() {
  isLoggingOut.value = true
  logoutError.value = ''
  try {
    await revokeToken()
    localStorage.removeItem('auth')
    await router.replace('/login')
  } catch (error) {
    if (error.response?.status !== 401) logoutError.value = 'Não foi possível sair. Tente novamente.'
  } finally {
    isLoggingOut.value = false
  }
}
</script>

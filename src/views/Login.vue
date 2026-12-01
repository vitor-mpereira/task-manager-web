<template>
  <main class="login">
    <div class="login-panel">
      <div class="brand"><span class="brand-mark" aria-hidden="true">D</span> Daily Task Manager</div>
      <header>
        <h1>Entrar</h1>
        <p>Acesse seu quadro de tarefas.</p>
      </header>
      <form @submit.prevent="handleLogin">
        <label class="field" for="email">
          E-mail
          <input id="email" v-model.trim="email" type="email" class="control" autocomplete="username" required />
        </label>
        <div class="field">
          <label for="password">Senha</label>
          <div class="password-field">
            <input id="password" v-model="password" :type="showPassword ? 'text' : 'password'" class="control" autocomplete="current-password" required />
            <button type="button" class="button" aria-controls="password" @click="showPassword = !showPassword">
              {{ showPassword ? 'Ocultar' : 'Mostrar' }}
            </button>
          </div>
        </div>
        <p v-if="message" class="notice-error small" role="alert">{{ message }}</p>
        <button type="submit" class="button button-primary" :disabled="isLoggingIn">
          {{ isLoggingIn ? 'Entrando…' : 'Entrar' }}
        </button>
      </form>
    </div>
    <div class="login-cover" aria-hidden="true">
      <div class="cover-board">
        <div class="cover-lane" data-status="pending"><i class="cover-card"></i><i class="cover-card"></i><i class="cover-card"></i></div>
        <div class="cover-lane" data-status="in_progress"><i class="cover-card"></i><i class="cover-card"></i></div>
        <div class="cover-lane" data-status="completed"><i class="cover-card"></i></div>
      </div>
    </div>
  </main>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { login } from '../services/api'

const email = ref('')
const password = ref('')
const showPassword = ref(false)
const message = ref('')
const isLoggingIn = ref(false)
const router = useRouter()

async function handleLogin() {
  message.value = ''
  isLoggingIn.value = true
  try {
    const data = await login({ email: email.value, password: password.value })
    localStorage.setItem('auth', data.token)
    await router.replace({ name: 'Dashboard' })
  } catch (error) {
    const status = error.response?.status
    if (status === 429) message.value = 'Muitas tentativas. Aguarde um minuto e tente novamente.'
    else if (status === 401) message.value = 'E-mail ou senha incorretos.'
    else message.value = 'Não foi possível entrar. Tente novamente.'
  } finally {
    isLoggingIn.value = false
  }
}
</script>

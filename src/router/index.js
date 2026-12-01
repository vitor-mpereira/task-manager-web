import { createRouter, createWebHistory } from 'vue-router'
import Home from '../views/Home.vue'
import Login from '../views/Login.vue'
import Kanban from '../components/Home.vue'

const routes = [
  {
    path: '/',
    component: Home,
    meta: { requiresAuth: true },
    children: [
      { path: '', redirect: { name: 'Dashboard' } },
      { path: 'app', name: 'Home', component: Kanban },
      {
        path: 'dashboard',
        name: 'Dashboard',
        component: () => import('../views/Dashboard.vue')
      },
      {
        path: 'relatorios',
        name: 'Reports',
        component: () => import('../views/Reports.vue')
      }
    ]
  },
  {
    path: '/login',
    name: 'Login',
    component: Login,
    meta: { requiresGuest: true }
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

// Middleware de proteção de rota
router.beforeEach((to, from, next) => {
    const isAuthenticated = localStorage.getItem('auth')
  
    if (to.meta.requiresAuth && !isAuthenticated) {
      next('/login')
    } 
    else if (to.meta.requiresGuest && isAuthenticated) {
      next({ name: 'Dashboard' })
    } else {
      next()
    }
  })
  
export default router

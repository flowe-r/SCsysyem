import { createRouter, createWebHistory } from 'vue-router'
import store from '@/store'

const routes = [
  {
    path: '/',
    redirect: '/login'
  },
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/Login.vue')
  },
  {
    path: '/admin',
    name: 'Admin',
    component: () => import('@/views/Admin.vue'),
    meta: { requiresAuth: true },
    children: [
      {
        path: '',
        redirect: '/admin/report'
      },
      {
        path: 'report',
        name: 'Report',
        component: () => import('@/views/Report.vue')
      },
      {
        path: 'queue',
        name: 'Queue',
        component: () => import('@/views/Queue.vue')
      },
      {
        path: 'management',
        name: 'Management',
        component: () => import('@/views/Management.vue')
      },
      {
        path: 'system',
        name: 'System',
        component: () => import('@/views/System.vue')
      }
    ]
  }
]

const router = createRouter({
  history: createWebHistory(process.env.BASE_URL),
  routes
})

// 路由守卫
router.beforeEach((to, from, next) => {
  if (to.matched.some(record => record.meta.requiresAuth)) {
    if (!store.getters.isAuthenticated) {
      next('/login')
    } else {
      next()
    }
  } else {
    next()
  }
})

export default router
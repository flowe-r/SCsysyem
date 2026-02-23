import { createRouter, createWebHistory } from 'vue-router'
import Login from '../views/LoginPage.vue'
import Register from '../views/RegisterPage.vue'
import Request from '../views/RequestPage.vue'
import Wait from '../views/WaitPage.vue'
import WaitForCharge from '../views/WaitForChargePage.vue' 
import AllowCharge from '../views/AllowChargePage.vue' 
import Charge from '../views/ChargePage.vue'
import Payment from '../views/PaymentPage.vue'
import BillList from '../views/BillListPage.vue'
import CarSettings from '../views/CarSettingsPage.vue'
import store from '../store'

const routes = [
  {
    path: '/',
    redirect: '/login'
  },
  {
    path: '/login',
    name: 'Login',
    component: Login
  },
  {
    path: '/register',
    name: 'Register',
    component: Register
  },
  {
    path: '/request',
    name: 'Request',
    component: Request,
    meta: { requiresAuth: true }
  },
  {
    path: '/wait',
    name: 'Wait',
    component: Wait,
    meta: { requiresAuth: true }
  },
  {
    path: '/wait-charge',
    name: 'WaitForCharge',
    component: WaitForCharge,
    meta: { requiresAuth: true }
  },
  {
    path: '/allow-charge',
    name: 'AllowCharge',
    component: AllowCharge,
    meta: { requiresAuth: true }
  },
  {
    path: '/charge',
    name: 'Charge',
    component: Charge,
    meta: { requiresAuth: true }
  },
  {
    path: '/payment',
    name: 'Payment',
    component: Payment,
    meta: { requiresAuth: true }
  },
  {
    path: '/bills',
    name: 'BillList',
    component: BillList,
    meta: { requiresAuth: true }
  },
  {
    path: '/car-settings',
    name: 'CarSettings',
    component: CarSettings,
    meta: { requiresAuth: true }
  }
]

const router = createRouter({
  history: createWebHistory(process.env.BASE_URL),
  routes
})

// 改进的路由守卫
router.beforeEach((to, from, next) => {
  // 检查是否为登录或注册页面
  const publicPages = ['/login', '/register'];
  const authNotRequired = publicPages.includes(to.path);
  
  // 检查用户是否已登录 - 统一检查逻辑
  const isAuthenticated = 
    (store.state.user && store.state.user.token) || // 检查user模块中的token
    (store.state.token); // 或者根状态中的token
  
  // 记录当前路由转换
  console.log('路由转换:', { 
    from: from.path, 
    to: to.path, 
    isAuthenticated,
    requiresAuth: to.meta.requiresAuth 
  });
  
  // 如果需要认证但未登录，重定向到登录页
  if (to.meta.requiresAuth && !isAuthenticated) {
    console.log('未登录，重定向到登录页');
    next('/login');
  } 
  // 如果已登录且尝试访问登录/注册页，重定向到请求页
  else if (isAuthenticated && authNotRequired) {
    console.log('已登录，尝试访问登录/注册页，重定向到请求页');
    next('/request');
  }
  // 其他情况正常导航
  else {
    next();
  }
})

export default router
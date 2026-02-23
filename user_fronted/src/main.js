import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import store from './store'
import axios from 'axios'

// 配置axios默认设置 - 改为使用代理
axios.defaults.baseURL = ''  // 使用代理，不需要指定完整URL
axios.defaults.timeout = 10000

const app = createApp(App)

// 确保正确的挂载顺序
app.use(store)   // 先挂载store
app.use(router)  // 再挂载router

// 全局挂载axios
app.config.globalProperties.$axios = axios

// 输出调试信息
console.log('Store modules:', store._modules.root._children);
console.log('Router:', router.getRoutes());

app.mount('#app')  // 移除重复的use调用
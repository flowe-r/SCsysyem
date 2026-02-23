<template>
  <div id="app">
    <!-- 不登录时只显示router-view -->
    <div v-if="!isLoggedIn" class="auth-container">
      <router-view></router-view>
    </div>

    <!-- 登录后的布局 -->
    <div v-else class="app-layout">
      <!-- 顶部栏 -->
      <header class="app-header">
        <div class="header-title">智能充电桩充电系统</div>
        <div class="header-user">
          欢迎， {{ username }}
          <button class="logout-btn" @click="logout">登出</button>
        </div>
      </header>
      
      <!-- 主内容区域 -->
      <div class="content-container">
        <!-- 侧边栏 -->
        <aside class="sidebar">
          <h3>使用流程</h3>
          <nav class="nav-menu">
            <router-link to="/login" class="nav-item" :class="{ active: $route.path === '/login' }">用户登录</router-link>
            <router-link to="/request" class="nav-item" :class="{ active: $route.path === '/request' }">提交充电请求</router-link>
            <router-link to="/wait" class="nav-item" :class="{ active: $route.path === '/wait' }">等待叫号</router-link>
            <router-link to="/wait-charge" class="nav-item" :class="{ active: $route.path === '/wait-charge' }">充电区等待</router-link>
            <router-link to="/allow-charge" class="nav-item" :class="{ active: $route.path === '/allow-charge' }">允许充电</router-link>
            <router-link to="/charge" class="nav-item" :class="{ active: $route.path === '/charge' }">开始充电</router-link>
            <router-link to="/payment" class="nav-item" :class="{ active: $route.path === '/payment' }">结束充电并缴费</router-link>
            <router-link to="/bills" class="nav-item" :class="{ active: $route.path === '/bills' }">账单查询</router-link>
            <!--<router-link to="/car-settings" class="nav-item" :class="{ active: $route.path === '/car-settings' }">车辆设置</router-link>-->
          </nav>
        </aside>
        
        <!-- 主内容 -->
        <main class="main-content">
          <router-view></router-view>
        </main>
      </div>
    </div>
  </div>
</template>

<script>
import navigationUtils from '@/utils/navigation-utils';

export default {
  name: 'App',
  mixins: [navigationUtils],
  data() {
    return {
      checkStateInterval: null
    }
  },
  computed: {
    isLoggedIn() {
      // 检查是否登录，根据Vuex store中的状态
      return this.$store.state.user && this.$store.state.user.token;
    },
    username() {
      return this.$store.state.user?.username || '用户';
    }
  },
  created() {
    // 如果已登录，初始检查车辆状态
    if (this.isLoggedIn) {
      this.checkCarState();
    }
  },
  mounted() {
    // 设置定时器检查车辆状态
    if (this.isLoggedIn) {
      this.checkStateInterval = setInterval(this.checkCarState, 10000);
    }
  },
  beforeUnmount() {
    // 清除定时器
    if (this.checkStateInterval) {
      clearInterval(this.checkStateInterval);
    }
  },
  watch: {
    // 监听登录状态变化，重新设置定时器
    isLoggedIn(newValue, oldValue) {
      if (newValue && !oldValue) {
        // 从未登录到已登录
        this.checkCarState();
        this.checkStateInterval = setInterval(this.checkCarState, 10000);
      } else if (!newValue && oldValue) {
        // 从已登录到未登录
        if (this.checkStateInterval) {
          clearInterval(this.checkStateInterval);
          this.checkStateInterval = null;
        }
      }
    }
  },
  methods: {
    // 登出逻辑
    logout() {
      // 清除定时器
      if (this.checkStateInterval) {
        clearInterval(this.checkStateInterval);
        this.checkStateInterval = null;
      }
      
      // 清除用户状态
      if (this.$store.state.user) {
        this.$store.commit('user/clearUser');
      }
      
      // 跳转到登录页
      this.redirectToLogin();
    }
  }
}
</script>

<style>
body {
  margin: 0;
  font-family: Arial, sans-serif;
}

#app {
  min-height: 100vh;
}

/* 未登录时的样式 */
.auth-container {
  max-width: 500px;
  margin: 0 auto;
  padding: 20px;
}

/* 登录后布局样式 */
.app-layout {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
}

.app-header {
  background-color: #333;
  color: white;
  display: flex;
  justify-content: space-between;
  padding: 15px 20px;
}

.logout-btn {
  background: none;
  border: 1px solid white;
  color: white;
  padding: 3px 8px;
  border-radius: 4px;
  cursor: pointer;
}

.content-container {
  display: flex;
  flex: 1;
}

.sidebar {
  width: 250px;
  background-color: #f5f5f5;
  padding: 20px;
}

.nav-menu {
  display: flex;
  flex-direction: column;
}

.nav-item {
  padding: 12px 15px;
  margin-bottom: 5px;
  text-decoration: none;
  color: #333;
  border-radius: 4px;
  transition: background-color 0.2s;
}

.nav-item:hover {
  background-color: #e0e0e0;
}

.nav-item.active {
  background-color: #e8f5e9;
  color: #4CAF50;
  font-weight: bold;
}

.main-content {
  flex: 1;
  padding: 20px;
}
</style>
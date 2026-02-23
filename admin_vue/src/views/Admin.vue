<template>
  <div class="app-container">
    <el-container class="main-layout">
      <!-- 头部 -->
      <el-header class="header" height="60px">
        <div style="display: flex; justify-content: space-between; align-items: center; height: 100%; padding: 0 20px;">
          <h2 style="margin: 0; color: #333;">充电桩管理系统</h2>
          <div style="display: flex; align-items: center;">
            <span style="margin-right: 15px; color: #666;">当前时间: {{ currentTime }}</span>
            <el-button @click="refreshTime" type="text" :icon="Refresh">刷新时间</el-button>
            <el-button @click="handleLogout" type="danger" :icon="PowerOff">退出登录</el-button>
          </div>
        </div>
      </el-header>

      <el-container>
        <!-- 侧边栏 -->
        <el-aside class="sidebar" width="200px">
          <el-menu 
            :default-active="$route.path" 
            router
            style="border: none; background: transparent;">
            <el-menu-item index="/admin/report">
              <el-icon><Document /></el-icon>
              <span>查看报表</span>
            </el-menu-item>
            <el-menu-item index="/admin/queue">
              <el-icon><List /></el-icon>
              <span>查看队列</span>
            </el-menu-item>
            <el-menu-item index="/admin/management">
              <el-icon><Setting /></el-icon>
              <span>充电桩管理</span>
            </el-menu-item>
            <el-menu-item index="/admin/system">
              <el-icon><Tools /></el-icon>
              <span>系统管理</span>
            </el-menu-item>
          </el-menu>
        </el-aside>

        <!-- 主内容区 -->
        <el-main>
          <div class="content-area">
            <router-view />
          </div>
        </el-main>
      </el-container>
    </el-container>

    <!-- 刷新指示器 -->
    <div v-if="refreshing" class="refresh-indicator">
      <el-icon><Loading /></el-icon>
      数据刷新中...
    </div>
  </div>
</template>

<script>
import { computed, onMounted, onUnmounted } from 'vue'
import { useStore } from 'vuex'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { 
  Document, 
  List, 
  Setting, 
  Tools, 
  Refresh, 
  PowerOff, 
  Loading 
} from '@element-plus/icons-vue'

export default {
  name: 'Admin',
  components: {
    Document,
    List,
    Setting,
    Tools,
    Refresh,
    PowerOff,
    Loading
  },
  setup() {
    const store = useStore()
    const router = useRouter()
    
    const currentTime = computed(() => store.state.currentTime)
    const refreshing = computed(() => store.state.refreshing)
    
    let refreshTimer = null

    const refreshTime = async () => {
      await store.dispatch('getCurrentTime')
    }

    const handleLogout = async () => {
      try {
        await ElMessageBox.confirm('确认退出登录吗？', '提示', {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning'
        })
        
        await store.dispatch('logout')
        ElMessage.success('退出成功')
        router.push('/login')
      } catch (error) {
        if (error !== 'cancel') {
          ElMessage.error('退出失败')
        }
      }
    }

    const startAutoRefresh = () => {
      refreshTime() // 立即获取一次时间
      refreshTimer = setInterval(() => {
        refreshTime()
      }, 30000) // 每30秒刷新一次时间
    }

    const stopAutoRefresh = () => {
      if (refreshTimer) {
        clearInterval(refreshTimer)
        refreshTimer = null
      }
    }

    onMounted(() => {
      startAutoRefresh()
    })

    onUnmounted(() => {
      stopAutoRefresh()
    })

    return {
      currentTime,
      refreshing,
      refreshTime,
      handleLogout,
      Refresh,
      PowerOff,
      Loading
    }
  }
}
</script>
<template>
  <div v-loading="loading">
    <h2>查看队列</h2>
    
    <el-tabs v-model="activeTab">
      <el-tab-pane 
        v-for="(label, index) in pileLabels" 
        :key="index"
        :label="label" 
        :name="index.toString()">
        
        <div class="queue-table">
          <h4>{{ label }}队列</h4>
          <el-table :data="getPileQueue(pileList[index])" style="width: 100%">
            <el-table-column prop="user_id" label="用户ID"></el-table-column>
            <el-table-column prop="car_capacity" label="车辆总电量"></el-table-column>
            <el-table-column prop="request_amount" label="充电量"></el-table-column>
            <el-table-column prop="request_mode" label="充电模式"></el-table-column>
            <el-table-column prop="wait_time" label="等待时长"></el-table-column>
          </el-table>
          
          <div v-if="getPileQueue(pileList[index]).length === 0" class="data-empty">
            <el-empty description="当前充电桩没有排队车辆"></el-empty>
          </div>
        </div>
        
        <div class="queue-table" style="margin-top: 20px;">
          <h4>等待区队列</h4>
          <el-table :data="waitingQueue" style="width: 100%">
            <el-table-column prop="user_id" label="用户ID"></el-table-column>
            <el-table-column prop="car_capacity" label="车辆总电量"></el-table-column>
            <el-table-column prop="request_amount" label="充电量"></el-table-column>
            <el-table-column prop="request_mode" label="充电模式"></el-table-column>
            <el-table-column prop="wait_time" label="等待时长"></el-table-column>
          </el-table>
          
          <div v-if="waitingQueue.length === 0" class="data-empty">
            <el-empty description="等待区没有车辆"></el-empty>
          </div>
        </div>
      </el-tab-pane>
    </el-tabs>
    
    <div v-if="pileLabels.length === 0" class="data-empty">
      <el-empty description="暂无充电桩数据"></el-empty>
    </div>
  </div>
</template>

<script>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useStore } from 'vuex'
import { ElMessage } from 'element-plus'
import api from '@/utils/api'

export default {
  name: 'Queue',
  setup() {
    const store = useStore()
    
    const queueData = ref([])
    const activeTab = ref('0')
    const loading = ref(false)
    let refreshTimer = null

    // 计算属性
    const pileList = computed(() => store.getters.pileList)
    const pileLabels = computed(() => store.getters.pileLabels)
    
    const waitingQueue = computed(() => {
      return queueData.value.filter(item => item.car_state === '处于等候区')
    })

    // 获取指定充电桩的队列
    const getPileQueue = (pileId) => {
      return queueData.value.filter(item => item.pile_id === pileId && item.car_state !== '处于等候区')
    }

    // 获取队列数据
    const getQueueData = async () => {
      loading.value = true
      try {
        const response = await api.post('/admin/queryQueueState', {}, store.state.token)
        if (response.code === 1) {
          queueData.value = response.data.state_list || []
        } else {
          ElMessage.error(response.message)
          queueData.value = []
        }
      } catch (error) {
        ElMessage.error('获取队列数据失败')
        queueData.value = []
      } finally {
        loading.value = false
      }
    }

    // 启动定时刷新
    const startAutoRefresh = () => {
      refreshTimer = setInterval(() => {
        getQueueData()
      }, 3000) // 每3秒刷新一次
    }

    // 停止定时刷新
    const stopAutoRefresh = () => {
      if (refreshTimer) {
        clearInterval(refreshTimer)
        refreshTimer = null
      }
    }

    onMounted(() => {
      getQueueData()
      startAutoRefresh()
    })

    onUnmounted(() => {
      stopAutoRefresh()
    })

    return {
      queueData,
      activeTab,
      loading,
      pileList,
      pileLabels,
      waitingQueue,
      getPileQueue,
      getQueueData
    }
  }
}
</script>
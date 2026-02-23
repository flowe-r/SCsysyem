<template>
  <div>
    <h2>充电桩系统操作</h2>
    <el-divider></el-divider>
    
    <div class="system-control-card">
      <h3 style="margin-bottom: 20px;">时间控制</h3>
      
      <el-form label-width="120px">
        <el-form-item label="系统时间倍率">
          <div style="display: flex; align-items: center; gap: 20px;">
            <el-slider 
              v-model="timeRate" 
              :min="1" 
              :max="500" 
              style="flex: 1;"
              @change="handleRateChange">
            </el-slider>
            <span style="min-width: 60px; font-weight: bold;">{{ timeRate }}x</span>
          </div>
        </el-form-item>
        
        <el-form-item>
          <el-button 
            type="primary" 
            @click="getCurrentTime" 
            style="width: 100%;"
            :loading="timeLoading">
            获取系统时间
          </el-button>
        </el-form-item>
      </el-form>
      
      <div v-if="systemTimeResult" class="result-display">
        {{ JSON.stringify(systemTimeResult, null, 2) }}
      </div>
    </div>

    <!-- 手动充电桩操作区域（注释掉的部分，保留备用） -->
    <!--
    <div class="system-control-card">
      <h3 style="margin-bottom: 20px;">充电桩快速操作</h3>
      
      <div v-for="(label, index) in pileLabels" :key="index" style="margin-bottom: 20px;">
        <h4>{{ label }}</h4>
        <el-row :gutter="10">
          <el-col :span="12">
            <el-button 
              type="warning" 
              @click="quickCrash(pileList[index])"
              style="width: 100%;"
              :loading="operationLoading[pileList[index]]">
              快速损坏
            </el-button>
          </el-col>
          <el-col :span="12">
            <el-button 
              type="success" 
              @click="quickRepair(pileList[index])"
              style="width: 100%;"
              :loading="operationLoading[pileList[index]]">
              快速修复
            </el-button>
          </el-col>
        </el-row>
      </div>
    </div>
    -->
  </div>
</template>

<script>
import { ref, reactive, computed, onMounted } from 'vue'
import { useStore } from 'vuex'
import { ElMessage } from 'element-plus'
import api from '@/utils/api'

export default {
  name: 'System',
  setup() {
    const store = useStore()
    
    const timeRate = ref(1)
    const timeLoading = ref(false)
    const systemTimeResult = ref(null)
    const operationLoading = reactive({})

    // 计算属性
    const pileList = computed(() => store.getters.pileList)
    const pileLabels = computed(() => store.getters.pileLabels)

    // 处理时间倍率变化
    const handleRateChange = async () => {
      try {
        const response = await api.post('/system/accelerate', {
          rate: timeRate.value
        })
        systemTimeResult.value = response
        
        if (response.code === 1) {
          ElMessage.success(`系统时间倍率已设置为 ${timeRate.value}x`)
        } else {
          ElMessage.warning(response.message || '设置时间倍率失败')
        }
      } catch (error) {
        ElMessage.error('设置时间倍率失败')
        systemTimeResult.value = { code: 0, message: '网络请求失败' }
      }
    }

    // 获取系统时间
    const getCurrentTime = async () => {
      timeLoading.value = true
      try {
        const response = await store.dispatch('getCurrentTime')
        systemTimeResult.value = response
        
        if (response.code === 1) {
          ElMessage.success('获取系统时间成功')
        } else {
          ElMessage.warning(response.message || '获取系统时间失败')
        }
      } catch (error) {
        ElMessage.error('获取系统时间失败')
        systemTimeResult.value = { code: 0, message: '网络请求失败' }
      } finally {
        timeLoading.value = false
      }
    }

    // 快速损坏充电桩（原代码中注释掉的功能）
    const quickCrash = async (pileId) => {
      operationLoading[pileId] = true
      try {
        const response = await api.post('/admin/powerCrash', {
          pile_id: pileId
        })
        
        systemTimeResult.value = response
        
        if (response.code === 1) {
          ElMessage.success('充电桩损坏成功')
        } else {
          ElMessage.error(response.message || '充电桩损坏失败')
        }
      } catch (error) {
        ElMessage.error('充电桩损坏失败')
        systemTimeResult.value = { code: 0, message: '网络请求失败' }
      } finally {
        operationLoading[pileId] = false
      }
    }

    // 快速修复充电桩（原代码中注释掉的功能）
    const quickRepair = async (pileId) => {
      operationLoading[pileId] = true
      try {
        const response = await api.post('/admin/powerOn', {
          pile_id: pileId
        })
        
        systemTimeResult.value = response
        
        if (response.code === 1) {
          ElMessage.success('充电桩修复成功')
        } else {
          ElMessage.error(response.message || '充电桩修复失败')
        }
      } catch (error) {
        ElMessage.error('充电桩修复失败')
        systemTimeResult.value = { code: 0, message: '网络请求失败' }
      } finally {
        operationLoading[pileId] = false
      }
    }

    onMounted(() => {
      // 初始化时获取一次系统时间
      getCurrentTime()
    })

    return {
      timeRate,
      timeLoading,
      systemTimeResult,
      operationLoading,
      pileList,
      pileLabels,
      handleRateChange,
      getCurrentTime,
      quickCrash,
      quickRepair
    }
  }
}
</script>
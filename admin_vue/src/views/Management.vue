<template>
  <div v-loading="loading">
    <h2>充电桩状态</h2>
    
    <el-tabs v-model="activeTab">
      <el-tab-pane 
        v-for="(label, index) in pileLabels" 
        :key="index"
        :label="label" 
        :name="index.toString()">
        
        <div v-if="pileStates[index]" class="pile-status-card">
          <el-card>
            <el-row :gutter="20" align="middle">
              <el-col :span="4">
                <div style="text-align: center;">
                  <div style="margin-bottom: 8px; color: #666;">工作状态</div>
                  <el-tag 
                    :type="getStatusType(pileStates[index].workingState)"
                    size="large">
                    {{ pileStates[index].workingState }}
                  </el-tag>
                </div>
              </el-col>
              <el-col :span="4">
                <div style="text-align: center;">
                  <div style="margin-bottom: 8px; color: #666;">累计充电次数</div>
                  <div style="font-size: 18px; font-weight: bold;">{{ pileStates[index].totalChargeNum }}</div>
                </div>
              </el-col>
              <el-col :span="4">
                <div style="text-align: center;">
                  <div style="margin-bottom: 8px; color: #666;">累计充电时间</div>
                  <div style="font-size: 18px; font-weight: bold;">{{ pileStates[index].totalChargeTime.toFixed(2) }}</div>
                </div>
              </el-col>
              <el-col :span="4">
                <div style="text-align: center;">
                  <div style="margin-bottom: 8px; color: #666;">充电总电量</div>
                  <div style="font-size: 18px; font-weight: bold;">{{ pileStates[index].totalCapacity.toFixed(2) }}</div>
                </div>
              </el-col>
              <el-col :span="4">
                <div style="text-align: center;">
                  <div style="margin-bottom: 8px; color: #666;">充电模式</div>
                  <div style="font-size: 18px; font-weight: bold;">
                    {{ pileStates[index].charge_mode === 'F' ? '快充' : '慢充' }}
                  </div>
                </div>
              </el-col>
              <el-col :span="4">
                <div style="text-align: center;">
                  <!-- 操作按钮 -->
                  <div v-if="pileStates[index].workingState === '关闭'">
                    <el-button 
                      type="success" 
                      @click="powerOn(pileList[index])"
                      :loading="operationLoading[pileList[index]]">
                      开启
                    </el-button>
                  </div>
                  <div v-else-if="pileStates[index].workingState === '空闲'">
                    <el-button 
                      type="danger" 
                      @click="powerOff(pileList[index])" 
                      style="margin-bottom: 8px; width: 100%;"
                      :loading="operationLoading[pileList[index]]">
                      关闭
                    </el-button>
                    <el-button 
                      type="warning" 
                      @click="pileCrash(pileList[index])"
                      style="width: 100%;"
                      :loading="operationLoading[pileList[index]]">
                      损坏
                    </el-button>
                  </div>
                  <div v-else-if="pileStates[index].workingState === '损坏'">
                    <el-button 
                      type="primary" 
                      @click="pileRepair(pileList[index])"
                      :loading="operationLoading[pileList[index]]">
                      修复
                    </el-button>
                  </div>
                  <div v-else-if="pileStates[index].workingState === '使用中'">
                    <el-button 
                      type="warning" 
                      @click="pileCrash(pileList[index])"
                      :loading="operationLoading[pileList[index]]">
                      损坏
                    </el-button>
                  </div>
                </div>
              </el-col>
            </el-row>
          </el-card>
        </div>
        
        <div v-else class="data-empty">
          <el-empty description="获取充电桩状态失败"></el-empty>
        </div>
      </el-tab-pane>
    </el-tabs>

    <!-- 价格设置 -->
    <el-divider style="margin: 40px 0 20px 0;"></el-divider>
    <div class="price-setting-card">
      <h3 style="margin-bottom: 20px;">充电桩价格设置</h3>
      <el-form :model="priceForm" label-width="100px">
        <el-row :gutter="20">
          <el-col :span="8">
            <el-form-item label="谷时单价">
              <el-input-number 
                v-model="priceForm.lowPrice" 
                :step="0.1" 
                :precision="1"
                :min="0"
                style="width: 100%;">
              </el-input-number>
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="平时单价">
              <el-input-number 
                v-model="priceForm.midPrice" 
                :step="0.1" 
                :precision="1"
                :min="0"
                style="width: 100%;">
              </el-input-number>
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="峰时单价">
              <el-input-number 
                v-model="priceForm.highPrice" 
                :step="0.1" 
                :precision="1"
                :min="0"    
                style="width: 100%;">
              </el-input-number>
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item>
          <el-button 
            type="primary" 
            @click="changePrice"
            :loading="priceLoading">
            设置价格
          </el-button>
        </el-form-item>
      </el-form>
    </div>
  </div>
</template>

<script>
import { ref, reactive, computed, onMounted, onUnmounted, watch } from 'vue'
import { useStore } from 'vuex'
import { ElMessage } from 'element-plus'
import api from '@/utils/api'

export default {
  name: 'Management',
  setup() {
    const store = useStore()
    
    const pileStates = ref([])
    const activeTab = ref('0')
    const loading = ref(false)
    const priceLoading = ref(false)
    const operationLoading = reactive({})
    
    const priceForm = reactive({
      lowPrice: 0.4,
      midPrice: 0.7,
      highPrice: 1.0
    })
    
    let refreshTimer = null

    // 计算属性
    const pileList = computed(() => store.getters.pileList)
    const pileLabels = computed(() => store.getters.pileLabels)

    // 获取状态类型
    const getStatusType = (status) => {
      const statusMap = {
        '空闲': 'success',
        '使用中': 'primary',
        '损坏': 'danger',
        '关闭': 'info'
      }
      return statusMap[status] || ''
    }

    // 获取充电桩状态
    const getPileStates = async () => {
      if (!pileList.value.length) return
      
      loading.value = true
      try {
        pileStates.value = []
        
        // 并发请求所有充电桩状态
        const promises = pileList.value.map(async (pileId) => {
          const response = await api.post('/admin/queryPileState', {
            pile_id: pileId
          }, store.state.token)
          
          if (response.code === 1) {
            return response.data
          } else {
            return {
              workingState: '未知',
              totalChargeNum: 0,
              totalChargeTime: 0,
              totalCapacity: 0,
              charge_mode: 'F'
            }
          }
        })
        
        pileStates.value = await Promise.all(promises)
      } catch (error) {
        ElMessage.error('获取充电桩状态失败')
      } finally {
        loading.value = false
      }
    }

    // 充电桩操作方法
    const powerOn = async (pileId) => {
      operationLoading[pileId] = true
      try {
        const response = await api.post('/admin/powerOn', {
          pile_id: pileId
        }, store.state.token)
        
        if (response.code === 1) {
          ElMessage.success('成功开启充电桩')
          await getPileStates()
        } else {
          ElMessage.error(response.message)
        }
      } catch (error) {
        ElMessage.error('开启充电桩失败')
      } finally {
        operationLoading[pileId] = false
      }
    }
    
    const powerOff = async (pileId) => {
      operationLoading[pileId] = true
      try {
        const response = await api.post('/admin/powerOff', {
          pile_id: pileId
        }, store.state.token)
        
        if (response.code === 1) {
          ElMessage.success('成功关闭充电桩')
          await getPileStates()
        } else {
          ElMessage.error(response.message)
        }
      } catch (error) {
        ElMessage.error('关闭充电桩失败')
      } finally {
        operationLoading[pileId] = false
      }
    }
    
    const pileCrash = async (pileId) => {
      operationLoading[pileId] = true
      try {
        const response = await api.post('/admin/powerCrash', {
          pile_id: pileId
        }, store.state.token)
        
        if (response.code === 1) {
          ElMessage.success('成功损坏充电桩')
          await getPileStates()
        } else {
          ElMessage.error(response.message)
        }
      } catch (error) {
        ElMessage.error('损坏充电桩失败')
      } finally {
        operationLoading[pileId] = false
      }
    }
    
    const pileRepair = async (pileId) => {
      operationLoading[pileId] = true
      try {
        const response = await api.post('/admin/pileRepair', {
          pile_id: pileId
        }, store.state.token)
        
        if (response.code === 1) {
          ElMessage.success('成功修复充电桩')
          await getPileStates()
        } else {
          ElMessage.error(response.message)
        }
      } catch (error) {
        ElMessage.error('修复充电桩失败')
      } finally {
        operationLoading[pileId] = false
      }
    }
    
    // 价格设置
    const changePrice = async () => {
      priceLoading.value = true
      try {
        const response = await api.post('/admin/setPrice', {
          low_price: priceForm.lowPrice,
          mid_price: priceForm.midPrice,
          high_price: priceForm.highPrice
        }, store.state.token)
        
        if (response.code === 1) {
          ElMessage.success('成功设置充电桩价格')
        } else {
          ElMessage.error(response.message)
        }
      } catch (error) {
        ElMessage.error('设置价格失败')
      } finally {
        priceLoading.value = false
      }
    }

    // 启动定时刷新
    const startAutoRefresh = () => {
      refreshTimer = setInterval(() => {
        getPileStates()
      }, 5000) // 每5秒刷新一次
    }

    // 停止定时刷新
    const stopAutoRefresh = () => {
      if (refreshTimer) {
        clearInterval(refreshTimer)
        refreshTimer = null
      }
    }

    // 监听价格变化，自动设置价格（仿照原Python代码逻辑）
    watch([() => priceForm.lowPrice, () => priceForm.midPrice, () => priceForm.highPrice], 
      ([newLow, newMid, newHigh], [oldLow, oldMid, oldHigh]) => {
        // 只有当价格不是默认值时才自动设置
        if (!(newLow === 0.4 && newMid === 0.7 && newHigh === 1.0)) {
          // 防抖处理，避免频繁调用
          if (changePrice.timeoutId) {
            clearTimeout(changePrice.timeoutId)
          }
          changePrice.timeoutId = setTimeout(() => {
            changePrice()
          }, 1000)
        }
      }
    )

    onMounted(() => {
      getPileStates()
      startAutoRefresh()
    })

    onUnmounted(() => {
      stopAutoRefresh()
      if (changePrice.timeoutId) {
        clearTimeout(changePrice.timeoutId)
      }
    })

    return {
      pileStates,
      activeTab,
      loading,
      priceLoading,
      operationLoading,
      priceForm,
      pileList,
      pileLabels,
      getStatusType,
      getPileStates,
      powerOn,
      powerOff,
      pileCrash,
      pileRepair,
      changePrice
    }
  }
}
</script>
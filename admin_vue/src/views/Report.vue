<template>
  <div v-loading="loading">
    <h2>查看报表</h2>
    
    <!-- 查询条件 -->
    <el-row :gutter="20" style="margin-bottom: 20px;">
      <el-col :span="12">
        <el-select v-model="reportForm.option" placeholder="显示方式" style="width: 100%;">
          <el-option label="日" value="日"></el-option>
          <el-option label="月" value="月"></el-option>
          <el-option label="年" value="年"></el-option>
        </el-select>
      </el-col>
      <el-col :span="12">
        <el-date-picker
          v-model="reportForm.startDate"
          type="date"
          placeholder="起始日期"
          style="width: 100%;">
        </el-date-picker>
      </el-col>
    </el-row>

    <!-- 报表内容 -->
    <el-tabs v-model="activeTab">
      <!-- 费用标签页 -->
      <el-tab-pane label="费用" name="fee">
        <div v-if="reportData.length > 0">
          <h3>报表时间 {{ formatDate(reportForm.startDate) }} ~ {{ formatDate(getEndDate()) }}</h3>
          
          <!-- 费用统计卡片 -->
          <h4>全部充电桩费用信息</h4>
          <el-row :gutter="20">
            <el-col :span="8">
              <div class="metric-card">
                <div style="font-size: 24px; font-weight: bold;">{{ totalChargeFee.toFixed(2) }}</div>
                <div>累计充电费用</div>
              </div>
            </el-col>
            <el-col :span="8">
              <div class="metric-card">
                <div style="font-size: 24px; font-weight: bold;">{{ totalServiceFee.toFixed(2) }}</div>
                <div>累计服务费用</div>
              </div>
            </el-col>
            <el-col :span="8">
              <div class="metric-card">
                <div style="font-size: 24px; font-weight: bold;">{{ totalFee.toFixed(2) }}</div>
                <div>累计总费用</div>
              </div>
            </el-col>
          </el-row>

          <!-- 图表 -->
          <div v-if="!isAllZeros" class="chart-container">
            <h4>累计充电费用分布</h4>
            <canvas ref="chargeFeeChart" class="chart-canvas"></canvas>
          </div>
          
          <div v-if="!isAllZeros" class="chart-container">
            <h4>累计服务费用分布</h4>
            <canvas ref="serviceFeeChart" class="chart-canvas"></canvas>
          </div>
          
          <div v-if="!isAllZeros" class="chart-container">
            <h4>累计总费用分布</h4>
            <canvas ref="totalFeeChart" class="chart-canvas"></canvas>
          </div>
          
          <div v-if="isAllZeros" class="data-empty">
            <el-empty description="当前日期没有报表数据"></el-empty>
          </div>
        </div>
      </el-tab-pane>
      
      <!-- 充电标签页 -->
      <el-tab-pane label="充电" name="charge">
        <div v-if="reportData.length > 0">
          <h3>报表时间 {{ formatDate(reportForm.startDate) }} ~ {{ formatDate(getEndDate()) }}</h3>
          
          <!-- 充电数据表格 -->
          <el-table :data="chargeTableData" style="width: 100%; margin-bottom: 20px;">
            <el-table-column prop="label" label="充电桩" width="200"></el-table-column>
            <el-table-column prop="total_charge_num" label="累计充电次数"></el-table-column>
            <el-table-column prop="total_charge_time" label="累计充电时长"></el-table-column>
            <el-table-column prop="total_capacity" label="累计充电量"></el-table-column>
          </el-table>

          <!-- 充电数据图表 -->
          <div v-if="!isChargeAllZeros" class="chart-container">
            <h4>充电数据统计</h4>
            <canvas ref="chargeChart" class="chart-canvas"></canvas>
          </div>
          
          <div v-if="isChargeAllZeros" class="data-empty">
            <el-empty description="当前日期没有充电数据"></el-empty>
          </div>
        </div>
      </el-tab-pane>
    </el-tabs>
  </div>
</template>

<script>
import { ref, reactive, computed, onMounted, onUnmounted, nextTick, watch } from 'vue'
import { useStore } from 'vuex'
import { ElMessage } from 'element-plus'
import { Chart, registerables } from 'chart.js'
import api from '@/utils/api'
import { formatDate, getEndDate, checkAllZeros } from '@/utils/helpers'

Chart.register(...registerables)

export default {
  name: 'Report',
  setup() {
    const store = useStore()
    
    const reportForm = reactive({
      option: '日',
      startDate: new Date()
    })
    
    const reportData = ref([])
    const activeTab = ref('fee')
    const loading = ref(false)
    
    // 图表引用
    const chargeFeeChart = ref(null)
    const serviceFeeChart = ref(null)
    const totalFeeChart = ref(null)
    const chargeChart = ref(null)
    
    // 图表实例
    let chargeFeeChartInstance = null
    let serviceFeeChartInstance = null
    let totalFeeChartInstance = null
    let chargeChartInstance = null
    
    // 定时器
    let refreshTimer = null

    // 计算属性
    const totalChargeFee = computed(() => {
      return reportData.value.reduce((sum, item) => sum + (item.total_charge_fee || 0), 0)
    })

    const totalServiceFee = computed(() => {
      return reportData.value.reduce((sum, item) => sum + (item.total_service_fee || 0), 0)
    })

    const totalFee = computed(() => {
      return reportData.value.reduce((sum, item) => sum + (item.total_fee || 0), 0)
    })

    const isAllZeros = computed(() => {
      return checkAllZeros(reportData.value, ['total_charge_fee', 'total_service_fee', 'total_fee'])
    })

    const isChargeAllZeros = computed(() => {
      return checkAllZeros(reportData.value, ['total_charge_num', 'total_charge_time', 'total_capacity'])
    })

    const chargeTableData = computed(() => {
      const pileLabels = store.getters.pileLabels
      return reportData.value.map((item, index) => ({
        label: pileLabels[index] || `充电桩${index + 1}`,
        total_charge_num: item.total_charge_num || 0,
        total_charge_time: (item.total_charge_time || 0).toFixed(2),
        total_capacity: (item.total_capacity || 0).toFixed(2)
      }))
    })

    const getEndDateValue = () => {
      return getEndDate(reportForm.startDate, reportForm.option)
    }

    // 获取报表数据
    const getReportData = async () => {
      if (!store.getters.pileList.length) return
      
      loading.value = true
      try {
        const startDate = formatDate(reportForm.startDate)
        const endDate = formatDate(getEndDateValue())
        const pileList = store.getters.pileList
        
        reportData.value = []
        
        // 并发请求所有充电桩的报表数据
        const promises = pileList.map(async (pileId) => {
          try {
            const response = await api.post('/admin/queryReport', {
              pile_id: pileId,
              start_date: startDate,
              end_date: endDate
            }, store.state.token)
            
            // 即使后端返回错误信息，只要 code === 1 就使用返回的数据
            if (response.code === 1 && response.data) {
              return response.data
            } else {
              // 如果没有数据或出错，返回默认的空数据
              return {
                total_charge_num: 0,
                total_charge_time: 0,
                total_capacity: 0,
                total_charge_fee: 0,
                total_service_fee: 0,
                total_fee: 0
              }
            }
          } catch (error) {
            console.warn(`获取充电桩 ${pileId} 报表数据失败:`, error)
            return {
              total_charge_num: 0,
              total_charge_time: 0,
              total_capacity: 0,
              total_charge_fee: 0,
              total_service_fee: 0,
              total_fee: 0
            }
          }
        })
        
        reportData.value = await Promise.all(promises)
        
        // 等待DOM更新后再渲染图表
        await nextTick()
        renderCharts()
      } catch (error) {
        console.error('获取报表数据失败:', error)
        ElMessage.error('获取报表数据失败')
      } finally {
        loading.value = false
      }
    }

    // 创建图表（添加错误处理）
    const createPieChart = (canvas, data, title, colors) => {
      try {
        if (!canvas) return null
        
        const ctx = canvas.getContext('2d')
        const pileLabels = store.getters.pileLabels
        
        // 过滤掉为0的数据
        const nonZeroData = data.map((value, index) => ({
          label: pileLabels[index],
          value: value || 0
        })).filter(item => item.value > 0)

        if (nonZeroData.length === 0) {
          return null
        }

        return new Chart(ctx, {
          type: 'pie',
          data: {
            labels: nonZeroData.map(item => item.label),
            datasets: [{
              data: nonZeroData.map(item => item.value),
              backgroundColor: colors || [
                '#f7dc6f', '#48c9b0', '#f1948a', '#5faee3', '#707b7c',
                '#85c1e9', '#f8c471', '#bb8fce', '#82e0aa', '#f1c40f'
              ]
            }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
              title: {
                display: true,
                text: title
              },
              legend: {
                position: 'right'
              }
            },
            // 添加 ResizeObserver 配置
            onResize: (chart, size) => {
              // 防抖处理 resize 事件
              if (chart.resizeTimeout) {
                clearTimeout(chart.resizeTimeout)
              }
              chart.resizeTimeout = setTimeout(() => {
                chart.resize()
              }, 50)
            }
          }
        })
      } catch (error) {
        console.error('创建图表失败:', error)
        return null
      }
    }

    // 渲染图表（添加防抖和错误处理）
    const renderCharts = () => {
      // 使用 setTimeout 防抖
      setTimeout(() => {
        try {
          // 费用饼图
          if (!isAllZeros.value && activeTab.value === 'fee') {
            // 充电费用饼图
            if (chargeFeeChart.value) {
              if (chargeFeeChartInstance) {
                chargeFeeChartInstance.destroy()
                chargeFeeChartInstance = null
              }
              const chargeFeeData = reportData.value.map(item => item.total_charge_fee || 0)
              chargeFeeChartInstance = createPieChart(
                chargeFeeChart.value, 
                chargeFeeData, 
                '累计充电费用分布'
              )
            }
            
            // 服务费用饼图
            if (serviceFeeChart.value) {
              if (serviceFeeChartInstance) {
                serviceFeeChartInstance.destroy()
                serviceFeeChartInstance = null
              }
              const serviceFeeData = reportData.value.map(item => item.total_service_fee || 0)
              serviceFeeChartInstance = createPieChart(
                serviceFeeChart.value, 
                serviceFeeData, 
                '累计服务费用分布'
              )
            }
            
            // 总费用饼图
            if (totalFeeChart.value) {
              if (totalFeeChartInstance) {
                totalFeeChartInstance.destroy()
                totalFeeChartInstance = null
              }
              const totalFeeData = reportData.value.map(item => item.total_fee || 0)
              totalFeeChartInstance = createPieChart(
                totalFeeChart.value, 
                totalFeeData, 
                '累计总费用分布'
              )
            }
          }
          
          // 充电数据柱状图
          if (!isChargeAllZeros.value && activeTab.value === 'charge' && chargeChart.value) {
            if (chargeChartInstance) {
              chargeChartInstance.destroy()
              chargeChartInstance = null
            }
            
            const ctx = chargeChart.value.getContext('2d')
            const pileLabels = store.getters.pileLabels
            
            const datasets = [
              {
                label: '累计充电次数',
                data: reportData.value.map(item => item.total_charge_num || 0),
                backgroundColor: '#f7dc6f'
              },
              {
                label: '累计充电时长',
                data: reportData.value.map(item => item.total_charge_time || 0),
                backgroundColor: '#48c9b0'
              },
              {
                label: '累计充电量',
                data: reportData.value.map(item => item.total_capacity || 0),
                backgroundColor: '#f1948a'
              }
            ]
            
            chargeChartInstance = new Chart(ctx, {
              type: 'bar',
              data: {
                labels: pileLabels,
                datasets: datasets
              },
              options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                  title: {
                    display: true,
                    text: '充电数据统计'
                  }
                },
                scales: {
                  y: {
                    beginAtZero: true
                  }
                },
                // 添加 ResizeObserver 配置
                onResize: (chart, size) => {
                  if (chart.resizeTimeout) {
                    clearTimeout(chart.resizeTimeout)
                  }
                  chart.resizeTimeout = setTimeout(() => {
                    chart.resize()
                  }, 50)
                }
              }
            })
          }
        } catch (error) {
          console.error('渲染图表时出错:', error)
        }
      }, 100)
    }

    // 启动定时刷新
    const startAutoRefresh = () => {
      refreshTimer = setInterval(() => {
        getReportData()
      }, 30000) // 改为30秒刷新一次，减少频率
    }

    // 停止定时刷新
    const stopAutoRefresh = () => {
      if (refreshTimer) {
        clearInterval(refreshTimer)
        refreshTimer = null
      }
    }

    // 监听参数变化（添加防抖）
    let paramChangeTimeout = null
    const handleParamChange = () => {
      if (paramChangeTimeout) {
        clearTimeout(paramChangeTimeout)
      }
      paramChangeTimeout = setTimeout(() => {
        getReportData()
      }, 500)
    }

    watch(() => reportForm.option, handleParamChange)
    watch(() => reportForm.startDate, handleParamChange)

    watch(() => activeTab.value, () => {
      nextTick(() => {
        renderCharts()
      })
    })

    onMounted(() => {
      getReportData()
      startAutoRefresh()
    })

    onUnmounted(() => {
      stopAutoRefresh()
      
      // 清理定时器
      if (paramChangeTimeout) {
        clearTimeout(paramChangeTimeout)
      }
      
      // 销毁图表实例
      try {
        if (chargeFeeChartInstance) {
          chargeFeeChartInstance.destroy()
          chargeFeeChartInstance = null
        }
        if (serviceFeeChartInstance) {
          serviceFeeChartInstance.destroy()
          serviceFeeChartInstance = null
        }
        if (totalFeeChartInstance) {
          totalFeeChartInstance.destroy()
          totalFeeChartInstance = null
        }
        if (chargeChartInstance) {
          chargeChartInstance.destroy()
          chargeChartInstance = null
        }
      } catch (error) {
        console.error('销毁图表时出错:', error)
      }
    })

    return {
      reportForm,
      reportData,
      activeTab,
      loading,
      chargeFeeChart,
      serviceFeeChart,
      totalFeeChart,
      chargeChart,
      totalChargeFee,
      totalServiceFee,
      totalFee,
      isAllZeros,
      isChargeAllZeros,
      chargeTableData,
      getEndDate: getEndDateValue,
      formatDate
    }
  }
}
</script>
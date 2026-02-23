// 工具函数集合

// 格式化日期
export const formatDate = (date) => {
  if (!date) return ''
  const d = new Date(date)
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

// 获取结束日期
export const getEndDate = (startDate, option) => {
  const start = new Date(startDate)
  let days = 0
  
  if (option === '日') {
    days = 0
  } else if (option === '月') {
    days = 30
  } else if (option === '年') {
    days = 365
  }
  
  const end = new Date(start)
  end.setDate(start.getDate() + days)
  return end
}

// 获取状态样式类
export const getStatusClass = (status) => {
  const statusMap = {
    '空闲': 'status-idle',
    '使用中': 'status-using', 
    '损坏': 'status-damage',
    '关闭': 'status-off'
  }
  return statusMap[status] || ''
}

// 检查数据是否全为零
export const checkAllZeros = (dataArray, fields) => {
  return dataArray.every(item => 
    fields.every(field => (item[field] || 0) === 0)
  )
}

// 节流函数
export const throttle = (func, delay) => {
  let timeoutId
  let lastExecTime = 0
  return function (...args) {
    const currentTime = Date.now()
    
    if (currentTime - lastExecTime > delay) {
      func.apply(this, args)
      lastExecTime = currentTime
    } else {
      clearTimeout(timeoutId)
      timeoutId = setTimeout(() => {
        func.apply(this, args)
        lastExecTime = Date.now()
      }, delay - (currentTime - lastExecTime))
    }
  }
}

// 深拷贝
export const deepClone = (obj) => {
  if (obj === null || typeof obj !== 'object') return obj
  if (obj instanceof Date) return new Date(obj)
  if (obj instanceof Array) return obj.map(item => deepClone(item))
  if (typeof obj === 'object') {
    const clonedObj = {}
    for (const key in obj) {
      if (obj.hasOwnProperty(key)) {
        clonedObj[key] = deepClone(obj[key])
      }
    }
    return clonedObj
  }
}
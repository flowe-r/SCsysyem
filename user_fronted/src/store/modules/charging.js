export default {
  namespaced: true,
  state() {
    return {
      chargeMode: '',           // 充电模式: '快充'/'慢充'
      chargeDegree: 0,          // 充电量(度)
      queueNum: '',             // 排队号码
      pileId: null,             // 充电桩ID
      requestTime: null,        // 请求时间
      frontCars: 0,             // 前面排队的车辆数量
      chargeStartTime: null,    // 充电开始时间
      chargeEndTime: null,      // 预计充电结束时间
      chargeFee: 0,             // 充电费用
      serviceFee: 0,            // 服务费用
      totalFee: 0,              // 总费用
      billId: null,             // 账单ID
      isCharging: false,        // 是否正在充电
      isWaiting: false,         // 是否在等待
      status: 'idle'            // 当前状态: idle, waiting, waiting_in_charge_area, allowed, charging, ended
    };
  },
  mutations: {
    // 设置充电信息
    setChargingInfo(state, payload) {
      // 更新状态
      if (payload.chargeMode !== undefined) state.chargeMode = payload.chargeMode;
      if (payload.chargeDegree !== undefined) state.chargeDegree = payload.chargeDegree;
      if (payload.queueNum !== undefined) state.queueNum = payload.queueNum;
      if (payload.pileId !== undefined) state.pileId = payload.pileId;
      if (payload.requestTime !== undefined) state.requestTime = payload.requestTime;
      if (payload.frontCars !== undefined) state.frontCars = payload.frontCars;
      if (payload.chargeStartTime !== undefined) state.chargeStartTime = payload.chargeStartTime;
      if (payload.chargeEndTime !== undefined) state.chargeEndTime = payload.chargeEndTime;
      if (payload.chargeFee !== undefined) state.chargeFee = payload.chargeFee;
      if (payload.serviceFee !== undefined) state.serviceFee = payload.serviceFee;
      if (payload.totalFee !== undefined) state.totalFee = payload.totalFee;
      if (payload.billId !== undefined) state.billId = payload.billId;
    },
    
    // 清除充电信息
    clearChargingInfo(state) {
      // 重置所有字段
      state.chargeMode = '';
      state.chargeDegree = 0;
      state.queueNum = '';
      state.pileId = null;
      state.requestTime = null;
      state.frontCars = 0;
      state.chargeStartTime = null;
      state.chargeEndTime = null;
      state.chargeFee = 0;
      state.serviceFee = 0;
      state.totalFee = 0;
      state.billId = null;
      state.isCharging = false;
      state.isWaiting = false;
      state.status = 'idle';
    },
    
    // 设置状态标志
    setStatusFlag(state, { flag, value }) {
      // 更新状态标志
      if (flag === 'isCharging') state.isCharging = value;
      if (flag === 'isWaiting') state.isWaiting = value;
    },
    
    // 设置充电状态
    setStatus(state, status) {
      // 更新状态
      state.status = status;
      
      // 根据状态自动设置标志
      switch(status) {
        case 'idle':
          state.isCharging = false;
          state.isWaiting = false;
          break;
        case 'waiting':
          state.isWaiting = true;
          state.isCharging = false;
          break;
        case 'waiting_in_charge_area':
          state.isWaiting = true;
          state.isCharging = false;
          break;
        case 'allowed':
          state.isWaiting = false;
          state.isCharging = false;
          break;
        case 'charging':
          state.isWaiting = false;
          state.isCharging = true;
          break;
        case 'ended':
          state.isWaiting = false;
          state.isCharging = false;
          break;
      }
    },
    
    // 开始充电
    startCharging(state, startTimeParam) {
      // 更新状态
      state.isCharging = true;
      state.isWaiting = false;
      state.chargeStartTime = startTimeParam || new Date().toISOString();
      state.status = 'charging';
    },
    
    // 结束充电
    endCharging(state, { endTime, billId, fee }) {
      // 更新状态
      state.isCharging = false;
      state.chargeEndTime = endTime || new Date().toISOString();
      state.status = 'ended';
      
      if (billId) state.billId = billId;
      if (fee) {
        state.totalFee = fee.totalFee || state.totalFee;
        state.chargeFee = fee.chargeFee || state.chargeFee;
        state.serviceFee = fee.serviceFee || state.serviceFee;
      }
    }
  },
  getters: {
    // 获取当前充电状态
    getCurrentStatus(state) {
      return state.status;
    },
    
    // 获取详细的充电信息
    getChargingDetails(state) {
      return {
        chargeMode: state.chargeMode,
        chargeDegree: state.chargeDegree,
        queueNum: state.queueNum,
        pileId: state.pileId,
        status: state.status,
        frontCars: state.frontCars,
        isCharging: state.isCharging,
        isWaiting: state.isWaiting
      };
    },
    
    // 获取账单信息
    getBillingInfo(state) {
      return {
        billId: state.billId,
        chargeFee: state.chargeFee,
        serviceFee: state.serviceFee,
        totalFee: state.totalFee,
        chargeStartTime: state.chargeStartTime,
        chargeEndTime: state.chargeEndTime
      };
    },
    
    // 获取前方等待车辆数量
    getWaitingCarCount(state) {
      return state.frontCars;
    }
  }
};
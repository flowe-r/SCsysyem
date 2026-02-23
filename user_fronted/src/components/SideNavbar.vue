<!-- components/SideNavbar.vue -->
<template>
  <div class="SideNavbar">
    <h3>使用流程</h3>
    <div class="step" :class="getStepClass('LOGIN')">用户登录</div>
    <div class="step" :class="getStepClass('SUBMIT')">提交充电请求</div>
    <div class="step" :class="getStepClass('WAIT')">等待叫号</div>
    <div class="step" :class="getStepClass('CHARGE')">开始充电</div>
    <div class="step" :class="getStepClass('PAY')">结束充电并缴费</div>
  </div>
</template>

<script>
import { mapState } from 'vuex';

export default {
  computed: {
    ...mapState('charging', ['stage'])
  },
  methods: {
    getStepClass(step) {
      const waitStages = ['WAIT', 'CHANGE_MODE', 'CHANGE_AMOUNT', 'CANCEL_WAIT'];
      const chargeStages = ['WAIT_FOR_CHARGE', 'ALLOW_CHARGE', 'CHARGE', 'CANCEL_WAIT_FOR_CHARGE', 'CANCEL_ALLOW_CHARGE', 'CANCEL_CHARGE'];
      
      if (this.stage === step) {
        return 'current';
      } else if (
        (step === 'WAIT' && waitStages.includes(this.stage)) ||
        (step === 'CHARGE' && chargeStages.includes(this.stage))
      ) {
        return 'current';
      } else if (
        (step === 'LOGIN' && this.stage !== 'LOGIN' && this.stage !== 'REGISTER') ||
        (step === 'SUBMIT' && this.stage !== 'LOGIN' && this.stage !== 'REGISTER' && this.stage !== 'SUBMIT') ||
        (step === 'WAIT' && (chargeStages.includes(this.stage) || this.stage === 'PAY')) ||
        (step === 'CHARGE' && this.stage === 'PAY')
      ) {
        return 'completed';
      }
      
      return '';
    }
  }
}
</script>

<style scoped>
.SideNavbar {
  padding: 15px;
  background-color: #f8f9fa;
  border-radius: 5px;
}
.step {
  padding: 10px;
  margin: 5px 0;
  border-radius: 4px;
}
.current {
  background-color: #fff3cd;
  font-weight: bold;
}
.completed {
  background-color: #d4edda;
}
</style>
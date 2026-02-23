<!-- components/AlertSet.vue -->
<template>
  <div>
    <div v-if="error.show" class="alert alert-error">{{ error.message }}</div>
    <div v-if="warning.show" class="alert alert-warning">{{ warning.message }}</div>
    <div v-if="info.show" class="alert alert-info">{{ info.message }}</div>
    <div v-if="success.show" class="alert alert-success">{{ success.message }}</div>
  </div>
</template>

<script>
import { mapState } from 'vuex';

export default {
  computed: {
    ...mapState('charging', ['error', 'warning', 'info', 'success'])
  },
  mounted() {
    // 自动清除提示
    setTimeout(() => {
      this.$store.commit('charging/clearAlert');
    }, 5000);
  }
}
</script>

<style scoped>
.alert {
  padding: 10px;
  margin-bottom: 15px;
  border-radius: 4px;
}
.alert-error { background-color: #f8d7da; color: #721c24; }
.alert-warning { background-color: #fff3cd; color: #856404; }
.alert-info { background-color: #d1ecf1; color: #0c5460; }
.alert-success { background-color: #d4edda; color: #155724; }
</style>
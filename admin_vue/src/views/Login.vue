<template>
  <div class="login-container">
    <el-card class="login-card">
      <template #header>
        <h1 style="text-align: center; margin: 0; color: #333;">管理员登录</h1>
      </template>
      
      <el-form @submit.prevent="handleLogin">
        <el-form-item>
          <h4 style="margin-bottom: 15px;">请输入管理员密码</h4>
          <el-input 
            v-model="loginForm.password" 
            type="password" 
            placeholder="请输入密码"
            size="large"
            show-password
            @keyup.enter="handleLogin">
          </el-input>
        </el-form-item>
        <el-form-item>
          <el-button 
            type="primary" 
            size="large" 
            style="width: 100%;" 
            @click="handleLogin"
            :loading="loading">
            登录
          </el-button>
        </el-form-item>
      </el-form>
    </el-card>
  </div>
</template>

<script>
import { ref, reactive } from 'vue'
import { useStore } from 'vuex'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'

export default {
  name: 'Login',
  setup() {
    const store = useStore()
    const router = useRouter()
    
    const loginForm = reactive({
      password: ''
    })
    const loading = ref(false)

    const handleLogin = async () => {
      if (!loginForm.password.trim()) {
        ElMessage.error('密码不能为空')
        return
      }

      loading.value = true
      try {
        const result = await store.dispatch('login', loginForm.password)
        
        if (result.success) {
          ElMessage.success('登录成功')
          router.push('/admin')
        } else {
          ElMessage.error(result.message || '登录失败')
        }
      } catch (error) {
        ElMessage.error('登录失败')
      } finally {
        loading.value = false
      }
    }

    return {
      loginForm,
      loading,
      handleLogin
    }
  }
}
</script>
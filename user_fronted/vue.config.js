const { defineConfig } = require('@vue/cli-service')

module.exports = defineConfig({
  transpileDependencies: true,
  lintOnSave: false,
  devServer: {
    port: 8081,  // 用户前端使用8081端口
    host: 'localhost',
    open: true,
    proxy: {
      // 代理所有API请求到后端
      '/user': {
        target: 'http://localhost:8001',
        changeOrigin: true,
      },
      '/admin': {
        target: 'http://localhost:8001',
        changeOrigin: true,
      },
      '/getTime': {
        target: 'http://localhost:8001',
        changeOrigin: true,
      }
    }
  }
})
const { defineConfig } = require('@vue/cli-service')

module.exports = defineConfig({
  transpileDependencies: true,
  lintOnSave: false,
  devServer: {
    port: 8080,  // 管理员前端使用8080端口
    host: 'localhost',
    open: true,
    proxy: {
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
export default {
  methods: {
    /**
     * 获取用户信息(token和carId)的统一方法
     * 首先尝试从根状态获取，然后尝试从user模块获取
     */
    getUserInfo() {
      let token = null;
      let carId = null;
      let username = '';
      let capacity = 45.0;
      
      // 首先尝试从根状态获取
      if (this.$store.state.token) {
        token = this.$store.state.token;
        carId = this.$store.state.car;
        username = this.$store.state.username || '';
        capacity = this.$store.state.capacity || 45.0;
      } 
      // 然后尝试从user模块获取
      else if (this.$store.state.user && this.$store.state.user.token) {
        token = this.$store.state.user.token;
        carId = this.$store.state.user.car;
        username = this.$store.state.user.username || '';
        capacity = this.$store.state.user.capacity || 45.0;
      }
      
      return { token, carId, username, capacity };
    },
    
    /**
     * 统一的登录检查方法
     * 检查用户是否已登录，如果未登录则重定向到登录页
     */
    checkUserLogin() {
      // 统一认证方式：检查根state或user模块中的token
      const isAuthenticated = this.$store.state.token || 
                            (this.$store.state.user && this.$store.state.user.token);
      
      // 检查用户是否已登录
      if (!isAuthenticated) {
        console.log('用户未登录，重定向到登录页面');
        this.redirectToLogin();
        return false;
      }
      
      return true;
    },
    
    /**
     * 重定向到登录页的统一方法
     * 首先尝试使用路由导航，如果失败则使用location.href作为备用
     */
    redirectToLogin() {
      console.log('重定向到登录页面');
      
      // 防止在登录页面再次跳转到登录页面
      if (this.$route && this.$route.path === '/login') {
        console.log('当前已在登录页面，不再重定向');
        return;
      }
      
      // 尝试使用路由导航
      this.$router.push('/login').catch(err => {
        console.log('路由跳转失败，使用location.href', err);
        window.location.href = '/#/login';
      });
    },
    
    /**
     * 重定向到指定页面的统一方法
     * 支持查询参数，并有备用跳转方案
     */
    redirectToPage(path, query = {}) {
      console.log('重定向到页面:', path, '查询参数:', query);
      
      // 防止重复跳转到当前页面
      if (this.$route && this.$route.path === path) {
        console.log('当前已在目标页面，不再重定向');
        return;
      }
      
      // 使用路由导航
      this.$router.push({
        path: path,
        query: query
      }).catch(err => {
        console.log('路由跳转失败，使用location.href', err);
        
        // 构建带查询参数的URL
        let url = '/#' + path;
        const queryString = Object.keys(query).map(key => 
          key + '=' + encodeURIComponent(query[key])
        ).join('&');
        
        if (queryString) {
          url += '?' + queryString;
        }
        
        // 作为备用方案使用location.href
        window.location.href = url;
      });
    },
    
    /**
     * 处理车辆状态的统一方法
     * 根据车辆状态跳转到对应页面
     */
    handleCarState(carState) {
      console.log('处理车辆状态:', carState);
      
      // 根据车辆状态跳转到对应页面
      switch(carState) {
        case '处于等候区':
          if (this.$route.path !== '/wait') {
            this.redirectToPage('/wait');
          }
          break;
        case '处于充电区':
          if (this.$route.path !== '/wait-charge') {
            this.redirectToPage('/wait-charge');
          }
          break;
        case '允许充电':
          if (this.$route.path !== '/allow-charge') {
            this.redirectToPage('/allow-charge');
          }
          break;
        case '正在充电':
          if (this.$route.path !== '/charge') {
            this.redirectToPage('/charge');
          }
          break;
        case '充电结束':
          if (this.$route.path !== '/payment') {
            this.redirectToPage('/payment');
          }
          break;
        case '空闲':
          if (this.$route.path !== '/request') {
            this.redirectToPage('/request');
          }
          break;
        default:
          // 考虑到可能是服务器返回的新状态，尝试匹配部分关键词
          if (carState && typeof carState === 'string') {
            if (carState.includes('等候区')) {
              if (this.$route.path !== '/wait') {
                this.redirectToPage('/wait');
              }
            } else if (carState.includes('充电区') && !carState.includes('允许')) {
              if (this.$route.path !== '/wait-charge') {
                this.redirectToPage('/wait-charge');
              }
            } else if (carState.includes('允许')) {
              if (this.$route.path !== '/allow-charge') {
                this.redirectToPage('/allow-charge');
              }
            } else if (carState.includes('正在') || carState.includes('充电中')) {
              if (this.$route.path !== '/charge') {
                this.redirectToPage('/charge');
              }
            } else if (carState.includes('结束') || carState.includes('完成')) {
              if (this.$route.path !== '/payment') {
                this.redirectToPage('/payment');
              }
            } else if (carState.includes('空闲')) {
              if (this.$route.path !== '/request') {
                this.redirectToPage('/request');
              }
            }
          }
      }
    },
    
    /**
     * 在API中检查车辆状态的统一方法
     * 同时更新页面状态
     */
    async checkCarState() {
      try {
        // 获取用户信息
        const { token, carId } = this.getUserInfo();
        
        if (!carId || !token) {
          console.log('缺少car_id或token，无法查询车辆状态');
          return;
        }
        
        console.log('查询车辆状态，car_id:', carId);
        const response = await this.$api.post('/user/queryCarState', { car_id: carId }, token);
        
        if (response.code === 1) {
          const carState = response.data.car_state;
          console.log('当前车辆状态:', carState);
          
          // 使用统一的处理方法
          this.handleCarState(carState);
          
          return response.data;
        } else {
          console.log('查询车辆状态失败:', response.message);
          // 如果是token无效导致的失败，重定向到登录页
          if (response.message && response.message.includes('token')) {
            this.redirectToLogin();
          }
          return null;
        }
      } catch (error) {
        console.error('获取车辆状态失败:', error);
        return null;
      }
    }
  }
}
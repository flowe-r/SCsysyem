# 充电桩管理员系统

基于Vue 3 + Element Plus开发的充电桩管理员前端系统。

## 功能特性

### 1. 用户认证
- 管理员密码登录（默认密码：123）
- JWT Token认证
- 路由守卫保护

### 2. 查看报表
- 支持日/月/年三种时间范围查询
- 费用统计展示（充电费用、服务费用、总费用）
- 充电数据统计（充电次数、充电时长、充电量）
- 饼图和柱状图可视化
- 实时数据刷新（每3秒）

### 3. 查看队列
- 按充电桩分类显示排队车辆
- 等待区队列单独显示
- 实时队列状态更新（每3秒）

### 4. 充电桩管理
- 充电桩状态监控（关闭/空闲/使用中/损坏）
- 充电桩操作（开启/关闭/损坏/修复）
- 累计数据展示
- 电价设置（峰时/平时/谷时）
- 实时状态刷新（每5秒）

### 5. 系统管理
- 虚拟时间倍率调节（1-500倍）
- 系统时间获取
- 操作结果实时显示

## 技术栈

- **Vue 3** - 响应式前端框架
- **Vue Router 4** - 路由管理
- **Vuex 4** - 状态管理
- **Element Plus** - UI组件库
- **Chart.js** - 图表可视化
- **Axios** - HTTP客户端

## 项目结构

```
src/
├── assets/          # 静态资源
│   └── css/         # 样式文件
├── router/          # 路由配置
├── store/           # Vuex状态管理
├── utils/           # 工具函数
├── views/           # 页面组件
│   ├── Login.vue    # 登录页面
│   ├── Admin.vue    # 主布局页面
│   ├── Report.vue   # 报表页面
│   ├── Queue.vue    # 队列页面
│   ├── Management.vue # 充电桩管理页面
│   └── System.vue   # 系统管理页面
├── App.vue          # 根组件
└── main.js          # 入口文件
```

## 安装和运行

### 1. 安装依赖
```bash
npm install
```

### 2. 启动开发服务器
```bash
npm run serve
```

### 3. 构建生产版本
```bash
npm run build
```

## API接口

系统与后端FastAPI服务通信，主要接口包括：

- `POST /admin/login` - 管理员登录
- `POST /admin/logout` - 退出登录
- `POST /admin/queryPileAmount` - 获取充电桩数量
- `POST /admin/queryPileState` - 查询充电桩状态
- `POST /admin/queryReport` - 查询报表数据
- `POST /admin/queryQueueState` - 查询队列状态
- `POST /admin/powerOn` - 开启充电桩
- `POST /admin/powerOff` - 关闭充电桩
- `POST /admin/powerCrash` - 损坏充电桩
- `POST /admin/pileRepair` - 修复充电桩
- `POST /admin/setPrice` - 设置电价
- `POST /system/accelerate` - 设置时间倍率
- `POST /getTime` - 获取系统时间

## 配置说明

### 后端服务地址
在 `src/utils/api.js` 中修改 `baseURL` 变量：
```javascript
const baseURL = 'http://localhost:8001'  // 后端服务地址
```

### 自动刷新间隔
- 报表数据：3秒
- 队列数据：3秒  
- 充电桩状态：5秒
- 系统时间：30秒

可在各个页面组件中调整 `setInterval` 的时间间隔。

## 特性说明

### 1. 数据持久化
- 登录Token和充电桩信息存储在localStorage中
- 页面刷新后保持登录状态

### 2. 实时数据更新
- 所有数据页面都实现了定时自动刷新
- 避免手动刷新操作

### 3. 响应式设计
- 适配PC和移动端显示
- 使用Element Plus组件确保一致的用户体验

### 4. 错误处理
- 完善的网络请求错误处理
- 用户友好的错误提示信息

### 5. 加载状态
- 所有异步操作都有loading状态显示
- 防止重复操作

## 注意事项

1. 确保后端服务已启动并运行在正确的端口
2. 管理员默认密码为 `123`
3. 系统依赖于后端的虚拟时间系统
4. 图表渲染需要等待DOM元素完全加载
"""
FastAPI 主应用程序入口文件
负责应用程序的初始化、中间件配置、路由注册和基础接口定义
"""

from fastapi import FastAPI
from src.routers import user, admin, system
from src.utils.my_time import virtual_time
from fastapi.middleware.cors import CORSMiddleware

# 创建FastAPI应用实例
app = FastAPI()

# 配置CORS中间件，允许跨域请求
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:8080",  # 管理员前端地址
        "http://localhost:8081"   # 用户前端地址
    ], 
    allow_credentials=True,      # 允许携带认证信息（如cookies）
    allow_methods=["*"],         # 允许所有HTTP方法
    allow_headers=["*"],         # 允许所有请求头
)

# 启动虚拟时间系统
virtual_time.start()

# 注册各个功能模块的路由
app.include_router(user.router)     # 用户相关接口
app.include_router(admin.router)    # 管理员相关接口
app.include_router(system.router)   # 系统相关接口


@app.get("/")
async def root():
    """
    根路径接口，用于健康检查和基本连通性测试
    
    Returns:
        dict: 包含欢迎消息的字典
    """
    return {"message": "hello world"}


@app.post("/getTime")
async def get_time():
    """
    获取当前虚拟时间的接口
    
    Returns:
        dict: 标准响应格式，包含状态码、消息和时间数据
            - code: 响应状态码 (1表示成功)
            - message: 响应消息
            - data: 包含当前虚拟时间的数据对象
    """
    return {
        'code': 1, 
        'message': 'get it', 
        'data': {
            'time': virtual_time.get_current_datetime()
        }
    }
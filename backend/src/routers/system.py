"""
系统管理路由模块
提供系统级别的功能接口，包括时间管理和系统状态相关操作
"""

from fastapi import APIRouter
from pydantic import BaseModel
from src.utils.my_time import virtual_time

# 创建系统管理路由器，所有接口都以 /system 为前缀
router = APIRouter(prefix="/system")


class Rate(BaseModel):
    """
    时间加速率数据模型
    
    Attributes:
        rate (float): 时间加速倍率，例如 2.0 表示时间流逝速度为正常的2倍
    """
    rate: float


@router.post("/accelerate")
async def time_accelerate(pram: Rate):
    """
    设置虚拟时间加速率
    
    通过此接口可以控制系统中虚拟时间的流逝速度，用于模拟或测试场景
    
    Args:
        pram (Rate): 包含加速率参数的请求体
    
    Returns:
        dict: 标准响应格式
            - code: 响应状态码 (1表示成功)
            - message: 操作结果消息
            - data: 设置的加速率值
    """
    virtual_time.accelerate(pram.rate)
    # TODO: 可考虑添加日志记录时间加速操作
    # print(virtual_time)
    return {
        'code': 1, 
        'message': '加速成功', 
        'data': pram.rate
    }


@router.post("/getTime")
async def get_time():
    """
    获取当前虚拟时间
    
    返回系统当前的虚拟时间，可用于前端时间同步或状态查询
    
    Returns:
        dict: 标准响应格式
            - code: 响应状态码 (1表示成功)
            - message: 获取结果消息
            - data: 当前虚拟时间字符串
    
    Note:
        此接口与主应用的 /getTime 功能相同，但位于系统模块下
        可考虑统一时间获取接口的路径设计
    """
    # TODO: 可考虑添加时间格式化选项
    # print(virtual_time)
    return {
        'code': 1, 
        'message': '获取成功', 
        'data': virtual_time.get_current_datetime()
    }
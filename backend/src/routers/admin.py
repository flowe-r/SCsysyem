"""
管理员路由模块
提供充电桩管理系统的管理员功能接口，包括：
- 管理员登录认证
- 充电桩状态管理（开启/关闭/损坏/修复）
- 价格设置
- 报表查询
- 队列状态监控
"""

from enum import Enum

from fastapi import APIRouter
from fastapi import Header
from typing import Union
from typing_extensions import Annotated
from pydantic import BaseModel
from src.dao.connection import my_connect
from src.utils import utils
from src.dao import admin as admin_dao
from src.utils import config
from src.service.user import dispatching

# 创建管理员路由器，所有接口都以 /admin 为前缀
router = APIRouter(prefix="/admin")

# 管理员登录密码（生产环境中应从配置文件或环境变量获取）
admin_password = '123'

# 数据库连接和游标对象
conn = my_connect.conn      # 数据库连接对象
cursor = my_connect.c       # 数据库游标对象


class PileState(Enum):
    """
    充电桩状态枚举
    定义充电桩的各种可能状态
    """
    off = '关闭'        # 充电桩已关闭
    free = '空闲'       # 充电桩空闲可用
    using = "使用中"    # 充电桩正在使用
    damage = "损坏"     # 充电桩损坏


class PileId(BaseModel):
    """
    充电桩ID数据模型
    
    Attributes:
        pile_id (int): 充电桩唯一标识符
    """
    pile_id: int


@router.post("/powerCrash")
async def pile_broken(pram: PileId, authorization: Annotated[Union[str, None], Header()] = None):
    """
    设置充电桩为损坏状态
    
    管理员可以手动将正常运行的充电桩设置为损坏状态，用于模拟故障场景
    
    Args:
        pram (PileId): 包含充电桩ID的请求体
        authorization (str, optional): 授权token，从请求头获取
    
    Returns:
        dict: 标准响应格式
            - code: 响应状态码 (1成功, 0失败)
            - message: 操作结果消息
    """
    # 验证管理员权限
    flag, info = utils.decode_token(authorization)
    if not flag:
        return {'code': 0, 'message': info}
    
    # 检查充电桩当前状态
    state = PileState(admin_dao.get_pile_state(pram.pile_id))
    if state == PileState.off:
        return {'code': 0, 'message': '该充电桩已经关闭，无法损坏'}
    elif state == PileState.damage:
        return {'code': 0, 'message': '该充电桩已经损坏'}
    else:
        # 执行损坏操作
        dispatching.pile_damage(pram.pile_id)
        return {'code': 1, 'message': '损坏成功'}


@router.post("/pileRepair")
async def pile_repair(pram: PileId):
    """
    修复损坏的充电桩
    
    将损坏状态的充电桩修复为正常状态
    
    Args:
        pram (PileId): 包含充电桩ID的请求体
    
    Returns:
        dict: 标准响应格式
    
    Note:
        此接口未进行权限验证，实际使用中应添加管理员权限检查
    """
    state = PileState(admin_dao.get_pile_state(pram.pile_id))
    if state != PileState.damage:
        return {'code': 0, 'message': '该充电桩正常，无法修复'}
    else:
        dispatching.pile_repair(pram.pile_id)
        return {'code': 1, 'message': '修复成功'}


class Admin(BaseModel):
    """
    管理员登录数据模型
    
    Attributes:
        password (str): 管理员密码
    """
    password: str


@router.post("/login")
async def login(admin: Admin):
    """
    管理员登录接口
    
    验证管理员密码并返回授权token
    
    Args:
        admin (Admin): 包含登录密码的请求体
    
    Returns:
        dict: 登录结果
            - 成功: 返回token用于后续API调用
            - 失败: 返回错误信息
    
    Security:
        生产环境中应使用更安全的密码验证机制（如哈希+盐值）
    """
    if admin.password == admin_password:
        return {
            'code': 1,
            'message': '登录成功',
            'data': {
                'token': utils.generate_token(0)  # 生成管理员token（用户ID为0）
            }
        }
    else:
        print(admin.password)  # 调试用，生产环境应移除
        return {
            'code': 0,
            'message': '密码错误'
        }


@router.post("/queryPileAmount")
async def query_pile_amount(authorization: Annotated[Union[str, None], Header()] = None):
    """
    查询充电桩数量信息
    
    返回系统中快充和慢充充电桩的数量及ID列表
    
    Args:
        authorization (str, optional): 授权token
    
    Returns:
        dict: 充电桩数量信息
            - amount: 总充电桩数量
            - fast_pile_id: 快充充电桩ID列表
            - slow_pile_id: 慢充充电桩ID列表
    
    Note:
        充电桩ID规则：快充桩ID末位为0，慢充桩ID末位为1
    """
    flag, info = utils.decode_token(authorization)
    if flag:
        # 计算充电桩总数量
        amount = config.FastChargingPileNum + config.TrickleChargingPileNum
        
        # 生成快充充电桩ID列表（格式：10, 20, 30...）
        fast_pile_id = [i * 10 + 0 for i in range(1, config.FastChargingPileNum + 1)]
        
        # 生成慢充充电桩ID列表（格式：11, 21, 31...）
        slow_pile_id = [i * 10 + 1 for i in range(1, config.TrickleChargingPileNum + 1)]
        
        return {
            'code': 1,
            'message': '成功得到充电桩数量',
            'data': {
                'amount': amount,
                'fast_pile_id': [{'pile_id': i} for i in fast_pile_id],
                'slow_pile_id': [{'pile_id': i} for i in slow_pile_id]
            }
        }
    else:
        return {
            'code': 0,
            'message': info
        }


@router.post("/logout")
async def logout(authorization: Annotated[Union[str, None], Header()] = None):
    """
    管理员登出接口
    
    验证token有效性并执行登出操作
    
    Args:
        authorization (str, optional): 授权token
    
    Returns:
        dict: 登出结果
    
    Note:
        当前实现仅验证token，实际登出逻辑可在客户端清除token
    """
    flag, info = utils.decode_token(authorization)
    if flag:
        return {
            'code': 1,
            'message': '成功登出',
        }
    else:
        return {
            'code': 0,
            'message': info
        }


class Pile(BaseModel):
    """
    充电桩操作数据模型
    
    Attributes:
        pile_id (int): 充电桩ID
    """
    pile_id: int


@router.post("/queryPileState")
async def query_pile_state(pile: Pile, authorization: Annotated[Union[str, None], Header()] = None):
    """
    查询指定充电桩的详细状态信息
    
    Args:
        pile (Pile): 包含充电桩ID的请求体
        authorization (str, optional): 授权token
    
    Returns:
        dict: 充电桩状态详细信息
    
    Note:
        返回的具体数据结构取决于admin_dao.getPileState的实现
    """
    flag, info = utils.decode_token(authorization)
    if flag:
        data = admin_dao.getPileState(pile.pile_id)
        # 调试信息，生产环境应移除
        # print(f"return pile_id {pile.pile_id}")
        # print(datetime.datetime.now().strftime("%H:%M:%S.%f"))
        return {
            'code': 1,
            'message': '成功得到充电桩状态',
            'data': data
        }
    else:
        return {
            'code': 0,
            'message': info
        }


@router.post("/powerOn")
async def power_on(pram: Pile, authorization: Annotated[Union[str, None], Header()] = None):
    """
    开启充电桩
    
    根据充电桩当前状态执行相应操作：
    - 损坏状态：先修复再开启
    - 关闭状态：直接开启
    - 其他状态：提示已开启
    
    Args:
        pram (Pile): 包含充电桩ID的请求体
        authorization (str, optional): 授权token
    
    Returns:
        dict: 操作结果
    """
    flag, info = utils.decode_token(authorization)
    if not flag:
        return {'code': 0, 'message': info}
    
    state = PileState(admin_dao.get_pile_state(pram.pile_id))
    if state == PileState.damage:
        # 损坏的充电桩需要先修复
        dispatching.pile_repair(pram.pile_id)
        return {'code': 1, 'message': '修复成功'}
    elif state == PileState.off:
        # 关闭的充电桩直接开启
        data = dispatching.turn_on_the_pile(pram.pile_id)
        return data
    else:
        return {'code': 0, 'message': '该充电桩已经开启'}


@router.post("/powerOff")
async def power_off(pile: Pile, authorization: Annotated[Union[str, None], Header()] = None):
    """
    关闭充电桩
    
    Args:
        pile (Pile): 包含充电桩ID的请求体
        authorization (str, optional): 授权token
    
    Returns:
        dict: 操作结果
    """
    flag, info = utils.decode_token(authorization)
    if flag:
        data = dispatching.turn_off_the_pile(pile.pile_id)
        return data
    else:
        return {
            'code': 0,
            'message': '未能正常关闭充电桩'
        }


class Price(BaseModel):
    """
    电价设置数据模型
    
    Attributes:
        low_price (float): 低峰期电价
        mid_price (float): 正常时段电价
        high_price (float): 高峰期电价
    """
    low_price: float
    mid_price: float
    high_price: float


@router.post("/setPrice")
async def set_price(price: Price, authorization: Annotated[Union[str, None], Header()] = None):
    """
    设置分时段电价
    
    管理员可以动态调整不同时段的充电电价
    
    Args:
        price (Price): 包含三个时段电价的请求体
        authorization (str, optional): 授权token
    
    Returns:
        dict: 设置结果
    
    Note:
        电价设置会立即生效，影响所有后续充电订单
    """
    flag, info = utils.decode_token(authorization)
    if flag:
        # 更新全局电价配置
        config.PeakRate = price.high_price      # 高峰期电价
        config.NormalRate = price.mid_price     # 正常时段电价
        config.OffPeakRate = price.low_price    # 低峰期电价
        return {
            'code': 1,
            'message': '成功设置价格'
        }
    else:
        return {
            'code': 0,
            'message': info
        }


class Report(BaseModel):
    """
    报表查询数据模型
    
    Attributes:
        pile_id (int): 充电桩ID
        start_date (str): 查询开始日期
        end_date (str): 查询结束日期
    """
    pile_id: int
    start_date: str
    end_date: str


@router.post("/queryReport")
async def query_report(report: Report, authorization: Annotated[Union[str, None], Header()] = None):
    """
    查询充电桩运营报表
    
    获取指定充电桩在指定时间段内的运营数据报表
    
    Args:
        report (Report): 包含充电桩ID和查询时间范围的请求体
        authorization (str, optional): 授权token
    
    Returns:
        dict: 报表数据
            - data: 包含充电记录、收入统计等运营数据
    
    Note:
        日期格式应与数据库中的格式保持一致
    """
    flag, info = utils.decode_token(authorization)
    if flag:
        data = admin_dao.getPileReport(report.pile_id, report.start_date, report.end_date, cursor)
        # print(data)  # 调试用，生产环境应移除
        return {
            'code': 1,
            'message': '成功得到充电桩报表',
            'data': data
        }
    else:
        return {
            'code': 0,
            'message': info,
        }


@router.post("/queryQueueState")
async def query_queue_state(authorization: Annotated[Union[str, None], Header()] = None):
    """
    查询所有充电桩的排队状态
    
    获取系统中所有充电桩的当前排队情况，用于监控系统负载
    
    Args:
        authorization (str, optional): 授权token
    
    Returns:
        dict: 排队状态信息
            - state_list: 包含所有充电桩排队状态的列表
    
    Use Case:
        管理员可通过此接口了解系统整体使用情况，便于资源调度决策
    """
    flag, info = utils.decode_token(authorization)
    if flag:
        return {
            'code': 1,
            'message': '成功返回队列状态',
            'data': {
                'state_list': dispatching.get_all_queue_state()
            }
        }
    else:
        return {
            'code': 0,
            'message': info
        }
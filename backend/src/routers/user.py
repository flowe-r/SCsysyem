"""
用户路由模块
提供充电桩管理系统的用户端功能接口，包括：
- 用户注册、登录、登出
- 充电请求和充电管理
- 充电模式和充电量修改
- 充电状态查询和账单管理
- 车辆信息管理
"""

import datetime

from fastapi import APIRouter, Depends, HTTPException
from typing import Union, Optional
from fastapi import Header
from typing_extensions import Annotated
from src.utils.my_time import virtual_time

# 用于FastAPI解析json格式数据
from pydantic import BaseModel

from src.utils import utils
from src.dao import user as user_dao
from src.dao import bill as bill_dao
from src.service.user import UserState
from src.service.user import dispatching
from src.dependencies import get_token_header

# 创建用户路由器，所有接口都以 /user 为前缀
router = APIRouter(
    prefix="/user",
)


class LoginUser(BaseModel):
    """
    用户登录数据模型
    
    Attributes:
        user_name (str): 用户名
        password (str): 用户密码（明文，会在后端进行哈希处理）
    """
    user_name: str
    password: str


@router.post("/login")
async def user_login(user: LoginUser):
    """
    用户登录接口
    
    验证用户名和密码，成功后返回用户信息和授权token
    
    Args:
        user (LoginUser): 包含用户名和密码的登录信息
    
    Returns:
        dict: 登录结果
            - 成功: 包含用户信息和token
            - 失败: 包含错误信息
    
    Security:
        密码会经过哈希处理后与数据库中的哈希值进行比较
    """
    print(user.user_name, "login")  # 登录日志，生产环境建议使用正式日志系统
    
    # 对密码进行哈希处理
    psw = utils.hash_password(user.password)
    
    # 验证用户名密码
    info = user_dao.login(user.user_name, psw)
    
    # 登录成功时生成token
    if info['code'] == 1:
        info['data']['token'] = utils.generate_token(info['data']['user_id'])
    
    return info


class LogonUser(BaseModel):
    """
    用户注册数据模型
    
    Attributes:
        user_name (str): 用户名，需保证唯一性
        password (str): 用户密码
        car_id (str): 车辆标识符
        car_capacity (float): 车辆电池容量（单位：kWh）
    """
    user_name: str
    password: str
    car_id: str
    car_capacity: float


@router.post("/register")
async def user_register(user: LogonUser):
    """
    用户注册接口
    
    创建新用户账户，包括用户信息和车辆信息
    
    Args:
        user (LogonUser): 包含用户注册信息的数据
    
    Returns:
        dict: 注册结果
            - 成功: 包含用户信息和token
            - 失败: 包含错误信息（如用户名重复）
    
    Note:
        会验证用户名在数据库中是否已存在
    """
    print(user.user_name, "register")  # 注册日志
    
    # 对密码进行哈希处理
    psw = utils.hash_password(user.password)
    
    # 验证用户名唯一性并创建用户
    info = user_dao.logon(user.user_name, psw, user.car_id, user.car_capacity)
    
    # 注册成功时生成token
    if info['code'] == 1:
        info['data']['token'] = utils.generate_token(info['data']['user_id'])
    
    return info


class LogoutUser(BaseModel):
    """
    用户登出数据模型
    
    Attributes:
        user_id (str): 用户ID
    """
    user_id: str


@router.post("/logout")
async def log_out(user: LogoutUser, authorization: Annotated[Union[str, None], Header()] = None):
    """
    用户登出接口
    
    验证token有效性并执行登出操作
    
    Args:
        user (LogoutUser): 包含用户ID的请求体
        authorization (str, optional): 授权token
    
    Returns:
        dict: 登出结果
    
    Note:
        当前实现仅验证token，实际登出逻辑在客户端清除token
    """
    flag, info = utils.decode_token(authorization)
    if not flag:
        return {"code": 0, "message": info}
    else:
        return {"code": 1, "message": "登出成功"}


class ChargingRequest(BaseModel):
    """
    充电请求数据模型
    
    Attributes:
        car_id (str): 车辆ID
        request_amount (float): 请求充电量（单位：kWh）
        request_mode (str): 充电模式（"快充"或"慢充"）
    """
    car_id: str
    request_amount: float
    request_mode: str


@router.post("/chargingRequest")
async def user_register(charging_request: ChargingRequest, authorization: Annotated[Union[str, None], Header()] = None):
    """
    提交充电请求接口
    
    用户提交充电需求，系统将安排合适的充电桩或加入等待队列
    
    Args:
        charging_request (ChargingRequest): 充电请求信息
        authorization (str, optional): 授权token
    
    Returns:
        dict: 充电请求处理结果
            - 成功: 返回分配的充电桩信息或排队信息
            - 失败: 返回错误信息
    
    Note:
        函数名与功能不匹配，应为charging_request而非user_register
    """
    flag, info = utils.decode_token(authorization)
    if not flag:
        return {"code": 0, "message": info}
    
    # 处理新车充电请求
    data = dispatching.new_car_come(
        user_id=info, 
        car_id=charging_request.car_id, 
        mode=charging_request.request_mode,
        degree=charging_request.request_amount
    )
    return data


class CarId(BaseModel):
    """
    车辆ID数据模型
    
    Attributes:
        car_id (str): 车辆唯一标识符
    """
    car_id: str


@router.post("/queryCarState")
async def query_car_state(parm: CarId, authorization: Annotated[Union[str, None], Header()] = None):
    """
    查询车辆状态接口
    
    获取指定车辆的当前状态信息（充电状态、排队状态等）
    
    Args:
        parm (CarId): 包含车辆ID的请求体
        authorization (str, optional): 授权token
    
    Returns:
        dict: 车辆状态信息
            - 充电中: 返回充电桩信息、充电进度等
            - 排队中: 返回排队位置、预计等待时间等
            - 空闲: 返回可用状态信息
    """
    flag, info = utils.decode_token(authorization)
    if not flag:
        return {"code": 0, "message": info}
    
    car_id = parm.car_id
    data = dispatching.get_car_state(car_id)
    return data


class ChangeChargingMode(BaseModel):
    """
    修改充电模式数据模型
    
    Attributes:
        car_id (str): 车辆ID
        request_mode (str): 新的充电模式（"快充"或"慢充"）
    """
    car_id: str
    request_mode: str


@router.post("/changeChargingMode")
async def change_charging_mode(parm: ChangeChargingMode, authorization: Annotated[Union[str, None], Header()] = None):
    """
    修改充电模式接口
    
    允许用户在充电前或排队时修改充电模式
    
    Args:
        parm (ChangeChargingMode): 包含车辆ID和新充电模式的请求体
        authorization (str, optional): 授权token
    
    Returns:
        dict: 修改结果
            - 成功: 可能触发重新排队或桩位调整
            - 失败: 返回失败原因（如已开始充电无法修改）
    
    Business Logic:
        快充和慢充使用不同的充电桩，模式变更可能影响排队顺序
    """
    flag, info = utils.decode_token(authorization)
    if not flag:
        return {"code": 0, "message": info}
    
    return dispatching.change_mode(parm.car_id, parm.request_mode)


class ChangeChargingAmount(BaseModel):
    """
    修改充电量数据模型
    
    Attributes:
        car_id (str): 车辆ID
        request_amount (float): 新的请求充电量（单位：kWh）
    """
    car_id: str
    request_amount: float


@router.post("/changeChargingAmount")
async def change_charging_amount(parm: ChangeChargingAmount,
                                 authorization: Annotated[Union[str, None], Header()] = None):
    """
    修改充电量接口
    
    允许用户调整所需的充电量
    
    Args:
        parm (ChangeChargingAmount): 包含车辆ID和新充电量的请求体
        authorization (str, optional): 授权token
    
    Returns:
        dict: 修改结果
    
    Note:
        充电量变更可能影响预计充电时间和费用
    """
    flag, info = utils.decode_token(authorization)
    if not flag:
        return {"code": 0, "message": info}
    
    return dispatching.change_degree(parm.car_id, parm.request_amount)


@router.post("/beginCharging")
async def begin_charging(parm: CarId, authorization: Annotated[Union[str, None], Header()] = None):
    """
    开始充电接口
    
    当车辆被分配到充电桩后，用户确认开始充电
    
    Args:
        parm (CarId): 包含车辆ID的请求体
        authorization (str, optional): 授权token
    
    Returns:
        dict: 开始充电的结果
            - 成功: 充电开始，返回充电信息
            - 失败: 返回失败原因（如未分配到充电桩）
    
    Business Flow:
        用户确认 -> 系统开始计费 -> 充电桩开始供电
    """
    flag, info = utils.decode_token(authorization)
    if not flag:
        return {"code": 0, "message": info}
    
    return dispatching.begin_charging(parm.car_id)


@router.post("/getChargingState")
async def get_charging_state(parm: CarId, authorization: Annotated[Union[str, None], Header()] = None):
    """
    获取充电状态接口
    
    实时获取车辆的充电进度、费用等信息
    
    Args:
        parm (CarId): 包含车辆ID的请求体
        authorization (str, optional): 授权token
    
    Returns:
        dict: 充电状态详细信息
            - 充电进度（已充电量/目标充电量）
            - 当前费用
            - 预计完成时间
            - 充电功率等
    
    Note:
        包含调试代码，在特定时间点（整点和半点）输出详细日志
    """
    flag, info = utils.decode_token(authorization)
    if not flag:
        return {"code": 0, "message": info}
    
    # 获取充电账单信息
    data = dispatching.get_the_bill(parm.car_id)
    
    # 调试功能：在特定时间点输出详细信息
    current_virtual_time = virtual_time.get_current_time()
    dt = datetime.datetime.fromtimestamp(current_virtual_time)
    if dt.second == 0 and (dt.minute == 0 or dt.minute == 30):
        print("********************")
        print(f"card_id: {CarId}, data: {data}")  # 注意：此处应为parm.car_id
        print("********************")

    return data


@router.post("/endCharging")
async def end_charging(parm: CarId, authorization: Annotated[Union[str, None], Header()] = None):
    """
    结束充电接口
    
    用户主动终止充电过程
    
    Args:
        parm (CarId): 包含车辆ID的请求体
        authorization (str, optional): 授权token
    
    Returns:
        dict: 结束充电的结果
            - 最终账单信息
            - 充电桩释放状态
            - 后续操作指引
    
    Business Flow:
        停止供电 -> 生成最终账单 -> 释放充电桩 -> 通知排队车辆
    """
    flag, info = utils.decode_token(authorization)
    if not flag:
        return {"code": 0, "message": info}
    
    return dispatching.user_terminate(parm.car_id)


class ChangeCapacity(BaseModel):
    """
    修改车辆容量数据模型
    
    Attributes:
        car_id (str): 车辆ID
        car_capacity (float): 新的车辆电池容量（单位：kWh）
    """
    car_id: str
    car_capacity: float


@router.post("/changeCapacity")
async def change_capacity(parm: ChangeCapacity, authorization: Annotated[Union[str, None], Header()] = None):
    """
    修改车辆电池容量接口
    
    允许用户更新车辆的电池容量信息
    
    Args:
        parm (ChangeCapacity): 包含车辆ID和新容量的请求体
        authorization (str, optional): 授权token
    
    Returns:
        dict: 修改结果
    
    Use Case:
        用户更换车辆或电池升级时需要更新容量信息
    """
    flag, info = utils.decode_token(authorization)
    if not flag:
        return {"code": 0, "message": info}
    
    return dispatching.change_capacity(parm.car_id, parm.car_capacity)


class GetTotalBill(BaseModel):
    """
    查询总账单数据模型
    
    Attributes:
        car_id (str): 车辆ID
        bill_date (str, optional): 查询日期，可选参数用于按日期筛选
    """
    car_id: str
    bill_date: Optional[str] = None


@router.post("/getTotalBill")
async def get_total_bill(pram: GetTotalBill, authorization: Annotated[Union[str, None], Header()] = None):
    """
    获取历史账单列表接口
    
    查询指定车辆的所有历史充电账单
    
    Args:
        pram (GetTotalBill): 包含车辆ID和可选日期的请求体
        authorization (str, optional): 授权token
    
    Returns:
        dict: 账单列表
            - bill_list: 包含所有符合条件的账单记录
    
    Filter:
        如果提供了bill_date，则只返回该日期的账单
    """
    flag, info = utils.decode_token(authorization)
    if not flag:
        return {"code": 0, "message": info}
    
    return {
        "code": 1,
        "message": "查询成功",
        "data": {
            'bill_list': bill_dao.get_all_bill(pram.car_id, pram.bill_date)
        }
    }


class BillId(BaseModel):
    """
    账单ID数据模型
    
    Attributes:
        bill_id (str): 账单唯一标识符
    """
    bill_id: str


@router.post("/getDetailBill")
async def get_detail_bill(pram: BillId, authorization: Annotated[Union[str, None], Header()] = None):
    """
    获取账单详情接口
    
    查询指定账单的详细信息
    
    Args:
        pram (BillId): 包含账单ID的请求体
        authorization (str, optional): 授权token
    
    Returns:
        dict: 账单详细信息
            - 充电时间段
            - 充电量和费用明细
            - 使用的充电桩信息
            - 分时段费率等
    """
    flag, info = utils.decode_token(authorization)
    if not flag:
        return {"code": 0, "message": info}
    
    return {
        "code": 1,
        "message": "查询成功",
        "data": bill_dao.get_bill(pram.bill_id)
    }


@router.post("/getPayBill")
async def get_pay_bill(pram: BillId, authorization: Annotated[Union[str, None], Header()] = None):
    """
    账单支付接口
    
    处理指定账单的支付操作
    
    Args:
        pram (BillId): 包含账单ID的请求体
        authorization (str, optional): 授权token
    
    Returns:
        dict: 支付结果
            - 支付状态
            - 支付金额
            - 支付时间等
    
    Business Flow:
        验证账单 -> 处理支付 -> 更新账单状态 -> 返回支付结果
    """
    flag, info = utils.decode_token(authorization)
    if not flag:
        return {"code": 0, "message": info}
    
    return dispatching.pay_the_bill(pram.bill_id)
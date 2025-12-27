import request from '@/utils/request';
import { SensitiveLogQuery, SensitiveLogVO } from './types';

/**
 * 分页查询敏感词日志列表
 * @param query - 查询参数（包含分页、筛选条件、排序字段）
 * @returns 分页响应数据（列表数据 + 总条数）
 */
export function list(query: SensitiveLogQuery & { pageNum?: number; pageSize?: number; orderByColumn?: string; isAsc?: string }) {
  return request<{
    rows: SensitiveLogVO[];
    total: number;
    pageNum: number;
    pageSize: number;
  }>({
    url: '/sensitive/log/list',
    method: 'get',
    params: query,
    timeout: 10000 // 延长超时时间，避免大数据量查询超时
  });
}

/**
 * 删除敏感词日志（支持单条删除或批量删除）
 * @param ids - 日志ID（单条ID字符串/数字，或ID数组）
 * @returns 操作结果（true=成功，false=失败）
 */
export function delLog(ids: number | string | Array<number | string>) {
  return request<{
    success: boolean;
    message: string;
    data: boolean;
  }>({
    url: '/sensitive/log/remove',
    method: 'delete',
    data: ids, // 后端@RequestBody接收，适配Collection<Long>类型
    timeout: 5000
  });
}

/**
 * 清空所有敏感词日志（谨慎使用，不可逆）
 * @returns 操作结果（true=成功，false=失败）
 */
export function cleanLog() {
  return request<{
    success: boolean;
    message: string;
    data: boolean;
  }>({
    url: '/sensitive/log/clean',
    method: 'delete',
    timeout: 8000 // 清空操作可能耗时，延长超时
  });
}

/**
 * 导出敏感词日志（按查询条件筛选导出Excel）
 * @param query - 导出筛选条件（与列表查询参数一致）
 * @returns Excel文件二进制流（Blob）
 */
export function exportLog(query: SensitiveLogQuery & { dateRange?: [string, string] }) {
  return request<Blob>({
    url: '/sensitive/log/export',
    method: 'post',
    data: query,
    responseType: 'blob', // 关键：指定响应为二进制流，用于文件下载
    timeout: 15000 // 导出文件耗时较长，延长超时
  });
}

/**
 * 根据ID查询敏感词日志详情（适配现有类型，用SensitiveLogVO替代未定义的SensitiveLogDetailVO）
 * @param id - 日志唯一ID
 * @returns 日志详情对象（与列表VO结构一致，后续可扩展）
 */
export function getLogDetail(id: number | string) {
  return request<{
    success: boolean;
    message: string;
    data: SensitiveLogVO; // 用已定义的SensitiveLogVO替代，避免类型报错
  }>({
    url: `/sensitive/log/${id}`,
    method: 'get',
    timeout: 5000
  });
}

/**
 * API响应通用类型（可复用，避免重复定义）
 */
export type ApiResponse<T = any> = {
  success: boolean;
  message: string;
  data: T;
  code: number; // 状态码，如200=成功，500=失败
};

// 重新导出通用类型，方便外部使用（仅导出types.ts中已定义的类型）
export type { SensitiveLogQuery, SensitiveLogVO };
import request from '@/utils/request';
import type { SensitiveWordQuery, SensitiveWordForm, SensitiveWordVO } from './types';

/** 查询敏感词列表 */
export const list = (params: SensitiveWordQuery) => {
  return request({
    url: '/sensitive/word/list',
    method: 'get',
    params
  });
};

/** 新增敏感词 */
export const add = (data: SensitiveWordForm) => {
  return request({
    url: '/sensitive/word',
    method: 'post',
    data
  });
};

/** 编辑敏感词 */
export const update = (data: SensitiveWordForm) => {
  return request({
    url: '/sensitive/word',
    method: 'put',
    data
  });
};

/** 删除敏感词（支持单条/批量，适配后端接口） */
export const del = (ids: number | string | Array<number | string>) => {
  // 处理参数：统一格式，适配后端两种删除接口
  if (Array.isArray(ids)) {
    // 批量删除：调用 /sensitive/word/remove，data传递ID数组
    return request({
      url: '/sensitive/word/remove',
      method: 'delete',
      data: ids // 对应后端@RequestBody Collection<Long> ids
    });
  } else {
    // 单条删除：调用 /sensitive/word/{id}，路径传递ID
    return request({
      url: `/sensitive/word/${ids}`,
      method: 'delete'
    });
  }
};

/** 修改敏感词状态 */
export const changeStatus = (id: number | string, status: string) => {
  return request({
    url: '/sensitive/word/changeStatus',
    method: 'put',
    data: { id, status }
  });
};

/** 导出敏感词（修复：导出接口为post请求，与后端保持一致） */
export const exportWord = (params: SensitiveWordQuery) => {
  return request({
    url: '/sensitive/word/export',
    method: 'post', // 后端是@PostMapping，改为post
    params,
    responseType: 'blob'
  });
};
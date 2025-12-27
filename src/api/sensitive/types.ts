// src/api/sensitive/types.ts
/** 敏感词日志查询参数类型（用于分页、条件筛选） */
export interface SensitiveLogQuery {
  pageNum?: number;          // 页码
  pageSize?: number;         // 每页条数
  sensitiveWord?: string;    // 敏感词（模糊查询）
  operatorName?: string;     // 操作人名称（模糊查询）
  triggerField?: string;     // 触发字段（如companyName）
  status?: string;           // 状态（1=拦截，0=替换）
  orderByColumn?: string;    // 排序字段
  isAsc?: string;            // 排序方式（asc/desc）
}

/** 敏感词日志视图对象类型（用于前端页面展示） */
export interface SensitiveLogVO {
  id?: number;               // 日志ID
  triggerField?: string;     // 触发敏感词的字段
  sensitiveWord?: string;    // 敏感词内容
  operatorId?: number;       // 操作人ID
  operatorName?: string;     // 操作人名称
  requestIp?: string;        // 请求IP
  requestUrl?: string;       // 请求URL
  status?: number;           // 状态（1=拦截，0=替换）
  createTime?: string;       // 创建时间
}
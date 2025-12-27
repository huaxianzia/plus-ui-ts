/** 敏感词查询参数 */
export interface SensitiveWordQuery {
  word?: string;
  remark?: string;
  status?: string;
  beginTime?: string;
  endTime?: string;
}

/** 敏感词表单类型 */
export interface SensitiveWordForm {
  id?: number | string;
  word: string;
  remark?: string;
  status: string;
}

/** 敏感词VO类型 */
export interface SensitiveWordVO {
  id: number | string;
  word: string;
  remark?: string;
  status: string;
  createTime?: string;
  createBy?: string;
}
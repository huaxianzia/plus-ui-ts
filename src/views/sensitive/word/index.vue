<template>
  <div class="p-2">
    <!-- 搜索区域 -->
    <transition :enter-active-class="proxy?.animate.searchAnimate.enter" :leave-active-class="proxy?.animate.searchAnimate.leave">
      <div v-show="showSearch" class="mb-[10px]">
        <el-card shadow="hover">
          <el-form ref="queryFormRef" :model="queryParams" inline>
            <el-form-item label="敏感词" prop="word">
              <el-input v-model="queryParams.word" placeholder="请输入敏感词" clearable @keyup.enter="handleQuery" />
            </el-form-item>
            <el-form-item label="备注" prop="remark">
              <el-input v-model="queryParams.remark" placeholder="请输入备注" clearable @keyup.enter="handleQuery" />
            </el-form-item>
            <el-form-item label="状态" prop="status">
              <el-select v-model="queryParams.status" placeholder="敏感词状态" clearable>
                <el-option v-for="dict in sysSensitiveWordStatusAll" :key="dict.value" :label="dict.label" :value="dict.value" />
              </el-select>
            </el-form-item>
            <el-form-item label="时间范围" style="width: 308px">
              <el-date-picker
                v-model="dateRange"
                value-format="YYYY-MM-DD HH:mm:ss"
                type="daterange"
                range-separator="-"
                start-placeholder="开始日期"
                end-placeholder="结束日期"
                :default-time="[[new Date(2000, 0, 1, 0, 0, 0)], [new Date(2000, 0, 1, 23, 59, 59)]]"
              />
            </el-form-item>
            <el-form-item>
              <el-button type="primary" icon="Search" @click="handleQuery">搜索</el-button>
              <el-button icon="Refresh" @click="resetQuery">重置</el-button>
            </el-form-item>
          </el-form>
        </el-card>
      </div>
    </transition>

    <!-- 表格区域 -->
    <el-card shadow="hover">
      <template #header>
        <el-row :gutter="10" class="mb-8">
          <el-col :span="1.5">
            <el-button v-hasPermi="['sensitive:word:add']" type="primary" plain icon="Plus" @click="handleAdd()">新增</el-button>
          </el-col>
          <el-col :span="1.5">
            <el-button v-hasPermi="['sensitive:word:remove']" type="danger" plain icon="Delete" :disabled="multiple" @click="handleDelete()">删除</el-button>
          </el-col>
          <el-col :span="1.5">
            <el-button v-hasPermi="['sensitive:word:export']" type="warning" plain icon="Download" @click="handleExport">导出</el-button>
          </el-col>
          <right-toolbar v-model:show-search="showSearch" @query-table="getList" />
        </el-row>
      </template>

      <el-table
        ref="sensitiveWordTableRef"
        v-loading="loading"
        :data="sensitiveWordList"
        border
        :default-sort="defaultSort"
        @selection-change="handleSelectionChange"
        @sort-change="handleSortChange"
      >
        <el-table-column type="selection" width="50" align="center" />
        <!-- 1. 敏感词编号：略宽（100px） -->
        <el-table-column label="敏感词编号" align="center" prop="id" width="100" />
        <!-- 2. 敏感词内容：加宽（自适应占更多宽度） -->
        <el-table-column label="敏感词内容" align="center" prop="word" show-overflow-tooltip min-width="200" />
        <!-- 3. 状态 -->
        <el-table-column label="状态" align="center" prop="status" sortable="custom" :sort-orders="['descending', 'ascending']" width="120">
          <template #default="scope">
            <div class="status-wrap">
              <span class="status-text" :class="scope.row.status === 0 ? 'text-success' : 'text-danger'">
                {{ scope.row.status === 0 ? '启用' : '禁用' }}
              </span>
              <el-switch
                v-hasPermi="['sensitive:word:edit']"
                class="ml-2"
                v-model="scope.row.status"
                :active-value="0"
                :inactive-value="1"
                @change="handleStatusChange(scope.row)"
              />
            </div>
          </template>
        </el-table-column>
        <!-- 4. 创建时间 -->
        <el-table-column label="创建时间" align="center" prop="createTime" width="180" sortable="custom" :sort-orders="['descending', 'ascending']">
          <template #default="scope">
            <span>{{ proxy.parseTime(scope.row.createTime) }}</span>
          </template>
        </el-table-column>
        <!-- 5. 备注：变窄一半（150px） -->
        <el-table-column label="备注" align="center" prop="remark" show-overflow-tooltip width="150" />
        <!-- 6. 操作：变窄一半（100px） -->
        <el-table-column label="操作" fixed="right" align="center" width="100">
          <template #default="scope">
            <el-tooltip content="编辑" placement="top">
              <el-button v-hasPermi="['sensitive:word:edit']" link type="primary" icon="Edit" @click="handleEdit(scope.row)" />
            </el-tooltip>
            <el-tooltip content="删除" placement="top">
              <el-button v-hasPermi="['sensitive:word:remove']" link type="danger" icon="Delete" @click="handleDelete(scope.row)" />
            </el-tooltip>
          </template>
        </el-table-column>
      </el-table>

      <!-- 分页 -->
      <pagination v-show="total > 0" v-model:page="queryParams.pageNum" v-model:limit="queryParams.pageSize" :total="total" @pagination="getList" />
    </el-card>

    <!-- 新增/编辑弹窗 -->
    <SensitiveWordInfoDialog ref="sensitiveWordInfoDialogRef" />
  </div>
</template>

<script setup name="SensitiveWord" lang="ts">
import { list, add, update, del, changeStatus, exportWord } from '@/api/sensitive/word'; // 新增：导入exportWord
import { SensitiveWordForm, SensitiveWordQuery, SensitiveWordVO } from '@/api/sensitive/word/types';
import SensitiveWordInfoDialog from './sensitive-word-info-dialog.vue';
import { getCurrentInstance, onMounted, ref, reactive, toRefs } from 'vue';
import type { ElTableInstance, ElFormInstance } from 'element-plus';
import type { DateModelType } from 'element-plus/es/components/date-picker/src/date-picker.type';
import { ElMessageBox } from 'element-plus'; // 新增：导入ElMessageBox（兼容弹窗）

// 全局实例
const { proxy } = getCurrentInstance() as any;

// 状态字典（仅用于搜索选择器）
const sysSensitiveWordStatusAll = ref([
  { value: '', label: '全部' },
  { value: 0, label: '启用' },
  { value: 1, label: '禁用' }
]);

// 表格数据
const sensitiveWordList = ref<SensitiveWordVO[]>([]);
const loading = ref(true);
const showSearch = ref(true);
const ids = ref<Array<number | string>>([]); // 选中的敏感词ID数组
const multiple = ref(true); // 批量删除按钮禁用状态
const total = ref(0);
const dateRange = ref<[DateModelType, DateModelType]>(['', '']);
const defaultSort = ref({ prop: 'createTime', order: 'descending' });

// 组件引用
const sensitiveWordTableRef = ref<ElTableInstance>();
const queryFormRef = ref<ElFormInstance>();
const sensitiveWordInfoDialogRef = ref<InstanceType<typeof SensitiveWordInfoDialog>>();

// 表单数据（默认选中“全部”）
const data = reactive({
  form: {
    id: undefined,
    word: '',
    remark: '',
    status: 0 // 默认启用（数字类型）
  },
  queryParams: {
    pageNum: 1,
    pageSize: 10,
    word: '',
    remark: '',
    status: '', // 默认选中“全部”
    orderByColumn: defaultSort.value.prop,
    isAsc: defaultSort.value.order
  },
  rules: {
    word: [{ required: true, message: '敏感词内容不能为空', trigger: 'blur' }],
    status: [{ required: true, message: '请选择敏感词状态', trigger: 'change' }]
  }
});

const { queryParams, form } = toRefs(data);

/** 查询敏感词列表 */
const getList = async () => {
  loading.value = true;
  try {
    // 处理时间范围参数
    const params = {
      ...queryParams.value,
      beginTime: dateRange.value[0] || '',
      endTime: dateRange.value[1] || ''
    };
    // 移除空值参数，避免后端解析异常
    Object.keys(params).forEach(key => {
      if (params[key] === '' || params[key] === undefined || params[key] === null) {
        delete params[key];
      }
    });
    const res = await list(params);
    sensitiveWordList.value = res.rows || [];
    total.value = res.total || 0;
  } catch (error) {
    console.error('查询敏感词失败：', error);
    proxy?.$modal.msgError('查询敏感词失败，请稍后重试');
  } finally {
    loading.value = false;
  }
};

/** 搜索按钮操作 */
const handleQuery = () => {
  queryParams.value.pageNum = 1;
  getList();
};

/** 重置按钮操作（恢复为“全部”） */
const resetQuery = () => {
  dateRange.value = ['', ''];
  queryFormRef.value?.resetFields();
  queryParams.value.pageNum = 1;
  queryParams.value.status = ''; // 重置后选中“全部”
  queryParams.value.orderByColumn = defaultSort.value.prop;
  queryParams.value.isAsc = defaultSort.value.order;
  sensitiveWordTableRef.value?.sort(defaultSort.value.prop, defaultSort.value.order);
  getList();
};

/** 表格选择变化 */
const handleSelectionChange = (selection: SensitiveWordVO[]) => {
  ids.value = selection.map((item) => item.id);
  multiple.value = selection.length === 0;
};

/** 排序变化 */
const handleSortChange = (column: any) => {
  queryParams.value.orderByColumn = column.prop;
  queryParams.value.isAsc = column.order;
  getList();
};

/** 新增敏感词 */
const handleAdd = () => {
  sensitiveWordInfoDialogRef.value?.openDialog({});
};

/** 编辑敏感词 */
const handleEdit = (row: SensitiveWordVO) => {
  sensitiveWordInfoDialogRef.value?.openDialog(row);
};

/** 修改敏感词状态（去掉确认弹窗，直接修改） */
const handleStatusChange = async (row: SensitiveWordVO) => {
  const originalStatus = row.status; // 保存原始状态，用于失败回滚
  try {
    // 直接调用状态修改接口，无弹窗确认
    await changeStatus(row.id, String(row.status)); // 调整：status转为字符串，适配API定义
    // 提示操作成功（根据最终状态提示）
    proxy?.$modal.msgSuccess(row.status === 0 ? '启用成功' : '禁用成功');
  } catch (error) {
    // 请求失败，回滚状态到原始值
    row.status = originalStatus;
    console.error('修改敏感词状态失败：', error);
    proxy?.$modal.msgError('修改敏感词状态失败，请稍后重试');
  }
};

/** 删除敏感词（支持单条/批量删除） */
const handleDelete = async (row?: SensitiveWordVO) => {
  const wordIds = row?.id || ids.value;
  if (!wordIds || (Array.isArray(wordIds) && wordIds.length === 0)) {
    proxy?.$modal.msgWarning('请选择要删除的数据');
    return;
  }

  try {
    // 兼容proxy.$modal和ElMessageBox，避免弹窗异常
    const confirmResult = await (proxy?.$modal?.confirm 
      ? proxy.$modal.confirm(
          row ? `是否确认删除敏感词"${row.word}"?` : '是否确认删除选中的敏感词数据?'
        )
      : ElMessageBox.confirm(
          row ? `是否确认删除敏感词"${row.word}"?` : '是否确认删除选中的敏感词数据?',
          '提示',
          {
            confirmButtonText: '确定',
            cancelButtonText: '取消',
            type: 'warning'
          }
        )
    );

    if (confirmResult) {
      await del(wordIds);
      proxy?.$modal.msgSuccess('删除成功');
      getList();
      ids.value = []; // 清空选中ID
    }
  } catch (error) {
    // 取消删除时不报错
    if ((error as any).type !== 'cancel') {
      console.error('删除敏感词失败：', error);
      proxy?.$modal.msgError('删除敏感词失败，请稍后重试');
    }
  }
};

/** 导出敏感词（核心修改：调用API的exportWord方法，适配POST请求） */
const handleExport = async () => {
  try {
    const params = {
      ...queryParams.value,
      beginTime: dateRange.value[0] || '',
      endTime: dateRange.value[1] || ''
    };
    // 移除空值参数
    Object.keys(params).forEach(key => {
      if (params[key] === '' || params[key] === undefined || params[key] === null) {
        delete params[key];
      }
    });

    // 调用导出API，获取blob文件流
    const blob = await exportWord(params);
    // 创建下载链接
    const url = window.URL.createObjectURL(new Blob([blob]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `sensitive_word_${new Date().getTime()}.xlsx`);
    document.body.appendChild(link);
    link.click();
    // 释放资源
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);

    proxy?.$modal.msgSuccess('导出成功');
  } catch (error) {
    console.error('导出敏感词失败：', error);
    proxy?.$modal.msgError('导出敏感词失败，请稍后重试');
  }
};

// 页面挂载时加载数据
onMounted(() => {
  getList();
});
</script>

<style lang="scss" scoped>
// 状态列一行显示 + 文字样式
.status-wrap {
  display: inline-flex;
  align-items: center;
  gap: 8px; // 文字和开关的间距
}

// 启用/禁用文字颜色区分
.status-text {
  &.text-success {
    color: var(--el-color-success);
    font-weight: 500;
  }
  &.text-danger {
    color: var(--el-color-danger);
    font-weight: 500;
  }
}

.ml-2 {
  margin-left: 8px;
}
</style>
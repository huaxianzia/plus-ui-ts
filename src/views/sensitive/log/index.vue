<template>
  <div class="p-2">
    <!-- 搜索区域 -->
    <transition :enter-active-class="proxy?.animate.searchAnimate.enter" :leave-active-class="proxy?.animate.searchAnimate.leave">
      <div v-show="showSearch" class="mb-[10px]">
        <el-card shadow="hover">
          <el-form ref="queryFormRef" :model="queryParams" :inline="true">
            <el-form-item label="敏感词" prop="sensitiveWord">
              <el-input v-model="queryParams.sensitiveWord" placeholder="请输入敏感词" clearable @keyup.enter="handleQuery" />
            </el-form-item>
            <el-form-item label="操作人" prop="operatorName">
              <el-input v-model="queryParams.operatorName" placeholder="请输入操作人" clearable @keyup.enter="handleQuery" />
            </el-form-item>
            <el-form-item label="触发字段" prop="triggerField">
              <el-input v-model="queryParams.triggerField" placeholder="请输入触发字段（如companyName）" clearable @keyup.enter="handleQuery" />
            </el-form-item>
            <el-form-item label="状态" prop="status">
              <el-select v-model="queryParams.status" placeholder="操作状态" clearable>
                <el-option v-for="dict in sysSensitiveStatus" :key="dict.value" :label="dict.label" :value="dict.value" />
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
                :default-time="[new Date(2000, 1, 1, 0, 0, 0), new Date(2000, 1, 1, 23, 59, 59)]"
              ></el-date-picker>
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
        <el-row :gutter="10" class="mb8">
          <el-col :span="1.5">
            <el-button v-hasPermi="['sensitive:log:remove']" type="danger" plain icon="Delete" :disabled="multiple" @click="handleDelete()">
              删除
            </el-button>
          </el-col>
          <el-col :span="1.5">
            <el-button v-hasPermi="['sensitive:log:remove']" type="danger" plain icon="WarnTriangleFilled" @click="handleClean">清空</el-button>
          </el-col>
          <el-col :span="1.5">
            <el-button v-hasPermi="['sensitive:log:export']" type="warning" plain icon="Download" @click="handleExport">导出</el-button>
          </el-col>
          <right-toolbar v-model:show-search="showSearch" @query-table="getList"></right-toolbar>
        </el-row>
      </template>

      <el-table
        ref="sensitiveLogTableRef"
        v-loading="loading"
        :data="sensitiveLogList"
        border
        :default-sort="defaultSort"
        @selection-change="handleSelectionChange"
        @sort-change="handleSortChange"
      >
        <el-table-column type="selection" width="50" align="center" />
        <el-table-column label="日志编号" align="center" prop="id" />
        <el-table-column label="触发字段" align="center" prop="triggerField" :show-overflow-tooltip="true" />
        <el-table-column label="敏感词" align="center" prop="sensitiveWord" :show-overflow-tooltip="true" />
        <el-table-column
          label="操作人"
          align="center"
          width="110"
          prop="operatorName"
          :show-overflow-tooltip="true"
          sortable="custom"
          :sort-orders="['descending', 'ascending']"
        />
        <el-table-column label="请求IP" align="center" prop="requestIp" width="130" :show-overflow-tooltip="true" />
        <el-table-column label="请求URL" align="center" prop="requestUrl" width="180" :show-overflow-tooltip="true" />
        <el-table-column label="操作状态" align="center" prop="status">
          <template #default="scope">
            <dict-tag :options="sysSensitiveStatus" :value="scope.row.status" />
          </template>
        </el-table-column>
        <el-table-column label="创建时间" align="center" prop="createTime" width="180" sortable="custom" :sort-orders="['descending', 'ascending']">
          <template #default="scope">
            <span>{{ proxy.parseTime(scope.row.createTime) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" fixed="right" align="center" class-name="small-padding fixed-width">
          <template #default="scope">
            <el-tooltip content="详细" placement="top">
              <el-button v-hasPermi="['sensitive:log:query']" link type="primary" icon="View" @click="handleView(scope.row)"> </el-button>
            </el-tooltip>
          </template>
        </el-table-column>
      </el-table>

      <!-- 分页 -->
      <pagination v-show="total > 0" v-model:page="queryParams.pageNum" v-model:limit="queryParams.pageSize" :total="total" @pagination="getList" />
    </el-card>

    <!-- 详情弹窗 -->
    <SensitiveLogInfoDialog ref="sensitiveLogInfoDialogRef" />
  </div>
</template>

<script setup name="SensitiveLog" lang="ts">
import { list, delLog, cleanLog } from '@/api/sensitive/log';
import { SensitiveLogForm, SensitiveLogQuery, SensitiveLogVO } from '@/api/sensitive/log/types';
import SensitiveLogInfoDialog from './sensitive-log-info-dialog.vue';
import DictTag from '@/components/DictTag/index.vue';
import { getCurrentInstance, ComponentInternalInstance, onMounted, ref, reactive, toRefs } from 'vue';
import type { ElTableInstance, ElFormInstance } from 'element-plus';
import type { DateModelType } from 'element-plus/es/components/date-picker/src/date-picker.type';

// 全局实例
const { proxy } = getCurrentInstance() as ComponentInternalInstance;

// 敏感词状态字典
const sysSensitiveStatus = ref([
  { value: '1', label: '拦截', elTagType: 'danger' },
  { value: '0', label: '替换', elTagType: 'success' }
]);

// 表格数据
const sensitiveLogList = ref<SensitiveLogVO[]>([]);
const loading = ref(true);
const showSearch = ref(true);
const ids = ref<Array<number | string>>([]); // 选中的日志ID数组
const multiple = ref(true); // 批量删除按钮禁用状态
const total = ref(0);
const dateRange = ref<[DateModelType, DateModelType]>(['', '']);
const defaultSort = ref<any>({ prop: 'createTime', order: 'descending' });

// 组件引用
const sensitiveLogTableRef = ref<ElTableInstance>();
const queryFormRef = ref<ElFormInstance>();
const sensitiveLogInfoDialogRef = ref<InstanceType<typeof SensitiveLogInfoDialog>>();

// 表单数据
const data = reactive<{
  form: SensitiveLogForm;
  queryParams: SensitiveLogQuery & { pageNum: number; pageSize: number; orderByColumn: string; isAsc: string };
  rules: Record<string, any>;
}>({
  form: {
    id: undefined,
    triggerField: '',
    sensitiveWord: '',
    operatorId: undefined,
    operatorName: '',
    requestIp: '',
    requestUrl: '',
    status: undefined,
    createTime: ''
  },
  queryParams: {
    pageNum: 1,
    pageSize: 10,
    sensitiveWord: '',
    operatorName: '',
    triggerField: '',
    status: '',
    orderByColumn: defaultSort.value.prop,
    isAsc: defaultSort.value.order
  },
  rules: {}
});

const { queryParams, form } = toRefs(data);

/** 查询敏感词日志列表 */
const getList = async () => {
  loading.value = true;
  try {
    // 处理时间范围参数
    const params = proxy?.addDateRange({ ...queryParams.value }, dateRange.value);
    const res = await list(params);
    sensitiveLogList.value = res.rows || [];
    total.value = res.total || 0;
  } catch (error) {
    console.error('查询敏感词日志失败：', error);
    proxy?.$modal.msgError('查询敏感词日志失败，请稍后重试');
  } finally {
    loading.value = false;
  }
};

/** 搜索按钮操作 */
const handleQuery = () => {
  queryParams.value.pageNum = 1;
  getList();
};

/** 重置按钮操作 */
const resetQuery = () => {
  dateRange.value = ['', ''];
  queryFormRef.value?.resetFields();
  queryParams.value.pageNum = 1;
  // 恢复默认排序
  queryParams.value.orderByColumn = defaultSort.value.prop;
  queryParams.value.isAsc = defaultSort.value.order;
  sensitiveLogTableRef.value?.sort(defaultSort.value.prop, defaultSort.value.order);
};

/** 表格选择变化（更新选中ID数组） */
const handleSelectionChange = (selection: SensitiveLogVO[]) => {
  ids.value = selection.map((item) => item.id);
  multiple.value = selection.length === 0; // 无选中时禁用删除按钮
};

/** 排序变化 */
const handleSortChange = (column: any) => {
  queryParams.value.orderByColumn = column.prop;
  queryParams.value.isAsc = column.order;
  getList();
};

/** 查看详情 */
const handleView = (row: SensitiveLogVO) => {
  sensitiveLogInfoDialogRef.value?.openDialog(row);
};

/** 删除日志（支持单条/批量删除） */
const handleDelete = async (row?: SensitiveLogVO) => {
  // 处理删除ID：单条删除取row.id，批量删除取ids.value
  const logIds = row?.id || ids.value;
  if (!logIds || (Array.isArray(logIds) && logIds.length === 0)) {
    proxy?.$modal.msgWarning('请选择要删除的数据');
    return;
  }

  try {
    // 弹窗确认
    await proxy?.$modal.confirm(
      row ? `是否确认删除日志编号为"${logIds}"的数据项?` : '是否确认删除选中的日志数据项?'
    );
    // 调用修改后的删除接口
    await delLog(logIds);
    proxy?.$modal.msgSuccess('删除成功');
    getList(); // 刷新列表
    ids.value = []; // 清空选中ID
  } catch (error) {
    console.error('删除敏感词日志失败：', error);
    proxy?.$modal.msgError('删除敏感词日志失败，请稍后重试');
  }
};

/** 清空所有日志 */
const handleClean = async () => {
  try {
    await proxy?.$modal.confirm('是否确认清空所有敏感词日志？此操作不可恢复！');
    await cleanLog();
    proxy?.$modal.msgSuccess('清空成功');
    getList(); // 刷新列表
  } catch (error) {
    console.error('清空敏感词日志失败：', error);
    proxy?.$modal.msgError('清空敏感词日志失败，请稍后重试');
  }
};

/** 导出日志 */
const handleExport = () => {
  proxy?.download(
    'sensitive/log/export',
    proxy?.addDateRange({ ...queryParams.value }, dateRange.value),
    `sensitive_log_${new Date().getTime()}.xlsx`
  );
};

// 页面挂载时加载数据
onMounted(() => {
  getList();
});
</script>

<style lang="scss" scoped>
.el-tag + .el-tag {
  margin-left: 10px;
}
</style>
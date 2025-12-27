<template>
  <el-dialog v-model="visible" title="敏感词日志详情" :width="width" :destroy-on-close="true">
    <el-descriptions column="1" border>
      <el-descriptions-item label="日志编号">{{ form.id }}</el-descriptions-item>
      <el-descriptions-item label="触发字段">{{ form.triggerField }}</el-descriptions-item>
      <el-descriptions-item label="敏感词">{{ form.sensitiveWord }}</el-descriptions-item>
      <el-descriptions-item label="操作人">{{ form.operatorName }}</el-descriptions-item>
      <el-descriptions-item label="请求IP">{{ form.requestIp }}</el-descriptions-item>
      <el-descriptions-item label="请求URL">{{ form.requestUrl }}</el-descriptions-item>
      <el-descriptions-item label="操作状态">
        <dict-tag :options="sys_sensitive_status" :value="form.status" />
      </el-descriptions-item>
      <el-descriptions-item label="创建时间">{{ proxy.parseTime(form.createTime) }}</el-descriptions-item>
    </el-descriptions>
    <template #footer>
      <el-button @click="visible = false">关闭</el-button>
    </template>
  </el-dialog>
</template>

<script setup name="SensitiveLogInfoDialog" lang="ts">
import { ref, toRefs, reactive } from 'vue';
import { getCurrentInstance, ComponentInternalInstance } from 'vue';
import DictTag from '@/components/DictTag/index.vue';
import { SensitiveLogVO } from '@/api/sensitive/log/types';

const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const { sys_sensitive_status } = toRefs<any>(proxy?.useDict('sys_sensitive_status'));

const visible = ref(false);
const width = ref('600px');
const form = reactive<SensitiveLogVO>({
  id: undefined,
  triggerField: '',
  sensitiveWord: '',
  operatorId: undefined,
  operatorName: '',
  requestIp: '',
  requestUrl: '',
  status: undefined,
  createTime: ''
});

const openDialog = (row: SensitiveLogVO) => {
  Object.assign(form, row);
  visible.value = true;
};

defineExpose({
  openDialog
});
</script>
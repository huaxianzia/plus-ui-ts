<template>
  <el-dialog v-model="visible" :title="title" :width="width" :destroy-on-close="true">
    <el-form ref="formRef" :model="form" :rules="rules" label-width="80px">
      <el-form-item label="敏感词" prop="word">
        <el-input v-model="form.word" placeholder="请输入敏感词内容" maxlength="50" show-word-limit />
      </el-form-item>
      <el-form-item label="备注" prop="remark">
        <el-input v-model="form.remark" type="textarea" placeholder="请输入备注（选填）" maxlength="200" show-word-limit rows="3" />
      </el-form-item>
      <el-form-item label="状态" prop="status">
        <el-radio-group v-model="form.status">
          <!-- label改为数字类型，匹配后端Integer -->
          <el-radio :label="0">启用</el-radio>
          <el-radio :label="1">禁用</el-radio>
        </el-radio-group>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="visible = false">取消</el-button>
      <el-button type="primary" @click="handleSubmit">确定</el-button>
    </template>
  </el-dialog>
</template>

<script setup name="SensitiveWordInfoDialog" lang="ts">
import { ref, toRefs, reactive, watch } from 'vue';
import { getCurrentInstance } from 'vue';
import type { ElFormInstance } from 'element-plus';
import { add, update } from '@/api/sensitive/word';
import type { SensitiveWordVO, SensitiveWordForm } from '@/api/sensitive/word/types';

// 优化类型断言，避免ComponentInternalInstance兼容问题
const { proxy } = getCurrentInstance() as any;

const visible = ref(false);
const width = ref('600px');
const title = ref('新增敏感词');
const formRef = ref<ElFormInstance>();

// 表单数据：status改为数字类型（匹配后端Integer）
const form = reactive<SensitiveWordForm>({
  id: undefined,
  word: '',
  remark: '',
  status: 0 // 改为数字0，默认启用（后端Integer类型）
});

// 表单校验规则
const rules = reactive({
  word: [{ required: true, message: '敏感词内容不能为空', trigger: 'blur' }],
  status: [{ required: true, message: '请选择敏感词状态', trigger: 'change' }]
});

// 打开弹窗（新增/编辑）
const openDialog = (row?: SensitiveWordVO) => {
  // 重置表单（先重置校验状态）
  if (formRef.value) {
    formRef.value.resetFields();
  }
  // 清空表单（确保类型一致）
  Object.assign(form, {
    id: undefined,
    word: '',
    remark: '',
    status: 0 // 数字类型默认值
  });
  // 编辑场景回显数据（兼容后端返回的Integer类型）
  if (row?.id) {
    // 强制转换status为数字，避免后端返回字符串的情况
    Object.assign(form, {
      ...row,
      status: Number(row.status) || 0 // 兜底处理，确保是数字
    });
    title.value = '编辑敏感词';
  } else {
    title.value = '新增敏感词';
  }
  visible.value = true;
};

/** 提交表单 */
const handleSubmit = async () => {
  if (!formRef.value) return;
  try {
    // 表单校验
    await formRef.value.validate();
    // 深拷贝表单数据，避免响应式对象污染请求参数
    const submitData = { ...form };
    // 新增/编辑请求（参数类型匹配后端Integer）
    const res = form.id ? await update(submitData) : await add(submitData);
    if (res) {
      proxy?.$modal.msgSuccess(form.id ? '编辑成功' : '新增成功');
      visible.value = false;
      // 通知父组件刷新列表
      proxy?.$emit('refreshList');
    }
  } catch (error) {
    console.error('提交敏感词失败：', error);
    proxy?.$modal.msgError(form.id ? '编辑失败' : '新增失败，请稍后重试');
  }
};

// 暴露方法给父组件
defineExpose({
  openDialog
});
</script>
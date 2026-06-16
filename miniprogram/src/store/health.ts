import { defineStore } from "pinia";
import { ref, computed } from "vue";
import * as healthApi from "@/services/health";
import { useUserStore } from "@/store/user";

// 通用健康记录数据类型定义
export interface HealthRecord {
  id: string;
  date: string;
  moduleId: string; // 模块ID: 'thyroid' | 'bloodSugar' | 'cholesterol'
  moduleName: string; // 模块名称
  notes?: string; // 备注
  symptoms?: string[]; // 症状
  medication?: string; // 用药情况
  dosage?: string; // 用药剂量
  doctorAdvice?: string; // 医生建议
  userId?: string; // 用户ID
  createdAt: string;
  updatedAt: string;
  [key: string]: any; // 动态指标数据
}

// 甲状腺监测数据类型定义（继承自通用记录）
export interface ThyroidRecord extends HealthRecord {
  moduleId: "thyroid";
  tsh: number; // 促甲状腺激素 (mIU/L) 正常范围：0.4-4.0
  ft3: number; // 游离三碘甲状腺原氨酸 (pmol/L) 正常范围：2.3-4.2
  ft4: number; // 游离甲状腺素 (pmol/L) 正常范围：9.0-19.0
  t3: number; // 三碘甲状腺原氨酸 (nmol/L) 正常范围：1.2-2.8
  t4: number; // 甲状腺素 (nmol/L) 正常范围：58-128
  tgab: number; // 甲状腺球蛋白抗体 (IU/mL) 正常范围：<60
  tpoab: number; // 甲状腺过氧化物酶抗体 (IU/mL) 正常范围：<60
  trab: number; // 促甲状腺激素受体抗体 (IU/L) 正常范围：<1.75
  tg: number; // 甲状腺球蛋白 (ng/mL) 正常范围：1.6-60
  // 新增参数
  ast: number; // 天门冬氨酸氨基转移酶 (U/L) 正常范围：8-40
  wbc: number; // 白细胞计数 (×10⁹/L) 正常范围：4.0-10.0
  tsl: number; // 甲状腺刺激素结合蛋白 (mg/L) 正常范围：12-28
  ptu: number; // 丙硫氧嘧啶浓度 (mg/L) 治疗范围：0.5-2.0
  afp: number; // 甲胎蛋白 (ng/mL) 正常范围：<10
}

// 甲状腺指标枚举
export enum ThyroidMetric {
  TSH = "tsh",
  FT3 = "ft3",
  FT4 = "ft4",
  T3 = "t3",
  T4 = "t4",
  TGAB = "tgab",
  TPOAB = "tpoab",
  TRAB = "trab",
  TG = "tg",
  AST = "ast",
  WBC = "wbc",
  TSL = "tsl",
  PTU = "ptu",
  AFP = "afp",
}

// 时间范围枚举
export enum TimeRange {
  WEEK = "7d",
  MONTH = "30d",
  QUARTER = "90d",
  YEAR = "365d",
}

// 常见甲状腺症状
export const THYROID_SYMPTOMS = [
  "心悸",
  "手抖",
  "怕热",
  "多汗",
  "消瘦",
  "食欲亢进",
  "腹泻",
  "失眠",
  "急躁",
  "眼球突出",
  "颈部肿大",
  "怕冷",
  "乏力",
  "记忆力减退",
  "便秘",
  "水肿",
  "体重增加",
  "月经不调",
  "毛发脱落",
];

// 生成示例数据供未登录用户浏览
const getDemoRecords = (moduleId?: string): HealthRecord[] => {
  const today = new Date();
  const demoRecords: HealthRecord[] = [];

  // 生成最近7天的示例数据
  for (let i = 0; i < 7; i++) {
    const date = new Date(today);
    date.setDate(date.getDate() - i);
    const dateStr = date.toISOString().split('T')[0];

    // 甲状腺示例数据
    if (!moduleId || moduleId === 'thyroid') {
      demoRecords.push({
        id: `demo-thyroid-${i}`,
        date: dateStr,
        moduleId: 'thyroid',
        moduleName: '甲状腺功能',
        tsh: 2.5 + Math.random() * 0.5,
        ft3: 3.2 + Math.random() * 0.3,
        ft4: 14 + Math.random() * 2,
        t3: 2.0 + Math.random() * 0.2,
        t4: 90 + Math.random() * 10,
        tgab: 30 + Math.random() * 10,
        tpoab: 25 + Math.random() * 8,
        trab: 1.0 + Math.random() * 0.2,
        tg: 30 + Math.random() * 10,
        ast: 25 + Math.random() * 5,
        wbc: 7 + Math.random() * 1,
        tsl: 20 + Math.random() * 3,
        ptu: 1.0 + Math.random() * 0.3,
        afp: 5 + Math.random() * 2,
        notes: '示例数据（体验模式）',
        userId: 'demo',
        createdAt: dateStr,
        updatedAt: dateStr,
      });
    }

    // 血糖示例数据
    if (!moduleId || moduleId === 'bloodSugar') {
      demoRecords.push({
        id: `demo-bloodsugar-${i}`,
        date: dateStr,
        moduleId: 'bloodSugar',
        moduleName: '血糖监测',
        fasting: 5.5 + Math.random() * 0.5,
        afterMeal: 7.8 + Math.random() * 1.2,
        notes: '示例数据（体验模式）',
        userId: 'demo',
        createdAt: dateStr,
        updatedAt: dateStr,
      });
    }

    // 血脂示例数据
    if (!moduleId || moduleId === 'cholesterol') {
      demoRecords.push({
        id: `demo-cholesterol-${i}`,
        date: dateStr,
        moduleId: 'cholesterol',
        moduleName: '血脂监测',
        totalCholesterol: 4.8 + Math.random() * 0.5,
        triglycerides: 1.5 + Math.random() * 0.3,
        hdl: 1.2 + Math.random() * 0.2,
        ldl: 2.8 + Math.random() * 0.4,
        notes: '示例数据（体验模式）',
        userId: 'demo',
        createdAt: dateStr,
        updatedAt: dateStr,
      });
    }
  }

  return demoRecords.sort((a, b) => 
    new Date(b.date).getTime() - new Date(a.date).getTime()
  );
};

export const useHealthStore = defineStore("health", () => {
  // 状态
  const records = ref<HealthRecord[]>([]);
  const loading = ref(false);
  const error = ref<string | null>(null);

  // 从API加载数据
  const loadRecords = async (moduleId?: string) => {
    loading.value = true;
    error.value = null;
    
    try {
      console.log(
        "开始加载健康数据...",
        moduleId ? `模块: ${moduleId}` : "所有模块"
      );

      // 获取用户登录状态
      const userStore = useUserStore();
      
      // 如果用户未登录，使用本地示例数据
      if (!userStore.isLoggedIn) {
        console.log("游客模式：使用本地示例数据，不请求API");
        records.value = getDemoRecords(moduleId);
        loading.value = false; // ⭐ 设置loading为false
        return; // 提前返回，不执行API调用
      }

      // 已登录，获取用户ID并从API加载数据
      const userId = userStore.getCurrentUserId();
      console.log("已登录用户，从API加载数据，userId:", userId);
      
      const reports = await healthApi.getReports(moduleId, userId);
      console.log("API返回数据:", reports);

      // 转换API数据格式
      const convertedRecords = reports
        .map(healthApi.convertApiReportToRecord)
        .sort(
          (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
        );

      if (moduleId) {
        // 如果指定了模块，只更新该模块的数据
        records.value = records.value.filter((r) => r.moduleId !== moduleId);
        records.value.push(...convertedRecords);
        records.value.sort(
          (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
        );
      } else {
        // 如果没有指定模块，替换所有数据
        records.value = convertedRecords;
      }

      console.log("转换后的records:", records.value);
      console.log("成功加载", convertedRecords.length, "条健康记录");
    } catch (err) {
      console.error("加载健康数据失败:", err);
      error.value = err instanceof Error ? err.message : "加载数据失败";

      // 如果API失败，使用空数组
      records.value = [];
    } finally {
      loading.value = false;
    }
  };

  // 添加新记录
  const addRecord = async (
    recordData: Omit<HealthRecord, "id" | "createdAt" | "updatedAt">
  ) => {
    try {
      loading.value = true;
      error.value = null;

      // 获取当前用户ID
      const userStore = useUserStore();
      
      // 如果用户未登录，提示需要登录
      if (!userStore.isLoggedIn) {
        uni.showModal({
          title: '需要登录',
          content: '保存健康数据需要先登录，是否前往登录？',
          success: (res) => {
            if (res.confirm) {
              uni.navigateTo({ url: '/pages/login/login' });
            }
          }
        });
        loading.value = false;
        throw new Error('需要登录');
      }

      const userId = userStore.getCurrentUserId();

      // 添加用户ID到记录数据
      const recordDataWithUserId = {
        ...recordData,
        userId,
      };

      // 检查是否存在同一天同一模块的记录
      const recordDate = recordData.date;
      const moduleId = recordData.moduleId || "thyroid"; // 默认为甲状腺模块

      const existingRecordIndex = records.value.findIndex((record) => {
        return (
          record.date === recordDate &&
          record.moduleId === moduleId &&
          record.userId === userId
        );
      });

      if (existingRecordIndex !== -1) {
        // 如果存在同一天同一模块的记录，更新该记录
        const existingRecord = records.value[existingRecordIndex];
        console.log(
          "发现同一天同一模块的记录，进行覆盖更新:",
          existingRecord.id
        );

        const apiData =
          healthApi.convertRecordToApiReport(recordDataWithUserId);
        const updatedReport = await healthApi.updateReport(
          existingRecord.id,
          apiData
        );
        const updatedRecord = healthApi.convertApiReportToRecord(updatedReport);

        // 更新本地记录
        records.value[existingRecordIndex] = updatedRecord;

        console.log("成功覆盖同日记录:", updatedRecord);

        uni.showToast({
          title: "记录已覆盖更新",
          icon: "success",
        });

        return updatedRecord;
      } else {
        // 如果不存在同一天的记录，创建新记录
        const apiData =
          healthApi.convertRecordToApiReport(recordDataWithUserId);
        const newReport = await healthApi.createReport(apiData);
        const newRecord = healthApi.convertApiReportToRecord(newReport);

        // 添加到本地记录并重新排序
        records.value.unshift(newRecord);
        records.value.sort(
          (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
        );

        console.log("成功添加新记录:", newRecord);

        uni.showToast({
          title: "记录保存成功",
          icon: "success",
        });

        return newRecord;
      }
    } catch (err) {
      console.error("添加记录失败:", err);
      error.value = err instanceof Error ? err.message : "添加记录失败";

      uni.showToast({
        title: "保存失败",
        icon: "error",
      });

      throw err;
    } finally {
      loading.value = false;
    }
  };

  // 更新记录
  const updateRecord = async (id: string, updates: Partial<ThyroidRecord>) => {
    try {
      loading.value = true;
      error.value = null;

      const apiData = healthApi.convertRecordToApiReport(
        updates as ThyroidRecord
      );
      const updatedReport = await healthApi.updateReport(id, apiData);
      const updatedRecord = healthApi.convertApiReportToRecord(updatedReport);

      // 更新本地记录
      const index = records.value.findIndex((r) => r.id === id);
      if (index !== -1) {
        records.value[index] = updatedRecord;
      }

      console.log("成功更新记录:", updatedRecord);

      uni.showToast({
        title: "更新成功",
        icon: "success",
      });

      return updatedRecord;
    } catch (err) {
      console.error("更新记录失败:", err);
      error.value = err instanceof Error ? err.message : "更新记录失败";

      uni.showToast({
        title: "更新失败",
        icon: "error",
      });

      throw err;
    } finally {
      loading.value = false;
    }
  };

  // 删除记录
  const deleteRecord = async (id: string) => {
    try {
      loading.value = true;
      error.value = null;

      await healthApi.deleteReport(id);

      // 从本地记录中移除
      const index = records.value.findIndex((r) => r.id === id);
      if (index !== -1) {
        records.value.splice(index, 1);
      }

      console.log("成功删除记录:", id);

      uni.showToast({
        title: "删除成功",
        icon: "success",
      });
    } catch (err) {
      console.error("删除记录失败:", err);
      error.value = err instanceof Error ? err.message : "删除记录失败";

      uni.showToast({
        title: "删除失败",
        icon: "error",
      });

      throw err;
    } finally {
      loading.value = false;
    }
  };

  // 计算属性
  const todayRecord = computed(() => {
    const today = new Date().toISOString().split("T")[0];
    return records.value.find((r) => r.date === today);
  });

  const latestRecord = computed(() => {
    return records.value[0] || null;
  });

  const weeklyRecords = computed(() => {
    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    return records.value.filter((r) => new Date(r.date) >= weekAgo);
  });

  const monthlyRecords = computed(() => {
    const monthAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    return records.value.filter((r) => new Date(r.date) >= monthAgo);
  });

  // 甲状腺功能评分计算
  const thyroidScore = computed(() => {
    if (!latestRecord.value) return 0;

    const record = latestRecord.value;
    let score = 0;

    // TSH评分 (30分)
    if (record.tsh >= 0.4 && record.tsh <= 4.0) {
      score += 30;
    } else if (record.tsh > 4.0 && record.tsh <= 10.0) {
      score += 15;
    } else if (record.tsh < 0.4 && record.tsh >= 0.1) {
      score += 15;
    } else {
      score += 5;
    }

    // FT3评分 (25分)
    if (record.ft3 >= 2.3 && record.ft3 <= 4.2) {
      score += 25;
    } else if (
      (record.ft3 > 4.2 && record.ft3 <= 6.0) ||
      (record.ft3 < 2.3 && record.ft3 >= 1.5)
    ) {
      score += 15;
    } else {
      score += 5;
    }

    // FT4评分 (25分)
    if (record.ft4 >= 9.0 && record.ft4 <= 19.0) {
      score += 25;
    } else if (
      (record.ft4 > 19.0 && record.ft4 <= 30.0) ||
      (record.ft4 < 9.0 && record.ft4 >= 6.0)
    ) {
      score += 15;
    } else {
      score += 5;
    }

    // 症状评分 (20分)
    const symptomCount = record.symptoms?.length || 0;
    if (symptomCount === 0) {
      score += 20;
    } else if (symptomCount <= 2) {
      score += 15;
    } else if (symptomCount <= 4) {
      score += 10;
    } else {
      score += 5;
    }

    return Math.min(100, score);
  });

  // 获取指定时间范围的记录
  const getRecordsByTimeRange = (timeRange: TimeRange) => {
    const days = {
      [TimeRange.WEEK]: 7,
      [TimeRange.MONTH]: 30,
      [TimeRange.QUARTER]: 90,
      [TimeRange.YEAR]: 365,
    }[timeRange];

    const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    return records.value.filter((r) => new Date(r.date) >= startDate);
  };

  // 获取甲状腺健康建议
  const getThyroidAdvice = (): string[] => {
    if (!latestRecord.value) {
      return ["开始记录您的甲状腺检查数据，获得个性化建议"];
    }

    const record = latestRecord.value;
    const advice: string[] = [];

    // TSH建议
    if (record.tsh < 0.4) {
      advice.push("TSH偏低，可能提示甲状腺功能亢进，建议及时就医");
    } else if (record.tsh > 4.0) {
      advice.push("TSH偏高，可能提示甲状腺功能减退，建议咨询医生");
    }

    // FT3建议
    if (record.ft3 > 4.2) {
      advice.push("FT3偏高，建议避免刺激性食物，保持心情平静");
    } else if (record.ft3 < 2.3) {
      advice.push("FT3偏低，建议规律作息，适当补充营养");
    }

    // FT4建议
    if (record.ft4 > 19.0) {
      advice.push("FT4偏高，建议减少碘盐摄入，避免海带等高碘食物");
    } else if (record.ft4 < 9.0) {
      advice.push("FT4偏低，建议保持规律服药，定期复查");
    }

    // 抗体建议
    if (record.tgab > 60 || record.tpoab > 60) {
      advice.push("抗体偏高，建议避免过度劳累，保持充足睡眠");
    }

    if (record.trab > 1.75) {
      advice.push("TRAb偏高，建议严格遵医嘱服药，定期监测");
    }

    // 症状相关建议
    if (
      record.symptoms?.includes("心悸") ||
      record.symptoms?.includes("手抖")
    ) {
      advice.push("有心悸手抖症状，建议避免咖啡因，保持情绪稳定");
    }

    if (
      record.symptoms?.includes("怕冷") ||
      record.symptoms?.includes("乏力")
    ) {
      advice.push("有乏力怕冷症状，建议适当运动，注意保暖");
    }

    return advice.length > 0
      ? advice
      : ["您的甲状腺功能基本正常，请继续保持定期检查！"];
  };

  // 判断甲状腺状态
  const getThyroidStatus = () => {
    if (!latestRecord.value) return "未知";

    const record = latestRecord.value;

    if (record.tsh < 0.4 && (record.ft3 > 4.2 || record.ft4 > 19.0)) {
      return "甲状腺功能亢进";
    } else if (record.tsh > 4.0 && (record.ft3 < 2.3 || record.ft4 < 9.0)) {
      return "甲状腺功能减退";
    } else if (
      record.tsh >= 0.4 &&
      record.tsh <= 4.0 &&
      record.ft3 >= 2.3 &&
      record.ft3 <= 4.2 &&
      record.ft4 >= 9.0 &&
      record.ft4 <= 19.0
    ) {
      return "甲状腺功能正常";
    } else {
      return "甲状腺功能异常";
    }
  };

  return {
    // 状态
    records,
    loading,
    error,

    // 计算属性
    todayRecord,
    latestRecord,
    weeklyRecords,
    monthlyRecords,
    thyroidScore,

    // 方法
    loadRecords,
    addRecord,
    updateRecord,
    deleteRecord,
    getRecordsByTimeRange,
    getThyroidAdvice,
    getThyroidStatus,
  };
});

import request from "@/utils/request";
import type { ThyroidRecord } from "@/store/health";

export interface HealthReport {
  id: string;
  userId: string;
  date: string;
  hospital?: string;
  tsh: number;
  ft3: number;
  ft4: number;
  t3?: number;
  t4?: number;
  tgab?: number;
  tpoab?: number;
  trab?: number;
  tg?: number;
  ast?: number;
  wbc?: number;
  tsl?: number;
  ptu?: number;
  afp?: number;
  symptoms?: string[];
  medication?: string;
  dosage?: string;
  doctorAdvice?: string;
  notes?: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateReportData {
  date: string;
  hospital?: string;
  tsh: number;
  ft3: number;
  ft4: number;
  t3?: number;
  t4?: number;
  tgab?: number;
  tpoab?: number;
  trab?: number;
  tg?: number;
  ast?: number;
  wbc?: number;
  tsl?: number;
  ptu?: number;
  afp?: number;
  symptoms?: string[];
  medication?: string;
  dosage?: string;
  doctorAdvice?: string;
  notes?: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

// 获取所有健康报告
export const getReports = async (
  moduleId?: string,
  userId?: string
): Promise<HealthReport[]> => {
  try {
    let url = "/api/report/history";
    const params = [];

    if (moduleId) {
      params.push(`moduleId=${moduleId}`);
    }

    if (userId) {
      params.push(`userId=${userId}`);
    }

    if (params.length > 0) {
      url += `?${params.join("&")}`;
    }

    const response = await request.get<
      ApiResponse<{ reports: HealthReport[]; total: number }>
    >(url);
    if (response.success) {
      return response.data.reports;
    } else {
      throw new Error(response.message || "获取报告失败");
    }
  } catch (error) {
    console.error("获取报告失败:", error);
    throw error;
  }
};

// 创建新的健康报告
export const createReport = async (
  data: CreateReportData
): Promise<HealthReport> => {
  try {
    const response = await request.post<ApiResponse<HealthReport>>(
      "/api/report/upload",
      data
    );
    if (response.success) {
      return response.data;
    } else {
      throw new Error(response.message || "创建报告失败");
    }
  } catch (error) {
    console.error("创建报告失败:", error);
    throw error;
  }
};

// 更新健康报告
export const updateReport = async (
  id: string,
  data: Partial<CreateReportData>
): Promise<HealthReport> => {
  try {
    const response = await request.put<ApiResponse<HealthReport>>(
      `/api/report/${id}`,
      data
    );
    if (response.success) {
      return response.data;
    } else {
      throw new Error(response.message || "更新报告失败");
    }
  } catch (error) {
    console.error("更新报告失败:", error);
    throw error;
  }
};

// 删除健康报告
export const deleteReport = async (id: string): Promise<void> => {
  try {
    const response = await request.delete<ApiResponse<null>>(
      `/api/report/${id}`
    );
    if (!response.success) {
      throw new Error(response.message || "删除报告失败");
    }
  } catch (error) {
    console.error("删除报告失败:", error);
    throw error;
  }
};

// 转换API数据格式为Store格式
export const convertApiReportToRecord = (
  report: any // 使用any类型以支持多模块数据
): any => {
  const baseRecord: any = {
    id: report.id,
    date: report.date,
    moduleId: report.module_id || report.moduleId || "thyroid",
    moduleName: report.module_name || report.moduleName || "甲状腺",
    symptoms: report.symptoms || [],
    medication: report.medication || "",
    dosage: report.dosage || "",
    doctorAdvice: report.doctorAdvice || "",
    notes: report.notes || report.note || "",
    createdAt: report.created_at || report.createdAt,
    updatedAt: report.updated_at || report.updatedAt,
  };

  // 动态添加所有其他字段（指标数据）
  const excludeFields = [
    "id",
    "date",
    "module_id",
    "moduleId",
    "module_name",
    "moduleName",
    "user_id",
    "userId",
    "created_at",
    "createdAt",
    "updated_at",
    "updatedAt",
    "symptoms",
    "medication",
    "dosage",
    "doctorAdvice",
    "notes",
    "note",
    "status",
    "hospital",
    "assessment",
  ];

  Object.keys(report).forEach((key) => {
    if (!excludeFields.includes(key)) {
      baseRecord[key] = report[key];
    }
  });

  return baseRecord;
};

// 转换Store格式为API格式 - 支持多模块
export const convertRecordToApiReport = (
  record: any // 接受任意模块的记录类型
): any => {
  // 基础数据结构
  const baseData: any = {
    date: record.date,
    hospital: record.hospital,
    symptoms: record.symptoms,
    medication: record.medication,
    dosage: record.dosage,
    doctorAdvice: record.doctorAdvice,
    notes: record.notes,
    moduleId: record.moduleId,
    userId: record.userId || "default",
  };

  // 根据模块类型添加特定字段
  switch (record.moduleId) {
    case "bloodSugar":
      // 血糖模块字段
      return {
        ...baseData,
        fastingGlucose: record.fastingGlucose,
        postprandialGlucose: record.postprandialGlucose,
        hba1c: record.hba1c,
        insulinLevel: record.insulinLevel,
        cPeptide: record.cPeptide,
      };

    case "cholesterol":
      // 胆固醇模块字段
      return {
        ...baseData,
        totalCholesterol: record.totalCholesterol,
        ldlCholesterol: record.ldlCholesterol,
        hdlCholesterol: record.hdlCholesterol,
        triglycerides: record.triglycerides,
        apoA1: record.apoA1,
        apoB: record.apoB,
      };

    case "thyroid":
    default:
      // 甲状腺模块字段
      return {
        ...baseData,
        tsh: record.tsh,
        ft3: record.ft3,
        ft4: record.ft4,
        t3: record.t3,
        t4: record.t4,
        tgab: record.tgab,
        tpoab: record.tpoab,
        trab: record.trab,
        tg: record.tg,
        ast: record.ast,
        wbc: record.wbc,
        tsl: record.tsl,
        ptu: record.ptu,
        afp: record.afp,
      };
  }
};

import request from "@/utils/request";

// 趋势分析数据接口
export interface TrendData {
  dates: string[];
  tsh: number[];
  ft3: number[];
  ft4: number[];
  status: string[];
}

// 统计信息接口
export interface TrendStatistics {
  total: number;
  normal: number;
  abnormal: number;
  latest: any;
}

// 趋势分析响应接口
export interface TrendResponse {
  success: boolean;
  data: {
    trend: TrendData;
    statistics: TrendStatistics;
    period: string;
  };
}

// 历史记录接口
export interface HistoryReport {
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
  symptoms?: string[];
  medication?: string;
  dosage?: string;
  doctorAdvice?: string;
  note?: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

// 历史记录响应接口
export interface HistoryResponse {
  success: boolean;
  data: {
    reports: HistoryReport[];
    total: number;
  };
}

/**
 * 获取趋势分析数据
 * @param userId 用户ID
 * @param months 查询月数，默认6个月
 */
export const getTrendData = async (
  userId: string = "default",
  months: number = 6
): Promise<TrendResponse> => {
  return request.get<TrendResponse>("/api/report/trend", { userId, months });
};

/**
 * 获取历史检测记录
 * @param userId 用户ID
 * @param limit 限制数量，默认30条
 */
export const getHistoryReports = async (
  userId: string = "default",
  limit: number = 30,
  moduleId?: string
): Promise<HistoryResponse> => {
  const params: any = { userId, limit };
  if (moduleId) {
    params.moduleId = moduleId;
  }
  return request.get<HistoryResponse>("/api/report/history", params);
};

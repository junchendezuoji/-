import request from "@/utils/request";

export interface ChatRequest {
  message: string;
  context?: any;
}

export interface ChatResponse {
  success: boolean;
  message: string;
  report?: {
    overall: string;
    details?: Record<string, string>;
    suggestions?: string[];
  };
}

export const aiChatService = {
  /**
   * 发送聊天消息
   */
  async chat(message: string, context?: any): Promise<ChatResponse> {
    try {
      const response = await request.request<ChatResponse>({
        url: "/api/ai/chat",
        method: "POST",
        data: {
          message,
          context,
        },
      });

      return response;
    } catch (error) {
      console.error("AI聊天请求失败:", error);
      throw error;
    }
  },

  /**
   * 生成健康报告
   */
  async generateReport(recordId: string): Promise<ChatResponse> {
    try {
      const response = await request.request<ChatResponse>({
        url: "/api/ai/generate-report",
        method: "POST",
        data: {
          recordId,
        },
      });

      return response;
    } catch (error) {
      console.error("生成报告失败:", error);
      throw error;
    }
  },

  /**
   * 分析趋势
   */
  async analyzeTrend(moduleId: string, records: any[]): Promise<ChatResponse> {
    try {
      const response = await request.request<ChatResponse>({
        url: "/api/ai/analyze-trend",
        method: "POST",
        data: {
          moduleId,
          records,
        },
      });

      return response;
    } catch (error) {
      console.error("分析趋势失败:", error);
      throw error;
    }
  },
};

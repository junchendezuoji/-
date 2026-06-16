import { baseURL } from "@/config";

interface RequestOptions {
  url: string;
  method?: "GET" | "POST" | "PUT" | "DELETE";
  data?: any;
  header?: any;
}

interface ApiResponse<T = any> {
  data: T;
  statusCode: number;
  header: any;
}

const request = {
  async request<T>(options: RequestOptions): Promise<T> {
    const { url, method = "GET", data, header = {} } = options;
    const fullUrl = `${baseURL}${url}`;
    const token = uni.getStorageSync("token");
    const openid = uni.getStorageSync("openid");
    const deviceUserId = uni.getStorageSync("deviceUserId");
    const userIdHeader = openid || deviceUserId || "";

    console.log("🔗 发起请求:", {
      url: fullUrl,
      method,
      data,
      baseURL,
    });

    return new Promise((resolve, reject) => {
      uni.request({
        url: fullUrl,
        method,
        data,
        header: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...(userIdHeader ? { "X-User-Id": userIdHeader } : {}),
          ...header,
        },
        success: (response) => {
          console.log("✅ 请求成功:", {
            statusCode: response.statusCode,
            data: response.data,
            header: response.header,
          });

          if (response.statusCode >= 200 && response.statusCode < 300) {
            resolve(response.data as T);
          } else {
            const errorMsg = `HTTP错误: ${response.statusCode}`;
            console.error("❌ HTTP状态码错误:", errorMsg);

            uni.showToast({
              title: errorMsg,
              icon: "none",
              duration: 3000,
            });

            reject(new Error(errorMsg));
          }
        },
        fail: (error) => {
          console.error("❌ 请求失败:", error);
          console.error("详细错误信息:", JSON.stringify(error, null, 2));
          console.error("请求URL:", fullUrl);
          console.error("baseURL:", baseURL);

          let errorMessage = "";

          // 根据不同的错误码给出具体说明
          if (error.errMsg) {
            if (error.errMsg.includes("SSL") || error.errMsg.includes("certificate")) {
              errorMessage = "🔒 SSL证书错误，请检查证书配置";
            } else if (error.errMsg.includes("timeout")) {
              errorMessage = "⏰ 请求超时，请检查网络连接";
            } else if (error.errMsg.includes("fail")) {
              errorMessage = `🌐 网络连接失败: ${fullUrl}`;
            } else if (error.errMsg.includes("interrupted")) {
              errorMessage = "🚫 连接被中断，可能是防火墙问题";
            } else {
              errorMessage = `🔥 网络错误: ${error.errMsg}`;
            }
          } else {
            errorMessage = "❓ 未知网络错误";
          }

          // 显示用户友好的错误提示
          uni.showModal({
            title: "网络错误",
            content: `${errorMessage}\n\n完整URL: ${fullUrl}\n\n错误详情: ${JSON.stringify(
              error
            )}`,
            showCancel: false,
            confirmText: "确定",
          });

          reject(error);
        },
      });
    });
  },

  get<T>(url: string, params?: any, header?: any): Promise<T> {
    let requestUrl = url;
    if (params) {
      const queryString = Object.keys(params)
        .map(
          (key) =>
            `${encodeURIComponent(key)}=${encodeURIComponent(params[key])}`
        )
        .join("&");
      requestUrl = `${url}?${queryString}`;
    }
    return this.request<T>({ url: requestUrl, method: "GET", header });
  },

  post<T>(url: string, data?: any, header?: any): Promise<T> {
    return this.request<T>({ url, method: "POST", data, header });
  },

  put<T>(url: string, data?: any, header?: any): Promise<T> {
    return this.request<T>({ url, method: "PUT", data, header });
  },

  delete<T>(url: string, data?: any, header?: any): Promise<T> {
    return this.request<T>({ url, method: "DELETE", data, header });
  },
};

export default request;

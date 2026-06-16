import { defineConfig } from "vite";
import uni from "@dcloudio/vite-plugin-uni";
import path from "path";

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [uni()],
  resolve: {
    alias: {
      "uni-echarts": path.resolve(__dirname, "../node_modules/uni-echarts"),
    },
  },
});

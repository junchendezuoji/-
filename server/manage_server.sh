#!/bin/bash

# 健康监测API服务管理脚本
SERVER_DIR="/opt/health-monitoring/server"
APP_FILE="app.js"
PORT="3000"
LOG_FILE="server.log"

case "$1" in
    start)
        echo "启动健康监测API服务..."
        cd $SERVER_DIR
        
        # 检查是否已经在运行
        if pgrep -f "node $APP_FILE" > /dev/null; then
            echo "❌ 服务已在运行中"
            exit 1
        fi
        
        # 启动服务
        nohup node $APP_FILE > $LOG_FILE 2>&1 &
        echo "✅ 服务启动成功"
        echo "📝 日志文件: $SERVER_DIR/$LOG_FILE"
        echo "🔗 访问地址: http://localhost:$PORT"
        ;;
        
    stop)
        echo "停止健康监测API服务..."
        
        # 查找并杀死进程
        PIDS=$(pgrep -f "node $APP_FILE")
        if [ -z "$PIDS" ]; then
            echo "❌ 未找到运行中的服务"
            exit 1
        fi
        
        # 优雅停止
        echo "发送TERM信号..."
        pkill -TERM -f "node $APP_FILE"
        sleep 2
        
        # 检查是否还在运行，如果是则强制停止
        if pgrep -f "node $APP_FILE" > /dev/null; then
            echo "强制停止服务..."
            pkill -KILL -f "node $APP_FILE"
        fi
        
        echo "✅ 服务已停止"
        ;;
        
    restart)
        echo "重启健康监测API服务..."
        $0 stop
        sleep 2
        $0 start
        ;;
        
    status)
        echo "检查服务状态..."
        
        # 检查进程
        PIDS=$(pgrep -f "node $APP_FILE")
        if [ -z "$PIDS" ]; then
            echo "❌ 服务未运行"
        else
            echo "✅ 服务正在运行"
            echo "📊 进程ID: $PIDS"
            ps -p $PIDS -o pid,ppid,cmd,etime
        fi
        
        # 检查端口
        if netstat -tulpn 2>/dev/null | grep ":$PORT " > /dev/null; then
            echo "🔗 端口 $PORT 正在监听"
        else
            echo "❌ 端口 $PORT 未在监听"
        fi
        ;;
        
    logs)
        echo "查看服务日志..."
        if [ -f "$SERVER_DIR/$LOG_FILE" ]; then
            tail -f "$SERVER_DIR/$LOG_FILE"
        else
            echo "❌ 日志文件不存在: $SERVER_DIR/$LOG_FILE"
        fi
        ;;
        
    *)
        echo "用法: $0 {start|stop|restart|status|logs}"
        echo ""
        echo "命令说明:"
        echo "  start   - 启动服务"
        echo "  stop    - 停止服务"
        echo "  restart - 重启服务"
        echo "  status  - 查看服务状态"
        echo "  logs    - 查看实时日志"
        exit 1
        ;;
esac

exit 0

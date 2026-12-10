# E智维前端 Demo

此目录是独立的 Vue 3 / Vite 演示工程，包含驾驶舱、工单、专家知识库和 3D 预览。隐患台账显示建设中。

## 在本机启动

1. 在仓库根目录运行以下命令。

   ~~~sh
   cd vue-app
   npm ci
   cp .env.example .env.local
   ~~~

2. 在 `.env.local` 中填写 `VITE_DEMO_PASSWORD`，为 Demo 单独设置一个演示口令。前端演示登录配置会进入浏览器构建产物，真实业务密码应使用独立的服务端鉴权。
3. 运行 `npm run dev -- --host 127.0.0.1`，打开终端显示的地址，用配置的演示账号和口令登录。默认账号为 `demo`。

构建并预览发布产物时运行 `npm run build`，然后运行 `npm run preview -- --host 127.0.0.1`。

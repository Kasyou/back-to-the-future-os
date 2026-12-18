---
title: MCPX：一个 TypeScript 函数就是一个 MCP Tool
date: 2026-12-14
category: 作品展示
tags: ["MCPX", "MCP", "TypeScript", "开发者体验", "框架"]
summary: 官方 MCP SDK 写工具要反复处理 Transport、JSON-RPC 和 Zod 样板代码。我做了 MCPX——像 Next.js 简化 Web 开发那样，把定义一个 MCP Tool 压缩成纯正的 TypeScript 链式调用。
pinned: false
---

> **GitHub 仓库：** [Kasyou/mcpx-framework](https://github.com/Kasyou/mcpx-framework)  
> **安装命令：** `npm install mcpx-framework`

在自己写过几个 MCP（Model Context Protocol）服务端之后，我明显感觉到官方 SDK 的上手摩擦太高了：每加一个工具都要引入 Zod、手写传输层初始化、拼装繁琐的 `{ content: [{ type: 'text', text }] }` 返回信封，40 多行代码里一大半都是样板噪声。

我想要的是 **「Next.js for MCP」**——开发者只管写好函数逻辑和参数类型，协议细节全部退居幕后。这就是 **MCPX**。

## 42 行代码 vs 17 行代码

最直观的对比，是注册两个最简单的 `add` 和 `greet` 工具：

```ts
// 使用原生 MCP SDK（通常需要 ~42 行样板代码）
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';

const server = new McpServer({ name: 'my-server', version: '1.0.0' });
server.tool(
  'add',
  'Add two numbers',
  { a: z.number().describe('First number'), b: z.number().describe('Second number') },
  async ({ a, b }) => ({
    content: [{ type: 'text', text: `${a} + ${b} = ${a + b}` }],
  })
);
const transport = new StdioServerTransport();
await server.connect(transport);
```

换成 **MCPX** 之后，只需要关注业务本身：

```ts
import { mcpx } from 'mcpx-framework';

const server = mcpx({ name: 'my-server', version: '1.0.0' });

server
  .tool({
    name: 'add',
    description: 'Add two numbers',
    parameters: { a: { type: 'number' }, b: { type: 'number' } },
    handler: async ({ a, b }) => `${a} + ${b} = ${a + b}`,
  })
  .tool({
    name: 'greet',
    description: 'Greet someone',
    parameters: { name: { type: 'string' } },
    handler: async ({ name }) => `Hello, ${name}!`,
  });

server.start();
```

代码量少了约 **60%**，**不需要懂 JSON-RPC、不需要手动引 Zod，依然保有完整的 TypeScript 类型推导**。

## 围绕开发者体验打磨的细节

1. **智能返回值包装**：`handler` 直接返回 `string` 会自动封成文本内容；返回 `object` 或数组会自动格式化为 JSON；如果想透传原生 `{ content: [...] }` 结构也完全兼容。
2. **不吞掉异常**：如果 `handler` 内部抛错，MCPX 会自动将其转化为标准 MCP Error Result 返回给大模型，避免服务悄悄静默失败。
3. **资源（Resource）一等公民**：除了 `.tool()`，同样支持链式 `.resource()` 向 Claude 等客户端暴露应用配置或上下文数据。
4. **配套脚手架与热重载 CLI**：
   - `npx mcpx init my-server`：一键生成项目模板（仓库内自带 Calculator、Filesystem、GitHub、Web Fetch 四份示例）；
   - `npx mcpx dev`：监听 `src/` 自动重启的热更新开发模式；
   - `npx mcpx build`：编译打包产物到 `dist/`，直接贴进客户端 `mcpServers` 配置即可使用。

---

**相关链接：**
- GitHub 仓库（MIT）：[https://github.com/Kasyou/mcpx-framework](https://github.com/Kasyou/mcpx-framework)

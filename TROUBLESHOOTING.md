# 🛠️ 视频分析故障排除指南

## 常见问题解决方案

### 1. "video_not_ready" 错误

**错误信息：**
```
code: 'video_not_ready',
message: 'The video with ID xxx is still being indexed. Please try again once the indexing process is complete.'
```

**原因：**
- 视频仍在TwelveLabs平台上进行索引处理
- 视频文件较大或复杂，需要更长的处理时间
- 网络延迟导致索引过程比预期时间长

**解决方案：**

#### 方法1: 使用检查脚本
```bash
# 检查特定视频ID的状态
node scripts/check-video.js 6896ade799db63c16909583b
```

#### 方法2: 使用API端点
```bash
# GET 请求检查状态
curl "http://localhost:3000/api/check-video-status?videoId=6896ade799db63c16909583b"

# POST 请求等待视频准备完成
curl -X POST http://localhost:3000/api/check-video-status \
  -H "Content-Type: application/json" \
  -d '{"videoId": "6896ade799db63c16909583b", "maxWaitMinutes": 20}'
```

#### 方法3: 手动等待后重试
如果视频索引需要更长时间：
1. 等待10-15分钟
2. 重新尝试分析
3. 重复上述过程直到成功

### 2. 环境配置问题

**确认环境变量设置：**
```bash
# 检查是否已设置必要的环境变量
echo $TWELVELABS_API_KEY
echo $TWELVELABS_INDEX_ID
```

**创建 .env 文件：**
```bash
# 复制模板文件
cp .env.example .env

# 编辑配置
nano .env
```

**.env 文件示例：**
```env
TWELVELABS_API_KEY=your_actual_api_key_here
TWELVELABS_INDEX_ID=your_actual_index_id_here
TWELVELABS_API_URL=https://api.twelvelabs.io/v1.3
```

### 3. 索引状态说明

#### 视频索引的各个阶段：
1. **🔄 Starting indexing** - 开始处理视频文件
2. **🔄 Processing metadata** - 提取视频元数据
3. **🔄 Generating streams** - 创建HLS视频流
4. **✅ Ready for analysis** - 可以进行AI分析

#### 检查索引进度：
- **metadata**: 基本视频信息（时长、尺寸等）
- **system_metadata**: 系统处理信息
- **hls.status**: 视频流状态（COMPLETE表示完成）

### 4. 超时设置调整

如果经常遇到超时问题，可以调整以下参数：

```typescript
// 在 lib/twelvelabs.ts 中调整等待时间
await this.waitForVideoIndexing(videoId, 20) // 增加到20分钟

// 或者在 analyzeVideoWithRetry 中增加重试次数
await this.analyzeVideoWithRetry(videoId, prompt, 5) // 增加到5次重试
```

### 5. 调试技巧

#### 启用详细日志：
```typescript
// 在代码中添加更多日志
console.log('Video status check result:', JSON.stringify(statusResult, null, 2))
```

#### 查看完整错误信息：
```bash
# 运行时查看完整的错误堆栈
npm run dev 2>&1 | tee debug.log
```

### 6. API 版本兼容性

确保使用正确的API版本：
- 代码中使用：`v1.3`
- 环境变量中设置：`TWELVELABS_API_URL=https://api.twelvelabs.io/v1.3`

### 7. 网络连接问题

如果遇到网络相关错误：
```bash
# 测试与TwelveLabs API的连接
curl -H "x-api-key: your_api_key" https://api.twelvelabs.io/v1.3/indexes

# 检查防火墙设置
# 确保允许访问 api.twelvelabs.io
```

## 🔧 改进后的特性

### 1. 增强的错误处理
- 特定处理 `video_not_ready` 错误
- 自动重试机制
- 渐进式等待时间

### 2. 改进的状态检查
- 多指标状态检测
- 详细的进度报告
- 更准确的就绪状态判断

### 3. 更长的超时时间
- 索引等待时间：15分钟（之前10分钟）
- 分析等待时间：3分钟（之前2分钟）
- 渐进式重试间隔

### 4. 新增工具
- `check-video.js` 脚本用于状态检查
- `/api/check-video-status` API端点
- `VideoStatusChecker` 工具类

## 📞 如需帮助

如果问题仍然存在：
1. 检查TwelveLabs平台状态
2. 确认API配额和限制
3. 联系TwelveLabs技术支持
4. 查看完整的错误日志

记住：视频索引是一个异步过程，较大的视频文件可能需要更长的处理时间。耐心等待通常是最好的解决方案。 
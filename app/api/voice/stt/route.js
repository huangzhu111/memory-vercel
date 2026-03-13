/**
 * 语音识别 - 使用浏览器 SpeechRecognition API
 * 这是一个客户端直接调用的简化版
 */

export async function POST(request: Request) {
  // 这个API保留作为备用
  // 实际识别在前端用 Web Speech API 完成
  return Response.json({ 
    message: '请使用浏览器自带的语音识别功能',
    text: '' 
  });
}

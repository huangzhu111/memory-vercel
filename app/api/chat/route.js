// AI 对话 API
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { messages } = body;
    
    const apiKey = process.env.ALIYUN_API_KEY || process.env.aliyun_api_key;
    if (!apiKey) {
      return Response.json({ error: 'API Key 未配置' }, { status: 500 });
    }

    // 构建消息历史
    const systemPrompt = {
      role: 'system',
      content: `你是一个温暖的AI采访助手，擅长通过对话引导用户讲述自己的故事。
请用友好、亲切的语气对话，适时追问细节，帮助用户回忆往事。
每次回答控制在100字以内，保持对话流畅。`
    };

    const allMessages = [systemPrompt, ...messages];

    const response = await fetch(
      'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions',
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'qwen-flash',
          messages: allMessages,
          max_tokens: 500
        })
      }
    );

    const data = await response.json();
    
    if (data.choices && data.choices[0]) {
      const responseText = data.choices[0].message.content;
      return Response.json({ response: responseText });
    }
    
    return Response.json({ error: 'AI 回复失败' }, { status: 500 });
    
  } catch (error) {
    console.error('Chat 错误:', error);
    return Response.json({ error: '对话失败' }, { status: 500 });
  }
}

// 语音合成 API (TTS)
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const { text } = await request.json();
    const apiKey = process.env.ALIYUN_API_KEY || process.env.aliyun_api_key;
    
    if (!apiKey) {
      return Response.json({ error: 'API Key 未配置' }, { status: 500 });
    }

    // 调用阿里云 TTS
    const response = await fetch(
      'https://dashscope.aliyuncs.com/api/v1/services/audio/synthesis/t2a',
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'sambert-1-v1',
          input: { text },
          parameters: {
            voice: 'xiaoyun',
            format: 'mp3',
            speech_rate: 0,
            pitch_rate: 0,
            volume: 50
          }
        })
      }
    );

    const data = await response.json();
    
    if (data.output?.audio || data.data?.audio) {
      const audioBase64 = data.output?.audio || data.data?.audio;
      const audioUrl = `data:audio/mp3;base64,${audioBase64}`;
      return Response.json({ audioUrl });
    }
    
    return Response.json({ error: '语音合成失败' }, { status: 500 });
    
  } catch (error) {
    console.error('TTS 错误:', error);
    return Response.json({ error: '语音合成失败' }, { status: 500 });
  }
}

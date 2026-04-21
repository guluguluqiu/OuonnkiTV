// 优化建议：处理响应头冲突并简化逻辑
export const onRequest = async (context: Context) => {
  const url = new URL(context.request.url);
  const targetUrl = url.searchParams.get('url');

  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  };

  if (context.request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  if (!targetUrl) {
    return new Response(JSON.stringify({ error: 'URL parameter is required' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json', ...corsHeaders },
    });
  }

  try {
    const timeoutMs = getProxyTimeoutMs(context.env);
    const response = await handleProxyRequest(targetUrl, timeoutMs);

    // 重新构造响应，避免原始响应头中的 Content-Encoding 等导致错误
    const newHeaders = new Headers(corsHeaders);
    const contentType = response.headers.get('Content-Type');
    if (contentType) newHeaders.set('Content-Type', contentType);

    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers: newHeaders,
    });
  } catch (error) {
    const { message, cause } = parseProxyError(error);
    return new Response(JSON.stringify({ error: 'Proxy request failed', message, cause }), {
      status: 500,
      headers: { 'Content-Type': 'application/json', ...corsHeaders },
    });
  }
};

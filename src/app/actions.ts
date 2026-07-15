// src/app/actions.ts
'use server';

export interface NotionSaveResult {
  success: boolean;
  pageId?: string;
  error?: string;
}

export async function saveToNotion(title: string): Promise<NotionSaveResult> {
  const apiKey = process.env.NOTION_API_KEY;
  const databaseId = process.env.NOTION_DATABASE_ID;

  if (!apiKey || !databaseId) {
    console.error('Notion API Key or Database ID is missing in environment variables.');
    return { success: false, error: '서버 환경 변수(NOTION_API_KEY 또는 NOTION_DATABASE_ID)가 설정되지 않았습니다.' };
  }

  try {
    const response = await fetch('https://api.notion.com/v1/pages', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'Notion-Version': '2022-06-28',
      },
      body: JSON.stringify({
        parent: { database_id: databaseId },
        properties: {
          '저장한 DB 이름': {
            title: [
              {
                text: {
                  content: title,
                },
              },
            ],
          },
        },
      }),
      cache: 'no-store',
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.error('Notion API Error:', errorData);
      return { 
        success: false, 
        error: errorData.message || `노션 API 오류가 발생했습니다. (상태 코드: ${response.status})` 
      };
    }

    const data = await response.json();
    return { success: true, pageId: data.id };
  } catch (error: any) {
    console.error('Error saving to Notion:', error);
    return { success: false, error: error.message || '알 수 없는 네트워크 오류가 발생했습니다.' };
  }
}
